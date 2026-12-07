import { addDays, fromDateKey, occursOn, toDateKey } from './time';
import type { Item } from './types';

/**
 * 칭찬 스티커 규칙
 * - 하루 ⭐: 그날 일정(수업·학습)을 모두 체크
 * - 주간 🏅: 한 주(월~일)에 ⭐가 weekGoal개 이상 → 작은 소원 쿠폰
 * - 월간 🏆: 그 달에 🏅가 monthGoal개 이상 → 큰 소원 + 투자의 날
 */
export interface Goals {
  weekGoal: number;
  monthGoal: number;
}

export type DoneMap = Record<string, string[]>; // dateKey → 체크한 일정 id

export function itemsToCheck(items: Item[], dateKey: string): Item[] {
  return items.filter((i) => occursOn(i, dateKey));
}

export function dayComplete(items: Item[], done: DoneMap, dateKey: string): boolean {
  const list = itemsToCheck(items, dateKey);
  if (!list.length) return false;
  const d = done[dateKey] ?? [];
  return list.every((i) => d.includes(i.id));
}

/** 그 주 월요일 dateKey */
export function weekKey(dateKey: string): string {
  const d = fromDateKey(dateKey);
  return toDateKey(addDays(d, -((d.getDay() + 6) % 7)));
}
export const monthKey = (dateKey: string) => dateKey.slice(0, 7);

export function weekDays(wk: string): string[] {
  const mon = fromDateKey(wk);
  return Array.from({ length: 7 }, (_, i) => toDateKey(addDays(mon, i)));
}

export function weekStars(items: Item[], done: DoneMap, wk: string): number {
  return weekDays(wk).filter((k) => dayComplete(items, done, k)).length;
}

export function weekEarned(items: Item[], done: DoneMap, wk: string, goals: Goals): boolean {
  return weekStars(items, done, wk) >= goals.weekGoal;
}

/** 그 달에 월요일이 있는 주들 */
export function weeksOfMonth(mk: string): string[] {
  const [y, m] = mk.split('-').map(Number);
  const first = new Date(y, m - 1, 1);
  const out: string[] = [];
  let d = addDays(first, (8 - first.getDay()) % 7); // 첫 월요일
  while (d.getMonth() === m - 1) {
    out.push(toDateKey(d));
    d = addDays(d, 7);
  }
  return out;
}

export function monthBadges(items: Item[], done: DoneMap, mk: string, goals: Goals): number {
  return weeksOfMonth(mk).filter((wk) => weekEarned(items, done, wk, goals)).length;
}

export function monthEarned(items: Item[], done: DoneMap, mk: string, goals: Goals): boolean {
  return monthBadges(items, done, mk, goals) >= goals.monthGoal;
}

/** 투자 기록이 쌓이면 나무가 자랍니다 */
export function treeStage(count: number): { emoji: string; name: string; next: number | null } {
  if (count >= 12) return { emoji: '🍎', name: '열매 맺은 나무', next: null };
  if (count >= 6) return { emoji: '🌳', name: '튼튼한 나무', next: 12 };
  if (count >= 3) return { emoji: '🌿', name: '쑥쑥 새싹', next: 6 };
  if (count >= 1) return { emoji: '🌱', name: '작은 새싹', next: 3 };
  return { emoji: '🫘', name: '씨앗', next: 1 };
}
