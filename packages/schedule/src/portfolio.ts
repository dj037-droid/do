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
  body: { label: '몸 쓰기', emoji: '🏃', color: '#2BB673' },
  art: { label: '미술·음악', emoji: '🎨', color: '#FF7A59' },
  language: { label: '한글·독서', emoji: '📚', color: '#6D5BFF' },
  english: { label: '영어·외국어', emoji: '🌏', color: '#2F9BFF' },
  math: { label: '수학·사고력', emoji: '🔢', color: '#E3A100' },
  science: { label: '과학·탐구', emoji: '🔬', color: '#D94FBF' },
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

export type AgeBand = 'toddler' | 'preschool' | 'lower' | 'upper';
export const AGE_BAND_LABEL: Record<AgeBand, string> = {
  toddler: '영아(만 1~2세)',
  preschool: '유아(만 3~6세)',
  lower: '초등 저학년',
  upper: '초등 고학년',
};
/** 만 나이 기준 */
export const ageBand = (age: number): AgeBand => (age <= 2 ? 'toddler' : age <= 6 ? 'preschool' : age <= 9 ? 'lower' : 'upper');

/** 나이대별 일주일 참고 기준 (분). 학원과 집 학습을 합친 시간입니다. */
const TARGET: Record<AgeBand, Record<Domain, number>> = {
  // 영아: 어린이집 생활과 바깥 놀이·그림책이 중심. 학습 기준은 두지 않아요.
  toddler: { body: 120, art: 40, language: 60, english: 0, math: 0, science: 0 },
  preschool: { body: 120, art: 60, language: 60, english: 0, math: 40, science: 30 },
  lower: { body: 120, art: 60, language: 90, english: 60, math: 90, science: 40 },
  upper: { body: 90, art: 0, language: 90, english: 90, math: 120, science: 40 },
};
/** 하루 학원 개수 상한 (넘으면 쉬는 시간이 부족해요) */
const MAX_PER_DAY: Record<AgeBand, number> = { toddler: 1, preschool: 2, lower: 3, upper: 3 };
/** 학원이 없는 평일이 이만큼은 있으면 좋아요 */
const FREE_DAYS: Record<AgeBand, number> = { toddler: 3, preschool: 2, lower: 1, upper: 1 };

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
};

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

export function analyzePortfolio(items: Item[], ageYears: number): Portfolio {
  const band = ageBand(ageYears);
  const weekly = items.filter((i) => BUSY_KINDS.has(i.kind) && i.days.length > 0);
  const academies = weekly.filter((i) => i.kind === 'academy');

  const unknown: string[] = [];
  const domains: DomainStat[] = DOMAINS.map((d) => ({ domain: d, minutes: 0, academyMinutes: 0, target: TARGET[band][d], level: 'none' as Level, items: [] }));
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
      actions: ['하나를 비어 있는 다른 요일로 옮겨 보세요 (일주일 화면에서 끌어서 옮길 수 있어요).'],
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
      title: `${info.emoji} ${info.label} ${g.level === 'none' ? '활동이 없어요' : '조금 더 하면 좋아요'}`,
      why: `일주일에 ${g.minutes}분 하고 있어요. ${AGE_BAND_LABEL[band]} 참고 기준은 ${g.target}분이라 ${need}분쯤 더 하면 좋아요.`,
      actions: [
        band === 'toddler'
          ? `수업: ${SUGGEST_CLASSES[band][g.domain].slice(0, 3).join(', ')} 중 하나를 주 1회 (문화센터·육아종합지원센터)`
          : `학원: ${SUGGEST_CLASSES[band][g.domain].slice(0, 3).join(', ')} 중 하나를 주 1~2회`,
        `집에서: ${AT_HOME[g.domain]}`,
        ...(slotText(g.domain) ? [slotText(g.domain)] : []),
      ],
      classes: SUGGEST_CLASSES[band][g.domain],
    });
  }

  const heavy = domains.filter((s) => s.level === 'much');
  for (const h of heavy) {
    const info = DOMAIN_INFO[h.domain];
    suggestions.push({
      id: `much-${h.domain}`,
      tone: 'rest',
      domain: h.domain,
      title: `${info.emoji} ${info.label}에 시간이 몰려 있어요`,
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
      why: `${good.map((g) => `${DOMAIN_INFO[g.domain].emoji} ${DOMAIN_INFO[g.domain].label}`).join(', ')} 영역은 균형이 좋아요.`,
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
  const max = p.band === 'preschool' ? 2 : 3;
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
  const after = slots.length ? analyzePortfolio([...items, ...draftItems(cls, slots)], ageYears).score : p.score;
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
export function recommendAcademies(items: Item[], ageYears: number, limit = 3): Recommendation[] {
  const p = analyzePortfolio(items, ageYears);
  const taking = items.filter((i) => i.kind === 'academy').map((i) => i.title);
  const gaps = p.domains
    .filter((s) => s.target > 0 && (s.level === 'none' || s.level === 'low'))
    .sort((a, b) => a.minutes / a.target - b.minutes / b.target);
  const used = new Set<string>();
  return gaps.slice(0, limit).map((g, i) => {
    const options = SUGGEST_CLASSES[p.band][g.domain].filter((c) => !taking.some((t) => t.includes(c) || c.includes(t)));
    const list = options.length ? options : SUGGEST_CLASSES[p.band][g.domain];
    const plan = planClass(items, ageYears, p, g.domain, list[0], used);
    return { ...plan, id: `rec-${g.domain}`, rank: i + 1, alternatives: list };
  });
}
