import { addDays, entriesOn, fromDateKey, toDateKey } from './time';
import type { Item } from './types';

/**
 * 나와의 기록 (다른 친구와 비교하지 않아요): 연속으로 다 한 날, 이번 주 체크 수와 지난주 비교.
 * 일정이 없는 날은 건너뛰어요(연속이 끊기지 않아요). 오늘을 아직 다 못 했으면 어제부터 세요.
 */
export function myRecord(items: Item[], done: Record<string, string[]>, todayKey: string) {
  const dayInfo = (key: string) => {
    const list = entriesOn(items, key).filter((e) => e.role === 'main' && !e.item.special);
    const checked = done[key] ?? [];
    const n = list.filter((e) => checked.includes(e.item.id)).length;
    return { total: list.length, n };
  };
  const today = fromDateKey(todayKey);
  let streak = 0;
  for (let i = 0; i < 400; i++) {
    const { total, n } = dayInfo(toDateKey(addDays(today, -i)));
    if (!total) continue;
    if (n === total) streak++;
    else if (i === 0) continue; // 오늘은 아직 하는 중
    else break;
  }
  const wd = today.getDay(); // 이번 주는 일요일부터 오늘까지, 지난주는 같은 요일까지
  let thisWeek = 0;
  let lastWeek = 0;
  for (let i = 0; i <= wd; i++) {
    thisWeek += dayInfo(toDateKey(addDays(today, -i))).n;
    lastWeek += dayInfo(toDateKey(addDays(today, -i - 7))).n;
  }
  // 이번 주(일~토) 할 일 전체 개수: 반원 게이지 '이번 주 N%'
  let weekAll = 0;
  for (let i = 0; i < 7; i++) weekAll += dayInfo(toDateKey(addDays(today, i - wd))).total;
  // 이번 달 다 한 날 (1일부터 오늘까지): 하루 쉬어도 줄어들지 않아요
  let monthDays = 0;
  for (let i = 0; i < today.getDate(); i++) {
    const { total, n } = dayInfo(toDateKey(addDays(today, -i)));
    if (total && n === total) monthDays++;
  }
  // 배지용: 가장 길었던 연속, 다 한 날 수, 지금까지 체크 수 (최근 400일)
  let best = 0;
  let run = 0;
  let allDays = 0;
  let checks = 0;
  for (let i = 399; i >= 0; i--) {
    const { total, n } = dayInfo(toDateKey(addDays(today, -i)));
    checks += n;
    if (!total) continue;
    if (n === total) {
      allDays++;
      run++;
      best = Math.max(best, run);
    } else if (i > 0) run = 0;
  }
  return { streak, thisWeek, lastWeek, weekAll, monthDays, best, allDays, checks };
}

/** 배지: 하나씩 모아요 (얻은 것만 색, 아직은 흐리게 + 어떻게 얻는지) */
export const BADGES: { emoji: string; name: string; how: string; got: (r: ReturnType<typeof myRecord>) => boolean }[] = [
  { emoji: '🌱', name: '첫걸음', how: '하루 다 하기', got: (r) => r.allDays >= 1 },
  { emoji: '🔥', name: '3일 연속', how: '3일 연속 다 하기', got: (r) => r.best >= 3 },
  { emoji: '🏅', name: '일주일', how: '7일 연속 다 하기', got: (r) => r.best >= 7 },
  { emoji: '🚀', name: '2주 연속', how: '14일 연속 다 하기', got: (r) => r.best >= 14 },
  { emoji: '👑', name: '한 달', how: '30일 연속 다 하기', got: (r) => r.best >= 30 },
  { emoji: '⭐', name: '체크 50', how: '50개 체크하기', got: (r) => r.checks >= 50 },
  { emoji: '🌟', name: '체크 100', how: '100개 체크하기', got: (r) => r.checks >= 100 },
  { emoji: '💎', name: '체크 300', how: '300개 체크하기', got: (r) => r.checks >= 300 },
];
