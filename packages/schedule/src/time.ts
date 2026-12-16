import type { Entry, Item, Kind } from './types';

export const WEEKDAY = ['일', '월', '화', '수', '목', '금', '토'];
/** 고를 수 있는 나이 (만 나이): 만 1세 어린이집부터 초등 6학년까지 */
export const AGES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
export const ageLabel = (y: number) => `만 ${y}세`;

export const KIND_LABEL: Record<Kind, string> = { kinder: '어린이집·유치원', academy: '학원', study: '학습', other: '일정' };

export const pad = (n: number) => String(n).padStart(2, '0');
export const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};
export const fromMin = (min: number) => {
  const m = ((min % 1440) + 1440) % 1440;
  return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
};

export function toDateKey(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
export function fromDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}
export function addDays(d: Date, n: number): Date {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

/** '15:30' → '오후 3:30' */
export function timeLabel(hhmm: string): string {
  const [h, m] = hhmm.split(':').map(Number);
  const ap = h < 12 ? '오전' : '오후';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${ap} ${h12}:${pad(m)}`;
}

export function dateLabel(key: string): string {
  const d = fromDateKey(key);
  return `${d.getMonth() + 1}월 ${d.getDate()}일 (${WEEKDAY[d.getDay()]})`;
}

/** [1,3,5] → '월·수·금', 평일·매일·주말은 줄여서 */
export function daysLabel(days: number[]): string {
  const s = [...days].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7));
  const key = s.join(',');
  if (key === '1,2,3,4,5') return '평일';
  if (key === '1,2,3,4,5,6,0') return '매일';
  if (key === '6,0') return '주말';
  return s.map((d) => WEEKDAY[d]).join('·');
}

export function occursOn(item: Item, dateKey: string): boolean {
  if (item.days.length) return item.days.includes(fromDateKey(dateKey).getDay());
  if (item.monthDays?.length) {
    const d = fromDateKey(dateKey);
    const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    // 31일처럼 그달에 없는 날은 그달 마지막 날에
    return item.monthDays.some((m) => Math.min(m, last) === d.getDate());
  }
  return item.date === dateKey;
}

/** [1,15] → '매달 1·15일' */
export const monthDaysLabel = (md: number[]) => `매달 ${[...md].sort((a, b) => a - b).join('·')}일`;

/** 일정이 언제 있는지 한 줄로: '매주 월·수' / '매달 1·15일' / '12월 20일 (일)' */
export function whenLabel(item: Pick<Item, 'days' | 'monthDays' | 'date'>): string {
  if (item.days.length) return `매주 ${daysLabel(item.days)}`;
  if (item.monthDays?.length) return monthDaysLabel(item.monthDays);
  return item.date ? dateLabel(item.date) : '';
}

/** 그날의 타임라인: 셔틀 승차 → 수업 → 셔틀 하차를 각각 한 줄로, 시간순 */
export function entriesOn(items: Item[], dateKey: string): Entry[] {
  const out: Entry[] = [];
  for (const item of items) {
    if (!occursOn(item, dateKey)) continue;
    out.push({ key: `${item.id}:main`, item, time: item.start, role: 'main' });
    if (item.shuttle?.pickupTime) out.push({ key: `${item.id}:pickup`, item, time: item.shuttle.pickupTime, role: 'pickup' });
    if (item.shuttle?.dropTime) out.push({ key: `${item.id}:drop`, item, time: item.shuttle.dropTime, role: 'drop' });
  }
  return out.sort((a, b) => toMin(a.time) - toMin(b.time) || (a.role === 'pickup' ? -1 : 1));
}

/** 지금 이후 가장 가까운 셔틀(승차·하차) */
export function nextShuttle(items: Item[], now: Date): { entry: Entry; dateKey: string; minutesLeft: number } | null {
  for (let i = 0; i < 7; i++) {
    const d = addDays(now, i);
    const key = toDateKey(d);
    const nowMin = i === 0 ? now.getHours() * 60 + now.getMinutes() : -1;
    const e = entriesOn(items, key).find((x) => x.role !== 'main' && toMin(x.time) > nowMin);
    if (e) return { entry: e, dateKey: key, minutesLeft: i * 1440 + toMin(e.time) - (i === 0 ? nowMin : now.getHours() * 60 + now.getMinutes()) };
  }
  return null;
}

export function leftLabel(min: number): string {
  if (min < 60) return `${min}분 남음`;
  if (min < 1440) return `${Math.floor(min / 60)}시간 ${min % 60 ? `${min % 60}분 ` : ''}남음`;
  return `${Math.floor(min / 1440)}일 뒤`;
}
