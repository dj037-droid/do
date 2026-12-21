/**
 * 공유 창(카톡 등)이 떠 있는 동안 앱을 조용히 두기.
 * 카톡 보내기 화면은 우리 앱에게 파일을 받아 가는데, 그때 앱이 알람 다시 맞추기·가족 동기화로 바쁘면
 * 서로 기다리다 앱 전체가 멈출 수 있어요(될 때도 있고 안 될 때도 있던 문제). 그동안은 이런 일을 미뤄요.
 */
let quiet = false;
export const isQuiet = () => quiet;
export const setQuiet = (v: boolean) => {
  quiet = v;
};
