import React from 'react';
import { Text, View } from 'react-native';
import { itemsToCheck, weekDays, weekKey, type DoneMap } from '../rewards';
import type { Item, Kind } from '../types';
import { Card, colors, type } from '../ui';

/**
 * 이번 주 보석 나무: 이번 주 할 일마다 보석 자리가 하나씩 있어요.
 * 할 일을 끝내고 체크하면 그 자리에 보석이 달리고, 다 하면 나무가 가득 차요. 월요일마다 새 나무.
 */
const MAX_SLOTS = 20;

const GEM: Record<Kind, { color: string; label: string }> = {
  kinder: { color: '#FFC93C', label: '금' },
  other: { color: '#FFC93C', label: '금' },
  academy: { color: '#FF4F8B', label: '루비' },
  study: { color: '#3B7BFF', label: '사파이어' },
};

/** 나뭇잎 안의 보석 자리 (가로 260 × 세로 230 기준) */
const SLOTS: [number, number][] = [
  // 가운데부터 바깥으로 채워져요
  [130, 65], [100, 95], [160, 95], [130, 120], [75, 120], [185, 120],
  [105, 40], [155, 40], [80, 65], [180, 65], [45, 95], [215, 95],
  [100, 148], [160, 148], [30, 120], [230, 120], [55, 148], [205, 148],
  [85, 165], [175, 165],
];

/** 이번 주(월~일) 할 일과 끝낸 할 일. 끝낸 것은 날짜 순 */
export function weekGems(items: Item[], done: DoneMap, today: string): { total: number; gems: Kind[] } {
  let total = 0;
  const gems: Kind[] = [];
  for (const k of weekDays(weekKey(today))) {
    for (const it of itemsToCheck(items, k)) {
      total++;
      if (done[k]?.includes(it.id)) gems.push(it.kind);
    }
  }
  return { total, gems };
}

/** 지난주까지 가득 채운 나무 수 */
export function fullTrees(items: Item[], done: DoneMap, today: string): number {
  const weeks = new Set(Object.keys(done).filter((k) => k < weekKey(today)).map(weekKey));
  let n = 0;
  for (const wk of weeks) {
    const days = weekDays(wk).map((k) => itemsToCheck(items, k).map((it) => [k, it.id] as const)).flat();
    if (days.length && days.every(([k, id]) => done[k]?.includes(id))) n++;
  }
  return n;
}

function Gem({ kind, x, y }: { kind?: Kind; x: number; y: number }) {
  if (!kind)
    return (
      <View
        style={{ position: 'absolute', left: x - 9, top: y - 9, width: 18, height: 18, borderRadius: 9, borderWidth: 2, borderColor: 'rgba(255,255,255,0.75)', borderStyle: 'dashed' }}
      />
    );
  return (
    <View
      style={{
        position: 'absolute',
        left: x - 10,
        top: y - 10,
        width: 20,
        height: 20,
        borderRadius: 10,
        backgroundColor: GEM[kind].color,
        borderWidth: 2,
        borderColor: '#fff',
        shadowColor: '#000',
        shadowOpacity: 0.2,
        shadowRadius: 2,
        shadowOffset: { width: 0, height: 1 },
        elevation: 2,
      }}
    >
      <View style={{ position: 'absolute', left: 3, top: 3, width: 5, height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.85)' }} />
    </View>
  );
}

export function GemTree({ items, done, name, today }: { items: Item[]; done: DoneMap; name: string; today: string }) {
  const { total, gems } = weekGems(items, done, today);
  const trees = fullTrees(items, done, today);
  const cap = Math.min(total, MAX_SLOTS);
  // 할 일이 20개보다 많으면 비율로 보석을 그려요
  const shown = total > MAX_SLOTS ? gems.filter((_, i) => Math.floor(((i + 1) * cap) / total) > Math.floor((i * cap) / total)) : gems;
  const full = total > 0 && gems.length >= total;
  const left = total - gems.length;

  return (
    <Card style={{ marginTop: 18, alignItems: 'center' }}>
      <View style={{ alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={type.label}>🌳 {name}의 이번 주 보석 나무</Text>
        <Text style={{ fontSize: 15, fontWeight: '800', color: colors.primary }}>
          {gems.length} / {total}
        </Text>
      </View>
      <Text style={[type.caption, { alignSelf: 'stretch', marginTop: 2 }]}>
        {total === 0
          ? '이번 주 할 일이 생기면 보석 자리가 생겨요'
          : full
            ? '이번 주 나무가 보석으로 가득 찼어요! 🎉'
            : `할 일 하나 끝내면 보석 하나! 이번 주 ${left}개 남았어요`}
      </Text>

      <View
        accessible
        accessibilityLabel={`이번 주 보석 나무, 보석 ${gems.length}개 / ${total}개${trees ? `, 가득 채운 나무 ${trees}그루` : ''}`}
        style={{ width: 260, height: 230, marginTop: 10 }}
      >
        {/* 줄기 */}
        <View style={{ position: 'absolute', left: 117, top: 150, width: 26, height: 78, borderRadius: 8, backgroundColor: '#A8774F' }} />
        {/* 나뭇잎 */}
        <View style={{ position: 'absolute', left: 15, top: 60, width: 110, height: 110, borderRadius: 55, backgroundColor: '#5FCB7E' }} />
        <View style={{ position: 'absolute', left: 135, top: 60, width: 110, height: 110, borderRadius: 55, backgroundColor: '#5FCB7E' }} />
        <View style={{ position: 'absolute', left: 50, top: 10, width: 160, height: 160, borderRadius: 80, backgroundColor: '#6FD98C' }} />
        {SLOTS.slice(0, cap).map(([x, y], i) => (
          <Gem key={i} kind={shown[i]} x={x} y={y} />
        ))}
      </View>

      <View style={{ flexDirection: 'row', gap: 14, marginTop: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
        {(['kinder', 'academy', 'study'] as Kind[]).map((k) => (
          <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
            <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: GEM[k].color }} />
            <Text style={type.caption}>
              {GEM[k].label} · {k === 'kinder' ? '어린이집·기타' : k === 'academy' ? '학원' : '공부'}
            </Text>
          </View>
        ))}
      </View>
      {trees ? <Text style={[type.caption, { marginTop: 8 }]}>지금까지 가득 채운 나무 🌳 × {trees}</Text> : null}
    </Card>
  );
}
