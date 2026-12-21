/**
 * 재미로 보는 교육비 (누적·레벨)와 AI에게 물어볼 질문 만들기.
 * 둘 다 이 기기 안에서만 계산하고, 밖으로 보내는 것은 부모가 직접 고른 공유뿐이에요.
 */
import { AGE_BAND_LABEL, DOMAIN_INFO, EDU_GOALS, type Portfolio } from './portfolio';
import { DEFAULT_BEDTIME, DEFAULT_WAKE, REACTION_LABEL, type Extras, type OfficialCheck } from './standards';
import { daysLabel, KIND_LABEL } from './time';
import type { Child, Item } from './types';
import { withAppLink } from './share';

/* ── 금액 표시 ── */
const comma = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
/** 1억 2,000만 원 · 4,320만 원 · 9,000원 */
export function wonBig(n: number): string {
  if (n >= 1e8) {
    const eok = Math.floor(n / 1e8);
    const man = Math.round((n % 1e8) / 1e4);
    return man ? `${eok}억 ${comma(man)}만 원` : `${eok}억 원`;
  }
  if (n >= 1e4) return `${comma(Math.round(n / 1e4))}만 원`;
  return `${comma(n)}원`;
}

/* ── 교육비 레벨 (남과 비교하지 않고, 우리 집 금액만으로) ── */
export interface FeeLevel {
  emoji: string;
  label: string;
  desc: string;
}
const LEVELS: { under: number; level: FeeLevel }[] = [
  { under: 300_000, level: { emoji: '🌱', label: '새싹 응원단', desc: '꼭 필요한 것만 알뜰하게 챙기고 있어요' } },
  { under: 700_000, level: { emoji: '🌿', label: '꾸준한 응원단', desc: '아이 곁에서 차근차근 밀어 주고 있어요' } },
  { under: 1_200_000, level: { emoji: '🔥', label: '열정 부모', desc: '아이를 위해 아낌없이 뛰고 있어요' } },
  { under: 2_000_000, level: { emoji: '🚀', label: '로켓 서포터', desc: '아이의 꿈에 힘껏 연료를 넣고 있어요' } },
  { under: Infinity, level: { emoji: '👑', label: '교육 VIP', desc: '아이에게 최고의 무대를 열어 주고 있어요' } },
];
export const feeLevel = (monthly: number): FeeLevel | null => (monthly > 0 ? LEVELS.find((l) => monthly < l.under)!.level : null);

/* ── 이대로 계속하면? ── */
/** 비교용 물건: 대략 가격 (브랜드 이름은 쓰지 않아요) */
const THINGS: { price: number; emoji: string; say: (n: number) => string }[] = [
  { price: 4_000_000, emoji: '✈️', say: (n) => `가족 해외여행 ${n}번` },
  { price: 15_000_000, emoji: '⌚', say: (n) => `명품 시계 ${n}개` },
  { price: 35_000_000, emoji: '🚗', say: (n) => `국산 중형차 ${n}대` },
  { price: 70_000_000, emoji: '🚘', say: (n) => `수입 세단 ${n}대` },
  { price: 300_000_000, emoji: '🏠', say: (n) => (n > 1 ? `작은 아파트 전세 보증금 ${n}번` : '작은 아파트 전세 보증금') },
];
/** 비교 기준 가격 안내 (화면·공유 글 아래에 붙여요) */
export const THINGS_NOTE = '가족 해외여행 400만 원, 명품 시계 1,500만 원, 국산 중형차 3,500만 원, 수입 세단 7,000만 원, 작은 아파트 전세 3억 원으로 어림잡았어요.';

export interface Milestone {
  label: string;
  months: number;
  total: number;
  /** 예: '⌚ 명품 시계 1개' (모자라면 없음) */
  like?: string;
}

function likeOf(total: number): string | undefined {
  const t = [...THINGS].reverse().find((x) => total >= x.price);
  return t ? `${t.emoji} ${t.say(Math.floor(total / t.price))}` : undefined;
}

/** 지금 한 달 교육비가 그대로 이어진다고 보고, 아이 나이에 맞춘 시점마다 모인 금액 */
export function feeFuture(monthly: number, ageYears: number): Milestone[] {
  if (monthly <= 0) return [];
  const raw: { label: string; months: number }[] = [
    { label: '1년 뒤', months: 12 },
    { label: '3년 뒤', months: 36 },
    { label: '초등 입학 무렵', months: (7 - ageYears) * 12 },
    { label: '초등 졸업 무렵', months: (13 - ageYears) * 12 },
    { label: '중학교 졸업 무렵', months: (16 - ageYears) * 12 },
    { label: '고등학교 졸업 무렵', months: (19 - ageYears) * 12 },
  ];
  const out: Milestone[] = [];
  for (const r of raw.filter((x) => x.months > 0).sort((a, b) => a.months - b.months)) {
    // 거의 같은 시점은 하나만 (아이 나이 시점을 남겨요)
    const last = out.at(-1);
    if (last && r.months - last.months < 12) {
      if (r.label.includes('무렵')) out[out.length - 1] = { ...r, total: monthly * r.months, like: likeOf(monthly * r.months) };
      continue;
    }
    out.push({ ...r, total: monthly * r.months, like: likeOf(monthly * r.months) });
  }
  return out;
}

export function feeShareText(monthly: number, ageYears: number): string {
  return withAppLink(feeLines(monthly, ageYears), '🙋 우리 집도 해 보기');
}

