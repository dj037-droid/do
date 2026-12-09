import type { Heat, Recipe, StepInfo } from './types';

/**
 * 레시피를 구체적으로: 단계마다 불 세기·시간·익은 정도, 손질, 요령, 보관.
 * 단계는 '불|시간|설명' 형식입니다. 불·시간이 없으면 비워 둡니다 ('||설명').
 */
export interface Detail {
  level: 1 | 2 | 3;
  steps: string[];
  /** 몇 번째 단계(0부터) 직후에 아기 몫을 덜어내는지 (덜어내기가 있는 메뉴만) */
  split?: number;
  tips: string[];
  keep: string;
}

const HEATS: Heat[] = ['손질', '약불', '중약불', '중불', '센불', '센불→중불', '센불→약불', '전자레인지', '에어프라이어', '오븐', '불 끄고'];

export const DETAILS: Record<string, Detail> = {};

/** 상세 레시피 등록 */
export function detail(id: string, d: Detail) {
  DETAILS[id] = d;
}

function parseStep(raw: string): { text: string; info: StepInfo } {
  const parts = raw.split('|');
  if (parts.length < 3) return { text: raw, info: {} };
  const [heat, time, ...rest] = parts;
  const info: StepInfo = {};
  if (heat && HEATS.includes(heat as Heat)) info.heat = heat as Heat;
  if (time) info.time = time;
  return { text: rest.join('|'), info };
}

const VAGUE: Record<string, string> = { 소금: '약간 (1/4작은술)', 후추: '약간 (2~3번 톡톡)' };

/** 기본 레시피에 상세 내용을 입힙니다. 상세가 없으면 그대로 둡니다. */
export function withDetail(r: Recipe): Recipe {
  const ingredients = r.ingredients.map((i) => (i.amount === '약간' && VAGUE[i.name] ? { ...i, amount: VAGUE[i.name] } : i));
  const d = DETAILS[r.id];
  if (!d) return { ...r, ingredients };
  const parsed = d.steps.map(parseStep);
  return {
    ...r,
    ingredients,
    steps: parsed.map((p) => p.text),
    stepInfo: parsed.map((p) => p.info),
    split: r.split && d.split !== undefined ? { ...r.split, afterStep: d.split } : r.split,
    level: d.level,
    tips: d.tips,
    keep: d.keep,
  };
}
