import { fromMin, toMin, WEEKDAY } from './time';
import type { Item } from './types';

/**
 * 학원 포트폴리오 분석.
 * 아이의 학원·학습 일정을 영역별로 나눠 일주일 시간을 재고, 나이에 맞는 참고 기준과 비교해
 * 부족한 영역·너무 바쁜 요일·비어 있는 시간을 찾아 제안합니다.
 * 기준은 일반적인 참고치이며 아이의 성향과 가정 상황이 더 중요합니다.
 */

export type Domain = 'body' | 'art' | 'language' | 'english' | 'math' | 'science';

export const DOMAIN_INFO: Record<Domain, { label: string; emoji: string; color: string }> = {
  body: { label: '몸 쓰기', emoji: '🏃', color: '#12805C' },
  art: { label: '미술·음악', emoji: '🎨', color: '#C2502E' },
  language: { label: '한글·독서', emoji: '📚', color: '#4B57C9' },
  english: { label: '영어·외국어', emoji: '🌏', color: '#1F6FB2' },
  math: { label: '수학·사고력', emoji: '🔢', color: '#946500' },
  science: { label: '과학·탐구', emoji: '🔬', color: '#A23C8E' },
};
export const DOMAINS = Object.keys(DOMAIN_INFO) as Domain[];

const KEYWORDS: Record<Domain, string[]> = {
  body: ['태권도', '수영', '축구', '발레', '줄넘기', '체육', '농구', '인라인', '스케이트', '댄스', '요가', '클라이밍', '야구', '배드민턴', '테니스', '체조', '검도', '주짓수', '승마', '운동', '놀이체육', '탁구', '골프'],
  art: ['미술', '그림 그리', '피아노', '바이올린', '음악', '첼로', '플룻', '플루트', '드럼', '우쿨렐레', '노래', '합창', '클레이', '도예', '공예', '연극', '뮤지컬', '악기', '오카리나', '리코더'],
  language: ['한글', '국어', '독서', '논술', '책', '글쓰기', '받아쓰기', '웅변', '스피치', '일기', '한자'],
  english: ['영어', '파닉스', '회화', '중국어', '일본어', 'english'],
  math: ['수학', '연산', '셈', '사고력', '주산', '암산', '수 놀이', '가베', '교구'],
  science: ['과학', '실험', '코딩', '로봇', '레고', '블록', '생태', '자연', '바둑', '체스', '보드게임', '탐구'],
};

const MATCH_ORDER: Domain[] = ['english', 'math', 'science', 'body', 'art', 'language'];

/** 일정이 어느 영역인지: 이름을 먼저 보고, 없으면 메모를 봅니다. */
export function domainOf(item: Item): Domain | null {
  for (const text of [item.title, item.memo ?? '']) {
    const t = text.toLowerCase();
    // 구체적인 영역부터 봅니다 ('영어 그림책'은 독서보다 영어).
    for (const d of MATCH_ORDER) if (KEYWORDS[d].some((k) => t.includes(k))) return d;
  }
  return null;
}

const minutesOf = (it: Item) => (it.end ? Math.max(0, toMin(it.end) - toMin(it.start)) : 40);

export type AgeBand = 'toddler' | 'preschool' | 'lower' | 'upper' | 'middle';
export const AGE_BAND_LABEL: Record<AgeBand, string> = {
  toddler: '영아(만 1~2세)',
  preschool: '유아(만 3~6세)',
  lower: '초등 저학년',
  upper: '초등 고학년',
  middle: '중학생(만 13~15세)',
};
/** 만 나이 기준 */
export const ageBand = (age: number): AgeBand =>
  age <= 2 ? 'toddler' : age <= 6 ? 'preschool' : age <= 9 ? 'lower' : age <= 12 ? 'upper' : 'middle';

/** 나이대별 일주일 참고 기준 (분). 학원과 집 학습을 합친 시간입니다. */
const TARGET: Record<AgeBand, Record<Domain, number>> = {
  // 영아: 어린이집 생활과 바깥 놀이·그림책이 중심. 학습 기준은 두지 않아요.
  toddler: { body: 120, art: 40, language: 60, english: 0, math: 0, science: 0 },
  preschool: { body: 120, art: 60, language: 60, english: 0, math: 40, science: 30 },
  lower: { body: 120, art: 60, language: 90, english: 60, math: 90, science: 40 },
  upper: { body: 90, art: 0, language: 90, english: 90, math: 120, science: 40 },
  middle: { body: 90, art: 0, language: 120, english: 120, math: 150, science: 60 },
};
/** 하루 학원 개수 상한 (넘으면 쉬는 시간이 부족해요) */
const MAX_PER_DAY: Record<AgeBand, number> = { toddler: 1, preschool: 2, lower: 3, upper: 3, middle: 3 };
/** 학원이 없는 평일이 이만큼은 있으면 좋아요 */
const FREE_DAYS: Record<AgeBand, number> = { toddler: 3, preschool: 2, lower: 1, upper: 1, middle: 1 };

