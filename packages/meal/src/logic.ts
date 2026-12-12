import { shopQuery } from './shop';
import { dislikedBy } from './dislikes';
import { RECIPES } from './recipes';
import { planBalancedWeek, type Candidate } from './nutrition';
import type { AgeGroup, Allergen, DayPlan, Ingredient, IngredientCategory, MealTime, Member, Recipe } from './types';

export const GROUP_LABEL: Record<AgeGroup, string> = {
  baby: '이유식',
  toddler: '유아',
  child: '어린이',
  teen: '청소년',
  adult: '어른',
};

/** 이유식을 시작하지 않은 아기(6개월 미만)는 식단 계산에서 빼요. */
export const SOLID_FOOD_FROM_MONTHS = 6;

export function ageGroup(member: Member): AgeGroup {
  const m = member.ageMonths;
  if (m === undefined) return 'adult';
  if (m < 12) return 'baby';
  if (m < 84) return 'toddler';
  if (m < 156) return 'child';
  if (m < 228) return 'teen';
  return 'adult';
}

export function ageText(member: Member): string {
  const m = member.ageMonths;
  if (m === undefined) return '어른';
  if (m < 36) return `${m}개월`;
  return `${Math.floor(m / 12)}세`;
}

export const eatsMeals = (member: Member) =>
  member.ageMonths === undefined || member.ageMonths >= SOLID_FOOD_FROM_MONTHS;

export type ServeKind = 'direct' | 'split' | 'allergy' | 'not-suitable';

/** 이 가족이 피해야 하는데, 빼거나 바꿀 수 없는 알레르기 재료 */
export function blockingAllergens(recipe: Recipe, member: Member): Allergen[] {
  return recipe.allergens.filter(
    (a) => member.allergies.includes(a) && !recipe.adaptable?.some((x) => x.allergen === a),
  );
}

/** 이 가족을 위해 빼거나 바꿔야 하는 재료 안내 */
export function adaptations(recipe: Recipe, member: Member): { allergen: Allergen; how: string }[] {
  return (recipe.adaptable ?? []).filter((x) => member.allergies.includes(x.allergen));
}

export function serveKind(recipe: Recipe, member: Member): ServeKind {
  if (blockingAllergens(recipe, member).length) return 'allergy';
  const group = ageGroup(member);
  if (recipe.groups.includes(group)) return 'direct';
  const split = recipe.split;
  if (split && split.groups.includes(group)) {
    if (group !== 'baby' || (member.ageMonths ?? 0) >= (split.babyFromMonths ?? 0)) return 'split';
  }
  return 'not-suitable';
}

/**
 * 가족 전체에 대한 점수. null이면 추천하지 않음.
 * skipAllergic: 모든 메뉴가 막힐 때, 알레르기 가족 몫은 따로 준비한다고 보고 계산합니다.
 */
export function familyScore(recipe: Recipe, members: Member[], skipAllergic = false, relaxDislikes = false): number | null {
  const eaters = members.filter(eatsMeals);
  // 가족 누구라도 안 먹는 음식이 들어 있으면 추천하지 않습니다 (맞는 메뉴가 하나도 없을 때만 relaxDislikes로 풉니다).
  if (!relaxDislikes && dislikedBy(recipe, eaters).length) return null;
  let score = 0;
  for (const m of eaters) {
    const kind = serveKind(recipe, m);
    if (kind === 'allergy') {
      if (skipAllergic) continue;
      return null;
    }
    if (kind === 'direct') score += 10;
    else if (kind === 'split') score += 12; // 한 번 요리로 아기 몫까지 해결되면 가산점
    else if (ageGroup(m) !== 'baby') return null; // 아기 외 가족이 못 먹는 메뉴는 제외
    if (adaptations(recipe, m).length) score -= 1; // 재료를 바꿔야 하면 살짝 뒤로
  }
  return score;
}

function hash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** 날짜·끼니별로 매일 바뀌지만 같은 날에는 고정되는 추천 목록 */
export function recommend(
  members: Member[],
  meal: MealTime,
  seed: string,
  count = 3,
  recipes: Recipe[] = RECIPES,
  skipAllergic = false,
  relaxDislikes = false,
): Recipe[] {
  const scored = recipes
    .filter((r) => r.meals.includes(meal))
    .map((r) => ({ r, s: familyScore(r, members, skipAllergic, relaxDislikes) }))
    .filter((x): x is { r: Recipe; s: number } => x.s !== null);
  return scored
    .map((x) => ({ ...x, k: -x.s * 1e10 + hash(seed + x.r.id) }))
    .sort((a, b) => a.k - b.k)
    .slice(0, count)
    .map((x) => x.r);
}

/**
 * 추천하되, 알레르기 때문에 하나도 없으면 알레르기 가족 몫을 따로 준비하는 메뉴로 대신합니다.
 * separate: 따로 준비해야 하는 가족(빈 배열이면 온 가족이 함께 먹을 수 있음)
 */
export function recommendSafe(
  members: Member[],
  meal: MealTime,
  seed: string,
  count = 3,
): { list: Recipe[]; separate: Member[] } {
  const strict = recommend(members, meal, seed, count);
  if (strict.length) return { list: strict, separate: [] };
  let list = recommend(members, meal, seed, count, RECIPES, true);
  if (!list.length) list = recommend(members, meal, seed, count, RECIPES, true, true);
  const separate = members.filter((m) => eatsMeals(m) && list.length > 0 && list.every((r) => serveKind(r, m) === 'allergy'));
  return { list, separate };
}

