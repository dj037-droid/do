import { FEATURES } from './features';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { cleanupCompare } from './compare';
import { coinsEarned, EMPTY_BANK, type Bank } from './coins';
import type { EduGoal } from './portfolio';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { syncAlarms } from './notify';
import { AppState } from 'react-native';
import { isQuiet, track } from './quiet';
import {
  createFamily as apiCreate,
  FamilyError,
  familyErrorText,
  familyReady,
  joinFamily as apiJoin,
  leaveFamily as apiLeave,
  signupAccount,
  requestPasswordReset,
  resetPassword as apiResetPassword,
  loginAccount,
  deleteAccount,
  mergeDocs,
  newInviteCode,
  removeMember as apiRemoveMember,
  pullFamily,
  pushFamily,
  sameDoc,
  type FamilyLink,
  type DeviceRole,
  type SharedDoc,
} from './sync';
import { SAMPLE_CHILD, SAMPLE_ITEMS, SAMPLE_WISHES, sampleDiary, sampleDone } from './sample';
import { isEnded, toDateKey } from './time';
import type { Caregiver, Child, DutyMap, Item, Payday, PayRule } from './types';
import type { DoneMap, Goals } from './rewards';
import type { MonthCheck } from './standards';

const STORAGE_KEY = 'woorizip.kids.v1';

/** 받은 소원 쿠폰. period는 주(월요일 dateKey) 또는 달('YYYY-MM') */
export interface Coupon {
  id: string;
  kind: 'week' | 'month';
  period: string;
  wish: string;
  earnedAt: string;
  usedAt?: string;
}

/** 투자해 보기 기록. 앱은 거래하지 않고 기록만 합니다 (실제로 샀다면 real) */
export interface Investment {
  id: string;
  date: string;
  company: string;
  amount: number;
  why?: string;
  /** 부모님과 실제로 샀어요 (아니면 연습 기록) */
  real?: boolean;
}

export interface Settings {
  goals: Goals;
  allowance: number;
  /** 학원 찾기에 쓰는 동네 (예: 마포구 망원동) */
  area?: string;
  /** 칭찬 월급 규칙 */
  pay: PayRule;
  /** 아이마다 한 달 교육비 예산 (원, 아이 id → 금액). 없으면 예산 선을 안 그려요 */
  feeBudget?: Record<string, number>;
}

/** 아이 한 명의 정보. 아이마다 일정·완료 기록·성향을 따로 가집니다 (duty는 예전 버전 호환용으로만 남김) */
export interface KidData {
  id: string;
  child: Child;
  items: Item[];
  done: DoneMap;
  wishes: { small: string[]; big: string[] };
  coupons: Coupon[];
  investments: Investment[];
  duty: DutyMap;
  paydays: Payday[];
  /** 재미로 보는 성향 4글자 */
  type?: string;
  /** 저금통 (경제 습관) */
  bank?: Bank;
  /** 달마다 남겨 두는 학원 분석 기록 ('YYYY-MM' → 기록). 이 휴대폰에만 저장 */
  checks?: Record<string, MonthCheck>;
  /** 아이 화면에서 남긴 하루 기록 ('YYYY-MM-DD' → 기분·한마디). 이 휴대폰에만 저장 */
  diary?: Record<string, DayNote>;
}

/** 하루 기록: 기분(0 😀 · 1 🙂 · 2 😐 · 3 😢), 아이 한마디, 마음 메시지 */
export interface DayNote {
  mood?: number;
  kid?: string;
  /** 1.1 전의 '엄마·아빠 한마디' (적은 사람 이름 없음) */
  parent?: string;
  /** 마음 메시지 (1.1부터): 적은 사람 이름(엄마·할머니…) → 한마디 */
  msgs?: Record<string, string>;
}

/** 그날의 마음 메시지 목록 (예전 '엄마·아빠 한마디'는 이름 없이 맨 앞) */
export function messagesOf(n?: DayNote): { who: string; text: string }[] {
  if (!n) return [];
  const out = n.parent?.trim() ? [{ who: '', text: n.parent.trim() }] : [];
  for (const [who, text] of Object.entries(n.msgs ?? {})) if (text?.trim()) out.push({ who, text: text.trim() });
  return out;
}

