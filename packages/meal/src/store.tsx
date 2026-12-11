import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { buildWeekPlan, candidates, toDateKey } from './logic';
import { bestForSlot } from './nutrition';
import { DEFAULT_REMINDER, syncReminders, type ReminderSetting } from './reminders';
import type { DayPlan, MealTime, Member } from './types';

const STORAGE_KEY = 'woorizip.meal.v1';

export const SAMPLE_FAMILY: Member[] = [
  { id: 'm1', name: '엄마', allergies: [] },
  { id: 'm2', name: '아빠', allergies: [] },
  { id: 'm3', name: '첫째', ageMonths: 14 * 12, allergies: [] },
  { id: 'm4', name: '둘째', ageMonths: 8, allergies: [] },
];

interface Persisted {
  members: Member[];
  plan: DayPlan[];
  checked: string[];
  favorites: string[];
  isSample: boolean;
  /** 덜어내기 첫 안내를 닫았는지 */
  seenSplitIntro?: boolean;
  /** 식단 짜는 방식 버전. 바뀌면 새 방식(영양 균형)으로 다시 짭니다. */
  planVersion?: number;
  /** 저녁 메뉴 알림 */
  reminder?: ReminderSetting;
}

const PLAN_VERSION = 3;

interface MealStore extends Persisted {
  ready: boolean;
  /** 레시피 상세 화면 경로 (앱마다 다를 수 있음) */
  recipeHref: (id: string) => string;
  setMembers: (members: Member[]) => void;
  regeneratePlan: () => void;
  /** 되돌리기: 이전 식단과 장보기 체크 상태를 그대로 복원 */
  restorePlan: (plan: DayPlan[], checked: string[]) => void;
  dismissSplitIntro: () => void;
  swapMeal: (date: string, meal: MealTime) => void;
  setMeal: (date: string, meal: MealTime, recipeId: string) => void;
  toggleChecked: (key: string) => void;
  clearChecked: () => void;
  toggleFavorite: (id: string) => void;
  reminder: ReminderSetting;
  setReminder: (r: ReminderSetting) => void;
}

const Ctx = createContext<MealStore | null>(null);
const defaultRecipeHref = (id: string) => `/recipe/${id}`;

export function MealProvider({
  children,
  recipeHref = defaultRecipeHref,
}: {
  children: React.ReactNode;
  recipeHref?: (id: string) => string;
}) {
  const [ready, setReady] = useState(false);
  const [state, setState] = useState<Persisted>(() => ({
    members: SAMPLE_FAMILY,
    plan: buildWeekPlan(SAMPLE_FAMILY, new Date()),
    checked: [],
    favorites: [],
    isSample: true,
    planVersion: PLAN_VERSION,
  }));

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (!raw) return;
        const saved = JSON.parse(raw) as Persisted;
        // 지난 날짜가 섞인 식단이면 오늘부터 다시 만듭니다.
        const today = toDateKey(new Date());
        const stale = !saved.plan?.length || saved.plan[0].date < today || saved.planVersion !== PLAN_VERSION;
        setState({
          ...saved,
          planVersion: PLAN_VERSION,
          plan: stale ? buildWeekPlan(saved.members, new Date()) : saved.plan,
          checked: stale ? [] : saved.checked,
        });
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    if (ready) AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)).catch(() => {});
  }, [state, ready]);

  // 식단이나 알림 설정이 바뀌면 저녁 메뉴 알림을 다시 예약합니다.
  const reminder = state.reminder ?? DEFAULT_REMINDER;
  useEffect(() => {
    if (ready) syncReminders(state.plan, reminder, recipeHref);
  }, [ready, state.plan, reminder.on, reminder.hour, recipeHref]);

  const setReminder = useCallback((r: ReminderSetting) => setState((s) => ({ ...s, reminder: r })), []);

  const setMembers = useCallback((members: Member[]) => {
    setState((s) => ({ ...s, members, isSample: false, plan: buildWeekPlan(members, new Date()), checked: [] }));
  }, []);

  const regeneratePlan = useCallback(() => {
    setState((s) => ({ ...s, plan: buildWeekPlan(s.members, new Date(), String(Date.now())), checked: [] }));
  }, []);

  const restorePlan = useCallback((plan: DayPlan[], checked: string[]) => {
    setState((s) => ({ ...s, plan, checked }));
  }, []);

  const dismissSplitIntro = useCallback(() => setState((s) => ({ ...s, seenSplitIntro: true })), []);

  const swapMeal = useCallback((date: string, meal: MealTime) => {
    setState((s) => {
      const day = s.plan.find((d) => d.date === date);
      if (!day) return s;
      // 나머지 식단과 영양 균형이 맞는 메뉴로 바꿉니다.
      const next = bestForSlot(s.plan, date, meal, candidates(s.members, meal), `${date}${meal}${Date.now()}`);
      if (!next) return s;
      return {
        ...s,
        plan: s.plan.map((d) => (d.date === date ? { ...d, [meal]: next.id } : d)),
      };
    });
  }, []);

  const setMeal = useCallback((date: string, meal: MealTime, recipeId: string) => {
    setState((s) => ({ ...s, plan: s.plan.map((d) => (d.date === date ? { ...d, [meal]: recipeId } : d)) }));
  }, []);

  const toggleChecked = useCallback((key: string) => {
    setState((s) => ({
      ...s,
      checked: s.checked.includes(key) ? s.checked.filter((k) => k !== key) : [...s.checked, key],
    }));
  }, []);

  const clearChecked = useCallback(() => setState((s) => ({ ...s, checked: [] })), []);

  const toggleFavorite = useCallback((id: string) => {
    setState((s) => ({
      ...s,
      favorites: s.favorites.includes(id) ? s.favorites.filter((f) => f !== id) : [...s.favorites, id],
    }));
  }, []);

  const value = useMemo<MealStore>(
    () => ({
      ...state,
      ready,
      recipeHref,
      setMembers,
      regeneratePlan,
      restorePlan,
      dismissSplitIntro,
      swapMeal,
      setMeal,
      toggleChecked,
      clearChecked,
      toggleFavorite,
      reminder,
      setReminder,
    }),
    [state, ready, recipeHref, setMembers, regeneratePlan, restorePlan, dismissSplitIntro, swapMeal, setMeal, toggleChecked, clearChecked, toggleFavorite, setReminder],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useMeal(): MealStore {
  const v = useContext(Ctx);
  if (!v) throw new Error('useMeal은 MealProvider 안에서 사용해야 합니다.');
  return v;
}
