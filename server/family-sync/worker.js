/**
 * 우리아이 하루 — 가족 공유 서버
 *
 * 양육자(엄마·아빠·할머니·돌봄 선생님)가 초대 코드로 한 가족 공간에 들어와 같은 일정을 함께 봐요.
 * - 가족 공간마다 Durable Object 하나: 공유 문서(아이·일정·담당·체크)와 버전, 구성원 목록을 둬요.
 * - 초대 코드마다 작은 Durable Object 하나: 코드 → 가족 공간 id.
 * - 구성원마다 비밀 토큰을 발급하고, 토큰은 해시로만 저장해요.
 *
 * POST /family             { member }                  → 가족 공간 만들기
 * POST /join               { code, member }            → 초대 코드로 참여
 * GET  /family/:id                                     → 문서 받기 (Authorization: Bearer 토큰)
 * PUT  /family/:id         { doc, baseVersion }        → 문서 올리기 (버전이 다르면 409 + 최신 문서)
 * POST /family/:id/leave                               → 가족에서 나가기
 * POST /family/:id/code                                → 초대 코드 새로 만들기 (예전 코드는 못 써요)
 */

const MAX_DOC = 400_000; // 글자 수. 일정 수백 개도 넉넉해요
const MAX_MEMBERS = 8;
const CODE_ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 헷갈리는 0·O·1·I 는 빼요

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...cors } });
const fail = (status, error) => json({ error }, status);

const rand = (n) => crypto.getRandomValues(new Uint8Array(n));
const newCode = () => Array.from(rand(8), (b) => CODE_ABC[b % CODE_ABC.length]).join('');
const newToken = () => Array.from(rand(32), (b) => b.toString(16).padStart(2, '0')).join('');
const newId = () => Array.from(rand(12), (b) => b.toString(16).padStart(2, '0')).join('');
async function sha256(text) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(d), (b) => b.toString(16).padStart(2, '0')).join('');
}
const cleanCode = (c) => String(c ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');

function cleanMember(m) {
  const name = String(m?.name ?? '').trim().slice(0, 20);
  const emoji = String(m?.emoji ?? '🙂').slice(0, 8);
  return name ? { name, emoji } : null;
}

async function readBody(req) {
  const text = await req.text();
  if (text.length > MAX_DOC + 2000) throw new Error('too_large');
  return text ? JSON.parse(text) : {};
}

export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
    const url = new URL(req.url);
    const parts = url.pathname.split('/').filter(Boolean);
    let body = {};
    try {
      if (req.method === 'POST' || req.method === 'PUT') body = await readBody(req);
    } catch (e) {
      return fail(e.message === 'too_large' ? 413 : 400, e.message === 'too_large' ? 'too_large' : 'bad_json');
    }

    // 가족 공간 만들기
    if (req.method === 'POST' && parts.length === 1 && parts[0] === 'family') {
      const member = cleanMember(body.member);
      if (!member) return fail(400, 'name_required');
      const familyId = newId();
      const code = await claimCode(env, familyId);
      return env.FAMILY.get(env.FAMILY.idFromName(familyId)).fetch('https://do/create', {
        method: 'POST',
        body: JSON.stringify({ familyId, code, member, doc: body.doc ?? null }),
      });
    }

    // 초대 코드로 참여
    if (req.method === 'POST' && parts.length === 1 && parts[0] === 'join') {
      const member = cleanMember(body.member);
      const code = cleanCode(body.code);
      if (!member) return fail(400, 'name_required');
      if (code.length !== 8) return fail(404, 'code_not_found');
      const r = await env.CODE.get(env.CODE.idFromName(code)).fetch('https://do/get');
      const { familyId } = await r.json();
      if (!familyId) return fail(404, 'code_not_found');
      return env.FAMILY.get(env.FAMILY.idFromName(familyId)).fetch('https://do/join', { method: 'POST', body: JSON.stringify({ code, member }) });
    }

    // 가족 공간 안의 일 (토큰 필요)
    if (parts[0] === 'family' && parts[1] && /^[0-9a-f]{24}$/.test(parts[1])) {
      const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
      if (!token) return fail(401, 'token_required');
      const stub = env.FAMILY.get(env.FAMILY.idFromName(parts[1]));
      const action = parts[2] ?? (req.method === 'GET' ? 'get' : req.method === 'PUT' ? 'put' : '');
      if (!['get', 'put', 'leave', 'code'].includes(action)) return fail(404, 'not_found');
      if (action === 'code') {
        const code = await claimCode(env, parts[1]);
        body = { code };
      }
      return stub.fetch(`https://do/${action}`, { method: 'POST', headers: { 'X-Token': token }, body: JSON.stringify(body) });
    }

    return fail(404, 'not_found');
  },
};

