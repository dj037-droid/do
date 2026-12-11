/**
 * 공신력 있는 기관의 공개 기준으로 일정을 점검해요. 기준마다 출처를 함께 보여 줘요.
 *
 * 출처 (숫자는 각 기관 공개 자료 기준)
 * - WHO, 5세 미만 아동의 신체활동·좌식행동·수면 지침 (2019): 만 3~4세 하루 180분 이상 몸을 움직이고 그중 60분은 힘차게
 * - WHO, 신체활동·좌식행동 지침 (2020): 5~17세 일주일 평균 하루 60분 이상 중강도 이상, 주 3일 이상 힘찬 활동·근력·뼈 강화
 * - 미국수면의학회(AASM) 소아 수면 권고 (2016, 미국소아과학회 지지): 1~2세 11~14시간, 3~5세 10~13시간, 6~12세 9~12시간
 * - 교육부·보건복지부, 2019 개정 누리과정 (만 3~5세): 신체운동·건강, 의사소통, 사회관계, 예술경험, 자연탐구 5개 영역, 놀이 중심
 */
import { DOMAIN_INFO, type Domain, type Portfolio } from './portfolio';
import { josa } from './personality';
import { toMin } from './time';
import type { Child, Item, Reaction } from './types';

export interface Source {
  org: string;
  title: string;
}
export const SOURCES = {
  whoUnder5: { org: 'WHO', title: '5세 미만 아동 신체활동·수면 지침 (2019)' },
  whoKids: { org: 'WHO', title: '신체활동·좌식행동 지침 (2020)' },
  aasm: { org: '미국수면의학회', title: '소아 권장 수면시간 (2016)' },
  nuri: { org: '교육부·보건복지부', title: '2019 개정 누리과정' },
} satisfies Record<string, Source>;

export type CheckStatus = 'good' | 'warn' | 'info';
export interface OfficialCheck {
  id: string;
  title: string;
  status: CheckStatus;
  text: string;
  source?: Source;
}

export const DEFAULT_BEDTIME = '21:30';
export const DEFAULT_WAKE = '07:30';

/** 나이별 권장 수면 (시간) */
export function sleepRange(age: number): [number, number] | null {
  if (age <= 2) return [11, 14];
  if (age <= 5) return [10, 13];
  if (age <= 12) return [9, 12];
  return null;
}

/** 잠드는 시간 → 일어나는 시간 (시간, 소수 한 자리) */
export function sleepHours(bed: string, wake: string): number {
  let m = toMin(wake) - toMin(bed);
  if (m <= 0) m += 24 * 60;
  return Math.round((m / 60) * 10) / 10;
}

const nuriArea: Record<Domain, string> = {
  body: '신체운동·건강',
  language: '의사소통',
  english: '의사소통',
  art: '예술경험',
  math: '자연탐구',
  science: '자연탐구',
};
export const NURI_AREAS = ['신체운동·건강', '의사소통', '사회관계', '예술경험', '자연탐구'];

