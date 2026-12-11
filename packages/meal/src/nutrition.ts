import { recipeById } from './recipes';
import type { DayPlan, FoodGroup, Member, ProteinSource, Recipe } from './types';

/**
 * 영양 균형 기준 (집에서 먹는 아침·저녁 두 끼 기준. 점심은 학교·회사 급식으로 봅니다)
 * - 보건복지부「한국인 영양소 섭취기준」의 식품구성자전거를 바탕으로 한 단순화한 목표입니다.
 * - 생선은 주 2번 이상, 콩·두부는 주 2번 이상, 소·돼지고기는 주 4번 이하를 목표로 합니다.
 * - 과일·유제품이 끼니에 없으면 간식으로 곁들이도록 알려 줍니다.
 */
export const FOOD_LABEL: Record<FoodGroup, { name: string; emoji: string }> = {
  grain: { name: '곡류', emoji: '🍚' },
  protein: { name: '단백질', emoji: '🍖' },
  veg: { name: '채소', emoji: '🥦' },
  fruit: { name: '과일', emoji: '🍎' },
  dairy: { name: '유제품', emoji: '🥛' },
};
export const FOOD_ORDER: FoodGroup[] = ['grain', 'protein', 'veg', 'fruit', 'dairy'];

/** 하루 두 끼에서 채우고 싶은 횟수 */
export const DAY_TARGET: Record<FoodGroup, number> = { grain: 2, protein: 2, veg: 2, fruit: 1, dairy: 1 };

export const PROTEIN_LABEL: Record<ProteinSource, string> = {
  beef: '소고기',
  pork: '돼지고기',
  chicken: '닭고기',
  fish: '생선',
  seafood: '해산물',
  egg: '달걀',
  tofu: '콩·두부',
  none: '없음',
};

export const WEEK_GOAL = { fish: 2, tofu: 2, redMax: 4 };

/** 부족한 식품군을 채우는 곁들임 */
export const SIDE_SUGGESTION: Record<FoodGroup, string> = {
  grain: '🍞 밥이나 빵 조금 곁들이기',
  protein: '🥚 삶은 달걀 하나',
  veg: '🥗 나물·쌈채소 반찬',
  fruit: '🍎 제철 과일 한 접시',
  dairy: '🥛 우유·요거트 한 컵',
};

const isFishy = (p: ProteinSource) => p === 'fish' || p === 'seafood';
const isRed = (p: ProteinSource) => p === 'beef' || p === 'pork';

export interface DayBalance {
  groups: Record<FoodGroup, number>;
  missing: FoodGroup[];
  kcal: number;
  sodium: number;
}

export function dayBalance(recipes: (Recipe | undefined)[]): DayBalance {
  const groups: Record<FoodGroup, number> = { grain: 0, protein: 0, veg: 0, fruit: 0, dairy: 0 };
  let kcal = 0;
  let sodium = 0;
  for (const r of recipes) {
    if (!r) continue;
    for (const g of FOOD_ORDER) groups[g] += r.food[g] ?? 0;
    kcal += r.nutrition.kcal;
    sodium += r.nutrition.sodium;
  }
  // 반 칸(0.5)도 "조금 들어 있음"으로 봅니다. 과일·유제품은 반이라도 있으면 채운 것으로 칩니다.
  const missing = FOOD_ORDER.filter((g) => (g === 'fruit' || g === 'dairy' ? groups[g] < 0.5 : groups[g] < DAY_TARGET[g] - 0.5));
  return { groups, missing, kcal, sodium };
}

export interface WeekBalance {
  fish: number;
  tofu: number;
  red: number;
  vegDays: number;
  days: number;
  counts: Partial<Record<ProteinSource, number>>;
}

