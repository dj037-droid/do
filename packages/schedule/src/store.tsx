import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { syncAlarms } from './notify';
import { SAMPLE_CAREGIVERS, SAMPLE_CHILD, SAMPLE_DUTY, SAMPLE_ITEMS, SAMPLE_WISHES, sampleDone } from './sample';
import type { Caregiver, Child, DutyMap, Item, Payday, PayRule } from './types';
import type { DoneMap, Goals } from './rewards';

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
  speak: boolean;
  /** 학원 찾기에 쓰는 동네 (예: 마포구 망원동) */
  area?: string;
  /** 칭찬 월급 규칙 */
  pay: PayRule;
}

interface Persisted {
  child: Child;
  items: Item[];
  done: DoneMap;
  wishes: { small: string[]; big: string[] };
  coupons: Coupon[];
  investments: Investment[];
  settings: Settings;
  caregivers: Caregiver[];
  duty: DutyMap;
  paydays: Payday[];
  isSample: boolean;
  /** 처음 시작 화면을 마쳤는지 */
  onboarded: boolean;
  /** 재미로 보는 성향 4글자. 엄마·아빠는 모르는 칸을 '-'로 둡니다 */
  family: FamilyTypes;
}

export interface FamilyTypes {
  child?: string;
  mom?: string;
  dad?: string;
}

interface Store extends Persisted {
  ready: boolean;
  /** 이번에 앱을 켠 동안 부모님 확인을 통과했는지 (저장하지 않음) */
  parentOk: boolean;
  passParent: () => void;
  saveItem: (item: Item) => void;
  removeItem: (id: string) => Item | undefined;
  restoreItem: (item: Item) => void;
  toggleDone: (dateKey: string, itemId: string) => void;
  setChild: (c: Child) => void;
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
  startOwn: (p: { child: Child; keepSample: boolean; caregivers: Caregiver[] }) => void;
  /** 처음 시작: 샘플로 먼저 둘러봅니다 */
  browseSample: () => void;
  setFamily: (f: Partial<FamilyTypes>) => void;
}

const DEFAULTS: Persisted = {
  child: SAMPLE_CHILD,
  items: SAMPLE_ITEMS,
  done: sampleDone(SAMPLE_ITEMS),
  wishes: SAMPLE_WISHES,
  coupons: [],
  investments: [],
  settings: {
    goals: { weekGoal: 5, monthGoal: 4 },
    allowance: 10000,
    speak: true,
    pay: { perStar: 500, perMedal: 2000, monthBonus: 10000, savePct: 40, investPct: 20 },
  },
  caregivers: SAMPLE_CAREGIVERS,
  duty: SAMPLE_DUTY,
  paydays: [],
  isSample: true,
  onboarded: false,
  family: {},
};

const Ctx = createContext<Store | null>(null);

