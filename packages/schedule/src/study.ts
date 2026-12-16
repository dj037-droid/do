/**
 * 내 아이 학습 분석 통계.
 * 앱에 적은 '학습' 일정과, 오늘 화면에서 동그라미를 눌러 남긴 완료 기록만으로 계산해요.
 * 시험 점수나 성적은 없고, 지어낸 기준값도 쓰지 않아요.
 */
import { DOMAIN_INFO, domainOf, type Domain } from './portfolio';
import type { DoneMap } from './rewards';
import { addDays, daysLabel, occursOn, toDateKey, toMin, WEEKDAY } from './time';
import type { Child, Item } from './types';

export type Subject = Domain | 'etc';
export const SUBJECT_INFO: Record<Subject, { label: string; emoji: string; color: string }> = {
  ...DOMAIN_INFO,
  etc: { label: '기타 공부', emoji: '✏️', color: '#83868D' },
};

/** 공부 한 번의 시간(분): 끝나는 시간이 있으면 그 차이, 없으면 메모의 'N분', 그것도 없으면 모름 */
export function studyMinutes(it: Item): number | null {
  if (it.end) {
    const m = toMin(it.end) - toMin(it.start);
    if (m > 0) return m;
  }
  const memo = `${it.memo ?? ''} ${it.title}`.match(/(\d{1,3})\s*분/);
  return memo ? Number(memo[1]) : null;
}

export const subjectOf = (it: Item): Subject => domainOf(it) ?? 'etc';

export interface SubjectStat {
  subject: Subject;
  sessions: number;
  minutes: number;
}
export interface DayStat {
  day: number; // 0=일
  sessions: number;
  minutes: number;
}
export interface WeekDone {
  label: string;
  planned: number;
  done: number;
}
export interface StudyStats {
  /** 매주 반복하는 학습 일정 */
  weekly: Item[];
  sessionsPerWeek: number;
  minutesPerWeek: number;
  /** 시간을 알 수 없는 공부 횟수 (끝나는 시간·'N분'이 없어서) */
  unknownTime: number;
  subjects: SubjectStat[];
  days: DayStat[];
  /** 최근 4주 완료 기록 (오래된 주 → 이번 주) */
  weeks: WeekDone[];
  /** 앱에서 완료 동그라미를 한 번이라도 눌렀는지 */
  hasDoneRecords: boolean;
  /** 최근 28일 동안 계획한 공부 / 완료한 공부 */
  planned28: number;
  done28: number;
}

const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];

export function analyzeStudy(items: Item[], done: DoneMap, now = new Date()): StudyStats {
  const study = items.filter((i) => i.kind === 'study');
  const weekly = study.filter((i) => i.days.length);
  const subjects = new Map<Subject, SubjectStat>();
  const days = new Map<number, DayStat>(DAY_ORDER.map((d) => [d, { day: d, sessions: 0, minutes: 0 }]));
  let sessionsPerWeek = 0;
  let minutesPerWeek = 0;
  let unknownTime = 0;
  for (const it of weekly) {
    const m = studyMinutes(it);
    const n = it.days.length;
    sessionsPerWeek += n;
    if (m == null) unknownTime += n;
    else minutesPerWeek += m * n;
    const s = subjectOf(it);
    const cur = subjects.get(s) ?? { subject: s, sessions: 0, minutes: 0 };
    cur.sessions += n;
    cur.minutes += (m ?? 0) * n;
    subjects.set(s, cur);
    for (const d of it.days) {
      const ds = days.get(d)!;
      ds.sessions += 1;
      ds.minutes += m ?? 0;
    }
  }

  // 최근 4주: 오늘을 포함한 7일씩 4묶음. 지나간 날(오늘 포함)만 셉니다.
  const weeks: WeekDone[] = [];
  let planned28 = 0;
  let done28 = 0;
  for (let w = 3; w >= 0; w--) {
    let planned = 0;
    let fin = 0;
    for (let i = 6; i >= 0; i--) {
      const key = toDateKey(addDays(now, -(w * 7 + i)));
      const todays = study.filter((it) => occursOn(it, key));
      const checked = new Set(done[key] ?? []);
      planned += todays.length;
      fin += todays.filter((it) => checked.has(it.id)).length;
    }
    planned28 += planned;
    done28 += fin;
    weeks.push({ label: w === 0 ? '이번 주' : `${w}주 전`, planned, done: fin });
  }
  const studyIds = new Set(study.map((i) => i.id));
  const hasDoneRecords = Object.values(done).some((ids) => ids.some((id) => studyIds.has(id)));

  return {
    weekly,
    sessionsPerWeek,
    minutesPerWeek,
    unknownTime,
    subjects: [...subjects.values()].sort((a, b) => b.minutes - a.minutes || b.sessions - a.sessions),
    days: DAY_ORDER.map((d) => days.get(d)!),
    weeks,
    hasDoneRecords,
    planned28,
    done28,
  };
}