/** 영역별 추천 수업 (나이대별) — 지도 검색어로도 씁니다. */
export const SUGGEST_CLASSES: Record<AgeBand, Record<Domain, string[]>> = {
  toddler: {
    body: ['아기 체육', '문화센터 신체 놀이', '유아 물놀이'],
    art: ['오감 놀이', '음악 놀이', '촉감 미술'],
    language: ['그림책 놀이', '도서관 책 놀이'],
    english: ['영어 동요 놀이'],
    math: ['블록 놀이'],
    science: ['숲 놀이', '자연 관찰'],
  },
  preschool: {
    body: ['수영', '태권도', '놀이체육', '발레'],
    art: ['미술', '피아노', '음악 놀이'],
    language: ['독서 교실', '도서관 책 놀이'],
    english: ['놀이 영어', '영어 그림책'],
    math: ['수학 교구', '사고력 수학'],
    science: ['과학 실험', '레고 블록', '숲 체험'],
  },
  lower: {
    body: ['수영', '줄넘기', '축구', '태권도'],
    art: ['미술', '피아노', '바이올린'],
    language: ['독서 논술', '글쓰기'],
    english: ['영어 학원', '파닉스'],
    math: ['수학 학원', '사고력 수학'],
    science: ['과학 실험', '코딩', '로봇'],
  },
  upper: {
    body: ['수영', '농구', '배드민턴', '클라이밍'],
    art: ['미술', '악기'],
    language: ['독서 논술', '국어'],
    english: ['영어 학원', '영어 회화'],
    math: ['수학 학원'],
    science: ['과학', '코딩'],
  },
  middle: {
    body: ['수영', '농구', '배드민턴', '헬스'],
    art: ['미술', '악기'],
    language: ['중등 국어', '독서 논술'],
    english: ['중등 영어 학원', '영어 회화'],
    math: ['중등 수학 학원'],
    science: ['중등 과학 학원', '코딩'],
  },
};

/* ── 부모님이 바라는 방향(교육 목표) ──
 * 같은 나이라도 집마다 원하는 방향이 달라요. 목표에 따라 영역별 기준 시간과 추천 수업이 바뀌어요.
 */
export type EduGoal = 'balance' | 'gifted' | 'global' | 'arts' | 'play';
export const EDU_GOALS: { id: EduGoal; emoji: string; label: string; desc: string }[] = [
  { id: 'balance', emoji: '⚖️', label: '골고루', desc: '운동·예술·공부를 고르게' },
  { id: 'gifted', emoji: '🔬', label: '영재고·과학고', desc: '수학·과학을 깊게' },
  { id: 'global', emoji: '🌍', label: '외고·국제고', desc: '영어·독서·글쓰기를 깊게' },
  { id: 'arts', emoji: '🎨', label: '예체능', desc: '미술·음악·운동을 깊게' },
  { id: 'play', emoji: '🌳', label: '놀이·쉼 우선', desc: '학원은 적게, 노는 시간 넉넉히' },
];

/** 목표별 영역 기준 배율 (골고루 = 1) */
const GOAL_WEIGHT: Record<EduGoal, Partial<Record<Domain, number>>> = {
  balance: {},
  gifted: { math: 1.6, science: 2, language: 1.2, art: 0.5, body: 0.8 },
  global: { english: 1.8, language: 1.5, science: 0.8 },
  arts: { art: 2, body: 1.3, math: 0.8, science: 0.6 },
  play: { body: 1.2, language: 0.8, english: 0.5, math: 0.5, science: 0.7 },
};

/** 목표별 추천 수업 (없는 칸은 나이대 기본 추천을 써요) */
const GOAL_CLASSES: Record<EduGoal, Partial<Record<AgeBand, Partial<Record<Domain, string[]>>>>> = {
  balance: {},
  play: {},
  gifted: {
    preschool: { math: ['사고력 수학', '수학 교구'], science: ['과학 실험', '레고 블록', '숲 체험'] },
    lower: { math: ['사고력 수학', '수학 학원', '영재원 준비'], science: ['과학 실험', '코딩', '로봇'], language: ['독서 논술'] },
    upper: { math: ['수학 학원', '경시 수학', '영재원 준비'], science: ['과학 심화', '영재원 준비', '코딩'], language: ['독서 논술'] },
    middle: { math: ['중등 수학 심화', '경시 수학'], science: ['중등 과학 심화', '영재원'], language: ['독서 논술'] },
  },
  global: {
    preschool: { english: ['놀이 영어', '영어 그림책'], language: ['독서 교실'] },
    lower: { english: ['영어 학원', '영어 도서관', '파닉스'], language: ['독서 논술', '글쓰기'] },
    upper: { english: ['영어 학원', '영어 토론', '영어 글쓰기'], language: ['독서 논술', '국어'] },
    middle: { english: ['중등 영어 학원', '영어 토론', '영어 글쓰기'], language: ['독서 논술', '중등 국어'] },
  },
  arts: {
    preschool: { art: ['미술', '피아노', '발레'], body: ['발레', '수영'] },
    lower: { art: ['미술', '피아노', '바이올린', '발레'], body: ['수영', '발레', '태권도'] },
    upper: { art: ['미술', '악기', '입시 미술'], body: ['수영', '무용'] },
    middle: { art: ['입시 미술', '실용음악', '악기 레슨'], body: ['무용', '수영'] },
  },
};

