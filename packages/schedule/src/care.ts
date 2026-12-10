import { fromDateKey } from './time';
import type { Caregiver, DutyMap, Entry } from './types';

export const CARE_EMOJIS = ['👩', '👨', '👵', '👴', '🧑‍🍼', '👩‍🦱', '🧑', '👧'];

export const dutyRole = (e: Entry) => (e.role === 'drop' ? '마중' : e.role === 'pickup' ? '배웅' : '데려다주기');

/** 담당을 정할 수 있는 줄: 셔틀 승차·하차, 셔틀 없는 학원·유치원 */
export function needsDuty(e: Entry): boolean {
  if (e.role !== 'main') return true;
  return !e.item.shuttle?.pickupTime && (e.item.kind === 'academy' || e.item.kind === 'kinder');
}

export const weeklyKey = (e: Entry, dateKey: string) => `${e.item.id}:${e.role}:w${fromDateKey(dateKey).getDay()}`;
export const dayKey = (e: Entry, dateKey: string) => `${e.item.id}:${e.role}:${dateKey}`;

/** 그날 이 줄을 맡은 사람 (그날만 바꾼 것이 먼저) */
export function dutyFor(duty: DutyMap, caregivers: Caregiver[], e: Entry, dateKey: string): { who?: Caregiver; oneDay: boolean } {
  const day = duty[dayKey(e, dateKey)];
  const id = day ?? duty[weeklyKey(e, dateKey)];
  return { who: caregivers.find((c) => c.id === id), oneDay: !!day };
}

/** 높여 부르기: '할머니' → '할머니님', 이미 '님'이 있으면 그대로 ('이모님') */
export const honor = (name: string) => (name.endsWith('님') ? name : `${name}님`);