/** 저장되는 전체 정보. 돌보는 사람·설정·엄마 아빠 성향은 아이들이 함께 씁니다 */
interface Persisted {
  kids: KidData[];
  activeId: string;
  settings: Settings;
  caregivers: Caregiver[];
  isSample: boolean;
  /** 처음 시작 화면을 마쳤는지 */
  onboarded: boolean;
  /** 엄마·아빠 성향 4글자. 모르는 칸은 '-' */
  parents: { mom?: string; dad?: string };
  /** 가족 공유 (초대 코드로 연결된 가족 공간) */
  link?: FamilyLink;
  /** 이 기기의 주인 (보호자·아이). 아이 기기는 열면 바로 아이 화면 */
  deviceRole?: DeviceRole;
  /** 이 기기에서 마음 메시지를 적는 사람 이름 (엄마·아빠·할머니… 또는 직접) */
  writer?: string;
  /** 이 휴대폰에서 로그인한 계정 (비밀번호는 저장하지 않아요) */
  account?: { email: string };
  /** 이 휴대폰에서 마지막으로 쓴 계정 이메일 (로그아웃해도 남겨 둬요. '가입한 이메일이 기억나지 않아요'에서 보여 줘요) */
  lastEmail?: string;
}

export interface FamilyTypes {
  child?: string;
  mom?: string;
  dad?: string;
}

/** 화면에서 쓰는 값: 지금 고른 아이의 정보를 예전처럼 child·items·done… 로 바로 꺼내 씁니다 */
interface Store extends Omit<KidData, 'id' | 'type'> {
  ready: boolean;
  /** 끝난 일정까지 모두 (달력의 지난 날짜·일정 고치기에서 써요) */
  allItems: Item[];
  kids: KidData[];
  activeId: string;
  settings: Settings;
  caregivers: Caregiver[];
  isSample: boolean;
  onboarded: boolean;
  family: FamilyTypes;
  saveItem: (item: Item) => void;
  removeItem: (id: string) => Item | undefined;
  restoreItem: (item: Item) => void;
  /** 설정 탭 목록 순서 바꾸기: ids 순서대로 order를 0,1,2… 로 */
  reorderItems: (ids: string[]) => void;
  toggleDone: (dateKey: string, itemId: string) => void;
  setChild: (c: Child) => void;
  /** 아이 펜 색 (샘플에서 골라도 샘플 그대로) */
  setPen: (pen: string) => void;
  setWishes: (w: { small: string[]; big: string[] }) => void;
  claimCoupon: (c: Omit<Coupon, 'id' | 'earnedAt'>) => void;
  markCouponUsed: (id: string) => void;
  addInvestment: (inv: Omit<Investment, 'id'>) => void;
  setSettings: (s: Settings) => void;
  setCaregivers: (c: Caregiver[]) => void;
  /** 담당 정하기. who가 없으면 그 칸을 비웁니다 */
  setDuty: (key: string, who?: string) => void;
  receivePay: (p: Omit<Payday, 'paidAt'>) => void;
  markPaydayInvested: (month: string) => void;
  /** 처음 시작: 우리 아이로 바꿉니다. keepSample이면 샘플 일정을 고쳐 쓰고, 아니면 빈 일정에서 시작합니다 */
  startOwn: (p: { child: Child; keepSample: boolean }) => void;
  /** 처음 시작: 샘플로 먼저 둘러봅니다 */
  browseSample: () => void;
  setFamily: (f: Partial<FamilyTypes>) => void;
  /** 다자녀: 아이 고르기·추가·삭제 */
  switchKid: (id: string) => void;
  addKid: (child: Child) => void;
  removeKid: (id: string) => void;
  bank: Bank;
  setBank: (fn: (b: Bank) => Bank) => void;
  /** 부모님이 바라는 방향 (샘플에서도 바꿔 볼 수 있어요) */
  setGoal: (goal: EduGoal) => void;
  /** 이번 달 학원 분석 기록 */
  checks: Record<string, MonthCheck>;
  saveMonthCheck: (month: string, c: MonthCheck) => void;
  /** 아이 화면: 하루 기분·한마디 */
  diary: Record<string, DayNote>;
  setDayNote: (dateKey: string, patch: DayNote) => void;
  /** 잠드는·일어나는 시간 (수면 점검) */
  setSleep: (p: { bedtime?: string; wakeTime?: string }) => void;
  /** 가족 공유 */
  link?: FamilyLink;
  sync: SyncStatus;
  familyReady: boolean;
  createFamily: (me: { name: string; emoji?: string; role?: DeviceRole }) => Promise<string | null>;
  joinFamily: (code: string, me: { name: string; emoji?: string; role?: DeviceRole }) => Promise<string | null>;
  leaveFamily: () => Promise<void>;
  /** 이 기기의 주인 (보호자·아이) */
  deviceRole?: DeviceRole;
  /** 이 기기에서 마음 메시지를 적는 사람 이름 */
  writer?: string;
  setWriter: (name: string) => void;
  /** 연결된 다른 기기 빼기 (보호자 기기에서만) */
  removeDevice: (memberId: string) => Promise<string | null>;
  /** 계정: 휴대폰을 잃어버려도 새 휴대폰에서 로그인하면 그대로 이어져요 */
  account?: { email: string };
  /** 이 휴대폰에서 마지막으로 쓴 계정 이메일 */
  lastEmail?: string;
  /** 실패하면 오류 문장, 성공하면 null */
  signUp: (email: string, password: string, me: { name: string; emoji?: string }) => Promise<string | null>;
  logIn: (email: string, password: string) => Promise<string | null>;
  /** 비밀번호를 잊었을 때 ①: 가입한 이메일로 6자리 인증번호 보내기 */
  sendResetCode: (email: string) => Promise<string | null>;
  /** 비밀번호를 잊었을 때 ②: 인증번호 + 새 비밀번호 → 바로 로그인 */
  resetWithCode: (email: string, code: string, newPassword: string) => Promise<string | null>;
  logOut: () => void;
  removeAccount: (password: string) => Promise<string | null>;
  resetInviteCode: () => Promise<string | null>;
  syncNow: () => void;
}

