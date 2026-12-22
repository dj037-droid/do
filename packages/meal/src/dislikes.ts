import type { Member, ProteinSource, Recipe } from './types';

/**
 * 비선호 음식(안 먹는 음식). 알레르기와 달리 몸에 해롭지는 않지만,
 * 가족 중 한 명이라도 고르면 그 재료가 들어간 메뉴는 추천하지 않습니다.
 * 재료 이름에 단어가 들어 있거나(names), 주 단백질이 같으면(protein) 해당돼요.
 */
export interface DislikeDef {
  key: string;
  label: string;
  emoji: string;
  names?: string[];
  /** 재료 이름과 정확히 같아야 하는 말 (예: '파'는 '양파'와 헷갈리지 않게) */
  exact?: string[];
  protein?: ProteinSource[];
  /** 이 말이 들어간 재료는 양념·육수로 보고 세지 않아요 (예: 멸치 육수, 새우젓, 굴소스) */
  ignore?: string[];
}

export const DISLIKES: DislikeDef[] = [
  { key: 'beef', label: '소고기', emoji: '🥩', names: ['소고기', '쇠고기', '갈비', '떡갈비'], protein: ['beef'] },
  { key: 'pork', label: '돼지고기', emoji: '🥓', names: ['돼지고기', '삼겹', '목살', '햄', '스팸', '베이컨'], protein: ['pork'] },
  { key: 'chicken', label: '닭고기', emoji: '🍗', names: ['닭', '치킨'], protein: ['chicken'] },
  { key: 'fish', label: '생선', emoji: '🐟', names: ['고등어', '연어', '대구', '동태', '갈치', '삼치', '참치', '북어', '생선', '멸치'], protein: ['fish'], ignore: ['육수', '다시', '액젓'] },
  { key: 'seafood', label: '해산물', emoji: '🦐', names: ['새우', '오징어', '바지락', '홍합', '조개'], exact: ['굴'], protein: ['seafood'], ignore: ['새우젓', '굴소스', '육수'] },
  { key: 'tofu', label: '두부', emoji: '🧈', names: ['두부', '유부'], protein: ['tofu'] },
  { key: 'mushroom', label: '버섯', emoji: '🍄', names: ['버섯'] },
  { key: 'onion', label: '양파', emoji: '🧅', names: ['양파'] },
  { key: 'greenonion', label: '파', emoji: '🌿', names: ['대파', '쪽파', '실파'], exact: ['파'] },
  { key: 'carrot', label: '당근', emoji: '🥕', names: ['당근'] },
  { key: 'cucumber', label: '오이', emoji: '🥒', names: ['오이'] },
  { key: 'paprika', label: '파프리카·피망', emoji: '🫑', names: ['파프리카', '피망'] },
  { key: 'broccoli', label: '브로콜리', emoji: '🥦', names: ['브로콜리'] },
  { key: 'spinach', label: '시금치', emoji: '🥬', names: ['시금치'] },
  { key: 'pumpkin', label: '호박', emoji: '🎃', names: ['호박'] },
  { key: 'tomato', label: '토마토', emoji: '🍅', names: ['토마토'] },
  { key: 'kimchi', label: '김치', emoji: '🌶️', names: ['김치'] },
  { key: 'cheese', label: '치즈', emoji: '🧀', names: ['치즈'] },
  { key: 'seaweed', label: '미역·해조류', emoji: '🌊', names: ['미역', '다시마', '톳'], ignore: ['육수', '다시'] },
];

export const DISLIKE_LABEL: Record<string, string> = Object.fromEntries(DISLIKES.map((d) => [d.key, d.label]));

const BY_KEY = new Map(DISLIKES.map((d) => [d.key, d]));

/** 이 메뉴에 들어 있는 비선호 음식 key 목록 */
export function dislikeHits(recipe: Recipe, keys: readonly string[]): string[] {
  return keys.filter((k) => {
    const d = BY_KEY.get(k);
    if (!d) return false;
    if (d.protein?.includes(recipe.protein)) return true;
    return recipe.ingredients.some((ing) => {
      const n = ing.name.trim();
      if (d.ignore?.some((w) => n.includes(w))) return false;
      return !!d.names?.some((w) => n.includes(w)) || !!d.exact?.some((w) => n === w || n.startsWith(`${w} `) || n.startsWith(`${w}(`));
    });
  });
}

/** 가족 중 누군가 안 먹는 재료가 들어 있으면 그 사람과 재료를 돌려줍니다 */
export function dislikedBy(recipe: Recipe, members: Member[]): { member: Member; keys: string[] }[] {
  return members
    .map((member) => ({ member, keys: dislikeHits(recipe, member.dislikes ?? []) }))
    .filter((x) => x.keys.length > 0);
}
