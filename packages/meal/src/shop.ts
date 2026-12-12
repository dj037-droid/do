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
import { PARTNER_LINKS } from './partner-links';

export { PARTNER_LINKS };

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

export function coupangUrl(name: string): string {
  const key = buyName(name);
  const own = PARTNER_LINKS[key];
  if (own) return own;
  const q = encodeURIComponent(key);
  return isAffiliate ? `${LINK_SERVER}/?q=${q}` : `https://www.coupang.com/np/search?q=${q}`;
}

/**
 * 「바로 장보기」 사이트 바로가기 (가족 탭).
 * - 쿠팡만 쿠팡 파트너스 링크(수수료)예요. 링크 입력 페이지의 '쿠팡 바로 장보기' 값을 PARTNER_LINKS에 넣으면 그걸 쓰고,
 *   없으면 쿠팡 로켓프레시 페이지를 그냥 엽니다.
 * - 나머지는 제휴 없이 편의로 여는 링크라 '광고' 표시를 하지 않습니다.
 * - 휴대폰에 그 쇼핑 앱이 있으면 앱이 열리고, 원래 로그인된 상태 그대로 장을 볼 수 있어요.
 */
export interface ShopSite {
  name: string;
  emoji: string;
  note: string;
  url: string;
  /** 쿠팡 파트너스 등 수수료를 받는 링크인지 */
  ad: boolean;
}

export const COUPANG_HOME_KEY = '쿠팡 바로 장보기';

export const SHOP_SITES: ShopSite[] = [
  { name: '쿠팡', emoji: '🚀', note: '로켓프레시 · 새벽 도착', url: PARTNER_LINKS[COUPANG_HOME_KEY] ?? 'https://www.coupang.com/np/campaigns/82', ad: true },
  { name: '컬리', emoji: '🟣', note: '샛별배송', url: 'https://www.kurly.com/main', ad: false },
  { name: '이마트몰', emoji: '🛒', note: 'SSG 쓱배송', url: 'https://emart.ssg.com/', ad: false },
  { name: '홈플러스', emoji: '🏬', note: '당일 배송', url: 'https://front.homeplus.co.kr/', ad: false },
  { name: '오아시스', emoji: '🌿', note: '유기농 · 새벽배송', url: 'https://www.oasis.co.kr/', ad: false },
];
