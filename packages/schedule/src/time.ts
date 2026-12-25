import type { Entry, Item, Kind } from './types';

export const WEEKDAY = ['일', '월', '화', '수', '목', '금', '토'];
/** 고를 수 있는 나이 (만 나이): 만 1세 어린이집부터 초등 6학년까지 */
export const AGES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15];
export const ageLabel = (y: number) => `만 ${y}세`;

export const KIND_LABEL: Record<Kind, string> = { kinder: '어린이집·유치원', academy: '학원', study: '학습', other: '일정' };

export const pad = (n: number) => String(n).padStart(2, '0');
/** 'HH:MM' → 분. 시간을 안 넣은 일정('')은 하루 끝(23:59)으로 쳐서 맨 뒤에 놓여요 */
export const toMin = (hhmm: string) => {
  if (!hhmm) return 1439;
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};
/** 시간을 안 넣은 일정에 보여 줄 말 */
export const NO_TIME = '시간 자유';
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
  if (!hhmm) return NO_TIME;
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
  if (item.until && dateKey > item.until) return false;
  if (item.from && dateKey < item.from) return false;
  if (item.skip?.includes(dateKey)) return false;
  if (item.days.length) return item.days.includes(fromDateKey(dateKey).getDay());
  if (item.monthDays?.length) {
    const d = fromDateKey(dateKey);
    const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    // 31일처럼 그달에 없는 날은 그달 마지막 날에
    return item.monthDays.some((m) => Math.min(m, last) === d.getDate());
  }
  return item.date === dateKey;
}

/** '앞으로 지우기'로 끝난 일정인가요? (지난 기록에는 남아요) */
export const isEnded = (item: Pick<Item, 'until'>, todayKey: string) => !!item.until && item.until < todayKey;

/** [1,15] → '매달 1·15일' */
export const monthDaysLabel = (md: number[]) => `매달 ${[...md].sort((a, b) => a - b).join('·')}일`;

/** 일정이 언제 있는지 한 줄로: '매주 월·수' / '매달 1·15일' / '12월 20일 (일)' */
const md = (k: string) => `${Number(k.slice(5, 7))}월 ${Number(k.slice(8))}일`;
const rangeLabel = (it: Pick<Item, 'from' | 'until'>) => (it.from && it.from > toDateKey(new Date()) ? ` · ${md(it.from)}부터` : '') + (it.until ? ` · ${md(it.until)}까지` : '');

export function whenLabel(item: Pick<Item, 'days' | 'monthDays' | 'date' | 'until' | 'from'>): string {
  if (item.days.length) return `매주 ${daysLabel(item.days)}${rangeLabel(item)}`;
  if (item.monthDays?.length) return monthDaysLabel(item.monthDays) + rangeLabel(item);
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

/**
 * 사람이 적은 시간을 'HH:MM'으로: "3시", "3시 반", "오후 3시 30분", "3:30", "330", "1530", "15", "저녁 7시".
 * 오전·오후를 안 적으면 1~6시는 오후, 7~11시는 오전으로 짐작해요(화면에 '오후 3:00'처럼 보여 줘서 바로 고칠 수 있어요).
 */
export function readTime(text?: string): string | null {
  if (!text) return null;
  const s = text.replace(/\s+/g, '').toLowerCase();
  if (!s) return null;
  const pm = /오후|저녁|밤|pm|p\.m/.test(s);
  const am = /오전|아침|새벽|am|a\.m/.test(s);
  const t = s.replace(/오후|오전|저녁|아침|새벽|낮|밤|점심|a\.?m\.?|p\.?m\.?|에|부터|까지/g, '');
  let h: number;
  let m = 0;
  let mt: RegExpMatchArray | null;
  if ((mt = t.match(/^(\d{1,2})(?:시|:|\.|;)(반|(\d{1,2})분?)?$/))) {
    h = Number(mt[1]);
    m = mt[2] === '반' ? 30 : mt[3] ? Number(mt[3]) : 0;
  } else if ((mt = t.match(/^(\d{1,2})(\d{2})$/))) {
    h = Number(mt[1]);
    m = Number(mt[2]);
  } else if ((mt = t.match(/^(\d{1,2})$/))) {
    h = Number(mt[1]);
  } else return null;
  if (h > 24 || m > 59) return null;
  if (h === 24) h = 0;
  if (pm && h < 12) h += 12;
  else if (am && h === 12) h = 0;
  // 오전·오후를 안 적었으면 1~6시는 오후로 봐요. 단 '03:00'처럼 앞에 0을 붙인 24시간 모양은 그대로(오전) 둬요.
  else if (!pm && !am && h >= 1 && h <= 6 && !/^0\d/.test(t)) h += 12;
  return `${pad(h)}:${pad(m)}`;
}

/** '15:30' → '오후 3:30' */
export function timeWords(hhmm: string): string {
  const [h, m] = hhmm.split(':').map(Number);
  const ap = h < 12 ? '오전' : '오후';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${ap} ${h12}:${pad(m)}`;
}