export function targetFor(band: AgeBand, goal: EduGoal, d: Domain): number {
  if (band === 'toddler') return TARGET.toddler[d]; // 만 1~2세는 목표와 관계없이 놀이 중심
  const base = TARGET[band][d] || (goal === 'arts' && d === 'art' ? 60 : 0);
  return Math.round((base * (GOAL_WEIGHT[goal][d] ?? 1)) / 10) * 10;
}
export function classesFor(band: AgeBand, goal: EduGoal, d: Domain): string[] {
  return (band === 'toddler' ? undefined : GOAL_CLASSES[goal][band]?.[d]) ?? SUGGEST_CLASSES[band][d];
}

/**
 * 나이대별로 흔히 다니는 학원 (일반적으로 알려진 경향을 정리한 참고용이에요. 설문·통계 자료가 아니에요)
 */
export const COMMON_BY_BAND: Record<AgeBand, string[]> = {
  toddler: ['문화센터 오감 놀이', '아기 체육', '음악 놀이'],
  preschool: ['태권도', '수영', '미술', '놀이 영어', '피아노'],
  lower: ['태권도', '피아노', '영어', '수학', '수영'],
  upper: ['영어', '수학', '독서 논술', '과학'],
  middle: ['수학', '영어', '국어', '과학'],
};

/** 목표별로 흔히 알려진 준비 흐름 (참고용) */
export const GOAL_PATH: Record<EduGoal, Partial<Record<AgeBand, string>>> = {
  balance: {
    preschool: '몸 쓰기 하나 + 예술 하나에, 그림책을 매일 읽어요.',
    lower: '운동·악기 중 하나는 꾸준히, 영어·수학은 주 2회 정도로 시작해요.',
    upper: '영어·수학 비중이 커지는 때예요. 운동 하나는 남겨 두세요.',
    middle: '수학·영어 기초를 단단히 하고, 국어 독해를 꾸준히 해요. 운동 하나로 체력을 지켜요.',
  },
  gifted: {
    preschool: '이른 학습보다 수·과학 놀이, 블록·교구, 책 많이 읽기가 바탕이에요.',
    lower: '사고력 수학과 독서로 생각하는 힘을 키우고, 과학 실험·코딩으로 흥미를 넓혀요. 초3 무렵 영재원(교육청·대학 부설) 준비를 시작하는 집이 많아요.',
    upper: '수학 심화·선행과 과학 심화, 영재원 선발을 거쳐 중학교 때 영재고·과학고를 준비하는 흐름이 흔해요. 지치지 않게 쉬는 날도 꼭 두세요.',
    middle: '영재고·과학고 입시를 생각한다면 수학·과학 심화와 탐구 활동, 면접 준비가 중요해지는 시기예요.',
  },
  global: {
    preschool: '영어는 노래·그림책으로 즐겁게, 한글 책 읽기를 충분히 해요.',
    lower: '영어 리딩·영어 도서관으로 읽는 양을 늘리고, 독서 논술로 한국어 글쓰기 힘도 같이 키워요.',
    upper: '영어 독해·작문·토론과 국어 독서 논술을 함께 해요. 외고·국제고는 영어와 글쓰기·면접이 중요해요.',
    middle: '외고·국제고 입시를 생각한다면 영어 내신과 자기소개·면접 준비가 중요해요.',
  },
  arts: {
    preschool: '여러 가지를 경험해 보며 아이가 좋아하는 것을 찾아요.',
    lower: '좋아하는 분야 하나를 정해 꾸준히 레슨을 받고, 작은 발표회·대회를 경험해요.',
    upper: '예중·예고를 생각한다면 전공 레슨 시간을 늘리고, 실기 준비를 시작하는 시기예요.',
    middle: '예고 입시를 생각한다면 전공 실기 레슨과 포트폴리오 준비가 중심이 돼요.',
  },
  play: {
    preschool: '학원은 1~2곳이면 충분해요. 바깥 놀이와 그림책이 가장 좋은 공부예요.',
    lower: '운동 하나와 꼭 필요한 공부 하나 정도로, 평일에 노는 날을 넉넉히 두세요.',
    upper: '꼭 필요한 과목만 고르고, 스스로 공부하는 습관을 만드는 데 집중해요.',
    middle: '학원은 꼭 필요한 과목만, 스스로 계획하고 공부하는 시간을 늘려요.',
  },
};

