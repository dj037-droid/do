/**
 * 학원별 지출 포트폴리오: 일정에 넣은 한 달 비용과 '다니기 시작한 달'로
 * 올해(1~12월) 지출과 지금까지의 누적 지출을 계산해요.
 * 실제 영수증이 아니라, 지금 비용이 그 기간 동안 같았다고 본 어림값이에요.
 */
import type { Item } from './types';
import { KIND_LABEL } from './time';

/** 학원마다 다른 색 (같은 분야라도 구분되게) */
/** 차분한 자연색 (하늘·머스터드·세이지·흙빛…) */
export const SPEND_COLORS = ['#5E8FB0', '#D3A33B', '#7FA06B', '#B9876B', '#8A7CB5', '#C46F5E', '#4E9A94', '#A3A15A', '#83868D'];

export interface SpendRow {
  item: Item;
  color: string;
  monthly: number;
  /** 다니기 시작한 달을 아직 안 넣었으면 false (이번 달부터로 계산) */
  sinceSet: boolean;
  since: string;
  /** 지금까지 다닌 달 수 (이번 달 포함) */
  months: number;
  total: number;
  /** 올해 1~12월 예상 (이번 달 뒤는 지금처럼 다닌다고 가정) */
  year: number;
  /** 올해 달마다 (0=1월) */
  byMonth: number[];
}
export interface Spend {
  rows: SpendRow[];
  monthly: number;
  total: number;
  year: number;
  /** 올해 달마다 합계 */
  byMonth: number[];
  thisYear: number;
  thisMonth: number; // 0~11
}

export const ym = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
const idx = (k: string) => {
  const [y, m] = k.split('-').map(Number);
  return y * 12 + (m - 1);
};

export const spendLabel = (it: Item) => (it.kind === 'academy' ? it.title : `${it.title} (${KIND_LABEL[it.kind]})`);

export function spendOf(items: Item[], now = new Date()): Spend {
  // '이 일정 및 향후 일정'으로 고친 새 일정은 시작하는 날 전까지 빼요 (예전 일정과 두 번 세지 않게)
  const todayKey = `${ym(now)}-${String(now.getDate()).padStart(2, '0')}`;
  const paid = items.filter((i) => i.fee && i.fee > 0 && i.kind !== 'other' && (i.days.length || i.monthDays?.length || i.date) && !(i.from && i.from > todayKey));
  const nowIdx = now.getFullYear() * 12 + now.getMonth();
  const yearStart = now.getFullYear() * 12;
  const rows = paid
    .map((item, n): SpendRow => {
      const sinceSet = !!item.since && idx(item.since) <= nowIdx;
      const since = sinceSet ? item.since! : ym(now);
      const s = idx(since);
      const monthly = item.fee!;
      const months = nowIdx - s + 1;
      const byMonth = Array.from({ length: 12 }, (_, m) => (yearStart + m >= s ? monthly : 0));
      return { item, color: SPEND_COLORS[n % SPEND_COLORS.length], monthly, sinceSet, since, months, total: months * monthly, year: byMonth.reduce((a, b) => a + b, 0), byMonth };
    })
    .sort((a, b) => b.total - a.total || b.monthly - a.monthly)
    .map((r, n) => ({ ...r, color: SPEND_COLORS[n % SPEND_COLORS.length] }));
  const sum = (f: (r: SpendRow) => number) => rows.reduce((a, r) => a + f(r), 0);
  return {
    rows,
    monthly: sum((r) => r.monthly),
    total: sum((r) => r.total),
    year: sum((r) => r.year),
    byMonth: Array.from({ length: 12 }, (_, m) => sum((r) => r.byMonth[m])),
    thisYear: now.getFullYear(),
    thisMonth: now.getMonth(),
  };
}

export const sinceLabel = (k: string) => {
  const [y, m] = k.split('-').map(Number);
  return `${y}년 ${m}월`;
};
export const durationLabel = (months: number) => (months >= 12 ? `${Math.floor(months / 12)}년${months % 12 ? ` ${months % 12}개월` : ''}` : `${months}개월`);