const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

const SAMPLE_DONE = sampleDone(SAMPLE_ITEMS);
/** 샘플 저금통은 코인 18개로 맞춥니다 */
const SAMPLE_SPENT = Math.max(0, coinsEarned(SAMPLE_DONE) - 18);

const SAMPLE_KID: KidData = {
  id: 'k-sample',
  child: SAMPLE_CHILD,
  items: SAMPLE_ITEMS,
  done: SAMPLE_DONE,
  wishes: SAMPLE_WISHES,
  coupons: [],
  investments: [],
  duty: {},
  paydays: [],
  bank: { spent: SAMPLE_SPENT, bonus: 0, goal: { title: '레고 공룡 세트', price: 30 }, log: [] },
  diary: sampleDiary(),
};

const newKid = (child: Child, wishes = SAMPLE_WISHES): KidData => ({
  id: uid(),
  child,
  items: [],
  done: {},
  wishes,
  coupons: [],
  investments: [],
  duty: {},
  paydays: [],
});

const DEFAULTS: Persisted = {
  kids: [SAMPLE_KID],
  activeId: SAMPLE_KID.id,
  settings: {
    goals: { weekGoal: 5, monthGoal: 4 },
    allowance: 10000,
    pay: { perStar: 500, perMedal: 2000, monthBonus: 10000, savePct: 40, investPct: 20 },
  },
  caregivers: [],
  isSample: true,
  onboarded: false,
  parents: {},
};

/** 가족과 함께 보는 부분만 꺼내요 */
/** 교환일기는 최근 400일만 서버에 올려요 (오래된 일기는 이 휴대폰에 그대로 남아요) */
const recentDiary = (d?: Record<string, DayNote>) => {
  if (!d) return {};
  const cut = toDateKey(new Date(Date.now() - 400 * 86400000));
  return Object.fromEntries(Object.entries(d).filter(([k]) => k >= cut));
};
const sharedOf = (s: Persisted): SharedDoc => ({
  kids: s.kids.map((k) => ({ id: k.id, child: k.child, items: k.items, duty: k.duty, done: k.done, diary: recentDiary(k.diary) })),
  caregivers: s.caregivers,
});
/** 가족 문서를 이 휴대폰 정보에 반영해요 (이 휴대폰에만 있는 값은 그대로) */
const applyShared = (s: Persisted, doc: SharedDoc): Persisted => {
  if (!doc.kids.length) return { ...s, caregivers: doc.caregivers.length ? doc.caregivers : s.caregivers };
  const kids = doc.kids.map((d) => {
    const mine = s.kids.find((k) => k.id === d.id);
    // 교환일기는 이 휴대폰 것 위에 가족 문서 것을 얹어요 (오래된 일기·예전 앱이 올린 문서에도 안 지워지게)
    return { ...(mine ?? newKid(d.child)), id: d.id, child: d.child, items: d.items, duty: d.duty, done: d.done, diary: { ...mine?.diary, ...d.diary } };
  });
  return {
    ...s,
    kids,
    activeId: kids.some((k) => k.id === s.activeId) ? s.activeId : kids[0].id,
    caregivers: doc.caregivers,
    isSample: false,
    onboarded: true,
  };
};

