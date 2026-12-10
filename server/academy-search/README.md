# 우리 동네 학원 검색 서버

'학원 포트폴리오'의 추천 학원 카드에 **우리 동네 실제 학원 목록**을 바로 보여 주는 작은 서버예요.
카카오 로컬 API(학원 분류)를 쓰고, 비밀 키는 이 서버에만 둡니다.

## 준비 (한 번만)
1. https://developers.kakao.com 에서 앱을 만들고 **REST API 키**를 복사해요. 로컬 API는 무료 한도 안에서 쓸 수 있어요.
2. Cloudflare 계정(무료)을 만들어요.
3. 이 폴더에서:
   ```bash
   npx wrangler deploy
   npx wrangler secret put KAKAO_REST_KEY
   ```
4. 나온 주소(예: https://woorizip-academy-search.이름.workers.dev)를 앱의 환경 변수
   `EXPO_PUBLIC_ACADEMY_SEARCH_SERVER` 에 넣고 앱을 다시 빌드해요.

서버가 없으면 앱은 카드마다 '네이버 지도·카카오맵에서 보기' 버튼으로 같은 검색을 열어요.
