/**
 * 미래의 나를 위한 기록 (다른 친구와 비교하지 않아요, 비교는 언제나 예전의 나와)
 * - 나의 성장 자: 달마다 다 한 학원·공부 시간
 * - 과목별 산: 과목(일정 이름)마다 지금까지 쌓은 시간과 다음 봉우리까지 남은 시간
 * 시간은 일정의 시작~끝으로 세고, 끝 시간이 없으면 30분으로 봐요. 유치원·기타 일정은 빼요.
 */
import { itemIcon } from './icon';
import { addDays, entriesOn, fromDateKey, toDateKey } from './time';
import type { Item } from './types';

const toMin = (t?: string) => {
  if (!t) return null;
  const [h, m] = t.split(':').map(Number);
  return Number.isFinite(h) ? h * 60 + (m || 0) : null;
};
const minutesOf = (item: Item) => {
  const s = toMin(item.start);
  const e = toMin(item.end);
  return s !== null && e !== null && e > s ? e - s : 30;
};
const counts = (item: Item) => item.kind === 'study' || item.kind === 'academy';

/** 다 한 학원·공부를 하루씩 훑어요 (최근 days일) */
function eachDone(items: Item[], done: Record<string, string[]>, todayKey: string, days: number, fn: (key: string, item: Item) => void) {
  const today = fromDateKey(todayKey);
  for (let i = 0; i < days; i++) {
    const key = toDateKey(addDays(today, -i));
    const ids = done[key];
    if (!ids?.length) continue;
    for (const e of entriesOn(items, key)) if (e.role === 'main' && counts(e.item) && ids.includes(e.item.id)) fn(key, e.item);
  }
}

/** 나의 성장 자: 최근 4달, 달마다 다 한 시간(분) */
export function monthlyGrowth(items: Item[], done: Record<string, string[]>, todayKey: string, months = 4) {
  const today = fromDateKey(todayKey);
  const list = Array.from({ length: months }, (_, i) => {
    const d = new Date(today.getFullYear(), today.getMonth() - (months - 1 - i), 1);
    return { key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`, label: `${d.getMonth() + 1}월`, min: 0 };
  });
  eachDone(items, done, todayKey, 130, (key, item) => {
    const m = list.find((x) => key.startsWith(x.key));
    if (m) m.min += minutesOf(item);
  });
  return list;
}

/** 봉우리: 다음 목표 시간 (어린아이도 금방 닿게 작게 시작해요) */
const PEAKS = [5, 10, 20, 50, 100, 200, 300, 500, 1000];

/** 과목별 산: 같은 이름 일정끼리 묶어 지금까지(최근 400일) 쌓은 시간, 많은 순 3개 */
export function subjectMountains(items: Item[], done: Record<string, string[]>, todayKey: string, top = 3) {
  const map = new Map<string, { title: string; icon: string; kind: Item['kind']; min: number }>();
  eachDone(items, done, todayKey, 400, (_, item) => {
    const title = item.title.trim();
    const cur = map.get(title) ?? { title, icon: itemIcon(item), kind: item.kind, min: 0 };
    cur.min += minutesOf(item);
    map.set(title, cur);
  });
  return [...map.values()]
    .sort((a, b) => b.min - a.min)
    .slice(0, top)
    .map((s) => {
      const hours = s.min / 60;
      const peak = PEAKS.find((p) => p > hours) ?? Math.ceil(hours / 1000 + 1) * 1000;
      return { ...s, hours, peak, left: peak - hours };
    });
}

/** '42시간' · '1시간 30분' · '40분' */
export function hoursText(min: number) {
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  if (!h) return `${m}분`;
  return m && h < 10 ? `${h}시간 ${m}분` : `${h}시간`;
}
