/**
 * 함께 만드는 평균: 보호자가 '비교에 참여하기'를 켠 경우에만, 아이의 일주일 공부 숫자를 이름 없이 서버에 올리고
 * 같은 나이대 아이들의 보통 범위(가운데 절반)를 받아요. 숫자를 지어내지 않고, 모인 아이가 적으면 보여 주지 않아요.
 *
 * 올리는 것: 아무 의미 없는 번호(휴대폰이 만듦), 나이, 일주일 공부 횟수·시간, 최근 4주 실천률,
 * 잠드는 시간을 정한 경우 하루 평균 수면·유치원·학원·쉬는 시간(분). 이름·일정 내용·계정은 보내지 않아요.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { FAMILY_SERVER } from './sync';

const KEY = 'woorizip.compare.v1';
/** 같은 나이대가 이만큼 모여야 비교를 보여 줘요 */
export const MIN_KIDS = 20;
const SERVER = FAMILY_SERVER || 'https://woorizip-family-sync.woorizipofficial.workers.dev';

export interface Spread {
  n: number;
  p25: number | null;
  median: number | null;
  p75: number | null;
}
export interface CompareResult {
  band: string;
  total: number;
  sessions: Spread;
  minutes: Spread;
  rate: Spread;
  sleep?: Spread;
  school?: Spread;
  rest?: Spread;
}
interface Saved {
  on: boolean;
  ids: Record<string, string>;
}

async function load(): Promise<Saved> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (raw) return { on: false, ids: {}, ...JSON.parse(raw) };
  } catch {}
  return { on: false, ids: {} };
}
const save = (s: Saved) => AsyncStorage.setItem(KEY, JSON.stringify(s)).catch(() => {});
/** 아무 의미 없는 32자리 번호 (휴대폰에 crypto가 없을 수도 있어서 Math.random으로도 만들어요) */
function newAnon(): string {
  const g = (globalThis as { crypto?: { getRandomValues?: (a: Uint8Array) => Uint8Array } }).crypto;
  const bytes = g?.getRandomValues ? g.getRandomValues(new Uint8Array(16)) : Uint8Array.from({ length: 16 }, () => Math.floor(Math.random() * 256));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function compareOn(): Promise<boolean> {
  return (await load()).on;
}

async function post(path: string, body: object): Promise<any> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 10_000);
  try {
    const res = await fetch(`${SERVER}${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: ctrl.signal });
    if (!res.ok) throw new Error(String(res.status));
    return await res.json();
  } finally {
    clearTimeout(t);
  }
}

/** 우리 아이 숫자를 올리고(덮어쓰기) 같은 나이대 요약을 받아요 */
export async function sendAndCompare(kidId: string, nums: { age: number; sessions: number; minutes: number; rate: number | null; sleep?: number; school?: number; rest?: number }): Promise<CompareResult> {
  const s = await load();
  const anonId = s.ids[kidId] ?? newAnon();
  if (!s.on || s.ids[kidId] !== anonId) await save({ on: true, ids: { ...s.ids, [kidId]: anonId } });
  return post('/stats', { anonId, ...nums });
}

/** 참여 끄기: 이 휴대폰이 올린 숫자를 모두 지우고 번호도 버려요 */
export async function stopCompare(): Promise<void> {
  const s = await load();
  await Promise.all(Object.values(s.ids).map((anonId) => post('/stats/delete', { anonId }).catch(() => {})));
  await save({ on: false, ids: {} });
}

/** 보통 범위와 비교한 말 (많다고 좋은 게 아니라서 '보통보다 많아요'처럼 담담하게) */
export function placeOf(v: number, sp: Spread): '적어요' | '보통이에요' | '많아요' | null {
  if (sp.p25 === null || sp.p75 === null) return null;
  if (v < sp.p25) return '적어요';
  if (v > sp.p75) return '많아요';
  return '보통이에요';
}