/** 공식 기준 점검 */
export function officialChecks(p: Portfolio, items: Item[], child: Child): OfficialCheck[] {
  const age = child.ageYears;
  const out: OfficialCheck[] = [];
  const body = p.domains.find((d) => d.domain === 'body')!;
  const perDay = Math.round(body.minutes / 7);

  // 1) 몸 움직이기
  if (age >= 5) {
    out.push({
      id: 'activity',
      title: '하루 60분 몸 움직이기',
      status: body.minutes === 0 ? 'warn' : 'info',
      text:
        body.minutes === 0
          ? `일정에 운동이 없어요. 하루 평균 60분 이상 숨이 찰 만큼 움직이는 게 권장돼요. 놀이터·체육 시간에 더해 운동 수업 하나를 고려해 보세요.`
          : `일정에 있는 운동은 주 ${body.minutes}분(하루 평균 ${perDay}분)이에요. 권장은 하루 평균 60분 이상이라, 나머지 ${Math.max(0, 60 - perDay)}분쯤은 놀이터·학교 체육·걷기로 채워 주세요. 주 3일은 힘차게 뛰는 활동이 좋아요.`,
      source: SOURCES.whoKids,
    });
  } else if (age >= 3) {
    out.push({
      id: 'activity',
      title: '하루 180분 몸 움직이기',
      status: body.minutes === 0 ? 'warn' : 'info',
      text: `만 3~4세는 하루 180분 이상 다양하게 움직이고, 그중 60분은 힘차게 뛰노는 게 권장돼요. 일정에 있는 운동은 주 ${body.minutes}분이니, 대부분은 바깥 놀이로 채워 주세요.`,
      source: SOURCES.whoUnder5,
    });
  } else {
    out.push({
      id: 'activity',
      title: '하루 180분 몸 움직이기',
      status: 'info',
      text: '만 1~2세는 하루 180분 이상 여러 가지로 몸을 움직이는 게 권장돼요. 수업보다 바깥 놀이와 자유로운 놀이가 중심이에요.',
      source: SOURCES.whoUnder5,
    });
  }

  // 2) 수면
  const range = sleepRange(age);
  if (range) {
    const bed = child.bedtime ?? DEFAULT_BEDTIME;
    const wake = child.wakeTime ?? DEFAULT_WAKE;
    const h = sleepHours(bed, wake);
    const ok = h >= range[0];
    out.push({
      id: 'sleep',
      title: `잠 ${range[0]}~${range[1]}시간${age <= 5 ? ' (낮잠 포함)' : ''}`,
      status: ok ? 'good' : 'warn',
      text: ok
        ? `${bed}에 자고 ${wake}에 일어나면 ${h}시간이에요. 권장 범위 안이에요.`
        : `${bed}에 자고 ${wake}에 일어나면 ${h}시간이라 권장(${range[0]}시간 이상)보다 짧아요. 저녁 일정을 앞당기거나 잠드는 시간을 당겨 보세요.`,
      source: SOURCES.aasm,
    });
    // 잠들기 직전까지 일정이 있는 날 (기관 기준이 아닌 생활 점검)
    const lateEnd = items
      .filter((i) => i.days.length && i.kind === 'academy')
      .map((i) => ({ i, end: toMin(i.shuttle?.dropTime ?? i.end ?? i.start) }))
      .filter((x) => x.end > toMin(bed) - 60 && x.end < toMin(bed) + 180)
      .sort((a, b) => b.end - a.end)[0];
    if (lateEnd) {
      out.push({
        id: 'late',
        title: '잠들기 1시간 전까지 끝나면 좋아요',
        status: 'warn',
        text: `‘${lateEnd.i.title}’ 일정이 잠자기 1시간 안쪽에 끝나요. 씻고 쉬는 시간이 부족할 수 있어요.`,
      });
    }
  }

  // 3) 누리과정 5개 영역 (만 3~5세)
  if (age >= 3 && age <= 5) {
    const covered = new Set<string>();
    for (const d of p.domains) if (d.minutes > 0) covered.add(nuriArea[d.domain]);
    if (items.some((i) => i.kind === 'kinder')) covered.add('사회관계');
    const missing = NURI_AREAS.filter((a) => !covered.has(a));
    out.push({
      id: 'nuri',
      title: '누리과정 5개 영역',
      status: missing.length ? 'info' : 'good',
      text: missing.length
        ? `유치원·어린이집 밖 활동이 ${missing.join('·')} 영역에는 아직 없어요. 누리과정은 학원보다 놀이로 골고루 경험하는 것을 중요하게 봐요.`
        : '다섯 영역(신체운동·건강, 의사소통, 사회관계, 예술경험, 자연탐구)을 고루 경험하고 있어요.',
      source: SOURCES.nuri,
    });
  }
  return out;
}

/* ── 강점·약점 한 줄 요약 ── */
export function summaryLine(p: Portfolio, name: string): string {
  const strong = p.domains.filter((d) => d.target > 0 && (d.level === 'ok' || d.level === 'much')).map((d) => DOMAIN_INFO[d.domain].label);
  const weak = p.domains.filter((d) => d.target > 0 && (d.level === 'none' || d.level === 'low')).map((d) => DOMAIN_INFO[d.domain].label);
  const j = (xs: string[]) => xs.slice(0, 3).join('·');
  if (strong.length && weak.length) return `${name}의 일주일은 ${josa(j(strong), '이', '가')} 탄탄하고, ${josa(j(weak), '이', '가')} 비어 있어요.`;
  if (strong.length) return `${name}의 일주일은 ${j(strong)}까지 고르게 채워져 있어요.`;
  if (weak.length) return `${name}의 일주일은 아직 ${j(weak)} 활동이 부족해요.`;
  return `${name}의 일주일 일정을 넣으면 강점과 약점을 알려 드려요.`;
}

/* ── 이동 시간 · 교육비 · 아이 반응 ── */
export const REACTION_LABEL: Record<Reaction, string> = { like: '좋아해요', ok: '보통', hard: '힘들어해요' };

/** 한 번 갈 때 오가는 시간 (분) */
export function travelOf(i: Item): number {
  const s = i.shuttle;
  let t = 0;
  if (s?.pickupTime) t += Math.max(0, toMin(i.start) - toMin(s.pickupTime));
  if (s?.dropTime && i.end) t += Math.max(0, toMin(s.dropTime) - toMin(i.end));
  if (!s?.pickupTime && !s?.dropTime && i.travelMins) t += i.travelMins * 2;
  return t;
}

