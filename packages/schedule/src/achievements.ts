import { addDays, fromDateKey, occursOn, toDateKey, toMin } from './time';
import { dayComplete, type DoneMap } from './rewards';
import type { Item } from './types';

/**
 * 도전 배지 — 체크한 기록만으로 저절로 열립니다.
 * 돈·스티커 대신 "해냈다"는 기록을 모으는 방식이에요. 저장할 것이 따로 없어요.
 */
export interface Achievement {
  id: string;
  emoji: string;
  title: string;
  /** 아이가 읽는 한 줄 설명 */
  how: string;
  now: number;
  goal: number;
  earned: boolean;
  /** 배지를 따면 받는 코인 */
  coins: number;
}

export interface AchievementStats {
  checks: number;
  morning: number;
  academy: number;
  study: number;
  fullDays: number;
  bestStreak: number;
  streak: number;
  fullWeeks: number;
  monthFull: number;
}

/** 체크 기록을 날짜 순으로 훑어 숫자를 셉니다. */
export function achievementStats(items: Item[], done: DoneMap, today: string): AchievementStats {
  const byId = new Map(items.map((i) => [i.id, i]));
  const s: AchievementStats = { checks: 0, morning: 0, academy: 0, study: 0, fullDays: 0, bestStreak: 0, streak: 0, fullWeeks: 0, monthFull: 0 };
  const keys = Object.keys(done).filter((k) => k <= today && (done[k]?.length ?? 0) > 0).sort();
  for (const k of keys) {
    for (const id of done[k]) {
      const it = byId.get(id);
      if (!it) continue;
      s.checks++;
      if (toMin(it.start) < 12 * 60) s.morning++;
      if (it.kind === 'academy') s.academy++;
      if (it.kind === 'study') s.study++;
    }
  }
  if (!keys.length) return s;

  // 연속 기록: 일정이 있는 날만 셉니다. 오늘은 아직 끝나지 않았으니 못 했어도 끊지 않아요.
  let run = 0;
  let weekAll = true;
  let weekHas = false;
  const month = today.slice(0, 7);
  for (let d = fromDateKey(keys[0]); toDateKey(d) <= today; d = addDays(d, 1)) {
    const k = toDateKey(d);
    const has = items.some((i) => occursOn(i, k));
    if (has) {
      const full = dayComplete(items, done, k);
      if (full) {
        s.fullDays++;
        run++;
        if (k.startsWith(month)) s.monthFull++;
      } else if (k !== today) run = 0;
      weekHas = true;
      if (!full && k !== today) weekAll = false;
      s.bestStreak = Math.max(s.bestStreak, run);
    }
    if (d.getDay() === 0) {
      // 일요일에 한 주를 마감합니다 (월~일)
      if (weekHas && weekAll && k !== today) s.fullWeeks++;
      weekAll = true;
      weekHas = false;
    }
  }
  s.streak = run;
  return s;
}

const DEFS: { id: string; emoji: string; title: string; how: string; goal: number; coins: number; of: (s: AchievementStats) => number }[] = [
  { id: 'first', coins: 1, emoji: '🌱', title: '첫 체크', how: '일정을 하나 끝내고 체크해 봐요', goal: 1, of: (s) => s.checks },
  { id: 'day', coins: 2, emoji: '⭐', title: '하루 완성', how: '하루 일정을 모두 체크해요', goal: 1, of: (s) => s.fullDays },
  { id: 'streak3', coins: 3, emoji: '🔥', title: '3일 연속', how: '사흘 내내 하루 완성', goal: 3, of: (s) => s.bestStreak },
  { id: 'morning', coins: 3, emoji: '🌅', title: '아침 준비왕', how: '아침 일정을 10번 체크해요', goal: 10, of: (s) => s.morning },
  { id: 'week', coins: 5, emoji: '🏅', title: '일주일 완주', how: '한 주 동안 일정 있는 날을 모두 완성', goal: 1, of: (s) => s.fullWeeks },
  { id: 'academy', coins: 5, emoji: '🎒', title: '척척 출석', how: '학원에 20번 다녀와요', goal: 20, of: (s) => s.academy },
  { id: 'study', coins: 5, emoji: '📚', title: '꾸준한 공부', how: '집 공부를 15번 해요', goal: 15, of: (s) => s.study },
  { id: 'streak7', coins: 7, emoji: '🚀', title: '7일 연속', how: '일주일 내내 하루 완성', goal: 7, of: (s) => s.bestStreak },
  { id: 'month', coins: 10, emoji: '🌕', title: '이달의 꾸준왕', how: '이번 달에 하루 완성 15번', goal: 15, of: (s) => s.monthFull },
  { id: 'days30', coins: 10, emoji: '🏆', title: '완성한 날 30일', how: '하루 완성을 모두 30번', goal: 30, of: (s) => s.fullDays },
  { id: 'checks100', coins: 10, emoji: '💯', title: '체크 100번', how: '일정을 모두 100번 체크해요', goal: 100, of: (s) => s.checks },
  { id: 'weeks4', coins: 15, emoji: '👑', title: '한 달 완주', how: '일주일 완주를 4번', goal: 4, of: (s) => s.fullWeeks },
];

export function achievements(items: Item[], done: DoneMap, today: string): { list: Achievement[]; stats: AchievementStats; next?: Achievement } {
  const stats = achievementStats(items, done, today);
  const list = DEFS.map(({ of, ...d }) => {
    const now = Math.min(d.goal, of(stats));
    return { ...d, now, earned: now >= d.goal };
  });
  // 다음 도전: 아직 못 딴 것 중 가장 가까운 것
  const next = list.filter((a) => !a.earned).sort((a, b) => b.now / b.goal - a.now / a.goal)[0];
  return { list, stats, next };
}

/* ── 코인과 세 개의 통: 경제 습관 ──
 * 하루 완성 1코인 + 배지 코인 → 아이가 직접 모으기·쓰기·나누기 통에 나눠 넣어요.
 * 모으기 통에는 꿈 목표가 있고, 일주일마다 이자가 붙어요.
 */
export type Jar = 'save' | 'spend' | 'share';
export const JARS: Record<Jar, { emoji: string; label: string; hint: string }> = {
  save: { emoji: '🐷', label: '모으기', hint: '꿈 목표를 위해 모아요. 일주일마다 이자가 붙어요' },
  spend: { emoji: '🍭', label: '쓰기', hint: '지금 갖고 싶은 작은 것에 써요' },
  share: { emoji: '💝', label: '나누기', hint: '친구·가족·도움이 필요한 곳에 나눠요' },
};

export interface Bank {
  save: number;
  spend: number;
  share: number;
  /** 통에 넣은 코인 합계 (받은 코인 − 넣은 코인 = 아직 안 나눈 코인) */
  put: number;
  /** 모으기 통의 꿈 목표 */
  goal?: { title: string; price: number };
  /** 이자를 마지막으로 계산한 주 (월요일 dateKey) */
  interestWeek?: string;
  /** 최근 기록 (최대 30개) */
  log: { at: string; text: string }[];
}
export const EMPTY_BANK: Bank = { save: 0, spend: 0, share: 0, put: 0, log: [] };

/** 이자: 모으기 통 10코인마다 일주일에 1코인 */
export const interestOf = (save: number) => Math.floor(save / 10);

/** 지금까지 받은 코인: 하루 완성마다 1코인 + 딴 배지의 코인 */
export function coinsEarned(list: Achievement[], stats: AchievementStats): number {
  return stats.fullDays + list.filter((a) => a.earned).reduce((n, a) => n + a.coins, 0);
}
