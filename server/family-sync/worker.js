/**
 * 우리아이 하루 — 가족 공유 서버
 *
 * 양육자(엄마·아빠·할머니·돌봄 선생님)가 초대 코드로 한 가족 공간에 들어와 같은 일정을 함께 봐요.
 * - 가족 공간마다 Durable Object 하나: 공유 문서(아이·일정·담당·체크)와 버전, 구성원 목록을 둬요.
 * - 초대 코드마다 작은 Durable Object 하나: 코드 → 가족 공간 id.
 * - 구성원마다 비밀 토큰을 발급하고, 토큰은 해시로만 저장해요.
 *
 * GET  /privacy, /support                            → 개인정보 처리방침, 고객 지원 페이지
 * POST /family             { member }                  → 가족 공간 만들기
 * POST /join               { code, member }            → 초대 코드로 참여
 * GET  /family/:id                                     → 문서 받기 (Authorization: Bearer 토큰)
 * PUT  /family/:id         { doc, baseVersion }        → 문서 올리기 (버전이 다르면 409 + 최신 문서)
 * POST /family/:id/leave                               → 가족에서 나가기
 * POST /family/:id/code                                → 초대 코드 새로 만들기 (예전 코드는 못 써요)
 * POST /family/:id/remove  { memberId }                → 연결된 기기 빼기 (보호자 기기만, 아이 기기는 못 해요)
 *
 * 기기는 한 가족에 3대까지(보호자 2 + 아이 1 등). 초대 코드는 한 번 쓰이면 새 코드로 바뀌어요.
 *
 * 계정 (휴대폰을 잃어버려도 새 휴대폰에서 이메일·비밀번호로 같은 가족 공간에 다시 들어와요)
 * POST /account/signup   { email, password, familyId, token }  → 지금 들어가 있는 가족 공간에 계정을 묶어요
 * POST /account/login    { email, password }                   → 새 토큰 발급 (예전 휴대폰의 토큰은 더 못 써요)
 * POST /account/password { email, password, newPassword }      → 비밀번호 바꾸기
 * POST /account/delete   { email, password }                   → 계정 지우기 + 백업도 함께 (가족에서 빠지고, 혼자였으면 가족 공간까지 지워요)
 * POST /account/forgot   { email }                             → 비밀번호를 잊었을 때: 가입한 이메일로 6자리 인증번호를 보내요
 *                                                                 (가입 안 된 이메일이어도 똑같이 {ok:true} → 누가 가입했는지 알 수 없게)
 * POST /account/reset    { email, code, newPassword }          → 인증번호가 맞으면 새 비밀번호 + 바로 로그인
 * 인증번호는 15분 동안만, 5번 틀리면 못 써요. 1분에 한 번, 1시간에 5번까지만 보내요. 서버에는 해시로만 저장해요.
 * 메일은 Resend(https://resend.com)로 보내요: 비밀값 RESEND_API_KEY, 보내는 주소 MAIL_FROM (예: 우리아이 하루 <no-reply@우리도메인>)
 * (예전 앱용) POST /account/recovery-code, /account/recover : 12자리 복구 코드. 새 앱은 쓰지 않아요.
 * 비밀번호는 PBKDF2(SHA-256, 10만 번)로만 저장하고, 5번 틀리면 15분 동안 잠가요.
 *
 * 함께 만드는 평균 (보호자가 '비교에 참여하기'를 켠 경우에만, 이름·계정 없이)
 * POST /stats        { anonId, age, sessions, minutes, rate?, sleep?, school?, rest? }  (sleep·school·rest: 하루 평균 분)  → 우리 아이 숫자를 올리고 같은 나이대 요약을 받아요
 * POST /stats/delete { anonId }                                  → 참여 끄기: 올린 숫자를 지워요
 * anonId 는 휴대폰이 만든 아무 의미 없는 번호예요(계정·가족 공간과 이어지지 않아요). 60일 동안 안 올리면 빠져요.
 */

import PRIVACY_HTML from '../../docs/kids-release/privacy.html';
import SUPPORT_HTML from '../../docs/kids-release/support.html';

