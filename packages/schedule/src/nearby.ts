import { useEffect, useState } from 'react';

/**
 * 우리 동네 실제 학원 찾기.
 * EXPO_PUBLIC_ACADEMY_SEARCH_SERVER(server/academy-search)가 있으면 앱 안에 목록을 보여 주고,
 * 없으면 지도 앱 검색으로 같은 결과를 엽니다. 서버로는 동네 이름과 수업 종류만 보냅니다.
 */
const SERVER = (process.env.EXPO_PUBLIC_ACADEMY_SEARCH_SERVER ?? '').replace(/\/$/, '');
export const hasNearbyServer = SERVER.length > 0;

export interface Place {
  name: string;
  address: string;
  phone?: string;
  /** 동네 중심에서 거리 (m) */
  distance?: number;
  category?: string;
  url: string;
}

type State = { status: 'off' | 'idle' | 'loading' | 'error'; places: Place[] } | { status: 'done'; places: Place[] };

export function useNearbyAcademies(area: string | undefined, query: string): State {
  const [state, setState] = useState<State>({ status: hasNearbyServer ? 'idle' : 'off', places: [] });
  useEffect(() => {
    const a = area?.trim();
    if (!hasNearbyServer || !a) {
      setState({ status: hasNearbyServer ? 'idle' : 'off', places: [] });
      return;
    }
    let alive = true;
    setState({ status: 'loading', places: [] });
    fetch(`${SERVER}/?${new URLSearchParams({ area: a, q: query })}`)
      .then((r) => r.json() as Promise<{ places?: Place[] }>)
      .then((j) => alive && setState({ status: 'done', places: j.places ?? [] }))
      .catch(() => alive && setState({ status: 'error', places: [] }));
    return () => {
      alive = false;
    };
  }, [area, query]);
  return state;
}

export const distanceLabel = (m?: number) => (m == null ? '' : m < 1000 ? `${Math.round(m / 10) * 10}m` : `${(m / 1000).toFixed(1)}km`);
