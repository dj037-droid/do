import { addDays, fromMin, pad, toDateKey, WEEKDAY } from './time';
import type { Item, Kind, Shuttle } from './types';

/**
 * 말(또는 글)로 한 일정을 Item 초안으로 바꿉니다. 인터넷 없이 기기 안에서 동작합니다.
 *
 * 알아듣는 것 (예):
 *  - 요일 반복: "월수금", "화목", "매주 화요일", "평일", "매일", "주말"
 *  - 하루: "오늘", "내일", "모레", "다음주 금요일", "12월 24일", "15일"
 *  - 시간: "3시", "오후 3시 반", "15:30", "아침 7시 40분", "3시부터 4시까지", "1시간 동안", "30분 뒤"
 *  - 셔틀: "셔틀 2시 40분 정문에서 타", "4시 10분에 놀이터 앞에서 내려", "노란버스 3호차", "기사님 010-1234-5678"
 *  - 알림: "10분 전에 알려줘", "하루 전"
 *  - 종류: 학원(태권도·피아노·미술…), 학습(한글·수학·책 읽기…), 유치원
 */
export interface ParseResult {
  draft: Omit<Item, 'id'>;
  /** 앱이 짐작한 부분. 확인 카드에 보여 줍니다. */
  notes: string[];
}

const DAY_CHARS = '일월화수목금토';
const dayIndex = (c: string) => DAY_CHARS.indexOf(c);

const NUM_WORDS: Record<string, number> = {
  한: 1, 두: 2, 세: 3, 네: 4, 다섯: 5, 여섯: 6, 일곱: 7, 여덟: 8, 아홉: 9, 열: 10, 열한: 11, 열두: 12,
};

const ACADEMY_WORDS = /(학원|태권도|피아노|미술|수영|발레|축구|줄넘기|체육|영어|수학학원|논술|바둑|코딩|음악|댄스|키즈카페|센터|교실|레슨)/;
const STUDY_WORDS = /(공부|학습|한글|받아쓰기|수학|연산|숙제|독서|책\s*읽기|학습지|구몬|눈높이|워크북|단어|영어책|복습|예습)/;
const KINDER_WORDS = /(유치원|어린이집)/;

interface Ctx {
  s: string;
  notes: string[];
}

/** 찾은 부분을 지워 가며 하나씩 뽑아냅니다. */
function take(ctx: Ctx, re: RegExp): RegExpMatchArray | null {
  const m = ctx.s.match(re);
  if (m && m.index !== undefined) ctx.s = ctx.s.slice(0, m.index) + ' ' + ctx.s.slice(m.index + m[0].length);
  return m;
}

/** "오후 3시 반", "15:30", "아침 7시 40분" → 분 (하루 기준). 앞말(오전/오후…)이 없으면 null 표시를 돌려줍니다. */
function readClock(text: string): { min: number; marker: string | null } | null {
  let m = text.match(/(\d{1,2})\s*:\s*(\d{2})/);
  if (m) return { min: Number(m[1]) * 60 + Number(m[2]), marker: '24h' };
  m = text.match(/(새벽|아침|오전|점심|낮|오후|저녁|밤)?\s*(\d{1,2})\s*시\s*(반|(\d{1,2})\s*분)?/);
  if (!m) return null;
  let h = Number(m[2]);
  const mm = m[3] === '반' ? 30 : m[4] ? Number(m[4]) : 0;
  const marker = m[1] ?? null;
  if (marker && /오후|저녁|밤/.test(marker) && h < 12) h += 12;
  if (marker === '밤' && h === 24) h = 0;
  if (marker && /점심|낮/.test(marker) && h <= 5) h += 12;
  if (marker && /새벽|아침|오전/.test(marker) && h === 12) h = 0;
  return { min: h * 60 + mm, marker };
}

/** 앞말 없는 시간은 상황으로 짐작: 아침 공부·기상은 오전, 1~7시 학원·약속은 오후 */
function settle(c: { min: number; marker: string | null }, kind: Kind, morningHint: boolean, notes: string[], label: string) {
  if (c.marker) return c.min;
  const h = Math.floor(c.min / 60);
  if (h >= 1 && h <= 7 && !morningHint) {
    const m = c.min % 60;
    const t = m ? `${h}시 ${m}분` : `${h}시`;
    notes.push(`${label ? label + ' ' : ''}${t}${m ? '을' : '를'} 오후 ${t}${m ? '으로' : '로'} 이해했어요`);
    return c.min + 720;
  }
  if (h >= 8 && h <= 11 && kind === 'academy' && !morningHint) return c.min; // 오전 학원은 드묾: 그대로 두고
  return c.min;
}

