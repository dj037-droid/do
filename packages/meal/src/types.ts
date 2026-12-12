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

/** 어른 1인분 기준 영양 추정치 (밥과 함께 먹는 메뉴는 밥 1공기 포함) */
export interface Nutrition {
  kcal: number;
  /** g */
  protein: number;
  /** g */
  carbs: number;
  /** g */
  fat: number;
  /** mg */
  sodium: number;
}

/** 식품구성자전거의 다섯 식품군 (1인분에 들어 있는 대략의 횟수) */
export type FoodGroup = 'grain' | 'protein' | 'veg' | 'fruit' | 'dairy';

/** 주된 단백질: 한 주 동안 고기·생선·콩을 고르게 돌리기 위해 씁니다. */
export type ProteinSource = 'beef' | 'pork' | 'chicken' | 'fish' | 'seafood' | 'egg' | 'tofu' | 'none';

export type Heat = '손질' | '약불' | '중약불' | '중불' | '센불' | '센불→중불' | '센불→약불' | '전자레인지' | '에어프라이어' | '오븐' | '불 끄고';

export interface StepInfo {
  heat?: Heat;
  /** 이 단계에 걸리는 시간 (예: '5분', '30초') */
  time?: string;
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
  /** 단계별 불 세기·시간 (steps와 같은 길이). 없으면 표시하지 않습니다. */
  stepInfo?: StepInfo[];
  /** 1 쉬움 · 2 보통 · 3 정성 */
  level?: 1 | 2 | 3;
  /** 맛있게 만드는 요령 */
  tips?: string[];
  /** 보관·다시 데우기 */
  keep?: string;
  tags: string[];
  nutrition: Nutrition;
  food: Partial<Record<FoodGroup, number>>;
  protein: ProteinSource;
  /** 밥 1공기와 함께 먹는 메뉴 (영양 정보에 밥 포함) */
  withRice?: boolean;
}

export interface Member {
  id: string;
  name: string;
  /** 어른은 undefined */
  ageMonths?: number;
  allergies: Allergen[];
  /** 안 먹는(비선호) 음식 key. dislikes.ts의 DISLIKES 참고. 예전 저장 데이터에는 없을 수 있어요. */
  dislikes?: string[];
}

export interface DayPlan {
  date: string; // YYYY-MM-DD
  breakfast: string; // recipe id
  dinner: string;
}