export type SyncStatus = { state: 'off' | 'syncing' | 'ok' | 'error'; at?: number; message?: string };

/** 예전(아이 한 명) 저장 형식을 새 형식으로 옮깁니다 */
type Legacy = Partial<Omit<KidData, 'id'>> & { family?: FamilyTypes; settings?: Settings; caregivers?: Caregiver[]; isSample?: boolean; onboarded?: boolean };
function migrate(saved: Partial<Persisted> & Legacy): Persisted {
  const settings = { ...DEFAULTS.settings, ...saved.settings, pay: { ...DEFAULTS.settings.pay, ...saved.settings?.pay } };
  if (saved.kids?.length) {
    const activeId = saved.kids.some((k) => k.id === saved.activeId) ? saved.activeId! : saved.kids[0].id;
    return { ...DEFAULTS, ...saved, kids: saved.kids, activeId, settings, parents: saved.parents ?? {} } as Persisted;
  }
  const kid: KidData = {
    ...SAMPLE_KID,
    id: saved.isSample === false ? uid() : SAMPLE_KID.id,
    ...(saved.child ? { child: saved.child } : {}),
    ...(saved.items ? { items: saved.items } : {}),
    ...(saved.done ? { done: saved.done } : {}),
    ...(saved.wishes ? { wishes: saved.wishes } : {}),
    coupons: saved.coupons ?? [],
    investments: saved.investments ?? [],
    duty: saved.duty ?? {},
    paydays: saved.paydays ?? [],
    type: saved.family?.child,
  };
  return {
    kids: [kid],
    activeId: kid.id,
    settings,
    caregivers: saved.caregivers ?? DEFAULTS.caregivers,
    isSample: saved.isSample ?? true,
    onboarded: saved.onboarded ?? saved.isSample === false,
    parents: { mom: saved.family?.mom, dad: saved.family?.dad },
  };
}

const Ctx = createContext<Store | null>(null);

