# App Store Connect 입력 내용 (우리아이 하루 · iOS)

App Store Connect(appstoreconnect.apple.com)에서 칸마다 아래 글을 그대로 복사해 넣으면 돼요.
[대괄호] 부분만 직접 채워 주세요.

---

## 1. 새 앱 만들기 (나의 앱 → + → 신규 앱)

| 칸 | 넣을 값 |
|---|---|
| 플랫폼 | iOS |
| 이름 | 우리아이 하루 |
| 기본 언어 | 한국어 |
| 번들 ID | com.woorizipstudio.schedule |
| SKU | woorizip-schedule |
| 사용자 액세스 | 전체 액세스 |

## 2. 앱 정보

| 칸 | 넣을 값 |
|---|---|
| 부제 (30자) | 학원·셔틀 일정과 종이 체크리스트 |
| 카테고리 (기본) | 라이프스타일 |
| 카테고리 (보조) | 교육 |
| 콘텐츠 권한 | 제3자 콘텐츠 없음 |
| 개인정보 처리방침 URL | https://woorizip-family-sync.woorizipofficial.workers.dev/privacy |

> '키즈' 카테고리는 고르지 마세요. 부모가 쓰는 앱이고, 키즈로 고르면 심사 규칙이 훨씬 까다로워져요.

## 3. 버전 정보 (1.0 제출 준비 중)

**프로모션 텍스트 (170자)**
```
학원·셔틀·유치원 일정을 한 화면에. 오늘 할 공부는 종이로 뽑아 아이가 직접 체크해요.
```

**설명**
```
우리아이 하루는 어린이집부터 초등학교 6학년까지, 아이의 하루 일정을 챙기는 부모와 양육자를 위한 앱이에요.

■ 오늘 일정을 한 화면에
어린이집·유치원, 학원, 셔틀, 집에서 하는 공부를 시간 순서대로 보여 줘요. 셔틀 타기 전에 알림으로 알려 드려요.

■ 아이에게는 종이 체크리스트
오늘 할 공부를 A4 한 장으로 뽑아 주세요. 아이가 직접 체크하며 스스로 해내는 습관을 길러요. 카톡으로 PDF를 보내 다른 곳에서 인쇄할 수도 있어요.

■ 일주일 한눈에
요일을 누르면 그날 일정이 바로 보여요.

■ 학원 일정 균형 살펴보기
아이 나이에 맞춰 영역별 활동 시간을 보여 주고, 신체 활동·잠 시간을 공개된 권고 기준과 비교해 살펴봐요.

■ 교육비 정리
유치원 원비, 학원비, 화상 수업비를 넣으면 한 달 교육비와 앞으로 쌓일 금액을 보여 줘요.

■ 가족에게는 카톡으로
오늘·이번 주 셔틀 시간을 버튼 한 번으로 카카오톡에 보내 가족과 나눠요.

회원가입 없이 바로 시작할 수 있고, 휴대폰을 바꿀 때를 대비해 원할 때 계정을 만들 수 있어요.
```

**키워드 (100자, 쉼표로 구분, 띄어쓰기 없이)**
```
아이일정,학원,셔틀,유치원,어린이집,초등,체크리스트,공부습관,육아,학원비,일정표,시간표,등하원,알림
```

| 칸 | 넣을 값 |
|---|---|
| 지원 URL | https://woorizip-family-sync.woorizipofficial.workers.dev/support |
| 마케팅 URL | (비워 두기) |
| 저작권 | 2026 우리집 스튜디오 |
| 스크린샷 (6.9형 디스플레이) | docs/kids-release/iphone-screens 폴더의 그림 5장 (0-welcome → 4-fee 순서) |

## 4. 연령 등급

모든 질문에 **없음 / 아니요**를 고르면 **4+** 가 나와요.
- 앱 안 웹 브라우저(제한 없는 웹 접근): 아니요
- 사용자끼리 대화·메시지: 아니요
- 광고: 아니요

## 5. 앱 개인정보 보호 (개인정보 라벨)

"데이터를 수집하나요?" → **예**

| 데이터 종류 | 쓰는 곳 | 사용자와 연결 | 추적에 사용 |
|---|---|---|---|
| 연락처 정보 → 이메일 주소 | 앱 기능 | 예 | 아니요 |
| 사용자 콘텐츠 → 기타 사용자 콘텐츠 (계정 백업 일정) | 앱 기능 | 예 | 아니요 |
| 기타 데이터 → 기타 데이터 유형 (또래와 비교: 나이·일주일 공부 횟수·시간·실천률·하루 수면·학원·쉬는 시간, 참여한 경우만) | 앱 기능 | 아니요 | 아니요 |

그 밖의 항목(위치, 건강, 구매, 식별자, 사용 데이터, 진단 등)은 모두 **수집 안 함**.

## 6. 앱 심사 정보

| 칸 | 넣을 값 |
|---|---|
| 로그인 필요 | 체크 해제 (로그인 없이 쓸 수 있어요) |
| 연락처 | [담당자 이름], [전화번호], woorizipofficial@gmail.com |

**심사 메모 (Notes) — 심사원이 읽기 쉽게 영어로**
```
This app is for parents and caregivers only; children do not use the app. Children receive a printed paper checklist instead.

No login is required. On the first screen, tap "샘플 먼저 둘러보기" (Browse the sample first) to explore every feature with sample data.

Account creation is optional (Settings tab "설정" → "계정 · 백업"). Users can delete their account inside the app at Settings → 계정 · 백업 → 계정 지우기.

Printing uses the system print sheet (AirPrint) or shares a PDF.
Notifications are scheduled locally for shuttle pickup reminders.
The app contains no ads, no tracking and no in-app purchases.
```

## 7. 가격 및 사용 가능 여부

| 칸 | 넣을 값 |
|---|---|
| 가격 | 무료 |
| 판매 국가 | 대한민국만 (처음에는) |
