import type { DoneMap } from './rewards';

/**
 * 저금통 — 규칙은 하나예요.
 * 할 일 하나를 끝내고 체크하면 🪙 1개. 모아서 갖고 싶은 것을 사요.
 * 모아 두면 일주일마다 이자가 붙어요 (10개마다 1개).
 */
export interface Bank {
  /** 꺼내 쓴 코인 합계 */
  spent: number;
  /** 이자로 받은 코인 합계 */
  bonus: number;
  /** 갖고 싶은 것 */
  goal?: { title: string; price: number };
  /** 이자를 마지막으로 계산한 주 (월요일 dateKey) */
  interestWeek?: string;
  /** 최근 기록 (최대 30개) */
  log: { at: string; text: string }[];
}
export const EMPTY_BANK: Bank = { spent: 0, bonus: 0, log: [] };

/** 체크한 횟수 = 번 코인 */
export const coinsEarned = (done: DoneMap) => Object.values(done).reduce((n, ids) => n + ids.length, 0);

/** 지금 저금통에 있는 코인 */
export const balanceOf = (done: DoneMap, bank: Bank) => Math.max(0, coinsEarned(done) + bank.bonus - bank.spent);

/** 이자: 10개마다 일주일에 1개 */
export const interestOf = (balance: number) => Math.floor(balance / 10);