export function weekBalance(plan: DayPlan[]): WeekBalance {
  const counts: Partial<Record<ProteinSource, number>> = {};
  let vegDays = 0;
  for (const d of plan) {
    const rs = [recipeById(d.breakfast), recipeById(d.dinner)];
    for (const r of rs) if (r && r.protein !== 'none') counts[r.protein] = (counts[r.protein] ?? 0) + 1;
    if (dayBalance(rs).groups.veg >= 1.5) vegDays++;
  }
  return {
    fish: (counts.fish ?? 0) + (counts.seafood ?? 0),
    tofu: counts.tofu ?? 0,
    red: (counts.beef ?? 0) + (counts.pork ?? 0),
    vegDays,
    days: plan.length,
    counts,
  };
}

/**
 * 나이별 1인분 양 (어른 1인분 대비). 한국인 영양소 섭취기준의 연령별 에너지 필요량을 단순화했습니다.
 * 아기(12개월 미만)는 이유식 몫을 따로 안내하므로 여기서는 다루지 않습니다.
 */
export function portionText(member: Member): string | null {
  const m = member.ageMonths;
  if (m === undefined) return null;
  if (m < 12) return null;
  if (m < 36) return '어른의 약 1/3';
  if (m < 72) return '어른의 약 1/2';
  if (m < 108) return '어른의 약 2/3';
  if (m < 144) return '어른의 약 3/4';
  return '어른과 비슷하게';
}

// ───────── 균형 잡힌 일주일 식단 짜기 ─────────

interface Ctx {
  /** 이번 주에 이미 쓴 메뉴 횟수 */
  used: Map<string, number>;
  fish: number;
  tofu: number;
  red: number;
  /** 같은 날 다른 끼니 */
  other?: Recipe;
  /** 전날 저녁 */
  yesterday?: Recipe;
}

function hash01(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967296;
}

/** 한 끼 후보 점수: 높을수록 좋아요. fam = 가족 적합 점수 */
export function slotScore(r: Recipe, fam: number, ctx: Ctx, seed: string): number {
  let s = fam * 0.5 + hash01(seed + r.id) * 12; // 무작위 몫을 크게 해 매주 메뉴가 고르게 돌아가게. 아기 몫까지 한 번에 되는(덜어내기) 메뉴를 더 우선
  s -= (ctx.used.get(r.id) ?? 0) * 20; // 같은 주에 같은 메뉴는 되도록 피하기
  // 하루 두 끼가 함께 식품군을 채우도록
  const have = dayBalance([ctx.other]).groups;
  for (const g of FOOD_ORDER) {
    const need = Math.max(0, DAY_TARGET[g] - have[g]);
    const add = Math.min(r.food[g] ?? 0, need);
    s += add * (g === 'fruit' || g === 'dairy' ? 5 : 3);
  }
  if (ctx.other && r.protein !== 'none' && r.protein === ctx.other.protein) s -= 12; // 같은 날 같은 단백질 피하기
  if (ctx.yesterday && r.protein !== 'none' && r.protein === ctx.yesterday.protein) s -= 3;
  if (ctx.other && r.id === ctx.other.id) s -= 50;
  if (isFishy(r.protein) && ctx.fish < WEEK_GOAL.fish) s += 6;
  if (r.protein === 'tofu' && ctx.tofu < WEEK_GOAL.tofu) s += 5;
  if (isRed(r.protein) && ctx.red >= WEEK_GOAL.redMax) s -= 10;
  if (ctx.other && r.nutrition.sodium + ctx.other.nutrition.sodium > 1900) s -= 8; // 두 끼 모두 짜지 않게
  return s;
}

function addToCtx(ctx: Ctx, r: Recipe) {
  ctx.used.set(r.id, (ctx.used.get(r.id) ?? 0) + 1);
  if (isFishy(r.protein)) ctx.fish++;
  if (r.protein === 'tofu') ctx.tofu++;
  if (isRed(r.protein)) ctx.red++;
}

