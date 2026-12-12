import { DISLIKE_LABEL, dislikedBy } from './dislikes';
import { blockingAllergens, eatsMeals, familyScore } from './logic';
import { PROTEIN_LABEL } from './nutrition';
import { ALLERGEN_LABEL, RECIPES } from './recipes';
import type { MealTime, Member, ProteinSource, Recipe } from './types';

const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';

/** '두부 조림' → 'ㄷㅂㅈㄹ' (한글이 아니면 그대로) */
export function choseong(text: string): string {
  let out = '';
  for (const ch of text) {
    const c = ch.charCodeAt(0);
    out += c >= 0xac00 && c <= 0xd7a3 ? CHO[Math.floor((c - 0xac00) / 588)] : ch;
  }
  return out;
}

const norm = (s: string) => s.toLowerCase().replace(/\s+/g, '');
const isChoseongOnly = (s: string) => s.length > 0 && [...s].every((ch) => CHO.includes(ch));

/** 같은 뜻으로 많이 찾는 말 */
const SYNONYM: Record<string, string> = {
  계란: '달걀',
  쇠고기: '소고기',
  돈육: '돼지고기',
  치킨: '닭',
  국: '국물',
  찌개: '국물',
  탕: '국물',
  국수: '면',
  파스타: '면',
  아기: '덜어내기',
  이유식: '덜어내기',
};

interface Indexed {
  recipe: Recipe;
  title: string;
  titleCho: string;
  body: string;
}

const INDEX: Indexed[] = RECIPES.map((r) => ({
  recipe: r,
  title: norm(r.title),
  titleCho: choseong(norm(r.title)),
  body: norm(
    [
      ...r.ingredients.map((i) => i.name),
      ...r.tags,
      PROTEIN_LABEL[r.protein],
      r.meals.includes('breakfast') ? '아침' : '',
      r.meals.includes('dinner') ? '저녁' : '',
      r.split ? '덜어내기 아기' : '',
      r.steps.some((s) => /끓/.test(s)) && /국|탕|찌개|죽|수프|전골/.test(r.title) ? '국물' : '',
      /면|국수|우동|파스타|스파게티|칼국수/.test(r.title) ? '면' : '',
    ].join(' '),
  ),
}));

export interface SearchFilter {
  meal?: MealTime;
  protein?: ProteinSource;
  /** 우리 가족이 함께 먹을 수 있는 메뉴만 */
  familyOnly?: boolean;
  /** n분 이하 */
  quick?: number;
}

export interface SearchHit {
  recipe: Recipe;
  /** 온 가족이 함께 먹을 수 있는지 */
  fits: boolean;
  /** 가족이 피해야 하는 알레르기 재료 이름 (빼거나 바꿀 수 없는 것만) */
  warn: string[];
  /** 가족이 안 먹는 음식 (예: '아빠 버섯') */
  dislike: string[];
}

/**
 * 메뉴 이름·재료·태그로 찾습니다. 띄어 쓴 말은 모두 들어 있어야 하고,
 * 'ㄷㅂ'처럼 초성만 넣어도 메뉴 이름에서 찾습니다. 이름에 맞은 메뉴가 먼저 나옵니다.
 */
export function searchRecipes(query: string, filter: SearchFilter, members: Member[]): SearchHit[] {
  const terms = query
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((t) => norm(SYNONYM[t] ?? t));
  const hits: { hit: SearchHit; score: number }[] = [];
  for (const it of INDEX) {
    const r = it.recipe;
    if (filter.meal && !r.meals.includes(filter.meal)) continue;
    if (filter.protein && r.protein !== filter.protein) continue;
    if (filter.quick && r.minutes > filter.quick) continue;
    const fam = familyScore(r, members);
    if (filter.familyOnly && fam === null) continue;

    let score = 0;
    let ok = true;
    for (const t of terms) {
      if (it.title.startsWith(t)) score += 30;
      else if (it.title.includes(t)) score += 20;
      else if (isChoseongOnly(t) && it.titleCho.includes(t)) score += 15;
      else if (it.body.includes(t)) score += 5;
      else {
        ok = false;
        break;
      }
    }
    if (!ok) continue;
    const warn = fam === null ? [...new Set(members.flatMap((m) => blockingAllergens(r, m)))].map((a) => ALLERGEN_LABEL[a]) : [];
    const dislike =
      fam === null
        ? dislikedBy(r, members.filter(eatsMeals)).map(({ member, keys }) => `${member.name} ${keys.map((k) => DISLIKE_LABEL[k]).join('·')}`)
        : [];
    hits.push({ hit: { recipe: r, fits: fam !== null, warn, dislike }, score: score * 100 + (fam ?? -50) });
  }
  return hits.sort((a, b) => b.score - a.score || a.hit.recipe.title.localeCompare(b.hit.recipe.title, 'ko')).map((h) => h.hit);
}

/** 검색창 아래에 보여 줄 추천 검색어 */
export const SEARCH_SUGGESTIONS = ['두부', '달걀', '연어', '소고기', '닭', '감자', '국물', '면', '덜어내기', '10분'];
