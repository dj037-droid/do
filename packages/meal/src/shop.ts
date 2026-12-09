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
export const PARTNER_LINKS: Record<string, string> = {
  '양파': 'https://link.coupang.com/a/jkSGGbE7mm',
  '달걀': 'https://link.coupang.com/a/jkSEs5OkIm',
  '당근': 'https://link.coupang.com/a/jkSIwGKk2K',
  '쌀': 'https://link.coupang.com/a/jkSKqWsa8i',
  '대파': 'https://link.coupang.com/a/jkSLYJMYMe',
  '우유': 'https://link.coupang.com/a/jkSNrFNdFA',
  '애호박': 'https://link.coupang.com/a/jkSOSaxYAK',
  '두부': 'https://link.coupang.com/a/jkSRPpXRrU',
  '감자': 'https://link.coupang.com/a/jkSTd7VtkW',
  '다진 소고기': 'https://link.coupang.com/a/jkSUsQ9cC4',
  '밀가루': 'https://link.coupang.com/a/jkSWaYQ3Iy',
  '무': 'https://link.coupang.com/a/jkSX5lQ6JE',
  '브로콜리': 'https://link.coupang.com/a/jkS0JOHolg',
  '시금치': 'https://link.coupang.com/a/jkS3LeR0rk',
  '버터': 'https://link.coupang.com/a/jkS7eDt9NI',
  '양배추': 'https://link.coupang.com/a/jkS86rlCay',
  '김가루': 'https://link.coupang.com/a/jkTiTZm9U4',
  '모닝빵': 'https://link.coupang.com/a/jkTlIkRowS',
  '다진 돼지고기': 'https://link.coupang.com/a/jkToAyXS8q',
  '연어': 'https://link.coupang.com/a/jkTqsXl0YC',
  '바나나': 'https://link.coupang.com/a/jkTsk0fcm4',
  '육수용 멸치 다시마': 'https://link.coupang.com/a/jkTwsucvdc',
  '사과': 'https://link.coupang.com/a/jkTzBx7DoW',
  '표고버섯': 'https://link.coupang.com/a/jkTCBw4ClM',
  '빵가루': 'https://link.coupang.com/a/jkTEIP2Qhg',
  '닭다리살': 'https://link.coupang.com/a/jkTFLajecC',
  '쪽파': 'https://link.coupang.com/a/jkTGUNxYB2',
  '소고기 불고기용': 'https://link.coupang.com/a/jkTIyANR5E',
  '방울토마토': 'https://link.coupang.com/a/jkTJHLvmLs',
  '닭가슴살': 'https://link.coupang.com/a/jkTKPwQYOy',
  '오이': 'https://link.coupang.com/a/jkTNnZQJ1E',
  '고구마': 'https://link.coupang.com/a/jkTOrLBlmu',
  '파프리카': 'https://link.coupang.com/a/jkTPDVrShw',
  '슬라이스 치즈': 'https://link.coupang.com/a/jkTRqrJrwW',
  '플레인 요거트': 'https://link.coupang.com/a/jkTZAcnEpU',
  '간장': 'https://link.coupang.com/a/jkT2dqvrB6',
  '참기름': 'https://link.coupang.com/a/jkT5DBJX76',
  '소금': 'https://link.coupang.com/a/jkUej2JJjE',
  '다진 마늘': 'https://link.coupang.com/a/jkUfQ9hTBQ',
  '국간장': 'https://link.coupang.com/a/jkUhisYicu',
  '된장': 'https://link.coupang.com/a/jkUjkzHd3A',
  '마요네즈': 'https://link.coupang.com/a/jkUkENTL0m',
  '깐마늘': 'https://link.coupang.com/a/jkUlw1yqrs',
  '꿀': 'https://link.coupang.com/a/jkUuedCW7M',
  '토마토 소스': 'https://link.coupang.com/a/jkUxl9UL8K',
};

export function coupangUrl(name: string): string {
  const key = buyName(name);
  const own = PARTNER_LINKS[key];
  if (own) return own;
  const q = encodeURIComponent(key);
  return isAffiliate ? `${LINK_SERVER}/?q=${q}` : `https://www.coupang.com/np/search?q=${q}`;
}