/** 학군지 학원 구경하기: 지역별로 묶어 보여 줘요. q는 지도 검색에 쓰는 동네 이름이에요. 순위·숫자는 넣지 않아요. */
export const SCHOOL_DISTRICTS: { region: string; places: { label: string; q: string }[] }[] = [
  { region: '서울', places: [{ label: '대치동', q: '강남구 대치동' }, { label: '목동', q: '양천구 목동' }, { label: '중계동', q: '노원구 중계동' }] },
  { region: '경기', places: [{ label: '분당', q: '분당 수내동' }, { label: '평촌', q: '안양 평촌동' }] },
  {
    region: '광역시',
    places: [
      { label: '대구 수성구', q: '대구 수성구 범어동' },
      { label: '부산 해운대', q: '부산 해운대 좌동' },
      { label: '대전 둔산동', q: '대전 둔산동' },
      { label: '광주 봉선동', q: '광주 봉선동' },
    ],
  },
];

/** 학원 대신 집에서 해 볼 수 있는 방법 */
const AT_HOME: Record<Domain, string> = {
  body: '놀이터·공원에서 하루 1시간 뛰어놀기, 주말 자전거·등산',
  art: '집에서 그림 그리기, 동요 부르기, 도서관 문화 프로그램',
  language: '잠자리 그림책 2권, 도서관에서 직접 책 고르기',
  english: '영어 그림책 음원 듣기, 좋아하는 만화 영어로 보기',
  math: '보드게임·블록 놀이, 장보기 때 돈 세기, 연산 카드 10분',
  science: '집에서 하는 간단한 실험, 동물·식물 관찰 일기, 과학관 나들이',
};

export type Level = 'none' | 'low' | 'ok' | 'much';
export const LEVEL_LABEL: Record<Level, string> = { none: '없어요', low: '조금 부족', ok: '적당해요', much: '많은 편' };

export interface DomainStat {
  domain: Domain;
  minutes: number;
  /** 학원 수업으로 채운 시간 */
  academyMinutes: number;
  target: number;
  level: Level;
  items: string[];
}

export interface DayLoad {
  day: number;
  academies: number;
  /** 오후(낮 12시 이후) 학원·학습 시간 (분) */
  minutes: number;
  /** 수업 사이 이동·쉬는 시간이 10분도 안 되는 곳 */
  tight: string[];
  latest?: string;
}

export interface Suggestion {
  id: string;
  tone: 'add' | 'rest' | 'keep';
  title: string;
  why: string;
  actions: string[];
  /** 지도에서 찾아볼 수업 종류 */
  classes?: string[];
  domain?: Domain;
}

export interface Portfolio {
  band: AgeBand;
  goal: EduGoal;
  academyCount: number;
  academySessions: number;
  academyMinutes: number;
  studyMinutes: number;
  domains: DomainStat[];
  days: DayLoad[];
  freeWeekdays: number[];
  freeSlots: { day: number; from: string; to: string }[];
  /** 0~100, 영역 균형·쉬는 시간을 합친 참고 점수 */
  score: number;
  suggestions: Suggestion[];
  unknown: string[];
}

const BUSY_KINDS = new Set(['academy', 'study']);

/** 평일 오후(14~18시)에 60분 이상 빈 시간 */
function freeSlotsOf(items: Item[], day: number): { from: string; to: string }[] {
  const busy = items
    .filter((i) => i.days.includes(day))
    .flatMap((i) => {
      const s = i.shuttle;
      const start = Math.min(toMin(i.start), s?.pickupTime ? toMin(s.pickupTime) : Infinity);
      const end = Math.max(toMin(i.end ?? i.start) , s?.dropTime ? toMin(s.dropTime) : 0);
      return [[start, end] as [number, number]];
    })
    .sort((a, b) => a[0] - b[0]);
  const out: { from: string; to: string }[] = [];
  let cursor = 14 * 60;
  const limit = 18 * 60;
  for (const [s, e] of busy) {
    if (e <= cursor) continue;
    if (s >= limit) break;
    if (s - cursor >= 60) out.push({ from: fromMin(cursor), to: fromMin(Math.min(s, limit)) });
    cursor = Math.max(cursor, e + 20); // 셔틀 내리고 간식·이동할 20분
  }
  if (limit - cursor >= 60) out.push({ from: fromMin(cursor), to: fromMin(limit) });
  return out;
}