/** 샘플에서 우리 아이 것으로 바꾸는 순간, 샘플로 보여 주던 지난 기록은 지웁니다. */
function leaveSample(s: Persisted): Persisted {
  return s.isSample ? { ...s, isSample: false, done: {}, coupons: [], investments: [], paydays: [] } : s;
}
const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export function KidsProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [state, setState] = useState<Persisted>(DEFAULTS);
  const [parentOk, setParentOk] = useState(false);
  const passParent = useCallback(() => setParentOk(true), []);
  const lastItems = useRef<string>('');

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (!raw) return;
        const saved = JSON.parse(raw) as Partial<Persisted>;
        setState({ ...DEFAULTS, ...saved, onboarded: saved.onboarded ?? saved.isSample === false, settings: { ...DEFAULTS.settings, ...saved.settings, pay: { ...DEFAULTS.settings.pay, ...saved.settings?.pay } } });
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    if (!ready) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)).catch(() => {});
    // 일정이 바뀌었을 때만 알람을 다시 맞춥니다.
    const sig = JSON.stringify(state.items);
    if (sig !== lastItems.current) {
      lastItems.current = sig;
      syncAlarms(state.items, state.child.name).catch(() => {});
    }
  }, [state, ready]);

  const saveItem = useCallback((item: Item) => {
    setState((s) => {
      const exists = s.items.some((i) => i.id === item.id);
      return { ...leaveSample(s), items: exists ? s.items.map((i) => (i.id === item.id ? item : i)) : [...s.items, { ...item, id: item.id || uid() }] };
    });
  }, []);

  const removeItem = useCallback((id: string) => {
    let removed: Item | undefined;
    setState((s) => {
      removed = s.items.find((i) => i.id === id);
      return { ...s, items: s.items.filter((i) => i.id !== id) };
    });
    return removed;
  }, []);

  const restoreItem = useCallback((item: Item) => setState((s) => ({ ...s, items: [...s.items, item] })), []);

  const toggleDone = useCallback((dateKey: string, itemId: string) => {
    setState((s) => {
      const d = s.done[dateKey] ?? [];
      return { ...s, done: { ...s.done, [dateKey]: d.includes(itemId) ? d.filter((x) => x !== itemId) : [...d, itemId] } };
    });
  }, []);

  const setChild = useCallback((child: Child) => setState((s) => ({ ...leaveSample(s), child })), []);
  const setWishes = useCallback((wishes: Persisted['wishes']) => setState((s) => ({ ...s, wishes })), []);
  const claimCoupon = useCallback((c: Omit<Coupon, 'id' | 'earnedAt'>) => {
    setState((s) =>
      s.coupons.some((x) => x.kind === c.kind && x.period === c.period)
        ? s
        : { ...s, coupons: [...s.coupons, { ...c, id: uid(), earnedAt: new Date().toISOString() }] },
    );
  }, []);
  const markCouponUsed = useCallback((id: string) => {
    setState((s) => ({ ...s, coupons: s.coupons.map((c) => (c.id === id ? { ...c, usedAt: new Date().toISOString() } : c)) }));
  }, []);
  const addInvestment = useCallback((inv: Omit<Investment, 'id'>) => {
    setState((s) => ({ ...s, investments: [...s.investments, { ...inv, id: uid() }] }));
  }, []);
  const setSettings = useCallback((settings: Settings) => setState((s) => ({ ...s, settings })), []);
  const setCaregivers = useCallback((caregivers: Caregiver[]) => setState((s) => ({ ...s, caregivers })), []);
  const setDuty = useCallback((key: string, who?: string) => {
    setState((s) => {
      const duty = { ...s.duty };
      if (who) duty[key] = who;
      else delete duty[key];
      return { ...s, duty };
    });
  }, []);
  const receivePay = useCallback((p: Omit<Payday, 'paidAt'>) => {
    setState((s) => (s.paydays.some((x) => x.month === p.month) ? s : { ...s, paydays: [...s.paydays, { ...p, paidAt: new Date().toISOString() }] }));
  }, []);
  const markPaydayInvested = useCallback((month: string) => {
    setState((s) => ({ ...s, paydays: s.paydays.map((x) => (x.month === month ? { ...x, invested: true } : x)) }));
  }, []);

  const startOwn = useCallback(({ child, keepSample, caregivers }: { child: Child; keepSample: boolean; caregivers: Caregiver[] }) => {
    setState((s) => {
      const ids = new Set(caregivers.map((c) => c.id));
      const duty = keepSample ? Object.fromEntries(Object.entries(SAMPLE_DUTY).filter(([, who]) => ids.has(who))) : {};
      return { ...DEFAULTS, settings: s.settings, wishes: s.wishes, family: s.family, child, caregivers, duty, items: keepSample ? SAMPLE_ITEMS : [], done: {}, isSample: false, onboarded: true };
    });
  }, []);
  const setFamily = useCallback((f: Partial<FamilyTypes>) => setState((s) => ({ ...s, family: { ...s.family, ...f } })), []);
  const browseSample = useCallback(() => setState((s) => ({ ...s, onboarded: true })), []);

  const value = useMemo<Store>(
    () => ({
      ...state,
      ready,
      parentOk,
      passParent,
      saveItem,
      removeItem,
      restoreItem,
      toggleDone,
      setChild,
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
    }),
    [state, ready, parentOk, passParent, saveItem, removeItem, restoreItem, toggleDone, setChild, setWishes, claimCoupon, markCouponUsed, addInvestment, setSettings, setCaregivers, setDuty, receivePay, markPaydayInvested, startOwn, browseSample, setFamily],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useKids(): Store {
  const v = useContext(Ctx);
  if (!v) throw new Error('useKids는 KidsProvider 안에서 사용해야 합니다.');
  return v;
}

export { uid };