/** 아직 안 쓰인 코드를 찾아 가족 공간에 묶어요 */
async function claimCode(env, familyId) {
  for (let i = 0; i < 5; i++) {
    const code = newCode();
    const r = await env.CODE.get(env.CODE.idFromName(code)).fetch('https://do/claim', { method: 'POST', body: JSON.stringify({ familyId }) });
    if (r.ok) return code;
  }
  throw new Error('code_exhausted');
}

export class InviteCode {
  constructor(state) {
    this.storage = state.storage;
  }
  async fetch(req) {
    const path = new URL(req.url).pathname;
    if (path === '/get') return json({ familyId: (await this.storage.get('familyId')) ?? null });
    if (path === '/claim') {
      if (await this.storage.get('familyId')) return fail(409, 'taken');
      const { familyId } = await req.json();
      await this.storage.put('familyId', familyId);
      return json({ ok: true });
    }
    if (path === '/release') {
      await this.storage.delete('familyId');
      return json({ ok: true });
    }
    return fail(404, 'not_found');
  }
}

export class Family {
  constructor(state, env) {
    this.storage = state.storage;
    this.env = env;
  }

  async load() {
    const [meta, doc, members] = await Promise.all([this.storage.get('meta'), this.storage.get('doc'), this.storage.get('members')]);
    return { meta, doc: doc ?? null, members: members ?? [] };
  }

  /** 토큰으로 구성원을 찾아요 */
  async who(req, members) {
    const token = req.headers.get('X-Token') ?? '';
    const hash = await sha256(token);
    return members.find((m) => m.tokenHash === hash) ?? null;
  }

  view(meta, doc, members, me) {
    return {
      familyId: meta.familyId,
      code: meta.code,
      version: meta.version,
      doc,
      members: members.map(({ tokenHash, ...m }) => m),
      memberId: me?.id,
    };
  }

  async fetch(req) {
    const path = new URL(req.url).pathname;
    const body = await req.json().catch(() => ({}));
    let { meta, doc, members } = await this.load();

    if (path === '/create') {
      if (meta) return fail(409, 'exists');
      const token = newToken();
      const me = { id: newId(), ...body.member, tokenHash: await sha256(token), joinedAt: Date.now() };
      meta = { familyId: body.familyId, code: body.code, version: body.doc ? 1 : 0, createdAt: Date.now() };
      members = [me];
      doc = body.doc && JSON.stringify(body.doc).length <= MAX_DOC ? body.doc : null;
      await this.storage.put({ meta, doc, members });
      return json({ ...this.view(meta, doc, members, me), token });
    }
    if (!meta) return fail(404, 'family_not_found');

    if (path === '/join') {
      if (body.code !== meta.code) return fail(404, 'code_not_found');
      if (members.length >= MAX_MEMBERS) return fail(403, 'family_full');
      const token = newToken();
      const me = { id: newId(), ...body.member, tokenHash: await sha256(token), joinedAt: Date.now() };
      members = [...members, me];
      await this.storage.put('members', members);
      return json({ ...this.view(meta, doc, members, me), token });
    }

    const me = await this.who(req, members);
    if (!me) return fail(403, 'not_member');

    if (path === '/get') return json(this.view(meta, doc, members, me));

    if (path === '/put') {
      if (body.baseVersion !== meta.version) return json({ error: 'conflict', ...this.view(meta, doc, members, me) }, 409);
      if (!body.doc || JSON.stringify(body.doc).length > MAX_DOC) return fail(413, 'too_large');
      doc = body.doc;
      meta = { ...meta, version: meta.version + 1, updatedAt: Date.now(), updatedBy: me.id };
      await this.storage.put({ meta, doc });
      return json(this.view(meta, doc, members, me));
    }

    if (path === '/leave') {
      members = members.filter((m) => m.id !== me.id);
      if (!members.length) {
        // 마지막 사람이 나가면 가족 공간과 코드를 지워요
        await this.env.CODE.get(this.env.CODE.idFromName(meta.code)).fetch('https://do/release', { method: 'POST' });
        await this.storage.deleteAll();
      } else {
        await this.storage.put('members', members);
      }
      return json({ ok: true });
    }

    if (path === '/code') {
      await this.env.CODE.get(this.env.CODE.idFromName(meta.code)).fetch('https://do/release', { method: 'POST' });
      meta = { ...meta, code: body.code };
      await this.storage.put('meta', meta);
      return json(this.view(meta, doc, members, me));
    }

    return fail(404, 'not_found');
  }
}
