/**
 * '또래와 비교'는 없앴어요 (2026-12-30 사용자 결정).
 * 예전에 참여했던 휴대폰은 앱을 열 때 한 번, 서버에 보탠 숫자를 지우고 이 휴대폰의 번호도 버려요.
 * 인터넷이 안 되면 다음에 앱을 열 때 다시 해요.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { FAMILY_SERVER } from './sync';

const KEY = 'woorizip.compare.v1';
const SERVER = FAMILY_SERVER || 'https://woorizip-family-sync.woorizipofficial.workers.dev';

export async function cleanupCompare(): Promise<void> {
  let ids: string[] = [];
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return;
    ids = Object.values((JSON.parse(raw) as { ids?: Record<string, string> }).ids ?? {});
  } catch {
    return;
  }
  const left: string[] = [];
  for (const anonId of ids) {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 10_000);
    try {
      const res = await fetch(`${SERVER}/stats/delete`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ anonId }), signal: ctrl.signal });
      if (!res.ok) left.push(anonId);
    } catch {
      left.push(anonId);
    } finally {
      clearTimeout(t);
    }
  }
  if (left.length) await AsyncStorage.setItem(KEY, JSON.stringify({ on: false, ids: Object.fromEntries(left.map((id, i) => [`left${i}`, id])) })).catch(() => {});
  else await AsyncStorage.removeItem(KEY).catch(() => {});
}
