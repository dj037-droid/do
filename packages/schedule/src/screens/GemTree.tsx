import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { dayComplete, itemsToCheck } from '../rewards';
import { useKids } from '../store';
import { Card, colors, type } from '../ui';

/**
 * 보석 나무: 오늘 할 일을 다 하면 보석을 하나 받아요.
 * 마음에 드는 보석을 골라 나무에 열매처럼 달아 두고, 20개가 차면 새 나무가 자라요.
 */
export const TREE_SIZE = 20;

export const GEMS: { id: string; name: string; color: string; edge: string }[] = [
  { id: 'gold', name: '금', color: '#FFC93C', edge: '#E0A100' },
  { id: 'ruby', name: '루비', color: '#FF4F7B', edge: '#D12A57' },
  { id: 'sapphire', name: '사파이어', color: '#3B7BFF', edge: '#1F55D6' },
  { id: 'emerald', name: '에메랄드', color: '#22C98A', edge: '#0E9A66' },
  { id: 'amethyst', name: '자수정', color: '#A66BFF', edge: '#7A3FE0' },
  { id: 'diamond', name: '다이아몬드', color: '#BFF3FF', edge: '#6FCBE0' },
  { id: 'pearl', name: '진주', color: '#FFF4F8', edge: '#E8C9D6' },
];
const gemOf = (id: string) => GEMS.find((g) => g.id === id) ?? GEMS[0];

/** 나뭇잎 안의 열매 자리 (가로 260 × 세로 230 기준). 가운데부터 바깥으로 채워져요 */
const SLOTS: [number, number][] = [
  [130, 65], [100, 95], [160, 95], [130, 120], [75, 120], [185, 120],
  [105, 40], [155, 40], [80, 65], [180, 65], [45, 95], [215, 95],
  [100, 148], [160, 148], [30, 120], [230, 120], [55, 148], [205, 148],
  [85, 165], [175, 165],
];

/** 보석 한 알: 작은 꼭지에 매달린 반짝이는 보석 */
function Gem({ id, size = 20 }: { id: string; size?: number }) {
  const g = gemOf(id);
  return (
    <View style={{ alignItems: 'center' }}>
      <View style={{ width: 2, height: size * 0.3, backgroundColor: '#3E8E52', borderRadius: 1 }} />
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size * 0.22,
          transform: [{ rotate: '45deg' }],
          backgroundColor: g.color,
          borderWidth: 2,
          borderColor: g.edge,
          shadowColor: '#000',
          shadowOpacity: 0.18,
          shadowRadius: 2,
          shadowOffset: { width: 0, height: 1 },
          elevation: 2,
        }}
      >
        <View style={{ position: 'absolute', left: size * 0.14, top: size * 0.14, width: size * 0.28, height: size * 0.28, borderRadius: size, backgroundColor: 'rgba(255,255,255,0.8)' }} />
      </View>
    </View>
  );
}

export function GemTree({ today }: { today: string }) {
  const { child, items, done, gems, hangGem } = useKids();
  const [pick, setPick] = useState<string | null>(null);
  const total = gems.length;
  const full = total > 0 && total % TREE_SIZE === 0;
  const onTree = gems.slice(total - (full ? TREE_SIZE : total % TREE_SIZE));
  const trees = Math.floor(total / TREE_SIZE) - (full ? 1 : 0);

  const hasToday = itemsToCheck(items, today).length > 0;
  const complete = dayComplete(items, done, today);
  const gotToday = gems.some((g) => g.date === today);
  const canGet = complete && !gotToday;

  const message = gotToday
    ? '오늘 보석을 달았어요 ✨ 내일도 다 하면 또 하나!'
    : canGet
      ? '🎉 오늘 할 일을 다 했어요! 보석을 하나 골라 나무에 달아 줘'
      : hasToday
        ? '오늘 할 일을 다 하면 보석을 하나 받아요'
        : '오늘은 쉬는 날이에요';

  return (
    <Card style={{ marginTop: 18, alignItems: 'center' }}>
      <View style={{ alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={type.label}>🌳 {child.name}의 보석 나무</Text>
        <Text style={{ fontSize: 15, fontWeight: '800', color: colors.primary }}>
          {onTree.length} / {TREE_SIZE}
        </Text>
      </View>
      <Text style={[type.caption, { alignSelf: 'stretch', marginTop: 2 }]}>{message}</Text>

      <View
        accessible
        accessibilityLabel={`보석 나무, 보석 ${onTree.length}개${trees ? `, 다 채운 나무 ${trees}그루` : ''}`}
        style={{ width: 260, height: 230, marginTop: 10 }}
      >
        <View style={{ position: 'absolute', left: 117, top: 150, width: 26, height: 78, borderRadius: 8, backgroundColor: '#A8774F' }} />
        <View style={{ position: 'absolute', left: 15, top: 60, width: 110, height: 110, borderRadius: 55, backgroundColor: '#5FCB7E' }} />
        <View style={{ position: 'absolute', left: 135, top: 60, width: 110, height: 110, borderRadius: 55, backgroundColor: '#5FCB7E' }} />
        <View style={{ position: 'absolute', left: 50, top: 10, width: 160, height: 160, borderRadius: 80, backgroundColor: '#6FD98C' }} />
        {onTree.map((g, i) => (
          <View key={g.date} style={{ position: 'absolute', left: SLOTS[i][0] - 10, top: SLOTS[i][1] - 16 }}>
            <Gem id={g.gem} />
          </View>
        ))}
      </View>

      {canGet ? (
        <View style={{ alignSelf: 'stretch', marginTop: 12 }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10 }}>
            {GEMS.map((g) => (
              <Pressable
                key={g.id}
                onPress={() => setPick(g.id)}
                accessibilityRole="radio"
                accessibilityState={{ selected: pick === g.id }}
                accessibilityLabel={g.name}
                style={{
                  width: 64,
                  alignItems: 'center',
                  paddingVertical: 8,
                  borderRadius: 14,
                  borderWidth: 2,
                  borderColor: pick === g.id ? colors.primary : 'transparent',
                  backgroundColor: pick === g.id ? colors.surface : 'transparent',
                }}
              >
                <Gem id={g.id} size={24} />
                <Text style={[type.caption, { marginTop: 4, fontSize: 12 }]}>{g.name}</Text>
              </Pressable>
            ))}
          </View>
          <Pressable
            onPress={() => pick && hangGem(today, pick)}
            disabled={!pick}
            accessibilityRole="button"
            style={{ marginTop: 12, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: pick ? colors.primary : colors.surface }}
          >
            <Text style={{ fontSize: 16, fontWeight: '800', color: pick ? '#fff' : colors.faint }}>
              {pick ? `${gemOf(pick).name} 나무에 달기` : '보석을 골라 줘'}
            </Text>
          </Pressable>
        </View>
      ) : null}

      {full && !canGet ? <Text style={[type.caption, { marginTop: 8 }]}>나무가 보석으로 가득 찼어요! 🎉 다음 보석부터 새 나무가 자라요.</Text> : null}
      {trees ? <Text style={[type.caption, { marginTop: 8 }]}>다 채운 나무 🌳 × {trees}</Text> : null}
    </Card>
  );
}