/** 완성된 한 주 식단의 균형 점수 (여러 번 짜 보고 가장 좋은 것을 고를 때 씁니다) */
export function weekScore(plan: DayPlan[]): number {
  let s = 0;
  for (const d of plan) {
    const b = dayBalance([recipeById(d.breakfast), recipeById(d.dinner)]);
    for (const g of FOOD_ORDER) s += Math.min(b.groups[g], DAY_TARGET[g]) / DAY_TARGET[g];
    if (b.sodium > 1900) s -= 1;
  }
  const w = weekBalance(plan);
  s += Math.min(w.fish, WEEK_GOAL.fish) * 1.5 + Math.min(w.tofu, WEEK_GOAL.tofu) * 1.2;
  s -= Math.max(0, w.red - WEEK_GOAL.redMax) * 2;
  const ids = plan.flatMap((d) => [d.breakfast, d.dinner]).filter(Boolean);
  s -= (ids.length - new Set(ids).size) * 1.5;
  return s;
}

export type Candidate = { r: Recipe; fam: number };

/** 후보 목록으로 한 주를 짭니다. 여러 번 짜 보고 균형 점수가 가장 높은 식단을 고릅니다. */
export function planBalancedWeek(
  dates: string[],
  breakfast: Candidate[],
  dinner: Candidate[],
  salt: string,
  tries = 8,
): DayPlan[] {
  let best: DayPlan[] = [];
  let bestScore = -Infinity;
  for (let t = 0; t < tries; t++) {
    const ctx: Ctx = { used: new Map(), fish: 0, tofu: 0, red: 0 };
    const days: DayPlan[] = [];
    let yesterday: Recipe | undefined;
    for (const date of dates) {
      const pick = (list: Candidate[], other: Recipe | undefined, tag: string) => {
        let top: Recipe | undefined;
        let topS = -Infinity;
        for (const c of list) {
          const sc = slotScore(c.r, c.fam, { ...ctx, other, yesterday }, `${salt}|${t}|${date}${tag}`);
          if (sc > topS) (topS = sc), (top = c.r);
        }
        if (top) addToCtx(ctx, top);
        return top;
      };
      const b = pick(breakfast, undefined, 'b');
      const d = pick(dinner, b, 'd');
      days.push({ date, breakfast: b?.id ?? '', dinner: d?.id ?? '' });
      yesterday = d;
    }
    const sc = weekScore(days);
    if (sc > bestScore) (bestScore = sc), (best = days);
  }
  return best;
}

/** 식단의 한 칸을 바꿀 때: 나머지 식단과 균형이 맞는 메뉴를 고릅니다 (지금 메뉴 제외). */
export function bestForSlot(plan: DayPlan[], date: string, meal: 'breakfast' | 'dinner', list: Candidate[], seed: string): Recipe | undefined {
  const ctx: Ctx = { used: new Map(), fish: 0, tofu: 0, red: 0 };
  const idx = plan.findIndex((d) => d.date === date);
  plan.forEach((d, i) => {
    for (const m of ['breakfast', 'dinner'] as const) {
      if (i === idx && m === meal) continue;
      const r = recipeById(d[m]);
      if (r) addToCtx(ctx, r);
    }
  });
  const day = plan[idx];
  const current = day?.[meal];
  ctx.other = recipeById(meal === 'breakfast' ? day?.dinner ?? '' : day?.breakfast ?? '');
  ctx.yesterday = idx > 0 ? recipeById(plan[idx - 1].dinner) : undefined;
  const ranked = list
    .filter((c) => c.r.id !== current)
    .map((c) => ({ r: c.r, s: slotScore(c.r, c.fam, ctx, seed) }))
    .sort((a, b) => b.s - a.s);
  // 상위 3개 중에서 골라 누를 때마다 조금씩 다른 메뉴가 나오게 합니다.
  const top = ranked.slice(0, 3);
  return top.length ? top[Math.floor(hash01(seed) * top.length)].r : undefined;
}
