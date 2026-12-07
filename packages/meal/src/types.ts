export type MealTime = 'breakfast' | 'dinner';

/** 연령 그룹: 이유식(<12개월), 유아(1~6세), 어린이(7~12세), 청소년(13~18세), 어른 */
export type AgeGroup = 'baby' | 'toddler' | 'child' | 'teen' | 'adult';

export type Allergen =
  | 'egg'
  | 'milk'
  | 'wheat'
  | 'soy'
  | 'peanut'
  | 'treenut'
  | 'shellfish'
  | 'fish'
  | 'sesame';

export type IngredientCategory = '채소' | '육류·생선' | '달걀·유제품' | '곡류·면' | '양념' | '과일' | '기타';

export interface Ingredient {
  name: string;
  amount: string;
  category: IngredientCategory;
}

export interface Recipe {
  id: string;
  title: string;
  emoji: string;
  meals: MealTime[];
  minutes: number;
  /** 그대로 먹을 수 있는 연령 그룹 */
  groups: AgeGroup[];
  /** 덜어내기로 아기·유아 몫을 만들 수 있는 경우의 안내 */
  split?: {
    /** 몇 번째 단계(0부터) 직후에 덜어내는지 */
    afterStep: number;
    /** 덜어낸 몫을 먹일 수 있는 그룹 */
    groups: AgeGroup[];
    /** 아기 몫은 생후 몇 개월부터 */
    babyFromMonths?: number;
    note: string;
  };
  allergens: Allergen[];
  /** 빼거나 바꿔도 요리가 되는 알레르기 재료. 알레르기 가족이 있어도 이 안내대로 만들면 됩니다. */
  adaptable?: { allergen: Allergen; how: string }[];
  ingredients: Ingredient[];
  steps: string[];
  tags: string[];
}

export interface Member {
  id: string;
  name: string;
  /** 어른은 undefined */
  ageMonths?: number;
  allergies: Allergen[];
}

export interface DayPlan {
  date: string; // YYYY-MM-DD
  breakfast: string; // recipe id
  dinner: string;
}
