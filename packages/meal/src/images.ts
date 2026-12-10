import type { ImageSourcePropType } from 'react-native';
import { PHOTOS } from './photos';
import { recipeById } from './recipes';

/**
 * 메뉴 그림. 사진(photos.ts)이 있으면 사진을, 없으면 이모지와 따뜻한 바탕색을 보여 줍니다.
 * 직접 찍은 사진으로 바꾸려면 packages/meal/assets/food/<레시피id>.jpg 를 바꾸고 photos.ts 의 출처를 고치세요.
 */

const TINTS = ['#F4F4F2', '#FFF4D6', '#F4F4F2', '#FDEBD3', '#F3EFEA'];

export interface RecipeVisual {
  source?: ImageSourcePropType;
  emoji?: string;
  tint: string;
}

export function recipeVisual(id: string): RecipeVisual {
  const source: ImageSourcePropType | undefined = PHOTOS[id];
  const r = recipeById(id);
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return { source, emoji: r?.emoji, tint: TINTS[h % TINTS.length] };
}
