/**
 * 공유 창(카톡 등)이 떠 있는 동안 앱을 조용히 두기.
 * 카톡 보내기 화면은 우리 앱에게 파일을 받아 가는데, 그때 앱이 알람 다시 맞추기·가족 동기화로 바쁘면
 * 서로 기다리다 '나에게'가 안 눌리고 앱 전체가 멈출 수 있어요(될 때도 있고 안 될 때도 있던 문제).
 * - 공유 중에는 새 일을 시작하지 않아요 (isQuiet)
 * - 공유 창을 열기 전에, 이미 돌고 있던 일이 끝나기를 기다려요 (track · waitIdle)
 */
let quiet = false;
export const isQuiet = () => quiet;
export const setQuiet = (v: boolean) => {
  quiet = v;
};

const running = new Set<Promise<unknown>>();
/** 알람 맞추기·가족 동기화처럼 휴대폰이 바쁜 일을 등록해요 */
export function track<T>(p: Promise<T>): Promise<T> {
  running.add(p);
  const done = () => running.delete(p);
  p.then(done, done);
  // 네트워크가 멈춰 영영 안 끝나는 일이 있어도, 15초 뒤에는 기다리지 않아요
  setTimeout(done, 15000);
  return p;
}
/** 돌고 있는 일이 모두 끝날 때까지 기다려요 (최대 maxMs) */
export async function waitIdle(maxMs = 4000): Promise<void> {
  const end = Date.now() + maxMs;
  while (running.size && Date.now() < end) {
    await Promise.race([Promise.allSettled([...running]), new Promise((r) => setTimeout(r, end - Date.now()))]);
  }
}