const MAX_DOC = 400_000; // 글자 수. 일정 수백 개도 넉넉해요
const MAX_MEMBERS = 3; // 기기 3대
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
const cleanEmail = (e) => String(e ?? '').trim().toLowerCase().slice(0, 120);
const validEmail = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
const PBKDF2_ITER = 100_000; // Workers가 허용하는 최대치
const hex = (buf) => Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
async function hashPassword(password, saltHex, iterations = PBKDF2_ITER) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const salt = Uint8Array.from(saltHex.match(/../g), (h) => parseInt(h, 16));
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, key, 256));
}
/** 두 글자를 같은 시간에 비교해요 */
function sameText(a, b) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
const cleanCode = (c) => String(c ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');

const ROLES = ['parent', 'kid']; // 보호자·아이
function cleanMember(m) {
  const name = String(m?.name ?? '').trim().slice(0, 20);
  const emoji = String(m?.emoji ?? '🙂').slice(0, 8);
  const role = ROLES.includes(m?.role) ? m.role : undefined;
  return name ? { name, emoji, ...(role ? { role } : {}) } : null;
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
    // 앱스토어에 적는 개인정보 처리방침·고객 지원 주소
    if (req.method === 'GET' && parts.length === 1 && (parts[0] === 'privacy' || parts[0] === 'support')) {
      return new Response(parts[0] === 'privacy' ? PRIVACY_HTML : SUPPORT_HTML, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=600' } });
    }
    let body = {};
    try {
      if (req.method === 'POST' || req.method === 'PUT') body = await readBody(req);
    } catch (e) {
      return fail(e.message === 'too_large' ? 413 : 400, e.message === 'too_large' ? 'too_large' : 'bad_json');
    }

    // 함께 만드는 평균
    if (req.method === 'POST' && parts[0] === 'stats' && (parts.length === 1 || (parts.length === 2 && parts[1] === 'delete'))) {
      const anonId = String(body.anonId ?? '');
      if (!/^[0-9a-f]{32}$/.test(anonId)) return fail(400, 'bad_id');
      return env.STATS.get(env.STATS.idFromName('all')).fetch(`https://do/${parts[1] ?? 'put'}`, { method: 'POST', body: JSON.stringify(body) });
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

    // 계정
    if (req.method === 'POST' && parts.length === 2 && parts[0] === 'account' && ['signup', 'login', 'password', 'delete', 'recovery-code', 'recover', 'forgot', 'reset'].includes(parts[1])) {
      const email = cleanEmail(body.email);
      if (!validEmail(email)) return fail(400, 'email_invalid');
      if (parts[1] === 'forgot') {
        if (!env.RESEND_API_KEY || !env.MAIL_FROM) return fail(503, 'mail_not_ready');
      } else if (parts[1] === 'reset') {
        if (!/^\d{6}$/.test(String(body.code ?? '').replace(/\D/g, ''))) return fail(400, 'code_invalid');
        if (typeof body.newPassword !== 'string' || body.newPassword.length < 8 || body.newPassword.length > 200) return fail(400, 'password_short');
      } else if (parts[1] === 'recover') {
        if (cleanCode(body.code).length !== 12) return fail(400, 'code_invalid');
        if (typeof body.newPassword !== 'string' || body.newPassword.length < 8 || body.newPassword.length > 200) return fail(400, 'password_short');
      } else if (typeof body.password !== 'string' || body.password.length < 8 || body.password.length > 200) return fail(400, 'password_short');
      return env.ACCOUNT.get(env.ACCOUNT.idFromName(`acct:${email}`)).fetch(`https://do/${parts[1]}`, {
        method: 'POST',
        body: JSON.stringify({ ...body, email }),
      });
    }

    // 가족 공간 안의 일 (토큰 필요)
    if (parts[0] === 'family' && parts[1] && /^[0-9a-f]{24}$/.test(parts[1])) {
      const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
      if (!token) return fail(401, 'token_required');
      const stub = env.FAMILY.get(env.FAMILY.idFromName(parts[1]));
      const action = parts[2] ?? (req.method === 'GET' ? 'get' : req.method === 'PUT' ? 'put' : '');
      if (!['get', 'put', 'leave', 'code', 'remove'].includes(action)) return fail(404, 'not_found');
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
      // 코드는 한 번 쓰면 바뀌어요 (카톡에 남은 예전 코드로는 더 못 들어와요)
      const fresh = await claimCode(this.env, meta.familyId).catch(() => null);
      if (fresh) {
        await this.env.CODE.get(this.env.CODE.idFromName(meta.code)).fetch('https://do/release', { method: 'POST' });
        meta = { ...meta, code: fresh };
        await this.storage.put('meta', meta);
      }
      await this.storage.put('members', members);
      return json({ ...this.view(meta, doc, members, me), token });
    }

    // 계정 로그인 (Account 객체만 부르는 안쪽 길): 그 사람의 토큰을 새로 만들어요. 나갔던 사람이면 다시 넣어요
    if (path === '/reissue') {
      const token = newToken();
      let me = members.find((m) => m.id === body.memberId);
      if (me) {
        me = { ...me, tokenHash: await sha256(token) };
        members = members.map((m) => (m.id === me.id ? me : m));
      } else {
        if (members.length >= MAX_MEMBERS) return fail(403, 'family_full');
        me = { id: newId(), ...(cleanMember(body.member) ?? { name: '가족', emoji: '🙂' }), tokenHash: await sha256(token), joinedAt: Date.now() };
        members = [...members, me];
      }
      await this.storage.put('members', members);
      return json({ ...this.view(meta, doc, members, me), token });
    }

    // 계정 지우기 (Account 객체만 부르는 안쪽 길): 그 사람을 가족에서 빼고, 아무도 안 남으면 백업(가족 문서)까지 지워요
    if (path === '/drop') {
      members = members.filter((m) => m.id !== body.memberId);
      if (!members.length) {
        await this.env.CODE.get(this.env.CODE.idFromName(meta.code)).fetch('https://do/release', { method: 'POST' });
        await this.storage.deleteAll();
      } else {
        await this.storage.put('members', members);
      }
      return json({ ok: true });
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

    // 연결된 기기 빼기: 보호자 기기만 할 수 있고, 나 자신은 '나가기'로 해요
    if (path === '/remove') {
      if (me.role === 'kid') return fail(403, 'kid_cannot_remove');
      if (!body.memberId || body.memberId === me.id) return fail(400, 'bad_member');
      if (!members.some((m) => m.id === body.memberId)) return fail(404, 'member_not_found');
      members = members.filter((m) => m.id !== body.memberId);
      await this.storage.put('members', members);
      return json(this.view(meta, doc, members, me));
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

/** 비밀번호 찾기 인증번호 메일 (Resend) */
async function sendResetMail(env, to, code) {
  const pretty = `${code.slice(0, 3)} ${code.slice(3)}`;
  const html = `<div style="font-family:-apple-system,'Apple SD Gothic Neo','Malgun Gothic',sans-serif;max-width:440px;margin:0 auto;padding:24px;color:#1a1b1f">
  <p style="font-size:15px;margin:0 0 8px">우리아이 하루 비밀번호 찾기 인증번호예요.</p>
  <p style="font-size:34px;font-weight:800;letter-spacing:6px;margin:16px 0;color:#1a1b1f">${pretty}</p>
  <p style="font-size:14px;color:#555;margin:0 0 6px">앱의 '인증번호' 칸에 넣고 새 비밀번호를 정해 주세요. 15분 동안만 쓸 수 있어요.</p>
  <p style="font-size:13px;color:#888;margin:16px 0 0">직접 요청하지 않았다면 이 메일은 지우셔도 돼요. 비밀번호는 바뀌지 않아요.<br>문의: woorizipofficial@gmail.com</p></div>`;
  const text = `우리아이 하루 비밀번호 찾기 인증번호: ${pretty}\n앱에 넣고 새 비밀번호를 정해 주세요. 15분 동안만 쓸 수 있어요.\n직접 요청하지 않았다면 이 메일은 지우셔도 돼요.`;
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: env.MAIL_FROM, to: [to], subject: `[우리아이 하루] 인증번호 ${pretty}`, html, text }),
    });
    if (!r.ok) console.log('mail_failed', r.status, (await r.text()).slice(0, 300));
    return r.ok;
  } catch (e) {
    console.log('mail_failed', String(e));
    return false;
  }
}

/** 복구 코드: 헷갈리는 글자를 뺀 12자리, 4자리씩 끊어 보여 줘요 */
async function newRecovery() {
  const code = Array.from(rand(12), (b) => CODE_ABC[b % CODE_ABC.length]).join('');
  const recSalt = hex(rand(16));
  return { shown: code.match(/.{4}/g).join('-'), recSalt, recHash: await hashPassword(code, recSalt) };
}

export class Account {
  constructor(state, env) {
    this.storage = state.storage;
    this.env = env;
  }

  /** 가족 공간에서 새 토큰을 받아요 (예전 휴대폰 토큰은 못 써요) */
  async reissue(acct) {
    const fam = this.env.FAMILY.get(this.env.FAMILY.idFromName(acct.familyId));
    const r = await fam.fetch('https://do/reissue', { method: 'POST', body: JSON.stringify({ memberId: acct.memberId, member: acct.member }) });
    if (!r.ok) return { res: r.status === 404 ? fail(404, 'family_gone') : r };
    const view = await r.json();
    if (view.memberId !== acct.memberId) await this.storage.put('acct', { ...acct, memberId: view.memberId });
    return { view };
  }

  /** 비밀번호 확인. 5번 틀리면 15분 잠가요 */
  async check(acct, password) {
    const now = Date.now();
    if (acct.lockUntil && acct.lockUntil > now) return fail(429, 'locked');
    const hash = await hashPassword(password, acct.salt, acct.iterations);
    if (sameText(hash, acct.hash)) {
      if (acct.fails) await this.storage.put('acct', { ...acct, fails: 0, lockUntil: 0 });
      return null;
    }
    const fails = (acct.fails ?? 0) + 1;
    await this.storage.put('acct', { ...acct, fails: fails >= 5 ? 0 : fails, lockUntil: fails >= 5 ? now + 15 * 60_000 : 0 });
    return fail(401, fails >= 5 ? 'locked' : 'wrong_password');
  }

  async fetch(req) {
    const path = new URL(req.url).pathname;
    const body = await req.json().catch(() => ({}));
    const acct = await this.storage.get('acct');

    if (path === '/signup') {
      // 지금 가족 공간 토큰으로 구성원인지 먼저 확인해요
      if (!/^[0-9a-f]{24}$/.test(String(body.familyId ?? '')) || !body.token) return fail(400, 'family_required');
      const fam = this.env.FAMILY.get(this.env.FAMILY.idFromName(body.familyId));
      const r = await fam.fetch('https://do/get', { method: 'POST', headers: { 'X-Token': String(body.token) }, body: '{}' });
      if (!r.ok) return r;
      const view = await r.json();
      const me = view.members.find((m) => m.id === view.memberId);
      if (acct) {
        // 이미 있는 계정: 비밀번호가 맞으면 지금 가족 공간으로 다시 묶어요
        const bad = await this.check(acct, body.password);
        if (bad) return fail(409, 'email_taken');
        await this.storage.put('acct', { ...acct, familyId: body.familyId, memberId: view.memberId, member: me ? { name: me.name, emoji: me.emoji } : acct.member });
        return json({ ok: true, email: acct.email });
      }
      const salt = hex(rand(16));
      const rec = await newRecovery();
      await this.storage.put('acct', {
        recSalt: rec.recSalt,
        recHash: rec.recHash,
        email: body.email,
        salt,
        iterations: PBKDF2_ITER,
        hash: await hashPassword(body.password, salt),
        familyId: body.familyId,
        memberId: view.memberId,
        member: me ? { name: me.name, emoji: me.emoji } : null,
        createdAt: Date.now(),
      });
      return json({ ok: true, email: body.email, recoveryCode: rec.shown });
    }

    // 비밀번호 찾기: 계정이 없어도 같은 대답을 해요 (누가 가입했는지 알 수 없게)
    if (path === '/forgot') {
      if (!acct) return json({ ok: true });
      const now = Date.now();
      const sent = (acct.resetSends ?? []).filter((t) => t > now - 3600_000);
      if (sent.length && sent[sent.length - 1] > now - 60_000) return json({ ok: true }); // 1분 안에 또 누르면 그냥 넘어가요 (먼저 보낸 번호를 쓰면 돼요)
      if (sent.length >= 5) return fail(429, 'too_many');
      const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000).padStart(6, '0');
      const resetSalt = hex(rand(16));
      const mailed = await sendResetMail(this.env, acct.email, code);
      if (!mailed) return fail(502, 'mail_failed');
      await this.storage.put('acct', { ...acct, resetSalt, resetHash: await sha256(resetSalt + code), resetUntil: now + 15 * 60_000, resetTries: 0, resetSends: [...sent, now] });
      return json({ ok: true });
    }
    if (path === '/reset') {
      const now = Date.now();
      if (!acct || !acct.resetHash || !(acct.resetUntil > now)) return fail(400, 'code_expired');
      const ok = sameText(await sha256(acct.resetSalt + String(body.code).replace(/\D/g, '')), acct.resetHash);
      if (!ok) {
        const tries = (acct.resetTries ?? 0) + 1;
        // 5번 틀리면 이 인증번호는 못 써요. 새로 받아야 해요
        await this.storage.put('acct', tries >= 5 ? { ...acct, resetHash: null, resetUntil: 0, resetTries: 0 } : { ...acct, resetTries: tries });
        return fail(401, tries >= 5 ? 'code_expired' : 'wrong_code');
      }
      const salt = hex(rand(16));
      const next = { ...acct, salt, iterations: PBKDF2_ITER, hash: await hashPassword(body.newPassword, salt), resetHash: null, resetUntil: 0, resetTries: 0, fails: 0, lockUntil: 0 };
      await this.storage.put('acct', next);
      const { view, res } = await this.reissue(next);
      if (res) return res;
      return json({ ...view, email: acct.email });
    }

    if (!acct) return fail(404, 'account_not_found');

    if (path === '/recover') {
      const now = Date.now();
      if (acct.lockUntil && acct.lockUntil > now) return fail(429, 'locked');
      if (!acct.recHash) return fail(400, 'no_recovery');
      const ok = sameText(await hashPassword(cleanCode(body.code), acct.recSalt), acct.recHash);
      if (!ok) {
        const fails = (acct.fails ?? 0) + 1;
        await this.storage.put('acct', { ...acct, fails: fails >= 5 ? 0 : fails, lockUntil: fails >= 5 ? now + 15 * 60_000 : 0 });
        return fail(401, fails >= 5 ? 'locked' : 'wrong_code');
      }
      // 코드는 한 번만: 새 비밀번호와 새 복구 코드로 바꿔요
      const salt = hex(rand(16));
      const rec = await newRecovery();
      const next = { ...acct, salt, iterations: PBKDF2_ITER, hash: await hashPassword(body.newPassword, salt), recSalt: rec.recSalt, recHash: rec.recHash, fails: 0, lockUntil: 0 };
      await this.storage.put('acct', next);
      const { view, res } = await this.reissue(next);
      if (res) return res;
      return json({ ...view, email: acct.email, recoveryCode: rec.shown });
    }

    const bad = await this.check(acct, body.password);
    if (bad) return bad;

    if (path === '/login') {
      const { view, res } = await this.reissue(acct);
      if (res) return res;
      return json({ ...view, email: acct.email });
    }

    if (path === '/recovery-code') {
      const rec = await newRecovery();
      await this.storage.put('acct', { ...acct, recSalt: rec.recSalt, recHash: rec.recHash });
      return json({ ok: true, recoveryCode: rec.shown });
    }

    if (path === '/password') {
      if (typeof body.newPassword !== 'string' || body.newPassword.length < 8 || body.newPassword.length > 200) return fail(400, 'password_short');
      const salt = hex(rand(16));
      await this.storage.put('acct', { ...acct, salt, iterations: PBKDF2_ITER, hash: await hashPassword(body.newPassword, salt) });
      return json({ ok: true });
    }

    if (path === '/delete') {
      // 백업(가족 문서)도 한 번에: 가족에서 이 사람을 빼고, 혼자였으면 가족 공간까지 지워요. 실패하면 계정은 남겨 다시 시도하게 해요
      if (acct.familyId && acct.memberId) {
        const fam = this.env.FAMILY.get(this.env.FAMILY.idFromName(acct.familyId));
        const r = await fam.fetch('https://do/drop', { method: 'POST', body: JSON.stringify({ memberId: acct.memberId }) });
        if (!r.ok && r.status !== 404) return fail(502, 'backup_delete_failed');
      }
      await this.storage.deleteAll();
      return json({ ok: true });
    }

    return fail(404, 'not_found');
  }
}

