import type { ImageSourcePropType } from 'react-native';
import { recipeById } from './recipes';

/**
 * 메뉴 그림. 지금은 사진 없이 이모지와 따뜻한 바탕색으로 보여 줍니다.
 * 나중에 직접 찍은 사진을 넣으려면 PHOTOS에 `'레시피id': require('../assets/food/레시피id.jpg')` 를 추가하세요.
 */
const PHOTOS: Record<string, ImageSourcePropType> = {};

const TINTS = ['#EEFFB8', '#E4E4E0', '#F0F0EC', '#E4F8A0', '#DCDCD8'];

export interface RecipeVisual {
  source?: ImageSourcePropType;
  emoji?: string;
  tint: string;
}

export function recipeVisual(id: string): RecipeVisual {
  const r = recipeById(id);
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return { source: PHOTOS[id], emoji: r?.emoji, tint: TINTS[h % TINTS.length] };
}
