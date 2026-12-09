/**
 * 장보기 → 쿠팡 연결.
 *
 * - 쿠팡 파트너스 링크는 비밀 키로 서명해서 만들어야 하므로 앱에 키를 넣지 않고,
 *   작은 변환 서버(server/coupang-link)를 거칩니다. 그 주소를 EXPO_PUBLIC_COUPANG_LINK_SERVER에 넣으면
 *   파트너스 링크(수수료 대상)로, 비어 있으면 일반 쿠팡 검색으로 엽니다.
 * - 공정위 「추천·보증 심사지침」(2024.12.1 개정 시행)과 쿠팡 파트너스 약관에 따라
 *   장보기 목록 첫 부분에 경제적 이해관계(수수료)를 크고 눈에 띄게, 확정적인 문장으로 늘 표시하고
 *   링크 버튼마다 '광고'를 붙입니다. '받을 수 있음' 같은 조건부 표현은 쓰지 않습니다.
 * - 사용자가 버튼을 누를 때만 이동합니다. 자동 이동(리다이렉트)이나 클릭 위장은 하지 않습니다.
 * - 서버로는 재료 이름만 보냅니다 (개인정보 없음).
 */
const LINK_SERVER = (process.env.EXPO_PUBLIC_COUPANG_LINK_SERVER ?? '').replace(/\/$/, '');

/** 파트너스 링크(수수료)로 연결되는지 */
export const isAffiliate = LINK_SERVER.length > 0;

export const AFFILIATE_NOTICE = '이 링크로 구매하시면 쿠팡 파트너스 활동에 따라 일정액의 수수료를 받습니다.';

/** '소고기(양지)' → '소고기 양지', '닭가슴살(익힌 것)' → '닭가슴살' */
export function shopQuery(name: string): string {
  return name
    .replace(/\((?:익힌 것|선택|양념장)\)/g, '')
    .replace(/[()]/g, ' ')
    .replace(/(다진 것|익힌 것|손질 |삶은 )/g, ' ')
    .replace(/·/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** 레시피 재료 이름 → 실제로 사는 이름 (같은 상품은 한 링크로) */
const BUY_AS: Record<string, string> = {
  밥: '쌀',
  '불린 쌀': '쌀',
  '연어 필렛': '연어',
  '멸치 다시마 육수': '육수용 멸치 다시마',
  마늘: '깐마늘',
  '소고기 불고기용': '소고기 불고기용',
};

/** 장보기에서 검색·링크에 쓰는 이름 */
export function buyName(name: string): string {
  const q = shopQuery(name);
  return BUY_AS[q] ?? q;
}

/**
 * 쿠팡 파트너스 '링크 생성'으로 직접 만든 링크 (방법 A).
 * 재료 이름(buyName) → https://link.coupang.com/a/... 형식.
 * 여기 있는 재료는 파트너스 링크로, 없는 재료는 변환 서버나 일반 검색으로 엽니다.
 */
export const PARTNER_LINKS: Record<string, string> = {};

export function coupangUrl(name: string): string {
  const key = buyName(name);
  const own = PARTNER_LINKS[key];
  if (own) return own;
  const q = encodeURIComponent(key);
  return isAffiliate ? `${LINK_SERVER}/?q=${q}` : `https://www.coupang.com/np/search?q=${q}`;
}