export function analyzePortfolio(items: Item[], ageYears: number, goal: EduGoal = 'balance'): Portfolio {
  const band = ageBand(ageYears);
  const weekly = items.filter((i) => BUSY_KINDS.has(i.kind) && i.days.length > 0);
  const academies = weekly.filter((i) => i.kind === 'academy');

  const unknown: string[] = [];
  const domains: DomainStat[] = DOMAINS.map((d) => ({ domain: d, minutes: 0, academyMinutes: 0, target: targetFor(band, goal, d), level: 'none' as Level, items: [] }));
  for (const it of weekly) {
    const d = domainOf(it);
    if (!d) {
      if (it.kind === 'academy') unknown.push(it.title);
      continue;
    }
    const stat = domains.find((x) => x.domain === d)!;
    const m = minutesOf(it) * it.days.length;
    stat.minutes += m;
    if (it.kind === 'academy') stat.academyMinutes += m;
    if (!stat.items.includes(it.title)) stat.items.push(it.title);
  }
  for (const s of domains) {
    s.level = s.minutes === 0 ? 'none' : s.target && s.minutes < s.target * 0.75 ? 'low' : s.target && s.academyMinutes > s.target * 4 ? 'much' : 'ok';
  }

  const days: DayLoad[] = [1, 2, 3, 4, 5, 6, 0].map((day) => {
    const today = weekly.filter((i) => i.days.includes(day)).sort((a, b) => toMin(a.start) - toMin(b.start));
    const pm = today.filter((i) => toMin(i.start) >= 12 * 60);
    const acad = today.filter((i) => i.kind === 'academy').sort((a, b) => toMin(a.start) - toMin(b.start));
    const tight: string[] = [];
    for (let k = 1; k < acad.length; k++) {
      const prevEnd = toMin(acad[k - 1].end ?? acad[k - 1].start) + (acad[k - 1].shuttle?.dropTime ? toMin(acad[k - 1].shuttle!.dropTime!) - toMin(acad[k - 1].end ?? acad[k - 1].start) : 0);
      const nextStart = acad[k].shuttle?.pickupTime ? toMin(acad[k].shuttle!.pickupTime!) : toMin(acad[k].start);
      if (nextStart - prevEnd < 10) tight.push(`${acad[k - 1].title} → ${acad[k].title}`);
    }
    const ends = acad.map((i) => i.end ?? i.start).sort();
    return { day, academies: acad.length, minutes: pm.reduce((a, i) => a + minutesOf(i), 0), tight, latest: ends[ends.length - 1] };
  });

  const freeWeekdays = days.filter((d) => d.day >= 1 && d.day <= 5 && d.academies === 0).map((d) => d.day);
  const freeSlots = [1, 2, 3, 4, 5].flatMap((day) => freeSlotsOf(weekly.concat(items.filter((i) => i.kind === 'kinder')), day).map((s) => ({ day, ...s })));

  // ── 제안 ──
  const suggestions: Suggestion[] = [];
  const dayName = (d: number) => `${WEEKDAY[d]}요일`;
  // 덜 바쁜 요일의 빈 시간부터, 제안마다 다른 시간을 고릅니다.
  const slotPool = [...freeSlots].sort((a, b) => days.find((d) => d.day === a.day)!.academies - days.find((d) => d.day === b.day)!.academies);
  let slotIdx = 0;
  const slotText = (dom?: Domain) => {
    const pick = slotPool.length ? slotPool[slotIdx++ % slotPool.length] : undefined;
    return pick ? `학원을 더한다면 ${dayName(pick.day)} ${pick.from}~${pick.to}이 비어 있어요${dom === 'body' ? ' (몸 쓰는 수업은 오후 일찍이 좋아요)' : ''}.` : '';
  };

  const overloaded = days.filter((d) => d.academies > MAX_PER_DAY[band]);
  for (const d of overloaded) {
    suggestions.push({
      id: `busy-${d.day}`,
      tone: 'rest',
      title: `${dayName(d.day)}이 너무 바빠요`,
      why: `학원이 ${d.academies}개예요. ${AGE_BAND_LABEL[band]}는 하루 ${MAX_PER_DAY[band]}개까지가 무리 없어요.`,
      actions: ['하나를 비어 있는 다른 요일로 옮겨 보세요 (일정을 눌러 요일을 바꿀 수 있어요).'],
    });
  }
  for (const d of days.filter((x) => x.tight.length)) {
    suggestions.push({
      id: `tight-${d.day}`,
      tone: 'rest',
      title: `${dayName(d.day)} 쉬는 시간이 없어요`,
      why: `${d.tight.join(', ')} 사이가 10분도 안 돼요. 간식·화장실·이동 시간이 필요해요.`,
      actions: ['수업 사이를 20분 이상 띄우거나 시작 시간을 조정해 보세요.'],
    });
  }
  if (freeWeekdays.length < FREE_DAYS[band]) {
    suggestions.push({
      id: 'free-day',
      tone: 'rest',
      title: '학원 없는 날이 부족해요',
      why: `학원이 없는 평일이 ${freeWeekdays.length}일이에요. 자유롭게 노는 날이 주 ${FREE_DAYS[band]}일은 있으면 좋아요.`,
      actions: ['가장 바쁜 요일의 수업 하나를 줄이거나 주말로 옮겨 보세요.'],
    });
  }

  // 부족한 영역: 필요도(기준 대비 부족한 정도) 순
  const gaps = domains
    .filter((s) => s.target > 0 && (s.level === 'none' || s.level === 'low'))
    .sort((a, b) => a.minutes / a.target - b.minutes / b.target);
  for (const g of gaps) {
    const info = DOMAIN_INFO[g.domain];
    const need = Math.max(0, g.target - g.minutes);
    suggestions.push({
      id: `gap-${g.domain}`,
      tone: 'add',
      domain: g.domain,
      title: `${info.label} ${g.level === 'none' ? '활동이 없어요' : '조금 더 하면 좋아요'}`,
      why: `일주일에 ${g.minutes}분 하고 있어요. ${AGE_BAND_LABEL[band]} 참고 기준은 ${g.target}분이라 ${need}분쯤 더 하면 좋아요.`,
      actions: [
        band === 'toddler'
          ? `수업: ${classesFor(band, goal, g.domain).slice(0, 3).join(', ')} 중 하나를 주 1회 (문화센터·육아종합지원센터)`
          : `학원: ${classesFor(band, goal, g.domain).slice(0, 3).join(', ')} 중 하나를 주 1~2회`,
        `집에서: ${AT_HOME[g.domain]}`,
        ...(slotText(g.domain) ? [slotText(g.domain)] : []),
      ],
      classes: classesFor(band, goal, g.domain),
    });
  }

  const heavy = domains.filter((s) => s.level === 'much');
  for (const h of heavy) {
    const info = DOMAIN_INFO[h.domain];
    suggestions.push({
      id: `much-${h.domain}`,
      tone: 'rest',
      domain: h.domain,
      title: `${info.label}에 시간이 몰려 있어요`,
      why: `학원 수업만 일주일 ${h.academyMinutes}분으로 참고 기준(${h.target}분)의 4배가 넘어요. 아이가 즐거워한다면 괜찮지만, 힘들어하면 줄여도 돼요.`,
      actions: ['아이에게 가장 재미있는 수업과 힘든 수업을 물어보세요.'],
    });
  }

  const studyAcademy = domains.find((d) => d.domain === 'english')!.academyMinutes + domains.find((d) => d.domain === 'math')!.academyMinutes;
  if ((band === 'toddler' && studyAcademy > 0) || (band === 'preschool' && studyAcademy > 180)) {
    suggestions.push({
      id: 'early-study',
      tone: 'rest',
      title: band === 'toddler' ? '영아기에는 학습 수업이 아직 일러요' : '유아기 학습 학원 비중이 높아요',
      why: band === 'toddler' ? '만 1~2세는 어린이집 생활, 바깥 놀이, 엄마·아빠와 함께 읽는 그림책이 가장 좋은 공부예요.' : '이 나이에는 앉아서 배우는 시간보다 놀이·몸 쓰기·책 읽기가 더 중요해요.',
      actions: ['학습 학원 하나를 놀이형 수업이나 운동으로 바꾸는 것을 고려해 보세요.'],
    });
  }

  const good = domains.filter((s) => s.level === 'ok' && s.target > 0);
  if (good.length) {
    suggestions.push({
      id: 'keep',
      tone: 'keep',
      title: '잘하고 있어요',
      why: `${good.map((g) => DOMAIN_INFO[g.domain].label).join(', ')} 영역은 균형이 좋아요.`,
      actions: ['지금처럼 꾸준히 이어 가세요.'],
    });
  }

  // 점수: 영역 균형 70점 + 쉬는 시간 30점
  const targeted = domains.filter((d) => d.target > 0);
  const balance = targeted.reduce((a, d) => a + Math.min(1, d.minutes / d.target), 0) / targeted.length;
  const rest = Math.max(0, 1 - overloaded.length * 0.25 - days.filter((x) => x.tight.length).length * 0.15 - Math.max(0, FREE_DAYS[band] - freeWeekdays.length) * 0.2);
  const score = Math.round(balance * 70 + rest * 30);

  return {
    band,
    goal,
    academyCount: new Set(academies.map((a) => a.title)).size,
    academySessions: academies.reduce((a, i) => a + i.days.length, 0),
    academyMinutes: academies.reduce((a, i) => a + minutesOf(i) * i.days.length, 0),
    studyMinutes: weekly.filter((i) => i.kind === 'study').reduce((a, i) => a + minutesOf(i) * i.days.length, 0),
    domains,
    days,
    freeWeekdays,
    freeSlots,
    score,
    suggestions,
    unknown,
  };
}

