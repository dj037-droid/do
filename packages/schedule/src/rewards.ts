import { addDays, fromDateKey, occursOn, toDateKey } from './time';
import type { Item, PayRule } from './types';

/**
 * 칭찬 스티커 규칙
 * - 하루 ⭐: 그날 일정(수업·학습)을 모두 체크
 * - 주간 🏅: 한 주(월~일)에 ⭐가 weekGoal개 이상 → 작은 소원 쿠폰
 * - 월간 🏆: 그 달에 🏅가 monthGoal개 이상 → 큰 소원 + 월급 보너스
 */
export interface Goals {
  weekGoal: number;
  monthGoal: number;
}

export type DoneMap = Record<string, string[]>; // dateKey → 체크한 일정 id

export function itemsToCheck(items: Item[], dateKey: string): Item[] {
  // 학교 행사(빨간 점)는 체크할 할 일이 아니라 알림용이라 빼요
  return items.filter((i) => occursOn(i, dateKey) && !i.special);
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

/** 월급을 받아 나눌 때마다 경제 습관 나무가 자랍니다 */
export function treeStage(count: number): { emoji: string; name: string; next: number | null } {
  if (count >= 12) return { emoji: '🍎', name: '열매 맺은 나무', next: null };
  if (count >= 6) return { emoji: '🌳', name: '튼튼한 나무', next: 12 };
  if (count >= 3) return { emoji: '🌿', name: '쑥쑥 새싹', next: 6 };
  if (count >= 1) return { emoji: '🌱', name: '작은 새싹', next: 3 };
  return { emoji: '🫘', name: '씨앗', next: 1 };
}

/** 그 달의 날짜들 */
export function daysOfMonth(mk: string): string[] {
  const [y, m] = mk.split('-').map(Number);
  const n = new Date(y, m, 0).getDate();
  return Array.from({ length: n }, (_, i) => `${mk}-${String(i + 1).padStart(2, '0')}`);
}

export interface PayLine {
  /** 그림 (⭐ 🏅 🏆) */
  emoji: string;
  /** 아이가 읽는 이름: 별 / 메달 / 트로피 */
  label: string;
  count: number;
  unit: number;
  amount: number;
}

export interface Payslip {
  month: string;
  stars: number;
  medals: number;
  trophy: boolean;
  lines: PayLine[];
  total: number;
  /** 🐷 모으기 */
  save: number;
  /** 🍭 쓰기 */
  spend: number;
  /** 🌱 투자해 보기 */
  invest: number;
}

/** 칭찬 월급 명세서: 별·메달·트로피를 돈으로 바꾸고, 모으기·쓰기·투자해 보기로 나눕니다. */
export function payslip(items: Item[], done: DoneMap, mk: string, goals: Goals, pay: PayRule): Payslip {
  const stars = daysOfMonth(mk).filter((k) => dayComplete(items, done, k)).length;
  const medals = monthBadges(items, done, mk, goals);
  const trophy = medals >= goals.monthGoal;
  const lines: PayLine[] = [
    { emoji: '⭐', label: '별', count: stars, unit: pay.perStar, amount: stars * pay.perStar },
    { emoji: '🏅', label: '메달', count: medals, unit: pay.perMedal, amount: medals * pay.perMedal },
    { emoji: '🏆', label: '트로피', count: trophy ? 1 : 0, unit: pay.monthBonus, amount: trophy ? pay.monthBonus : 0 },
  ];
  const total = lines.reduce((s, l) => s + l.amount, 0);
  const r100 = (n: number) => Math.round(n / 100) * 100;
  const save = r100((total * (pay.savePct ?? 40)) / 100);
  const invest = Math.min(total - save, r100((total * pay.investPct) / 100));
  return { month: mk, stars, medals, trophy, lines, total, save, invest, spend: total - save - invest };
}

/** 'YYYY-MM' 의 지난달 */
export function prevMonth(mk: string): string {
  const [y, m] = mk.split('-').map(Number);
  return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, '0')}`;
}