/** 나이대: 너무 잘게 나누면 사람이 적어서 2~3살씩 묶어요 */
const AGE_BANDS = [
  { id: 'a4', label: '6세 이하', min: 0, max: 6 },
  { id: 'a7', label: '7~8세', min: 7, max: 8 },
  { id: 'a9', label: '9~10세', min: 9, max: 10 },
  { id: 'a11', label: '11~13세', min: 11, max: 13 },
  { id: 'a14', label: '14세 이상', min: 14, max: 99 },
];
const bandOf = (age) => AGE_BANDS.find((b) => age >= b.min && age <= b.max) ?? AGE_BANDS[0];
const STALE_MS = 60 * 24 * 3600 * 1000;
const clampInt = (v, lo, hi) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : null;
};
/** 정렬된 숫자에서 p(0~1) 위치 값 */
function quant(sorted, p) {
  if (!sorted.length) return null;
  const i = (sorted.length - 1) * p;
  const lo = Math.floor(i);
  const hi = Math.ceil(i);
  return Math.round(sorted[lo] + (sorted[hi] - sorted[lo]) * (i - lo));
}
const spread = (vals) => {
  const s = [...vals].sort((a, b) => a - b);
  return { n: s.length, p25: quant(s, 0.25), median: quant(s, 0.5), p75: quant(s, 0.75) };
};

