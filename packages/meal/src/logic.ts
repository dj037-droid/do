import { RECIPES } from './recipes';
import type { AgeGroup, DayPlan, Ingredient, IngredientCategory, MealTime, Member, Recipe } from './types';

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

export function serveKind(recipe: Recipe, member: Member): ServeKind {
  if (recipe.allergens.some((a) => member.allergies.includes(a))) return 'allergy';
  const group = ageGroup(member);
  if (recipe.groups.includes(group)) return 'direct';
  const split = recipe.split;
  if (split && split.groups.includes(group)) {
    if (group !== 'baby' || (member.ageMonths ?? 0) >= (split.babyFromMonths ?? 0)) return 'split';
  }
  return 'not-suitable';
}

/** 가족 전체에 대한 점수. null이면 추천하지 않음(알레르기 등). */
export function familyScore(recipe: Recipe, members: Member[]): number | null {
  const eaters = members.filter(eatsMeals);
  let score = 0;
  for (const m of eaters) {
    const kind = serveKind(recipe, m);
    if (kind === 'allergy') return null;
    if (kind === 'direct') score += 10;
    else if (kind === 'split') score += 12; // 한 번 요리로 아기 몫까지 해결되면 가산점
    else if (ageGroup(m) !== 'baby') return null; // 아기 외 가족이 못 먹는 메뉴는 제외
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
): Recipe[] {
  const scored = recipes
    .filter((r) => r.meals.includes(meal))
    .map((r) => ({ r, s: familyScore(r, members) }))
    .filter((x): x is { r: Recipe; s: number } => x.s !== null);
  const max = Math.max(0, ...scored.map((x) => x.s));
  return scored
    .map((x) => ({ ...x, k: (x.s === max ? 0 : 1) * 1e10 + hash(seed + x.r.id) }))
    .sort((a, b) => a.k - b.k)
    .slice(0, count)
    .map((x) => x.r);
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

/** 오늘부터 7일 식단. 같은 주에 같은 메뉴가 최대한 반복되지 않게 고릅니다. */
export function buildWeekPlan(members: Member[], start: Date, salt = ''): DayPlan[] {
  const used = new Set<string>();
  const pick = (meal: MealTime, seed: string) => {
    const list = recommend(members, meal, seed, 99);
    const fresh = list.find((r) => !used.has(r.id)) ?? list[0];
    if (fresh) used.add(fresh.id);
    return fresh?.id ?? '';
  };
  const days: DayPlan[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    const key = toDateKey(d);
    days.push({
      date: key,
      breakfast: pick('breakfast', `${salt}${key}b`),
      dinner: pick('dinner', `${salt}${key}d`),
    });
  }
  return days;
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
        const item = map.get(ing.name) ?? { key: ing.name, name: ing.name, category: ing.category, uses: [] };
        item.uses.push({ recipe: r.title, amount: ing.amount });
        map.set(ing.name, item);
      });
    }
  }
  return [...map.values()].sort(
    (a, b) => CATEGORY_ORDER.indexOf(a.category) - CATEGORY_ORDER.indexOf(b.category) || a.name.localeCompare(b.name, 'ko'),
  );
}