/** 지도 앱에서 동네 + 수업 종류로 실제 학원을 찾는 주소 */
export function mapSearchUrls(area: string, cls: string) {
  const q = encodeURIComponent(`${area.trim()} ${cls}`.trim());
  return {
    naver: `https://map.naver.com/p/search/${q}`,
    kakao: `https://map.kakao.com/link/search/${q}`,
  };
}

/** 학원 고를 때 확인할 것 */
export const ACADEMY_CHECKLIST = [
  '교육청에 등록된 학원인지 (등록증이 학원 안에 게시돼 있어요)',
  '교습비(수강료)가 게시돼 있고, 받은 영수증 금액과 같은지',
  '차량 운행 시 어린이통학버스로 신고된 차인지, 보호자(동승자)가 함께 타는지',
  '체험 수업 뒤 아이가 "또 가고 싶다"고 하는지',
  '한 반 인원, 선생님 한 명이 보는 아이 수',
  '집에서 걸어서 또는 차로 몇 분 걸리는지',
];

/** 추천 수업 정보: 한 번 수업 시간(분)과 길러 주는 힘 */
export const CLASS_INFO: Record<string, { minutes: number; good: string }> = {
  수영: { minutes: 50, good: '물에 대한 자신감과 온몸 근력을 길러요' },
  태권도: { minutes: 50, good: '기초 체력과 예절, 자신감을 길러요' },
  놀이체육: { minutes: 50, good: '달리고 구르며 큰 근육이 자라요' },
  발레: { minutes: 50, good: '바른 자세와 유연성, 리듬감을 길러요' },
  줄넘기: { minutes: 40, good: '지구력과 리듬감을 키우고 학교 체육을 준비해요' },
  축구: { minutes: 60, good: '친구와 함께 뛰며 협동심과 체력을 길러요' },
  농구: { minutes: 60, good: '순발력과 팀워크를 길러요' },
  배드민턴: { minutes: 50, good: '눈과 손의 협응, 순발력을 길러요' },
  클라이밍: { minutes: 60, good: '집중력과 스스로 길을 찾는 힘을 길러요' },
  미술: { minutes: 60, good: '표현력과 손끝 힘(소근육)을 길러요' },
  피아노: { minutes: 30, good: '음감과 양손 협응, 꾸준함을 길러요' },
  '음악 놀이': { minutes: 40, good: '노래와 악기 놀이로 음감과 표현력을 길러요' },
  바이올린: { minutes: 40, good: '음감과 집중력을 길러요' },
  악기: { minutes: 40, good: '음악을 즐기고 스트레스를 푸는 취미가 돼요' },
  '독서 교실': { minutes: 50, good: '책 읽는 즐거움과 어휘력을 길러요' },
  '도서관 책 놀이': { minutes: 40, good: '도서관 무료 프로그램으로 책과 친해져요' },
  '독서 논술': { minutes: 60, good: '읽은 것을 생각하고 글로 정리하는 힘을 길러요' },
  글쓰기: { minutes: 50, good: '생각을 문장으로 표현하는 힘을 길러요' },
  국어: { minutes: 60, good: '읽기 이해력과 어휘를 다져요' },
  '놀이 영어': { minutes: 40, good: '노래와 놀이로 영어 소리에 익숙해져요' },
  '영어 그림책': { minutes: 30, good: '그림책으로 영어를 즐겁게 만나요' },
  '영어 학원': { minutes: 60, good: '읽기·듣기·말하기를 꾸준히 쌓아요' },
  파닉스: { minutes: 40, good: '글자와 소리를 연결해 혼자 읽는 힘을 길러요' },
  '영어 회화': { minutes: 50, good: '자신 있게 말하는 힘을 길러요' },
  '수학 교구': { minutes: 40, good: '손으로 만지며 수와 모양 개념을 익혀요' },
  '사고력 수학': { minutes: 50, good: '규칙을 찾고 논리적으로 생각하는 힘을 길러요' },
  '수학 학원': { minutes: 60, good: '연산과 개념을 학년에 맞게 다져요' },
  '과학 실험': { minutes: 50, good: '관찰하고 “왜?”를 묻는 탐구심을 길러요' },
  '레고 블록': { minutes: 50, good: '공간 감각과 만들기 문제 해결력을 길러요' },
  '숲 체험': { minutes: 90, good: '자연을 관찰하며 바깥에서 마음껏 놀아요' },
  코딩: { minutes: 60, good: '순서대로 생각하는 힘(컴퓨팅 사고)을 길러요' },
  로봇: { minutes: 60, good: '만들고 움직이며 과학 원리를 배워요' },
  과학: { minutes: 60, good: '교과 과학 개념을 실험으로 익혀요' },
};

