import type { ImageSourcePropType } from 'react-native';

/**
 * 메뉴 사진과 출처. scripts/photos 로 만든 파일이에요.
 * 출처 표기가 필요한 사진(CC BY, CC BY-SA)은 레시피 화면과 '사진 출처' 화면에 작가와 라이선스를 보여 줍니다.
 */
export interface PhotoCredit {
  /** 원본 파일 이름 */
  title: string;
  artist: string;
  license: string;
  /** 라이선스 전문 주소 */
  licenseUrl: string;
  /** 원본 페이지 주소 */
  url: string;
  /** 원본을 잘라내고 색을 보정했는지 */
  cropped: boolean;
}

export const PHOTOS: Record<string, ImageSourcePropType> = {};
export const PHOTO_CREDITS: Record<string, PhotoCredit> = {};
