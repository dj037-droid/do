# 프로젝트 메모

## 우리아이 하루 (apps/schedule + packages/schedule)
- 문의용 이메일: woorizipofficial@gmail.com (개인정보 처리방침, 고객 지원 페이지, 앱스토어 등록에 공개)
- 운영자 이름: 우리집 스튜디오 (애플 개인 계정이라 앱스토어 판매자 이름은 실명으로 표시될 수 있음)
- 개인정보 처리방침: https://woorizip-family-sync.woorizipofficial.workers.dev/privacy
- 고객 지원: https://woorizip-family-sync.woorizipofficial.workers.dev/support
- 출시는 iOS 먼저. 앱스토어 등록 글은 docs/kids-release/appstore.md

## iOS 출시 진행 상황
- 애플 개발자: 개인 계정 (Team ID W53HWJ5K4K). 번들 ID: com.woorizipstudio.schedule. App Store Connect 앱 번호: 6846343941
- 첫 빌드 1.0.0 (1): 사용자 윈도우 PC(D:\woori\do-main)에서 eas-cli로 빌드 → TestFlight 업로드 완료 (2026-12-12)
  - PC 빌드 명령: `$env:EAS_NO_VCS="1"; $env:EAS_PROJECT_ROOT="D:\woori\do-main"` 후 apps\schedule 에서 `npx.cmd eas-cli@latest build --platform ios --profile production --auto-submit`
  - C 드라이브는 공간이 없어 D 드라이브 사용. 인증서·API 키는 EAS에 저장됨
- 두 번째 빌드 1.0.0 (2): 인쇄 수정·초대 코드 숨김·학원 검색 서버 반영, TestFlight 업로드 완료 (2026-12-13)
- 세 번째 빌드 1.0.0 (3): 체크리스트 '다 했어요·기분' 칸 위로 올린 출력 확인용, TestFlight 업로드 완료 (2026-12-13)
- 진행 방식(사용자 결정): TestFlight로 먼저 다 테스트해 보고, 문제를 모아서 한 번에 고친 뒤 새 빌드 한 번
- 학원 검색 서버: https://woorizip-academy-search.woorizipofficial.workers.dev (카카오 키는 GitHub 비밀 KAKAO_REST_KEY). expo.dev 환경 변수 EXPO_PUBLIC_ACADEMY_SEARCH_SERVER 등록 완료(2026-12-13) → 다음 빌드에서 앱 안 학원 목록 확인
- 고쳤지만 아직 새 빌드에 반영 안 된 것:
  - 아이폰 출력 시 체크리스트 아래 칸이 2쪽으로 넘어가던 문제 (printsheet.ts, 커밋 355b669) → 다음 빌드에서 확인 필요
  - 초대 코드(가족과 함께 보기) 숨김: 앱은 본인만 쓰고 가족에게는 카톡 보내기로 공유 (FEATURES.familyShare=false). 계정 지우면 서버 백업 일정도 삭제
- 빌드 2 테스트에서 찾은 문제 (다음 빌드에 한 번에 반영):
  - 아이폰 출력: 맨 아래 '오늘 기분' 줄이 2쪽으로 넘어감 → '다 했어요·오늘 기분' 칸을 제목 바로 아래로 올리고, 한 장 높이 고정을 없앰. 아이폰·안드로이드 같은 모양(여백 주는 방법만 다름). 일정 2개·9개 모두 하루 한 장 확인
- 제품 방향(사용자 결정): 복잡한 과정은 과감하게 삭제

## 작업 기록 (책 원고용)
- 사용자는 앱 만드는 과정을 나중에 책으로 낼 계획. 전체 순서는 docs/app-journey.md
- 큰 단계(새 기능, 방향 결정, 빌드, 출시 단계, 겪은 문제와 해결)가 끝날 때마다 docs/app-journey.md에 날짜와 함께 이어서 적기. 실명·비밀 키는 넣지 않기