function toHHMM(min: number) {
  return fromMin(min);
}

/** 이름만 보고 일정 종류 고르기 ('태권도' → 학원, '한글 쓰기' → 학습, 그 밖은 일정) */
export function guessKind(raw: string): Kind {
  return KINDER_WORDS.test(raw)
    ? 'kinder'
    : /학원/.test(raw)
      ? 'academy'
      : STUDY_WORDS.test(raw)
        ? 'study'
        : ACADEMY_WORDS.test(raw)
          ? 'academy'
          : 'other';
}

export function parseSchedule(input: string, now: Date = new Date(), defaultRemind = 10): ParseResult | null {
  const raw = input.trim();
  if (!raw) return null;
  const notes: string[] = [];
  const ctx: Ctx = { s: ' ' + raw.replace(/[,.!?~]/g, ' ').replace(/\s+/g, ' ') + ' ', notes };

  // 숫자 말("세 시", "두시 반")을 숫자로
  ctx.s = ctx.s.replace(/(열한|열두|다섯|여섯|일곱|여덟|아홉|한|두|세|네|열)\s*시/g, (_, w: string) => `${NUM_WORDS[w]}시`);

  // ── 종류
  // '학원'이라는 말이 있으면 학원, 아니면 공부 말(영어책 읽기 등)을 먼저 봅니다.
  const kind: Kind = guessKind(raw);
  const morningHint = /(아침|오전|새벽|기상|깨워|일어나|등원)/.test(raw);

  // ── 연락처
  const phoneM = take(ctx, /(기사님|선생님|원장님|담당|연락처|전화)?\s*(0\d{1,2}[-\s]?\d{3,4}[-\s]?\d{4})/);
  const phoneOwner = phoneM?.[1];
  const phone = phoneM?.[2]?.replace(/\s/g, '-');

  // ── 알림 "10분 전에 알려줘", "하루 전"
  let remindMins = defaultRemind;
  const remM = take(ctx, /(\d+)\s*(분|시간)\s*전에?\s*(알려\s*줘|알려\s*주세요|알림|알람)?/) ?? take(ctx, /(하루)\s*전에?\s*(알려\s*줘|알림)?/);
  if (remM) remindMins = remM[1] === '하루' ? 1440 : Number(remM[1]) * (remM[2] === '시간' ? 60 : 1);
  // 정각 알림: '정각에', 깨우기, 'N분 뒤' 같은 타이머형은 그 시각에 바로 울립니다.
  if (!remM && (/정각에?\s*(알려|알림)|깨워|기상|일어나/.test(raw) || /\d+\s*(분|시간)\s*(뒤|후)/.test(raw))) remindMins = 0;

  // ── 셔틀 정보 (수업 시간보다 먼저 뽑아야 시간이 섞이지 않습니다)
  const shuttle: Shuttle = {};
  const busM = take(ctx, /((?:노란\s*)?(?:버스|셔틀|차량|승합차)\s*\d+\s*호차?|\d+\s*호차)/);
  if (busM) shuttle.bus = busM[1].replace(/\s+/g, ' ').trim();
  const clock = String.raw`((?:새벽|아침|오전|점심|낮|오후|저녁|밤)?\s*\d{1,2}\s*시\s*(?:반|\d{1,2}\s*분)?|\d{1,2}\s*:\s*\d{2})`;
  const place = String.raw`(?:([가-힣A-Za-z0-9]+(?:\s[가-힣A-Za-z0-9]+)?)\s*에서\s*)?`;
  const pickRe = new RegExp(String.raw`(?:셔틀|차량|버스|차)?(?:은|는)?\s*` + clock + String.raw`\s*(?:에)?\s*` + place + String.raw`(?:셔틀|차량|버스|차)?\s*(?:을|를)?\s*(?:타|승차|탑승)(?:고|요|면\s*돼|야\s*해)?`);
  const dropRe = new RegExp(clock + String.raw`\s*(?:에)?\s*` + place + String.raw`(?:셔틀|차량|버스|차)?\s*(?:에서)?\s*(?:내려|하차|도착)(?:요|줘|해)?`);
  const pk = take(ctx, pickRe);
  if (pk) {
    const c = readClock(pk[1]);
    if (c) shuttle.pickupTime = toHHMM(settle(c, kind, morningHint, notes, '셔틀'));
    if (pk[2]) shuttle.pickupPlace = pk[2].replace(/^(셔틀|차량|버스)\s*/, '');
  }
  const dr = take(ctx, dropRe);
  if (dr) {
    const c = readClock(dr[1]);
    if (c) shuttle.dropTime = toHHMM(settle(c, kind, morningHint, notes, '하차'));
    if (dr[2]) shuttle.dropPlace = dr[2];
  }
  if (phone && phoneOwner === '기사님') shuttle.phone = phone;
  const hasShuttle = Object.keys(shuttle).length > 0 || /셔틀|차량\s*운행|학원\s*차/.test(raw);
  take(ctx, /(셔틀|차량)\s*(있어|있음|운행|타고|이용)?/);

  // ── 반복 요일
  let days: number[] = [];
  let date: string | undefined;
  if (take(ctx, /매일|날마다/)) days = [0, 1, 2, 3, 4, 5, 6];
  else if (take(ctx, /평일(마다)?|주중/)) days = [1, 2, 3, 4, 5];
  else if (take(ctx, /주말(마다)?/)) days = [6, 0];
  else {
    // "매주 화요일", "월수금", "화·목", "월요일 수요일"
    const dm = take(ctx, new RegExp(String.raw`(?:매주\s*)?((?:[${DAY_CHARS}](?:요일)?(?:마다)?\s*[,·와과랑하고]*\s*){2,})`)) ??
      take(ctx, new RegExp(String.raw`매주\s*([${DAY_CHARS}])요일(?:마다)?`)) ??
      take(ctx, new RegExp(String.raw`([${DAY_CHARS}])요일마다`));
    if (dm) {
      const chars = dm[1].replace(/요일|마다|[,·와과랑하고\s]/g, '');
      days = [...new Set([...chars].map(dayIndex).filter((x) => x >= 0))];
    }
  }

  // ── 하루 날짜 (반복이 아닐 때)
  if (!days.length) {
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    let d: Date | null = null;
    let m: RegExpMatchArray | null;
    if ((m = take(ctx, /(\d+)\s*(분|시간)\s*(뒤|후)에?/))) {
      const t = new Date(now.getTime() + Number(m[1]) * (m[2] === '시간' ? 3600000 : 60000));
      return finish(t);
    }
    if ((m = take(ctx, /(\d{1,2})\s*월\s*(\d{1,2})\s*일/))) {
      d = new Date(now.getFullYear(), Number(m[1]) - 1, Number(m[2]));
      if (d < today) d.setFullYear(d.getFullYear() + 1);
    } else if ((m = take(ctx, /(\d+)\s*일\s*(뒤|후)에?/))) d = addDays(today, Number(m[1]));
    else if ((m = take(ctx, /오늘|금일/))) d = today;
    else if ((m = take(ctx, /내일/))) d = addDays(today, 1);
    else if ((m = take(ctx, /모레/))) d = addDays(today, 2);
    else if ((m = take(ctx, /글피/))) d = addDays(today, 3);
    else if ((m = take(ctx, new RegExp(String.raw`(이번\s*주|다음\s*주|담주|다다음\s*주)?\s*([${DAY_CHARS}])요일`)))) {
      const target = dayIndex(m[2]);
      const mondayOffset = (today.getDay() + 6) % 7; // 이번 주 월요일까지 며칠 전
      const thisMonday = addDays(today, -mondayOffset);
      const weekShift = !m[1] || /이번/.test(m[1]) ? 0 : /다다음/.test(m[1]) ? 14 : 7;
      d = addDays(thisMonday, weekShift + ((target + 6) % 7));
      if (!m[1] && d < today) d = addDays(d, 7);
    } else if ((m = take(ctx, /(\d{1,2})\s*일(?!\s*(뒤|후|전))/))) {
      d = new Date(now.getFullYear(), now.getMonth(), Number(m[1]));
      if (d < today) d.setMonth(d.getMonth() + 1);
    }
    if (d) date = toDateKey(d);
  }

  // ── 수업·일정 시간 "3시부터 4시까지", "3시 반", "1시간 동안"
  let start: number | null = null;
  let end: number | null = null;
  const range = take(ctx, new RegExp(clock + String.raw`\s*(?:부터|~|-|에서)\s*` + clock + String.raw`\s*(?:까지)?`));
  if (range) {
    const a = readClock(range[1]);
    const b = readClock(range[2]);
    if (a) start = settle(a, kind, morningHint, notes, '');
    if (b && start !== null) {
      end = b.marker ? b.min : b.min + (start >= 720 && b.min < 720 ? 720 : 0);
    }
  } else {
    const one = take(ctx, new RegExp(clock + String.raw`\s*(?:에|부터)?`));
    if (one) {
      const a = readClock(one[1]);
      if (a) start = settle(a, kind, morningHint, notes, '');
    } else {
      const part = take(ctx, /(아침|점심|저녁|오전|오후)/);
      if (part) {
        start = { 아침: 8 * 60, 점심: 12 * 60, 저녁: 19 * 60, 오전: 10 * 60, 오후: 15 * 60 }[part[1] as '아침'] ?? null;
        notes.push(`시간을 "${part[1]}"(${fromMin(start!)})로 잡았어요`);
      }
    }
  }
  const dur = take(ctx, /(\d+)\s*(분|시간)\s*(동안|짜리|수업)?/);
  if (dur && start !== null && end === null) end = start + Number(dur[1]) * (dur[2] === '시간' ? 60 : 1);

  if (start === null) {
    if (shuttle.pickupTime) {
      start = (Number(shuttle.pickupTime.slice(0, 2)) * 60 + Number(shuttle.pickupTime.slice(3))) + 20;
      notes.push('수업 시간이 없어서 셔틀 20분 뒤로 잡았어요');
    } else {
      start = 9 * 60;
      notes.push('시간을 말하지 않아서 오전 9시로 잡았어요');
    }
  }

  if (!days.length && !date) {
    const nowMin = now.getHours() * 60 + now.getMinutes();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    date = toDateKey(start > nowMin ? today : addDays(today, 1));
    if (start <= nowMin) notes.push('이미 지난 시간이라 내일로 잡았어요');
  }

  return build(start, end);

  function finish(at: Date): ParseResult {
    date = toDateKey(at);
    return build(at.getHours() * 60 + at.getMinutes(), null);
  }

  function build(startMin: number, endMin: number | null): ParseResult {
    // ── 장소 "OO에서" (셔틀 장소로 쓰이지 않은 것)
    let placeName: string | undefined;
    const pm = take(ctx, /([가-힣A-Za-z0-9]+)\s*에서/);
    if (pm) placeName = pm[1];

    // ── 제목: 남은 말에서 군더더기를 걷어 냅니다
    let title = ctx.s
      .replace(/(알려\s*줘|알려\s*주세요|알람\s*(맞춰|해)\s*줘|잡아\s*줘|추가해\s*줘|등록해\s*줘|넣어\s*줘|저장해\s*줘|기억해\s*줘|해\s*줘|해\s*주세요|깨워\s*줘)/g, ' ')
      .replace(/\s(에|은|는|이|가|을|를|도|랑|하고|까지|부터|일정|예약해|있어|있음|가요|가야\s*해|가야돼|가)\s/g, ' ')
      .replace(/\s(에|은|는|을|를)\s/g, ' ')
      .replace(/(셔틀|차량)\s*$/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    title = title.replace(/^(그리고|또|아|음)\s*/, '').replace(/\s*(이고|이야|입니다|이에요|예요)$/, '');
    if (!title) title = /깨워|기상|일어나/.test(raw) ? '기상' : kind === 'study' ? '공부' : kind === 'academy' ? '학원' : '일정';

    const draft: Omit<Item, 'id'> = {
      kind,
      title,
      days,
      date: days.length ? undefined : date,
      start: fromMin(startMin),
      end: endMin !== null ? fromMin(endMin) : undefined,
      place: placeName,
      phone: phone && phoneOwner !== '기사님' ? phone : undefined,
      shuttle: hasShuttle ? shuttle : undefined,
      remindMins,
      alarm: true,
    };
    return { draft, notes };
  }
}

/** 확인 카드·음성 안내용 한 줄 요약 */
export function describe(d: Omit<Item, 'id'>): string {
  const when = d.days.length ? `매주 ${d.days.length === 7 ? '매일' : d.days.map((x) => WEEKDAY[x]).join('·')}` : d.date ?? '';
  const [h, m] = d.start.split(':').map(Number);
  const time = `${h < 12 ? '오전' : '오후'} ${h % 12 || 12}시${m ? ` ${m}분` : ''}`;
  return `${when} ${time} ${d.title}`.replace(/\s+/g, ' ').trim();
}

export { pad };