export const hoursLabel = (min: number) => (min >= 60 ? `${Math.floor(min / 60)}시간${min % 60 ? ` ${min % 60}분` : ''}` : `${min}분`);

/* ── AI에게 물어볼 공부 상담 질문 ── */
export type StudyTopic = 'habit' | 'self' | 'load' | 'missing';
export const STUDY_TOPICS: { id: StudyTopic; label: string; question: string }[] = [
  { id: 'habit', label: '공부 습관 어떤가요?', question: '이 기록으로 볼 때 아이의 공부 습관에서 잘하고 있는 점과 아쉬운 점을 알려 주세요.' },
  { id: 'self', label: '스스로 하게 하려면?', question: '아이가 스스로 공부하는 습관(자기주도 학습)을 기르려면, 이 일정에서 무엇을 바꾸거나 어떻게 도와주면 좋을까요? 집에서 바로 해 볼 방법으로 알려 주세요.' },
  { id: 'load', label: '요일별로 무리는 없나요?', question: '요일별 공부 양을 보고, 너무 몰린 날이나 비어 있는 날을 어떻게 고르게 나누면 좋을지 알려 주세요.' },
  { id: 'missing', label: '빠진 공부가 있나요?', question: '아이 나이에 비해 이 공부 일정에서 빠졌거나 너무 적은 부분이 있는지, 학원이 아니어도 집에서 할 수 있는 방법과 함께 알려 주세요.' },
];

/** 아이 이름은 넣지 않아요. ChatGPT·Claude 같은 AI 앱에 붙여 넣어 물어봐요. */
export function studyPrompt(child: Child, s: StudyStats, topic: StudyTopic): string {
  const q = STUDY_TOPICS.find((t) => t.id === topic)?.question ?? STUDY_TOPICS[0].question;
  const list = s.weekly
    .slice()
    .sort((a, b) => a.start.localeCompare(b.start))
    .map((it) => {
      const m = studyMinutes(it);
      return `- ${it.title}: ${daysLabel(it.days)} ${it.start}${m ? ` (${m}분)` : ''}${it.memo ? `, ${it.memo}` : ''}`;
    });
  const subj = s.subjects.map((x) => `${SUBJECT_INFO[x.subject].label} ${x.sessions}번${x.minutes ? `·${hoursLabel(x.minutes)}` : ''}`).join(', ');
  const byDay = s.days.map((d) => `${WEEKDAY[d.day]} ${d.sessions}번`).join(', ');
  const rate = s.planned28 ? Math.round((s.done28 / s.planned28) * 100) : null;
  const lines: (string | null)[] = [
    '당신은 아이의 공부 습관을 잘 아는 교육 상담가예요. 아래는 한국에 사는 아이의 일주일 공부 계획과 실천 기록이에요.',
    '시험 점수나 성적은 없고, 부모가 앱에 적은 공부 일정과 완료 체크만 있어요. 아이를 어떤 유형으로 단정하지 말고, 기록에서 보이는 것만 말해 주세요.',
    '',
    '[아이]',
    `- 나이: 만 ${child.ageYears}세`,
    '',
    '[매주 공부 일정]',
    ...(list.length ? list : ['- 아직 적은 공부 일정이 없어요']),
    '',
    '[앱이 계산한 통계]',
    `- 일주일 공부: ${s.sessionsPerWeek}번${s.minutesPerWeek ? `, 약 ${hoursLabel(s.minutesPerWeek)}` : ''}${s.unknownTime ? ` (시간을 적지 않은 공부 ${s.unknownTime}번 제외)` : ''}`,
    subj ? `- 과목별: ${subj}` : null,
    `- 요일별 공부 횟수: ${byDay}`,
    s.hasDoneRecords && rate != null
      ? `- 최근 4주 실천: 계획 ${s.planned28}번 중 ${s.done28}번 완료 (${rate}%). 주별: ${s.weeks.map((w) => `${w.label} ${w.done}/${w.planned}`).join(', ')}`
      : '- 완료 체크 기록: 아직 없어요 (종이에만 체크했을 수 있어요)',
    '',
    '[질문]',
    q,
    '',
    '답은 부모가 바로 해 볼 수 있게 짧고 구체적으로, 번호를 붙여 알려 주세요.',
  ];
  return lines.filter((l) => l != null).join('\n');
}

