/**
 * 우리 동네 학원 검색 서버 (Cloudflare Workers, 무료 요금제로 충분).
 *
 * 앱이 GET /?area=마포구 망원동&q=과학 실험 으로 부르면
 * 카카오 로컬 API(키워드 검색, 분류 AC5 = 학원)로 그 동네의 학원을 찾아 가까운 순으로 돌려줍니다.
 *   1) 동네 이름 → 좌표 (주소 검색, 안 되면 키워드 검색)
 *   2) 좌표 반경 3km 안에서 '수업 종류' + 학원 분류로 검색
 * 카카오 REST API 키(KAKAO_REST_KEY)는 이 서버의 비밀 변수에만 두고 앱에는 넣지 않습니다.
 * 결과는 하루 동안 저장해 두고 다시 씁니다 (호출 횟수 절약). 광고·순위 조작 없이 카카오 결과를 그대로 씁니다.
 */
const API = 'https://dapi.kakao.com/v2/local/search';
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET' };

async function kakao(env, path, params) {
  const res = await fetch(`${API}/${path}?${new URLSearchParams(params)}`, { headers: { Authorization: `KakaoAK ${env.KAKAO_REST_KEY}` } });
  if (!res.ok) throw new Error(`kakao ${res.status}`);
  return res.json();
}

async function locate(env, area) {
  const addr = await kakao(env, 'address.json', { query: area, size: '1' });
  const a = addr.documents?.[0];
  if (a) return { x: a.x, y: a.y };
  const kw = await kakao(env, 'keyword.json', { query: area, size: '1' });
  const k = kw.documents?.[0];
  return k ? { x: k.x, y: k.y } : null;
}

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'max-age=86400', ...CORS } });

export default {
  async fetch(request, env, ctx) {
    const u = new URL(request.url);
    const area = (u.searchParams.get('area') ?? '').trim().slice(0, 40);
    const q = (u.searchParams.get('q') ?? '').trim().slice(0, 30);
    if (!env.KAKAO_REST_KEY) return json({ error: 'not_configured', places: [] }, 503);
    if (!area || !q) return json({ error: 'area와 q가 필요해요' }, 400);

    const cache = caches.default;
    const key = new Request(`https://cache.local/academy?area=${encodeURIComponent(area)}&q=${encodeURIComponent(q)}`);
    const hit = await cache.match(key);
    if (hit) return new Response(hit.body, { headers: { 'Content-Type': 'application/json; charset=utf-8', ...CORS } });

    try {
      const at = await locate(env, area);
      const params = { query: q, category_group_code: 'AC5', size: '5', sort: at ? 'distance' : 'accuracy' };
      if (at) Object.assign(params, { x: at.x, y: at.y, radius: '3000' });
      let r = await kakao(env, 'keyword.json', params);
      if (!r.documents?.length && at) r = await kakao(env, 'keyword.json', { ...params, radius: '6000' });
      const places = (r.documents ?? []).map((d) => ({
        name: d.place_name,
        address: d.road_address_name || d.address_name,
        phone: d.phone || undefined,
        distance: d.distance ? Number(d.distance) : undefined,
        category: d.category_name,
        url: d.place_url,
      }));
      const res = json({ area, q, places });
      ctx.waitUntil(cache.put(key, res.clone()));
      return res;
    } catch (e) {
      return json({ error: String(e?.message ?? e), places: [] }, 502);
    }
  },
};
