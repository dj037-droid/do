# 쿠팡 파트너스 링크 변환 서버

장보기 목록의 🛒 버튼이 내 쿠팡 파트너스 링크로 열리게 해 주는 작은 서버입니다.
비밀 키를 앱에 넣으면 누구나 꺼내 볼 수 있어서, 키는 이 서버에만 둡니다.

## 준비물
- 쿠팡 파트너스 → 추가 기능(또는 오픈 API) 메뉴에서 발급한 ACCESS KEY, SECRET KEY
  (오픈 API는 쿠팡이 정한 승인 조건을 채워야 발급될 수 있습니다)
- Cloudflare 무료 계정

## 올리기 (한 번만)
```bash
cd server/coupang-link
npx wrangler login
npx wrangler secret put ACCESS_KEY
npx wrangler secret put SECRET_KEY
npx wrangler deploy
```
마지막에 나오는 주소(예: https://woorizip-coupang-link.<이름>.workers.dev)를
앱의 환경 변수 `EXPO_PUBLIC_COUPANG_LINK_SERVER`에 넣고 앱을 다시 빌드합니다.

## 확인
브라우저에서 `<서버 주소>/?q=당근` 을 열었을 때 link.coupang.com 주소를 거쳐 쿠팡 검색이 열리면 성공입니다.
키가 틀리거나 승인 전이면 일반 쿠팡 검색으로 열립니다(수수료 없음).

## 법적 표시
파트너스 링크를 쓰는 동안 앱 장보기 화면 맨 위에
"이 링크로 구매하시면 쿠팡 파트너스 활동에 따라 일정액의 수수료를 받습니다." 문구가 자동으로 표시됩니다.
지우지 마세요 (공정위 추천·보증 심사지침, 쿠팡 파트너스 약관).
