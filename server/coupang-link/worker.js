/**
 * 쿠팡 파트너스 링크 변환 서버 (Cloudflare Workers, 무료 요금제로 충분).
 *
 * 앱이 GET /?q=당근 으로 부르면:
 *   1) 쿠팡 검색 주소(https://www.coupang.com/np/search?q=당근)를 만들고
 *   2) 쿠팡 파트너스 오픈 API의 딥링크 변환으로 내 파트너스 링크로 바꾼 뒤
 *   3) 그 링크로 이동(302)시킵니다.
 * 비밀 키(ACCESS_KEY, SECRET_KEY)는 이 서버의 비밀 변수에만 두고 앱에는 넣지 않습니다.
 * 변환에 실패하면 일반 쿠팡 검색으로 보내 사용자가 막히지 않게 합니다.
 */
const HOST = 'https://api-gateway.coupang.com';
const PATH = '/v2/providers/affiliate_open_api/apis/openapi/v1/deeplink';

/** 쿠팡 오픈 API 서명 시각 형식: yyMMddTHHmmssZ (UTC) */
function signedDate() {
  return new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '').slice(2);
}

async function hmacHex(secret, message) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(message));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function toPartnerLink(env, url) {
  const date = signedDate();
  const signature = await hmacHex(env.SECRET_KEY, `${date}POST${PATH}`);
  const res = await fetch(HOST + PATH, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json;charset=UTF-8',
      Authorization: `CEA algorithm=HmacSHA256, access-key=${env.ACCESS_KEY}, signed-date=${date}, signature=${signature}`,
    },
    body: JSON.stringify({ coupangUrls: [url] }),
  });
  if (!res.ok) throw new Error(`coupang ${res.status}`);
  const json = await res.json();
  const link = json?.data?.[0]?.shortenUrl;
  if (!link) throw new Error('no link');
  return link;
}

export default {
  async fetch(request, env, ctx) {
    const q = (new URL(request.url).searchParams.get('q') ?? '').trim().slice(0, 60);
    const search = `https://www.coupang.com/np/search?q=${encodeURIComponent(q)}`;
    if (!q) return Response.redirect('https://www.coupang.com/', 302);

    // 같은 재료는 하루 동안 저장해 두고 다시 씁니다 (API 호출 횟수 절약).
    const cache = caches.default;
    const cacheKey = new Request(`https://cache.local/coupang?q=${encodeURIComponent(q)}`);
    const hit = await cache.match(cacheKey);
    if (hit) return Response.redirect(await hit.text(), 302);

    try {
      const link = await toPartnerLink(env, search);
      ctx.waitUntil(cache.put(cacheKey, new Response(link, { headers: { 'Cache-Control': 'max-age=86400' } })));
      return Response.redirect(link, 302);
    } catch {
      return Response.redirect(search, 302);
    }
  },
};
