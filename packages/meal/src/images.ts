import type { ImageSourcePropType } from 'react-native';

/**
 * 메뉴 사진 (Unsplash 무료 라이선스: 상업적 사용 가능, 출처 표시 의무 없음).
 * 사진 출처는 assets/food/SOURCE.md 에 적어 두었습니다. 직접 찍은 사진으로 바꾸려면 같은 이름의 파일을 덮어쓰면 됩니다.
 */
const IMAGES: Record<string, ImageSourcePropType> = {
  'banana-oatmeal': require('../assets/food/banana-oatmeal.jpg'),
  'beef-radish-soup': require('../assets/food/beef-radish-soup.jpg'),
  'bulgogi': require('../assets/food/bulgogi.jpg'),
  'chicken-riceball': require('../assets/food/chicken-riceball.jpg'),
  'chicken-veg-porridge': require('../assets/food/chicken-veg-porridge.jpg'),
  'curry-rice': require('../assets/food/curry-rice.jpg'),
  'doenjang-stew': require('../assets/food/doenjang-stew.jpg'),
  'egg-gimbap': require('../assets/food/egg-gimbap.jpg'),
  'egg-toast': require('../assets/food/egg-toast.jpg'),
  'greek-yogurt-bowl': require('../assets/food/greek-yogurt-bowl.jpg'),
  'grilled-mackerel': require('../assets/food/grilled-mackerel.jpg'),
  'hero': require('../assets/food/hero.jpg'),
  'kimchi-fried-rice': require('../assets/food/kimchi-fried-rice.jpg'),
  'salmon-potato': require('../assets/food/salmon-potato.jpg'),
  'seaweed-soup': require('../assets/food/seaweed-soup.jpg'),
  'steamed-egg': require('../assets/food/steamed-egg.jpg'),
  'tofu-steak': require('../assets/food/tofu-steak.jpg'),
};

export const recipeImage = (id: string): ImageSourcePropType | undefined => IMAGES[id];
export const HERO_IMAGE = IMAGES.hero;
