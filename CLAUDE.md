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
- 빌드 2에 들어간 것: 아이폰 출력 1차 수정, 초대 코드(가족과 함께 보기) 숨김 — 가족에게는 카톡 보내기로 공유 (FEATURES.familyShare=false), 계정 지우면 서버 백업 일정도 삭제
- 빌드 3에 들어간 것: 체크리스트 '다 했어요·오늘 기분' 칸을 제목 아래로 올리고 한 장 높이 고정 없앰 (아이폰·안드로이드 같은 모양) → 아이폰에서 출력 확인 필요
- 학원 찾기 결정(2026-12-14): 별도 앱 만들지 않고 한 앱으로 감. 동네 학원 검색(카카오)은 이미 전국 가능, 지역 확장 = 학군지 바로가기 추가
  - 학군지 추가(다음 빌드): 안양 평촌동, 대전 둔산동(크로바아파트 주변), 대구 수성구. 부산은 부산 엄마들께 동네 이름 여쭤본 뒤 추가
  - 별도 앱 다시 검토할 신호: 학원 찾기만 따로 원한다는 의견 반복, 학원 탭만 쓰는 사람 많음, 지도 앱에 없는 우리만의 정보(수강료·후기) 생김, 첫 앱 운영 안정
- 제품 방향(사용자 결정): 복잡한 과정은 과감하게 삭제
- 앱 목표(사용자 결정, 2026-12-14): 바쁜 엄마 + 아이 자기주도 학습을 위한 '종이로 출력하는 스케줄' + 엄마·아빠·아이의 간단한 한마디. 더 간결하게 갈 것
  - 실제 아이와 테스트 2일차 의견: 출력지의 '엄마·아빠 한마디' 칸과 '오늘 기분' 체크가 아주 좋았음 → 꼭 지키고 더 잘 보이게
  - 학원 탭(분석·교육비·동네 학원)과 별도 학원 앱은 '고민 중'으로 보류 (2026-12-14 사용자 결정). 지금은 그대로 두고 먼저 제안하지 않기. 숨기기는 FEATURES 스위치로 가능

## 아이디어 보관함 (아직 만들지 않음)
- 아이 맞춤 학습·학원 컨설팅 (2026-12-14 사용자 제안, 웩슬러 등 언급). 주의: 웩슬러(WISC)는 전문가가 실시하는 지능검사이고 이름·문항은 상표·저작권이 있음 → 앱에서 검사·해석하지 않기(MBTI 때와 같은 원칙). 아이 검사 결과는 민감한 정보. 하게 된다면 전문가 연결(제휴) 또는 진단이 아닌 자체 '공부 습관 체크' 방향으로 검토

## 작업 기록 (책 원고용)
- 사용자는 앱 만드는 과정을 나중에 책으로 낼 계획. 전체 순서는 docs/app-journey.md
- 큰 단계(새 기능, 방향 결정, 빌드, 출시 단계, 겪은 문제와 해결)가 끝날 때마다 docs/app-journey.md에 날짜와 함께 이어서 적기. 실명·비밀 키는 넣지 않기