export interface Recommendation {
  id: string;
  rank: number;
  domain: Domain;
  cls: string;
  alternatives: string[];
  /** 왜 이 학원인지: 지금 시간과 기준 */
  reason: string;
  good: string;
  atHome: string;
  perWeek: number;
  minutes: number;
  /** 넣을 수 있는 빈 시간 (perWeek개, 요일이 겹치지 않게) */
  slots: { day: number; start: string; end: string }[];
  scoreBefore: number;
  scoreAfter: number;
  /** 빈 시간이 없을 때 대신 줄여 볼 수업 */
  swapOut?: string;
}

/** 이 수업을 이 시간에 넣었을 때의 일정 (분석·일정 추가에 씁니다) */
export function draftItems(cls: string, slots: Recommendation['slots']): Item[] {
  return slots.map((s, i) => ({ id: `draft-${cls}-${i}`, kind: 'academy', title: cls, days: [s.day], start: s.start, end: s.end, remindMins: 10, alarm: true }));
}

/** 한 수업에 대한 추천 계획: 몇 번, 언제, 넣으면 점수가 어떻게 바뀌는지 */
export function planClass(items: Item[], ageYears: number, p: Portfolio, domain: Domain, cls: string, used: Set<string> = new Set()): Omit<Recommendation, 'id' | 'rank' | 'alternatives'> {
  const info = CLASS_INFO[cls] ?? { minutes: 50, good: '' };
  const stat = p.domains.find((d) => d.domain === domain)!;
  const need = Math.max(0, stat.target - stat.minutes);
  const perWeek = Math.min(2, Math.max(1, Math.ceil(need / info.minutes)));
  // 덜 바쁜 요일의 빈 시간부터, 요일이 겹치지 않게, 다른 추천과 같은 시간은 피해서
  const load = (d: number) => p.days.find((x) => x.day === d)?.academies ?? 0;
  const max = MAX_PER_DAY[p.band];
  const slots: Recommendation['slots'] = [];
  for (const s of [...p.freeSlots].sort((a, b) => load(a.day) - load(b.day) || a.from.localeCompare(b.from))) {
    if (slots.length >= perWeek) break;
    if (slots.some((x) => x.day === s.day) || load(s.day) >= max) continue;
    if (toMin(s.to) - toMin(s.from) < info.minutes) continue;
    const key = `${s.day}-${s.from}`;
    if (used.has(key)) continue;
    used.add(key);
    slots.push({ day: s.day, start: s.from, end: fromMin(toMin(s.from) + info.minutes) });
  }
  const after = slots.length ? analyzePortfolio([...items, ...draftItems(cls, slots)], ageYears, p.goal).score : p.score;
  const heavy = p.domains.filter((d) => d.level === 'much').flatMap((d) => d.items);
  const label = DOMAIN_INFO[domain].label;
  return {
    domain,
    cls,
    reason:
      stat.minutes === 0
        ? `지금 ${label} 활동이 없어요. ${AGE_BAND_LABEL[p.band]} 참고 기준은 일주일 ${stat.target}분이에요.`
        : `지금 ${label}은 일주일 ${stat.minutes}분이에요. 참고 기준 ${stat.target}분까지 ${need}분이 모자라요.`,
    good: info.good,
    atHome: AT_HOME[domain],
    perWeek,
    minutes: info.minutes,
    slots,
    scoreBefore: p.score,
    scoreAfter: after,
    swapOut: slots.length ? undefined : heavy[0],
  };
}

/**
 * 포트폴리오에서 부족한 영역을 찾아, 그 영역을 채울 학원을 우선순위대로 추천합니다.
 * 이미 다니는 수업은 빼고, 나이에 맞는 수업 중 첫째를 추천하고 나머지는 대안으로 둡니다.
 */
export function recommendAcademies(items: Item[], ageYears: number, goal: EduGoal = 'balance', limit = 3): Recommendation[] {
  const p = analyzePortfolio(items, ageYears, goal);
  const taking = items.filter((i) => i.kind === 'academy').map((i) => i.title);
  const gaps = p.domains
    .filter((s) => s.target > 0 && (s.level === 'none' || s.level === 'low'))
    .sort((a, b) => a.minutes / a.target - b.minutes / b.target);
  const used = new Set<string>();
  return gaps.slice(0, limit).map((g, i) => {
    const options = classesFor(p.band, p.goal, g.domain).filter((c) => !taking.some((t) => t.includes(c) || c.includes(t)));
    const list = options.length ? options : classesFor(p.band, p.goal, g.domain);
    const plan = planClass(items, ageYears, p, g.domain, list[0], used);
    return { ...plan, id: `rec-${g.domain}`, rank: i + 1, alternatives: list };
  });
}