/** 익명 숫자 모음 (전체가 Durable Object 하나, SQLite) */
export class Stats {
  constructor(state) {
    this.sql = state.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS kids (
      anon TEXT PRIMARY KEY, band TEXT NOT NULL, sessions INTEGER NOT NULL, minutes INTEGER NOT NULL, rate INTEGER, updated INTEGER NOT NULL)`);
    // 하루 시간(분): 나중에 더한 칸
    const cols = this.sql.exec('PRAGMA table_info(kids)').toArray().map((c) => c.name);
    for (const c of ['sleep', 'school', 'rest']) if (!cols.includes(c)) this.sql.exec(`ALTER TABLE kids ADD COLUMN ${c} INTEGER`);
  }

  summary(band) {
    const since = Date.now() - STALE_MS;
    const rows = this.sql.exec('SELECT sessions, minutes, rate, sleep, school, rest FROM kids WHERE band = ? AND updated > ?', band.id, since).toArray();
    const some = (k) => spread(rows.map((r) => r[k]).filter((v) => v !== null && v !== undefined));
    const total = this.sql.exec('SELECT COUNT(*) AS n FROM kids WHERE updated > ?', since).one().n;
    return {
      band: band.label,
      total,
      sessions: spread(rows.map((r) => r.sessions)),
      minutes: spread(rows.map((r) => r.minutes).filter((m) => m > 0)),
      rate: some('rate'),
      sleep: some('sleep'),
      school: some('school'),
      rest: some('rest'),
    };
  }

  async fetch(req) {
    const path = new URL(req.url).pathname;
    const body = await req.json().catch(() => ({}));
    if (path === '/delete') {
      this.sql.exec('DELETE FROM kids WHERE anon = ?', body.anonId);
      return json({ ok: true });
    }
    const age = clampInt(body.age, 0, 20);
    const sessions = clampInt(body.sessions, 0, 70);
    const minutes = clampInt(body.minutes, 0, 3000);
    const opt = (v, lo, hi) => (v === null || v === undefined ? null : clampInt(v, lo, hi));
    const rate = opt(body.rate, 0, 100);
    const sleep = opt(body.sleep, 240, 900);
    const school = opt(body.school, 0, 900);
    const rest = opt(body.rest, 0, 1200);
    if (age === null || sessions === null || minutes === null) return fail(400, 'bad_numbers');
    const band = bandOf(age);
    this.sql.exec(
      `INSERT INTO kids (anon, band, sessions, minutes, rate, sleep, school, rest, updated) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(anon) DO UPDATE SET band = excluded.band, sessions = excluded.sessions, minutes = excluded.minutes, rate = excluded.rate,
         sleep = excluded.sleep, school = excluded.school, rest = excluded.rest, updated = excluded.updated`,
      body.anonId, band.id, sessions, minutes, rate, sleep, school, rest, Date.now(),
    );
    // 오래된 숫자는 지워요 (가끔 한 번)
    if (Math.random() < 0.05) this.sql.exec('DELETE FROM kids WHERE updated <= ?', Date.now() - STALE_MS);
    return json(this.summary(band));
  }
}