export interface Extras {
  /** 한 달 교육비 합계 (유치원·학원·학습·화상 수업에 넣은 비용) */
  fee: number;
  /** 종류별 교육비 (유치원 원비, 학원비, 학습·화상 수업 …) */
  feeByKind: { label: string; fee: number }[];
  /** 교육비에 넣지 않는 기타 비용 (예: 여행), 분류 이름별 */
  otherFees: { label: string; fee: number }[];
  feeByDomain: { domain: Domain; fee: number }[];
  feeMissing: number;
  travelWeek: number;
  outsideWeek: number;
  hard: Item[];
  like: Item[];
}

export function extrasOf(items: Item[], domainOf: (i: Item) => Domain | null): Extras {
  const acad = items.filter((i) => i.kind === 'academy' && i.days.length);
  const paid = items.filter((i) => i.fee && i.kind !== 'other');
  const others = new Map<string, number>();
  for (const i of items) if (i.fee && i.kind === 'other') others.set(i.tag || '기타', (others.get(i.tag || '기타') ?? 0) + i.fee);
  const byDom = new Map<Domain, number>();
  const byKind = new Map<Item['kind'], number>();
  for (const i of paid) {
    const d = domainOf(i);
    if (d) byDom.set(d, (byDom.get(d) ?? 0) + (i.fee ?? 0));
    byKind.set(i.kind, (byKind.get(i.kind) ?? 0) + (i.fee ?? 0));
  }
  const classMin = (i: Item) => (i.end ? Math.max(0, toMin(i.end) - toMin(i.start)) : 40);
  const travelWeek = acad.reduce((a, i) => a + travelOf(i) * i.days.length, 0);
  return {
    fee: paid.reduce((a, i) => a + (i.fee ?? 0), 0),
    otherFees: [...others.entries()].map(([label, fee]) => ({ label, fee })).sort((a, b) => b.fee - a.fee),
    feeByKind: (['kinder', 'academy', 'study'] as const)
      .filter((k) => byKind.get(k))
      .map((k) => ({ label: FEE_LABEL[k], fee: byKind.get(k) ?? 0 })),
    feeByDomain: [...byDom.entries()].map(([domain, fee]) => ({ domain, fee })).sort((a, b) => b.fee - a.fee),
    feeMissing: acad.filter((i) => !i.fee).length,
    travelWeek,
    outsideWeek: travelWeek + acad.reduce((a, i) => a + classMin(i) * i.days.length, 0),
    hard: acad.filter((i) => i.reaction === 'hard'),
    like: acad.filter((i) => i.reaction === 'like'),
  };
}

/** 일정 종류별 비용 이름 */
export const FEE_LABEL: Record<Item['kind'], string> = { kinder: '유치원 원비', academy: '학원비', study: '학습·화상 수업', other: '기타' };

export const won = (n: number) => (n >= 10000 ? `${Math.round(n / 1000) / 10}만 원` : `${n.toLocaleString()}원`);

/* ── 한 달 점검 기록 ── */
export interface MonthCheck {
  score: number;
  minutes: Partial<Record<Domain, number>>;
  academies: number;
  fee: number;
}
export const monthKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
export function snapshotOf(p: Portfolio, ex: Extras): MonthCheck {
  return { score: p.score, minutes: Object.fromEntries(p.domains.map((d) => [d.domain, d.minutes])), academies: p.academyCount, fee: ex.fee };
}
/** 이번 달보다 앞선 가장 최근 기록 */
export function previousCheck(checks: Record<string, MonthCheck> | undefined, now = monthKey()): { month: string; check: MonthCheck } | null {
  const keys = Object.keys(checks ?? {}).filter((k) => k < now).sort();
  const k = keys[keys.length - 1];
  return k ? { month: k, check: checks![k] } : null;
}
/** 지난 기록과 비교한 변화 문장들 */
export function compareChecks(prev: MonthCheck, cur: MonthCheck): string[] {
  const out: string[] = [];
  const ds = cur.score - prev.score;
  out.push(ds === 0 ? `균형 점수는 그대로 ${cur.score}점이에요.` : `균형 점수 ${prev.score} → ${cur.score}점 (${ds > 0 ? '+' : ''}${ds})`);
  for (const d of Object.keys(DOMAIN_INFO) as Domain[]) {
    const a = prev.minutes[d] ?? 0;
    const b = cur.minutes[d] ?? 0;
    if (Math.abs(b - a) >= 30) out.push(`${DOMAIN_INFO[d].label} 주 ${a}분 → ${b}분`);
  }
  if (cur.academies !== prev.academies) out.push(`학원 ${prev.academies}곳 → ${cur.academies}곳`);
  if (cur.fee !== prev.fee && (cur.fee || prev.fee)) out.push(`교육비 ${won(prev.fee)} → ${won(cur.fee)}`);
  return out;
}
