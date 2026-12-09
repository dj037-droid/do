import type { ImageSourcePropType } from 'react-native';
import { recipeById } from './recipes';

/**
 * 메뉴 그림. 지금은 사진 없이 이모지와 따뜻한 바탕색으로 보여 줍니다.
 * 큰 그림은 음식의 모양(국·덮밥·전·면…), 오른쪽 아래 작은 동그라미는 주재료입니다.
 * 나중에 직접 찍은 사진을 넣으려면 PHOTOS에 `'레시피id': require('../assets/food/레시피id.jpg')` 를 추가하세요.
 */
const PHOTOS: Record<string, ImageSourcePropType> = {};

const TINTS = ['#FFEDE6', '#FFF4D6', '#E9F6EC', '#FDEBD3', '#F3EFEA'];

// [음식 모양, 주재료]
// 🍲 국·탕  🥘 찌개·찜·조림·볶음  🥣 죽·수프·볼  🍚 밥·덮밥  🍜 국수  🍝 파스타·잡채  🥞 전·팬케이크
// 주재료: 🥩 소고기  🐷 돼지고기  🍗 닭고기  🐟 생선  🦐 새우  🦪 조개  🫘 두부·된장  🥫 참치캔
const VISUALS: Record<string, [string, string?]> = {
  'beef-radish-soup': ['🍲', '🥩'],
  'steamed-egg': ['🥚'],
  'chicken-veg-porridge': ['🥣', '🍗'],
  'banana-oatmeal': ['🥣', '🍌'],
  bulgogi: ['🥩', '🧅'],
  'doenjang-stew': ['🥘', '🫘'],
  'curry-rice': ['🍛', '🥕'],
  'grilled-mackerel': ['🐟', '🥬'],
  'egg-toast': ['🍞', '🥚'],
  'chicken-riceball': ['🍙', '🍗'],
  'greek-yogurt-bowl': ['🥣', '🍓'],
  'tofu-steak': ['🍽️', '🫘'],
  'kimchi-fried-rice': ['🍚', '🌶️'],
  'seaweed-soup': ['🍲', '🌿'],
  'egg-gimbap': ['🍱', '🥚'],
  'salmon-potato': ['🐟', '🥔'],
  'sweet-potato-milk-soup': ['🥣', '🍠'],
  'veggie-omelet': ['🍳', '🥕'],
  'bean-sprout-egg-soup': ['🍲', '🥚'],
  'anchovy-cheese-riceball': ['🍙', '🧀'],
  'apple-carrot-pancake': ['🥞', '🍎'],
  'chicken-tortilla-wrap': ['🌯', '🍗'],
  'pork-soy-bulgogi': ['🥩', '🐷'],
  'mild-chicken-stew': ['🥘', '🍗'],
  'braised-tofu': ['🥘', '🫘'],
  'cod-jeon': ['🥞', '🐟'],
  'salmon-veg-bowl': ['🍚', '🐟'],
  'shrimp-broccoli': ['🦐', '🥦'],
  'janchi-guksu': ['🍜', '🥚'],
  'beef-japchae': ['🍝', '🥩'],
  'beef-mushroom-rice': ['🍚', '🍄'],
  'pumpkin-chicken-risotto': ['🍚', '🎃'],
  'tomato-egg-stirfry': ['🍳', '🍅'],
  'pumpkin-porridge': ['🥣', '🎃'],
  'beef-veg-porridge': ['🥣', '🥩'],
  'mushroom-egg-porridge': ['🥣', '🍄'],
  'tuna-mayo-riceball': ['🍙', '🥫'],
  'salmon-riceball': ['🍙', '🐟'],
  'french-toast': ['🍞', '🍓'],
  'corn-egg-scramble': ['🍳', '🌽'],
  'potato-soup': ['🥣', '🥔'],
  'bean-sprout-rice': ['🍚', '🌱'],
  'soy-egg-rice': ['🍚', '🥚'],
  'clear-tofu-soup': ['🍲', '🫘'],
  'sweet-potato-yogurt-salad': ['🥗', '🍠'],
  'banana-rice-pancake': ['🥞', '🍌'],
  'veg-egg-roll': ['🥚', '🥕'],
  omurice: ['🍳', '🍚'],
  'tuna-sandwich': ['🥪', '🥫'],
  'avocado-egg-toast': ['🍞', '🥑'],
  'berry-smoothie-egg': ['🥤', '🍓'],
  tteokguk: ['🍲', '🍡'],
  'pollock-soup': ['🍲', '🐟'],
  'spinach-doenjang-soup': ['🍲', '🥬'],
  'corn-soup': ['🥣', '🌽'],
  'granola-milk-apple': ['🥣', '🍎'],
  'egg-sandwich': ['🥪', '🥚'],
  'tofu-scramble-bowl': ['🍚', '🫘'],
  'chicken-gomtang': ['🍲', '🍗'],
  'zucchini-jeon': ['🥞', '🥒'],
  'potato-cheese-jeon': ['🥞', '🥔'],
  'rice-cake-yogurt': ['🍡', '🥛'],
  'galbi-jjim': ['🍖', '🥕'],
  jangjorim: ['🥩', '🥚'],
  'beef-broccoli': ['🥩', '🥦'],
  'hamburg-steak': ['🥩', '🍳'],
  'beef-bibimbap': ['🍚', '🥗'],
  tteokgalbi: ['🥩'],
  'beef-veg-stew': ['🥘', '🥩'],
  'beef-udon': ['🍜', '🥩'],
  'meat-sauce-pasta': ['🍝', '🍅'],
  'tomato-meatballs': ['🧆', '🍅'],
  'pork-cabbage-stirfry': ['🥘', '🐷'],
  suyuk: ['🥩', '🐷'],
  'sweet-sour-pork': ['🍽️', '🐷'],
  'pork-cutlet': ['🍽️', '🐷'],
  'pork-ginger': ['🥩', '🐷'],
  'jjajang-rice': ['🍛', '🐷'],
  'pork-rib-jjim': ['🍖', '🐷'],
  'pollock-stew': ['🍲', '🐟'],
  'grilled-hairtail': ['🐟', '🔥'],
  'samchi-teriyaki': ['🐟', '🍯'],
  'mackerel-radish': ['🥘', '🐟'],
  'salmon-cream-pasta': ['🍝', '🐟'],
  'fish-cutlet': ['🍽️', '🐟'],
  'tuna-veg-jeon': ['🥞', '🥫'],
  'cod-clear-soup': ['🍲', '🐟'],
  'shrimp-fried-rice': ['🍚', '🦐'],
  'clam-kalguksu': ['🍜', '🦪'],
  'squid-veg-stirfry': ['🦑', '🥕'],
  'shrimp-tomato-pasta': ['🍝', '🦐'],
  'mussel-soup': ['🍲', '🦪'],
  'mild-mapo-tofu': ['🍛', '🫘'],
  'soft-tofu-stew': ['🍲', '🫘'],
  'cabbage-doenjang-soup': ['🍲', '🥬'],
  'tofu-mushroom-hotpot': ['🍲', '🍄'],
  'tofu-patties': ['🥞', '🫘'],
  'chicken-teriyaki': ['🍗', '🍯'],
  samgyetang: ['🍲', '🐔'],
  'chicken-mayo-bowl': ['🍚', '🍗'],
  'soy-dakgalbi': ['🥘', '🍗'],
  'chicken-cream-stew': ['🥣', '🍗'],
  'chicken-skewer': ['🍢', '🍗'],
  'chicken-kalguksu': ['🍜', '🍗'],
  'veg-egg-fried-rice': ['🍚', '🥕'],
  'gondre-rice': ['🍚', '🌿'],
};

export interface RecipeVisual {
  source?: ImageSourcePropType;
  emoji?: string;
  /** 오른쪽 아래 작은 동그라미에 보여 줄 주재료 */
  badge?: string;
  tint: string;
}

export function recipeVisual(id: string): RecipeVisual {
  const r = recipeById(id);
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const [emoji, badge] = VISUALS[id] ?? [r?.emoji];
  return { source: PHOTOS[id], emoji, badge, tint: TINTS[h % TINTS.length] };
}

/** 그림이 빠진 레시피 id (검사용) */
export const MISSING_VISUALS = (ids: string[]) => ids.filter((id) => !VISUALS[id]);
