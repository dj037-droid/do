/**
 * 가족 공유: 양육자(엄마·아빠·할머니·돌봄 선생님)가 초대 코드로 같은 일정을 함께 봐요.
 * 서버(server/family-sync) 주소는 EXPO_PUBLIC_FAMILY_SERVER 에 넣어요. 없으면 이 휴대폰에서만 써요.
 *
 * 공유하는 것: 아이(이름·나이·그림·교육 목표), 일정, 체크 기록.
 * 두 사람이 동시에 고치면, 마지막으로 맞춘 문서(base)와 비교해 각자 바꾼 것만 합쳐요.
 */
import type { Caregiver, Child, DutyMap, Item } from './types';
import type { DoneMap } from './rewards';

export const FAMILY_SERVER = (process.env.EXPO_PUBLIC_FAMILY_SERVER ?? '').replace(/\/$/, '');
export const familyReady = () => !!FAMILY_SERVER;

export interface SharedKid {
  id: string;
  child: Child;
  items: Item[];
  duty: DutyMap;
  done: DoneMap;
}
export interface SharedDoc {
  kids: SharedKid[];
  caregivers: Caregiver[];
}
export interface Member {
  id: string;
  name: string;
  emoji?: string;
}
export interface FamilyLink {
  id: string;
  memberId: string;
  token: string;
  code: string;
  version: number;
  members: Member[];
  /** 마지막으로 서버와 맞춘 문서 (합칠 때 기준) */
  base: SharedDoc | null;
}

interface ServerView {
  familyId: string;
  code: string;
  version: number;
  doc: SharedDoc | null;
  members: Member[];
  memberId?: string;
  token?: string;
  error?: string;
}

export class FamilyError extends Error {
  constructor(public code: string, public status: number, public view?: ServerView) {
    super(code);
  }
}

async function call(path: string, init: RequestInit & { token?: string } = {}): Promise<ServerView> {
  if (!FAMILY_SERVER) throw new FamilyError('no_server', 0);
  let res: Response;
  try {
    res = await fetch(`${FAMILY_SERVER}${path}`, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...(init.token ? { Authorization: `Bearer ${init.token}` } : {}) },
    });
  } catch {
    throw new FamilyError('offline', 0);
  }
  const body = (await res.json().catch(() => ({}))) as ServerView;
  if (!res.ok) throw new FamilyError(body.error ?? 'error', res.status, body);
  return body;
}

const linkOf = (v: ServerView, token: string): FamilyLink => ({
  id: v.familyId,
  memberId: v.memberId!,
  token,
  code: v.code,
  version: v.version,
  members: v.members,
  base: v.doc,
});

export async function createFamily(member: { name: string; emoji?: string }, doc: SharedDoc) {
  const v = await call('/family', { method: 'POST', body: JSON.stringify({ member, doc }) });
  return linkOf(v, v.token!);
}
export async function joinFamily(code: string, member: { name: string; emoji?: string }) {
  const v = await call('/join', { method: 'POST', body: JSON.stringify({ code, member }) });
  return linkOf(v, v.token!);
}
export const pullFamily = (f: FamilyLink) => call(`/family/${f.id}`, { token: f.token });
export const pushFamily = (f: FamilyLink, doc: SharedDoc, baseVersion: number) =>
  call(`/family/${f.id}`, { method: 'PUT', token: f.token, body: JSON.stringify({ doc, baseVersion }) });
export const leaveFamily = (f: FamilyLink) => call(`/family/${f.id}/leave`, { method: 'POST', token: f.token, body: '{}' });
export const newInviteCode = (f: FamilyLink) => call(`/family/${f.id}/code`, { method: 'POST', token: f.token, body: '{}' });

/* ── 계정: 휴대폰을 잃어버려도 새 휴대폰에서 다시 들어오기 ── */
export const signupAccount = (f: FamilyLink, email: string, password: string) =>
  call('/account/signup', { method: 'POST', body: JSON.stringify({ email, password, familyId: f.id, token: f.token }) }) as unknown as Promise<{ email: string; recoveryCode?: string }>;
export async function loginAccount(email: string, password: string) {
  const v = await call('/account/login', { method: 'POST', body: JSON.stringify({ email, password }) });
  return linkOf(v, v.token!);
}
export const changePassword = (email: string, password: string, newPassword: string) =>
  call('/account/password', { method: 'POST', body: JSON.stringify({ email, password, newPassword }) });
/** 비밀번호를 잊었을 때: 복구 코드로 새 비밀번호를 정하고 바로 로그인 (새 복구 코드를 돌려줘요) */
export async function recoverAccount(email: string, code: string, newPassword: string) {
  const v = await call('/account/recover', { method: 'POST', body: JSON.stringify({ email, code, newPassword }) });
  return { link: linkOf(v, v.token!), recoveryCode: (v as unknown as { recoveryCode?: string }).recoveryCode };
}
export const newRecoveryCode = (email: string, password: string) =>
  call('/account/recovery-code', { method: 'POST', body: JSON.stringify({ email, password }) }) as unknown as Promise<{ recoveryCode: string }>;
