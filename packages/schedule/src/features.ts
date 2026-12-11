/**
 * 기능 켜고 끄기. 앱을 셔틀·학습 루틴과 학원 분석·추천에 집중하려고 보상 기능은 꺼 두었어요.
 * - rewards: 칭찬 스티커·소원·칭찬 월급. true면 칭찬 탭과 관리 화면의 칭찬 설정이 다시 나와요.
 * - piggy: 저금통(할 일 하나에 코인 1개). true면 저금통 탭과 오늘 화면의 저금통 줄이 다시 나와요.
 * - ads: 학원 광고 자리. 유료 기능은 없고, 나중에 학원 광고로 운영해요.
 *   광고 계약이 생기면 ads.ts 의 SPONSORED 에 넣고 true로 바꿔요 (스토어 '광고 포함' 표시도 함께 바꿔야 해요).
 */
export const FEATURES = { rewards: false, piggy: false, ads: false } as const;