export function toDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function dateLabel(key: string): string {
  const [y, m, d] = key.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  const week = ['일', '월', '화', '수', '목', '금', '토'][date.getDay()];
  return `${m}월 ${d}일 (${week})`;
}

/** 이 가족이 먹을 수 있는 끼니 후보 (알레르기로 하나도 없으면 알레르기 가족 몫은 따로 준비하는 것으로 봅니다) */
export function candidates(members: Member[], meal: MealTime): Candidate[] {
  const list = (skip: boolean, relax = false) =>
    RECIPES.filter((r) => r.meals.includes(meal))
      .map((r) => ({ r, fam: familyScore(r, members, skip, relax) }))
      .filter((x): x is Candidate => x.fam !== null);
  // 1) 알레르기·비선호 모두 지킴 → 2) 알레르기 가족 몫만 따로 → 3) 그래도 없으면 비선호를 풉니다 (알레르기는 끝까지 지킴)
  const strict = list(false);
  if (strict.length) return strict;
  const skip = list(true);
  return skip.length ? skip : list(true, true);
}

/**
 * 오늘부터 7일 식단. 영양 균형에 맞춰 짭니다.
 * - 하루 두 끼(아침·저녁)가 함께 곡류·단백질·채소를 채우고, 과일·유제품도 되도록 넣어요.
 * - 생선 주 2번 이상, 콩·두부 주 2번 이상, 소·돼지고기는 주 4번 이하로 돌려요.
 * - 같은 날 같은 단백질, 같은 주에 같은 메뉴, 두 끼 모두 짠 날은 피해요.
 */
export function buildWeekPlan(members: Member[], start: Date, salt = ''): DayPlan[] {
  const dates: string[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    dates.push(toDateKey(d));
  }
  return planBalancedWeek(dates, candidates(members, 'breakfast'), candidates(members, 'dinner'), salt || dates[0]);
}

export interface ShoppingItem {
  key: string;
  name: string;
  category: IngredientCategory;
  uses: { recipe: string; amount: string }[];
}

export const CATEGORY_ORDER: IngredientCategory[] = ['채소', '과일', '육류·생선', '달걀·유제품', '곡류·면', '기타', '양념'];

export function shoppingList(plan: DayPlan[], recipes: Recipe[] = RECIPES): ShoppingItem[] {
  const map = new Map<string, ShoppingItem>();
  for (const day of plan) {
    for (const id of [day.breakfast, day.dinner]) {
      const r = recipes.find((x) => x.id === id);
      if (!r) continue;
      r.ingredients.forEach((ing: Ingredient) => {
        // '소고기(국거리)'·'손질 새우'·'닭가슴살(익힌 것)'처럼 같은 재료를 한 줄로 모읍니다.
        const name = shopQuery(ing.name);
        const item = map.get(name) ?? { key: name, name, category: ing.category, uses: [] };
        item.uses.push({ recipe: r.title, amount: ing.amount });
        map.set(name, item);
      });
    }
  }
  return [...map.values()].sort(
    (a, b) => CATEGORY_ORDER.indexOf(a.category) - CATEGORY_ORDER.indexOf(b.category) || a.name.localeCompare(b.name, 'ko'),
  );
}

/** 받침에 맞춰 조사를 고릅니다. josa('아빠', '을', '를') → '아빠를' */
export function josa(word: string, withBatchim: string, without: string): string {
  const code = word.charCodeAt(word.length - 1) - 0xac00;
  if (code < 0 || code > 11171) return `${word}${withBatchim}(${without})`;
  return word + (code % 28 ? withBatchim : without);
}

/**
 * 장보기용 총량. 단위가 같고 숫자로 읽히면 더해서 하나로 보여 주고,
 * 분수 합은 넉넉하게 0.5 단위로 올립니다 (1/3개 + 1/2개 → 약 1개).
 * 단위가 섞이거나 "약간"처럼 숫자가 아니면 그대로 나열합니다.
 */
export function totalAmount(amounts: string[]): string {
  const parsed = amounts.map((a) => {
    const m = a.trim().match(/^(\d+(?:\.\d+)?)(?:\/(\d+))?\s*(\D+)$/);
    return m ? { n: m[2] ? Number(m[1]) / Number(m[2]) : Number(m[1]), unit: m[3].trim() } : null;
  });
  if (parsed.some((p) => !p) && new Set(amounts).size === 1) return amounts[0];
  if (amounts.length < 2 || parsed.some((p) => !p) || new Set(parsed.map((p) => p!.unit)).size > 1) {
    return amounts.join(' + ');
  }
  const sum = parsed.reduce((s, p) => s + p!.n, 0);
  const unit = parsed[0]!.unit;
  if (Number.isInteger(Math.round(sum * 1000) / 1000)) return `${Math.round(sum)}${unit}`;
  return `약 ${Math.ceil(sum * 2) / 2}${unit}`;
}

/** 날짜 줄에 쓰는 조각: 요일 한 글자, 날짜 숫자, 월 */
export function dayParts(key: string): { weekday: string; day: string; month: number } {
  const [y, m, d] = key.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return { weekday: ['일', '월', '화', '수', '목', '금', '토'][date.getDay()], day: String(d), month: m };
}
