/**
 * 학원 광고 (나중에). 추천 학원 목록 아래 '광고' 표시와 함께 한 곳씩 보여 줘요.
 * - 광고는 반드시 '광고'라고 표시하고, 추천 순위(균형 계산)에는 섞지 않아요.
 * - 아이 정보로 광고를 고르지 않아요: 영역(domain)과 사용자가 직접 넣은 동네(area)만 써요.
 */
export interface Sponsored {
  id: string;
  name: string;
  /** 한 줄 소개 */
  line: string;
  /** body·art·language·english·math·science 중 하나 (없으면 모든 영역) */
  domain?: string;
  /** 이 동네 이름이 들어간 사용자에게만 (예: '마포구') */
  area?: string;
  url: string;
}

export const SPONSORED: Sponsored[] = [];

/** 지금 보여 줄 광고 하나 (없으면 null) */
export function pickSponsored(domains: string[], area?: string): Sponsored | null {
  const fit = SPONSORED.filter((s) => (!s.domain || domains.includes(s.domain)) && (!s.area || (area ?? '').includes(s.area)));
  return fit[0] ?? null;
}
