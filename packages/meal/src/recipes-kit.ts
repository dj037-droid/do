import type { AgeGroup, Allergen, FoodGroup, IngredientCategory, MealTime, ProteinSource, Recipe } from './types';

/**
 * 레시피를 짧게 적기 위한 도우미 (3차 메뉴부터 사용).
 * - 재료: '이름|양|분류' (분류: 채 육 달 곡 양 과 기)
 * - 알레르기: 'soy wheat sesame' 처럼 띄어쓰기로
 * - 영양: [kcal, 단백질g, 탄수화물g, 지방g, 나트륨mg] 어른 1인분 추정치
 * - 식품군: 'grain:1 protein:1 veg:1'
 */
const CAT: Record<string, IngredientCategory> = {
  채: '채소',
  육: '육류·생선',
  달: '달걀·유제품',
  곡: '곡류·면',
  양: '양념',
  과: '과일',
  기: '기타',
};

const ALL: AgeGroup[] = ['toddler', 'child', 'teen', 'adult'];

export interface Short {
  id: string;
  title: string;
  emoji: string;
  /** 'b' 아침, 'd' 저녁, 'bd' 둘 다 */
  meals: 'b' | 'd' | 'bd';
  min: number;
  /** 그대로 먹을 수 있는 가장 어린 그룹 (기본: 유아부터) */
  from?: 'toddler' | 'child';
  /** [몇 번째 단계 뒤(0부터), 생후 몇 개월부터, 안내] */
  split?: [number, number, string];
  al?: string;
  adapt?: Partial<Record<Allergen, string>>;
  ing: string[];
  steps: string[];
  tags: string[];
  n: [number, number, number, number, number];
  food: string;
  pro: ProteinSource;
  rice?: boolean;
}

export function make(s: Short): Recipe {
  const meals: MealTime[] = s.meals === 'b' ? ['breakfast'] : s.meals === 'd' ? ['dinner'] : ['breakfast', 'dinner'];
  const food: Partial<Record<FoodGroup, number>> = {};
  for (const part of s.food.split(/\s+/).filter(Boolean)) {
    const [k, v] = part.split(':');
    food[k as FoodGroup] = Number(v);
  }
  return {
    id: s.id,
    title: s.title,
    emoji: s.emoji,
    meals,
    minutes: s.min,
    groups: s.from === 'child' ? ALL.slice(1) : ALL,
    split: s.split
      ? {
          afterStep: s.split[0],
          groups: s.from === 'child' ? ['baby', 'toddler'] : ['baby'],
          babyFromMonths: s.split[1],
          note: s.split[2],
        }
      : undefined,
    allergens: (s.al ?? '').split(/\s+/).filter(Boolean) as Allergen[],
    adaptable: s.adapt ? (Object.entries(s.adapt) as [Allergen, string][]).map(([allergen, how]) => ({ allergen, how })) : undefined,
    ingredients: s.ing.map((x) => {
      const [name, amount, c] = x.split('|');
      return { name, amount, category: CAT[c] ?? '기타' };
    }),
    steps: s.steps,
    tags: s.tags,
    nutrition: { kcal: s.n[0], protein: s.n[1], carbs: s.n[2], fat: s.n[3], sodium: s.n[4] },
    food,
    protein: s.pro,
    withRice: s.rice,
  };
}