function feeLines(monthly: number, ageYears: number): string {
  const lv = feeLevel(monthly);
  const lines = feeFuture(monthly, ageYears).map((m) => `· ${m.label} ${wonBig(m.total)}${m.like ? ` → ${m.like}` : ''}`);
  return [
    `[우리아이 하루] 우리 집 교육비 레벨: ${lv ? `${lv.emoji} ${lv.label}` : '-'}`,
    `한 달 교육비 ${wonBig(monthly)} (만 ${ageYears}세)`,
    '',
    '이대로 계속하면?',
    ...lines,
    '',
    '지금 비용이 그대로 이어진다고 가정한 재미용 계산이에요.',
  ].join('\n');
}

/* ── AI에게 물어볼 질문 ── */
export type AskTopic = 'balance' | 'load' | 'next' | 'school' | 'cost';
export const ASK_TOPICS: { id: AskTopic; label: string; question: string }[] = [
  { id: 'balance', label: '균형 잡혀 있나요?', question: '이 일정이 아이 나이에 비해 균형 잡혀 있나요? 잘하고 있는 점과 아쉬운 점을 알려 주세요.' },
  { id: 'load', label: '너무 많진 않나요?', question: '이 일정이 아이에게 너무 많거나 힘들지 않을까요? 쉬는 시간과 잠이 충분한지도 봐 주세요.' },
  { id: 'next', label: '더하면 좋은 활동은?', question: '지금 일정에서 빠진 분야가 있다면, 다음에 더하면 좋은 활동을 추천해 주세요. 꼭 학원이 아니어도 괜찮아요.' },
  { id: 'school', label: '초등 입학 준비는?', question: '초등학교 입학을 앞두고 이 일정에서 무엇을 더하거나 줄이면 좋을까요?' },
  { id: 'cost', label: '교육비 줄일 곳은?', question: '아이 반응과 비용을 보고, 효과에 비해 부담이 큰 곳이나 줄여도 괜찮은 곳이 있는지 알려 주세요.' },
];

const STATUS_WORD = { good: '좋아요', warn: '살펴봐요', info: '참고' } as const;

/**
 * 아이 기록을 정리한 질문 글. 아이 이름은 넣지 않아요.
 * ChatGPT·Claude 같은 AI 앱에 붙여 넣어 물어봐요.
 */
export function aiPrompt(o: { child: Child; p: Portfolio; official: OfficialCheck[]; ex: Extras; items: Item[]; topic: AskTopic }): string {
  const { child, p, official, ex, items } = o;
  const goal = EDU_GOALS.find((g) => g.id === p.goal);
  const weekly = items
    .filter((i) => i.days.length)
    .sort((a, b) => a.start.localeCompare(b.start))
    .map((i) => {
      const parts = [`${KIND_LABEL[i.kind]} '${i.title}': ${daysLabel(i.days)} ${i.start}${i.end ? `~${i.end}` : ''}`];
      if (i.memo) parts.push(i.memo);
      if (i.fee) parts.push(`한 달 ${wonBig(i.fee)}`);
      if (i.reaction) parts.push(`아이 반응: ${REACTION_LABEL[i.reaction]}`);
      return `- ${parts.join(', ')}`;
    });
  const domains = p.domains
    .filter((d) => d.minutes || d.target)
    .map((d) => `${DOMAIN_INFO[d.domain].label} ${d.minutes}분${d.target ? `(참고 ${d.target}분)` : ''}`)
    .join(', ');
  const checks = official.map((c) => `- [${STATUS_WORD[c.status]}] ${c.title}: ${c.text}${c.source ? ` (출처: ${c.source.org} 「${c.source.title}」)` : ''}`);
  const question = ASK_TOPICS.find((t) => t.id === o.topic)?.question ?? ASK_TOPICS[0].question;

  const lines: (string | null)[] = [
    '당신은 아동 교육과 발달을 잘 아는 상담가예요. 아래는 한국에 사는 아이의 일주일 일정 기록이에요.',
    '성적이나 시험 기록은 없고, 일정과 생활 리듬 기록만 있어요.',
    '',
    '[아이]',
    `- 나이: 만 ${child.ageYears}세 · ${AGE_BAND_LABEL[p.band]}`,
    goal ? `- 부모가 고른 교육 방향: ${goal.label} (${goal.desc})` : null,
    `- 잠자는 시간 ${child.bedtime ?? DEFAULT_BEDTIME}, 일어나는 시간 ${child.wakeTime ?? DEFAULT_WAKE}`,
    '',
    '[매주 일정]',
    ...(weekly.length ? weekly : ['- 아직 적은 일정이 없어요']),
    '',
    '[앱이 계산한 참고 지표]',
    `- 균형 점수: ${p.score}/100 (앱이 분야 균형과 쉬는 시간으로 계산한 참고 점수)`,
    domains ? `- 분야별 일주일 시간: ${domains}` : null,
    ex.fee ? `- 한 달 교육비 합계: ${wonBig(ex.fee)}` : null,
    ex.outsideWeek ? `- 일주일 바깥 시간(수업+오가는 시간): ${Math.round(ex.outsideWeek / 6) / 10}시간` : null,
    ...(checks.length ? ['- 공식 기준 점검:', ...checks.map((c) => `  ${c}`)] : []),
    '',
    '[질문]',
    question,
    '',
    '[답변 방식]',
    '- 쉬운 말로 짧게, 부모가 이번 주에 해 볼 수 있는 일은 3가지 이내로 알려 주세요.',
    '- 기록만으로 알 수 없는 것은 추측하지 말고 "기록만으로는 알 수 없어요"라고 말해 주세요.',
    '- 다른 아이와 비교하거나 순위를 매기지 말아 주세요.',
    '- 발달이나 건강이 걱정되는 신호가 있으면 소아과나 전문가 상담을 권해 주세요.',
  ];
  return lines.filter((l): l is string => l !== null).join('\n');
}
