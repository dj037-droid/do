import { addDays, entriesOn, fromDateKey, toDateKey } from './time';
import type { Item } from './types';

/**
 * 나와의 기록 (다른 친구와 비교하지 않아요): 연속으로 다 한 날, 이번 주 체크 수와 지난주 비교.
 * 일정이 없는 날은 건너뛰어요(연속이 끊기지 않아요). 오늘을 아직 다 못 했으면 어제부터 세요.
 */
export function myRecord(items: Item[], done: Record<string, string[]>, todayKey: string) {
  const dayInfo = (key: string) => {
    const list = entriesOn(items, key).filter((e) => e.role === 'main');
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
  return { streak, thisWeek, lastWeek };
}