export const deleteAccount = (email: string, password: string) =>
  call('/account/delete', { method: 'POST', body: JSON.stringify({ email, password }) });

/** 초대 코드 보기 좋게: ABCD-EFGH */
export const prettyCode = (c: string) => (c.length === 8 ? `${c.slice(0, 4)}-${c.slice(4)}` : c);

/* ── 합치기 ── */
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** 키로 묶인 모음 합치기: 내가 base에서 바꾼 키만 remote 위에 덮어써요 (지운 것도 반영) */
function mergeMap<T>(base: Record<string, T>, local: Record<string, T>, remote: Record<string, T>, inner?: (b: T, l: T, r: T) => T): Record<string, T> {
  const out: Record<string, T> = { ...remote };
  const keys = new Set([...Object.keys(base), ...Object.keys(local)]);
  for (const k of keys) {
    const b = base[k];
    const l = local[k];
    if (same(b, l)) continue; // 내가 안 바꿈 → 상대 것 유지
    if (l === undefined) delete out[k]; // 내가 지움
    else if (inner && b !== undefined && out[k] !== undefined) out[k] = inner(b, l, out[k]);
    else out[k] = l; // 내가 새로 넣거나 고침
  }
  return out;
}
const byId = <T extends { id: string }>(xs: T[]) => Object.fromEntries(xs.map((x) => [x.id, x]));

function mergeKid(b: SharedKid, l: SharedKid, r: SharedKid): SharedKid {
  return {
    id: l.id,
    child: same(b.child, l.child) ? r.child : l.child,
    items: Object.values(mergeMap(byId(b.items), byId(l.items), byId(r.items))),
    duty: mergeMap(b.duty, l.duty, r.duty) as DutyMap,
    done: mergeMap(b.done, l.done, r.done),
  };
}

export function mergeDocs(base: SharedDoc | null, local: SharedDoc, remote: SharedDoc): SharedDoc {
  const b = base ?? { kids: [], caregivers: [] };
  const kids = mergeMap(byId(b.kids), byId(local.kids), byId(remote.kids), mergeKid);
  // 아이 순서는 서버 순서를 따르고, 새로 넣은 아이는 뒤에 붙여요
  const order = [...remote.kids.map((k) => k.id), ...local.kids.map((k) => k.id)];
  return {
    kids: [...new Set(order)].filter((id) => kids[id]).map((id) => kids[id]),
    caregivers: Object.values(mergeMap(byId(b.caregivers), byId(local.caregivers), byId(remote.caregivers))),
  };
}
export const sameDoc = same;

/** 서버 오류를 양육자가 읽을 말로 */
export function familyErrorText(e: unknown): string {
  const code = e instanceof FamilyError ? e.code : 'error';
  return (
    {
      code_not_found: '초대 코드를 찾을 수 없어요. 8자리를 다시 확인해 주세요.',
      family_full: '이 가족은 이미 8명이 함께하고 있어요.',
      name_required: '내 이름(예: 아빠, 할머니)을 적어 주세요.',
      offline: '인터넷에 연결되지 않았어요. 연결되면 자동으로 맞춰요.',
      no_server: '가족 공유 서버가 아직 연결되지 않았어요.',
      not_member: '이 가족에서 나가졌어요. 다시 초대 코드로 참여하거나 계정으로 로그인해 주세요.',
      email_invalid: '이메일 주소를 다시 확인해 주세요.',
      password_short: '비밀번호는 8자 이상으로 적어 주세요.',
      email_taken: '이미 가입된 이메일이에요. 로그인하거나 다른 이메일을 써 주세요.',
      account_not_found: '가입된 계정을 찾을 수 없어요. 이메일을 다시 확인해 주세요.',
      wrong_password: '비밀번호가 맞지 않아요.',
      wrong_code: '복구 코드가 맞지 않아요. 저장해 둔 12자리를 다시 확인해 주세요.',
      code_invalid: '복구 코드는 12자리예요 (예: ABCD-EFGH-JKLM).',
      no_recovery: '이 계정에는 복구 코드가 없어요. 예전 휴대폰에서 로그인해 복구 코드를 만들어 주세요.',
      locked: '여러 번 틀렸어요. 15분 뒤에 다시 해 주세요.',
      family_gone: '계정에 연결된 가족 공간이 없어졌어요. 새로 시작한 뒤 계정을 다시 연결해 주세요.',
      family_required: '먼저 가족 공간을 만들어야 계정을 연결할 수 있어요.',
    } as Record<string, string>
  )[code] ?? '잠시 문제가 생겼어요. 조금 뒤 다시 해 주세요.';
}