export function KidsProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [state, setState] = useState<Persisted>(DEFAULTS);
  const lastAlarms = useRef<string>('');

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (raw) setState(migrate(JSON.parse(raw)));
      })
      .catch(() => {})
      .finally(() => setReady(true));
    // 없앤 '또래와 비교'에 예전에 보탠 숫자가 있으면 서버에서 지워요 (한 번만)
    cleanupCompare().catch(() => {});
  }, []);

  useEffect(() => {
    if (!ready) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)).catch(() => {});
    // 일정이나 아이 이름이 바뀌었을 때만 알람을 다시 맞춥니다 (모든 아이 것을 함께).
    const groups = state.kids.map((k) => ({ items: k.items, name: k.child.name }));
    const sig = JSON.stringify(groups);
    if (sig !== lastAlarms.current) {
      lastAlarms.current = sig;
      syncAlarms(groups).catch(() => {});
    }
  }, [state, ready]);

  /* 앱을 다시 열면 알람을 새로 맞춰요: 울리던 다시 울림은 멈추고, 앞으로 7일 치 다시 울림을 채워요 */
  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => st === 'active' && !isQuiet() && syncAlarms().catch(() => {}));
    return () => sub.remove();
  }, []);

  /* ── 가족 공유: 바뀌면 올리고, 주기적으로 받아요 ── */
  const [sync, setSync] = useState<SyncStatus>({ state: 'off' });
  const stateRef = useRef(state);
  stateRef.current = state;
  const busy = useRef(false);

  /** 서버와 한 번 맞추기: 받아서 합치고, 내 바뀐 것이 있으면 올려요 */
  const syncOnce = useCallback(async () => {
    const link = stateRef.current.link;
    if (!link || busy.current || isQuiet()) return;
    busy.current = true;
    let finish: () => void = () => {};
    track(new Promise<void>((r) => (finish = r)));
    setSync((x) => ({ ...x, state: 'syncing' }));
    try {
      for (let attempt = 0; attempt < 3; attempt++) {
        const cur = stateRef.current;
        const l = cur.link!;
        const local = sharedOf(cur);
        const pending = !l.base || !sameDoc(local, l.base);
        const view = await pullFamily(l);
        const remote = view.doc ?? { kids: [], caregivers: [] };
        const merged = view.version === l.version ? local : pending ? mergeDocs(l.base, local, remote) : remote;
        if (!sameDoc(merged, remote) && (merged.kids.length || !remote.kids.length)) {
          try {
            const saved = await pushFamily(l, merged, view.version);
            setState((s) => ({ ...applyShared(s, merged), link: { ...l, version: saved.version, code: saved.code, members: saved.members, base: merged } }));
            break;
          } catch (e) {
            if (e instanceof FamilyError && e.status === 409) continue; // 그사이 누가 고쳤어요 → 다시 합치기
            throw e;
          }
        }
        setState((s) => ({ ...applyShared(s, remote), link: { ...l, version: view.version, code: view.code, members: view.members, base: remote } }));
        break;
      }
      setSync({ state: 'ok', at: Date.now() });
    } catch (e) {
      if (e instanceof FamilyError && e.code === 'not_member') setState((s) => ({ ...s, link: undefined, deviceRole: undefined }));
      setSync({ state: 'error', at: Date.now(), message: familyErrorText(e) });
    } finally {
      busy.current = false;
      finish();
    }
  }, []);

  // 내 쪽에서 바뀌면 1.5초 뒤 올려요
  const sharedSig = ready && state.link ? JSON.stringify(sharedOf(state)) : '';
  useEffect(() => {
    if (!sharedSig || !state.link?.base || sharedSig === JSON.stringify(state.link.base)) return;
    const t = setTimeout(syncOnce, 1500);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sharedSig]);

  // 20초마다, 그리고 앱으로 돌아올 때 받아요
  const linked = ready && !!state.link;
  useEffect(() => {
    if (!linked) return;
    syncOnce();
    const t = setInterval(syncOnce, 20000);
    const sub = AppState.addEventListener('change', (st) => st === 'active' && syncOnce());
    return () => {
      clearInterval(t);
      sub.remove();
    };
  }, [linked, syncOnce]);

  const createFamily = useCallback(async (me: { name: string; emoji?: string; role?: DeviceRole }) => {
    try {
      const link = await apiCreate(me, sharedOf(stateRef.current));
      setState((s) => ({ ...s, link, deviceRole: me.role, writer: me.role === 'kid' ? s.writer : me.name, isSample: false, onboarded: true }));
      setSync({ state: 'ok', at: Date.now() });
      return null;
    } catch (e) {
      return familyErrorText(e);
    }
  }, []);
  const joinFamily = useCallback(async (code: string, me: { name: string; emoji?: string; role?: DeviceRole }) => {
    try {
      const link = await apiJoin(code, me);
      setState((s) => ({ ...applyShared(s, link.base ?? { kids: [], caregivers: [] }), link, deviceRole: me.role, writer: me.role === 'kid' ? s.writer : me.name, isSample: false, onboarded: true }));
      setSync({ state: 'ok', at: Date.now() });
      return null;
    } catch (e) {
      return familyErrorText(e);
    }
  }, []);
  const leaveFamily = useCallback(async () => {
    const link = stateRef.current.link;
    if (link) await apiLeave(link).catch(() => {});
    setState((s) => ({ ...s, link: undefined, deviceRole: undefined }));
    setSync({ state: 'off' });
  }, []);
  const setWriter = useCallback((writer: string) => setState((s) => ({ ...s, writer: writer.trim().slice(0, 20) || undefined })), []);
  const removeDevice = useCallback(async (memberId: string) => {
    const link = stateRef.current.link;
    if (!link) return null;
    try {
      const v = await apiRemoveMember(link, memberId);
      setState((s) => (s.link ? { ...s, link: { ...s.link, members: v.members } } : s));
      return null;
    } catch (e) {
      return familyErrorText(e);
    }
  }, []);
  const signUp = useCallback(async (email: string, password: string, me: { name: string; emoji?: string }) => {
    try {
      let link = stateRef.current.link;
      if (!link) {
        // 계정은 가족 공간에 묶여요. 아직 없으면 혼자인 가족 공간을 먼저 만들어요
        link = await apiCreate(me, sharedOf(stateRef.current));
        const made = link;
        setState((s) => ({ ...s, link: made, isSample: false, onboarded: true }));
      }
      const r = await signupAccount(link, email.trim(), password);
      setState((s) => ({ ...s, account: { email: r.email }, lastEmail: r.email }));
      setSync({ state: 'ok', at: Date.now() });
      return null;
    } catch (e) {
      return familyErrorText(e);
    }
  }, []);
  const sendResetCode = useCallback(async (email: string) => {
    try {
      await requestPasswordReset(email.trim());
      return null;
    } catch (e) {
      return e instanceof FamilyError && e.code === 'offline' ? '인터넷에 연결되지 않았어요. 연결을 확인하고 다시 해 주세요.' : familyErrorText(e);
    }
  }, []);
  const resetWithCode = useCallback(async (email: string, code: string, newPassword: string) => {
    try {
      const link = await apiResetPassword(email.trim(), code.replace(/\D/g, ''), newPassword);
      const em = email.trim().toLowerCase();
      setState((s) => ({ ...applyShared(s, link.base ?? { kids: [], caregivers: [] }), link, account: { email: em }, lastEmail: em, isSample: false, onboarded: true }));
      setSync({ state: 'ok', at: Date.now() });
      return null;
    } catch (e) {
      return e instanceof FamilyError && e.code === 'offline' ? '인터넷에 연결되지 않았어요. 연결을 확인하고 다시 해 주세요.' : familyErrorText(e);
    }
  }, []);
  const logIn = useCallback(async (email: string, password: string) => {
    try {
      const link = await loginAccount(email.trim(), password);
      setState((s) => ({ ...applyShared(s, link.base ?? { kids: [], caregivers: [] }), link, account: { email: email.trim().toLowerCase() }, lastEmail: email.trim().toLowerCase(), isSample: false, onboarded: true }));
      setSync({ state: 'ok', at: Date.now() });
      return null;
    } catch (e) {
      return familyErrorText(e);
    }
  }, []);
  /** 이 휴대폰에서만 로그아웃 (가족 공간·일정은 서버에 그대로 남아요) */
  const logOut = useCallback(() => {
    setState((s) => ({ ...s, account: undefined, link: undefined }));
    setSync({ state: 'off' });
  }, []);
  const removeAccount = useCallback(async (password: string) => {
    const acct = stateRef.current.account;
    if (!acct) return null;
    try {
      await deleteAccount(acct.email, password);
      setState((s) => ({ ...s, account: undefined }));
      // 가족 공유를 쓰지 않으면 계정의 일정도 서버에서 함께 지워요 (마지막 사람이 나가면 가족 공간이 지워져요)
      if (!FEATURES.familyShare) await leaveFamily();
      return null;
    } catch (e) {
      return familyErrorText(e);
    }
  }, [leaveFamily]);
  const resetInviteCode = useCallback(async () => {
    const link = stateRef.current.link;
    if (!link) return null;
    try {
      const v = await newInviteCode(link);
      setState((s) => (s.link ? { ...s, link: { ...s.link, code: v.code } } : s));
      return null;
    } catch (e) {
      return familyErrorText(e);
    }
  }, []);

  /** 지금 고른 아이 정보만 바꿉니다. leave면 샘플에서 우리 아이 것으로 넘어갑니다 */
  const updateKid = useCallback((fn: (k: KidData) => KidData, leave = false) => {
    setState((s) => {
      const leaving = leave && s.isSample;
      return {
        ...s,
        isSample: leaving ? false : s.isSample,
        kids: s.kids.map((k) => {
          if (k.id !== s.activeId) return k;
          const base = leaving ? { ...k, done: {}, coupons: [], investments: [], paydays: [], bank: EMPTY_BANK } : k;
          return fn(base);
        }),
      };
    });
  }, []);

  const saveItem = useCallback(
    (item: Item) =>
      updateKid((k) => {
        const exists = k.items.some((i) => i.id === item.id);
        return { ...k, items: exists ? k.items.map((i) => (i.id === item.id ? item : i)) : [...k.items, { ...item, id: item.id || uid() }] };
      }, true),
    [updateKid],
  );

  const removeItem = useCallback(
    (id: string) => {
      let removed: Item | undefined;
      updateKid((k) => {
        removed = k.items.find((i) => i.id === id);
        return { ...k, items: k.items.filter((i) => i.id !== id) };
      });
      return removed;
    },
    [updateKid],
  );

  const restoreItem = useCallback((item: Item) => updateKid((k) => ({ ...k, items: [...k.items, item] })), [updateKid]);
  const reorderItems = useCallback(
    (ids: string[]) =>
      updateKid((k) => ({ ...k, items: k.items.map((i) => (ids.includes(i.id) ? { ...i, order: ids.indexOf(i.id) } : i)) })),
    [updateKid],
  );

  const toggleDone = useCallback(
    (dateKey: string, itemId: string) =>
      updateKid((k) => {
        const d = k.done[dateKey] ?? [];
        return { ...k, done: { ...k.done, [dateKey]: d.includes(itemId) ? d.filter((x) => x !== itemId) : [...d, itemId] } };
      }),
    [updateKid],
  );

  const setBank = useCallback((fn: (b: Bank) => Bank) => updateKid((k) => ({ ...k, bank: fn({ ...EMPTY_BANK, ...k.bank }) })), [updateKid]);
  const setGoal = useCallback((goal: EduGoal) => updateKid((k) => ({ ...k, child: { ...k.child, goal } })), [updateKid]);
  const setChild = useCallback((child: Child) => updateKid((k) => ({ ...k, child }), true), [updateKid]);
  const setPen = useCallback((pen: string) => updateKid((k) => ({ ...k, child: { ...k.child, pen } })), [updateKid]);
  const setSleep = useCallback((p: { bedtime?: string; wakeTime?: string }) => updateKid((k) => ({ ...k, child: { ...k.child, ...p } })), [updateKid]);
  const setDayNote = useCallback(
    (dateKey: string, patch: DayNote) =>
      updateKid((k) => {
        const prev = k.diary?.[dateKey] ?? {};
        // 마음 메시지는 사람마다 따로 (다른 사람이 적은 것은 그대로)
        const msgs = patch.msgs ? { ...prev.msgs, ...patch.msgs } : prev.msgs;
        return { ...k, diary: { ...k.diary, [dateKey]: { ...prev, ...patch, ...(msgs ? { msgs } : {}) } } };
      }),
    [updateKid],
  );
  const saveMonthCheck = useCallback(
    (month: string, c: MonthCheck) =>
      setState((s) => {
        const kid = s.kids.find((k) => k.id === s.activeId);
        if (s.isSample || !kid || JSON.stringify(kid.checks?.[month]) === JSON.stringify(c)) return s;
        return { ...s, kids: s.kids.map((k) => (k === kid ? { ...k, checks: { ...k.checks, [month]: c } } : k)) };
      }),
    [],
  );
  const setWishes = useCallback((wishes: KidData['wishes']) => updateKid((k) => ({ ...k, wishes })), [updateKid]);
  const claimCoupon = useCallback(
    (c: Omit<Coupon, 'id' | 'earnedAt'>) =>
      updateKid((k) =>
        k.coupons.some((x) => x.kind === c.kind && x.period === c.period) ? k : { ...k, coupons: [...k.coupons, { ...c, id: uid(), earnedAt: new Date().toISOString() }] },
      ),
    [updateKid],
  );
  const markCouponUsed = useCallback(
    (id: string) => updateKid((k) => ({ ...k, coupons: k.coupons.map((c) => (c.id === id ? { ...c, usedAt: new Date().toISOString() } : c)) })),
    [updateKid],
  );
  const addInvestment = useCallback((inv: Omit<Investment, 'id'>) => updateKid((k) => ({ ...k, investments: [...k.investments, { ...inv, id: uid() }] })), [updateKid]);
  const setSettings = useCallback((settings: Settings) => setState((s) => ({ ...s, settings })), []);
  const setCaregivers = useCallback((caregivers: Caregiver[]) => setState((s) => ({ ...s, caregivers })), []);
  const setDuty = useCallback(
    (key: string, who?: string) =>
      updateKid((k) => {
        const duty = { ...k.duty };
        if (who) duty[key] = who;
        else delete duty[key];
        return { ...k, duty };
      }),
    [updateKid],
  );
  const receivePay = useCallback(
    (p: Omit<Payday, 'paidAt'>) =>
      updateKid((k) => (k.paydays.some((x) => x.month === p.month) ? k : { ...k, paydays: [...k.paydays, { ...p, paidAt: new Date().toISOString() }] })),
    [updateKid],
  );
  const markPaydayInvested = useCallback(
    (month: string) => updateKid((k) => ({ ...k, paydays: k.paydays.map((x) => (x.month === month ? { ...x, invested: true } : x)) })),
    [updateKid],
  );

  const startOwn = useCallback(({ child, keepSample }: { child: Child; keepSample: boolean }) => {
    setState((s) => {
      const kid: KidData = {
        ...newKid(child),
        items: keepSample ? SAMPLE_ITEMS : [],
        duty: {},
        type: s.kids.find((k) => k.id === s.activeId)?.type,
      };
      return { ...s, kids: [kid], activeId: kid.id, caregivers: [], isSample: false, onboarded: true };
    });
  }, []);
  const setFamily = useCallback(
    (f: Partial<FamilyTypes>) =>
      setState((s) => ({
        ...s,
        parents: { mom: 'mom' in f ? f.mom : s.parents.mom, dad: 'dad' in f ? f.dad : s.parents.dad },
        kids: 'child' in f ? s.kids.map((k) => (k.id === s.activeId ? { ...k, type: f.child } : k)) : s.kids,
      })),
    [],
  );
  const browseSample = useCallback(() => setState((s) => ({ ...s, onboarded: true })), []);

  const switchKid = useCallback((id: string) => setState((s) => (s.kids.some((k) => k.id === id) ? { ...s, activeId: id } : s)), []);
  /** 아이 추가. 샘플을 보던 중이면 샘플 아이를 비우고 새 아이부터 시작합니다 */
  const addKid = useCallback((child: Child) => {
    setState((s) => {
      const kid = newKid(child);
      const kids = s.isSample ? [kid] : [...s.kids, kid];
      return { ...s, kids, activeId: kid.id, isSample: false, onboarded: true };
    });
  }, []);
  const removeKid = useCallback((id: string) => {
    setState((s) => {
      if (s.kids.length <= 1) return s;
      const kids = s.kids.filter((k) => k.id !== id);
      return { ...s, kids, activeId: s.activeId === id ? kids[0].id : s.activeId };
    });
  }, []);

  const active = state.kids.find((k) => k.id === state.activeId) ?? state.kids[0];
  // '앞으로 지우기'로 끝난 일정은 화면 목록에서 빼요 (저장된 지난 기록은 그대로)
  const today = toDateKey(new Date());
  const value = useMemo<Store>(
    () => ({
      child: active.child,
      items: active.items.filter((i) => !isEnded(i, today)),
      allItems: active.items,
      done: active.done,
      wishes: active.wishes,
      coupons: active.coupons,
      investments: active.investments,
      duty: active.duty,
      paydays: active.paydays,
      bank: { ...EMPTY_BANK, ...active.bank },
      setBank,
      setGoal,
      checks: active.checks ?? {},
      saveMonthCheck,
      diary: active.diary ?? {},
      setDayNote,
      setSleep,
      link: state.link,
      sync,
      familyReady: familyReady(),
      createFamily,
      joinFamily,
      leaveFamily,
      deviceRole: state.deviceRole,
      writer: state.writer,
      setWriter,
      removeDevice,
      account: state.account,
      signUp,
      logIn,
      lastEmail: state.lastEmail,
      sendResetCode,
      resetWithCode,
      logOut,
      removeAccount,
      resetInviteCode,
      syncNow: syncOnce,
      kids: state.kids,
      activeId: active.id,
      settings: state.settings,
      caregivers: state.caregivers,
      isSample: state.isSample,
      onboarded: state.onboarded,
      family: { child: active.type, mom: state.parents.mom, dad: state.parents.dad },
      ready,
      saveItem,
      removeItem,
      restoreItem,
      reorderItems,
      toggleDone,
      setChild,
      setPen,
      setWishes,
      claimCoupon,
      markCouponUsed,
      addInvestment,
      setSettings,
      setCaregivers,
      setDuty,
      receivePay,
      markPaydayInvested,
      startOwn,
      browseSample,
      setFamily,
      switchKid,
      addKid,
      removeKid,
    }),
    [state, active, today, ready, saveItem, removeItem, restoreItem, reorderItems, toggleDone, setChild, setPen, setWishes, claimCoupon, markCouponUsed, addInvestment, setSettings, setCaregivers, setDuty, receivePay, markPaydayInvested, startOwn, browseSample, setFamily, switchKid, addKid, removeKid, setBank, setGoal, saveMonthCheck, setDayNote, setSleep, sync, syncOnce, createFamily, joinFamily, leaveFamily, removeDevice, setWriter, resetInviteCode, signUp, logIn, sendResetCode, resetWithCode, logOut, removeAccount],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useKids(): Store {
  const v = useContext(Ctx);
  if (!v) throw new Error('useKids는 KidsProvider 안에서 사용해야 합니다.');
  return v;
}

export { uid };