/* ───────── 하루 시간 나눠 보기: 수면 · 유치원·학원 · 집공부 · 쉬는 시간 ───────── */

export type Part = 'sleep' | 'school' | 'study' | 'rest';
export const PART_INFO: Record<Part, { label: string; emoji: string; color: string }> = {
  sleep: { label: '수면', emoji: '😴', color: '#5B5FC7' },
  school: { label: '유치원·학원', emoji: '🏫', color: '#E0893A' },
  study: { label: '집공부', emoji: '📚', color: '#2F6BEA' },
  rest: { label: '쉬는 시간', emoji: '🌈', color: '#3BAA6E' },
};
export const PARTS: Part[] = ['sleep', 'school', 'study', 'rest'];

export interface DayParts {
  day: number; // 0=일
  sleep: number;
  school: number;
  study: number;
  rest: number;
}
export interface DayTime {
  days: DayParts[];
  /** 7일 평균 (분) */
  avg: Omit<DayParts, 'day'>;
  /** 엄마가 잠드는·일어나는 시간을 직접 정했는지 (안 정했으면 기본값으로 계산) */
  sleepSet: boolean;
  /** 끝나는 시간이 없어 시간 합계에서 빠진 유치원·학원 일정 수 (일주일) */
  unknownSchool: number;
}

/** 일정 한 번의 시간(분). 유치원·학원은 끝나는 시간이 있어야 알 수 있고, 셔틀이 없으면 오가는 시간도 더해요 */
function blockMinutes(it: Item): number | null {
  if (it.kind === 'study') return studyMinutes(it);
  if (!it.end) return null;
  const m = toMin(it.end) - toMin(it.start);
  if (m <= 0) return null;
  return m + (it.shuttle ? 0 : (it.travelMins ?? 0) * 2);
}

export function analyzeDay(child: Child, items: Item[], defaults: { bedtime: string; wakeTime: string }): DayTime {
  const bed = toMin(child.bedtime ?? defaults.bedtime);
  const wake = toMin(child.wakeTime ?? defaults.wakeTime);
  const sleep = (wake - bed + 1440) % 1440 || 600;
  const weekly = items.filter((i) => i.days.length);
  let unknownSchool = 0;
  const days = DAY_ORDER.map((day) => {
    let school = 0;
    let study = 0;
    for (const it of weekly) {
      if (!it.days.includes(day)) continue;
      if (it.kind === 'kinder' || it.kind === 'academy') {
        const m = blockMinutes(it);
        if (m == null) unknownSchool++;
        else school += m;
      } else if (it.kind === 'study') study += blockMinutes(it) ?? 0;
    }
    const awake = 1440 - sleep;
    school = Math.min(school, awake);
    study = Math.min(study, awake - school);
    return { day, sleep, school, study, rest: awake - school - study };
  });
  const mean = (k: Part) => Math.round(days.reduce((n, d) => n + d[k], 0) / days.length);
  return {
    days,
    avg: { sleep: mean('sleep'), school: mean('school'), study: mean('study'), rest: mean('rest') },
    sleepSet: !!(child.bedtime && child.wakeTime),
    unknownSchool,
  };
}
