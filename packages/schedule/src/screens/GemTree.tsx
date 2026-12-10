import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, ScrollView, Text, View } from 'react-native';
import { dayComplete, itemsToCheck } from '../rewards';
import { useKids } from '../store';
import { Card, colors, type, useReducedMotion } from '../ui';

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

/** 나무에 달린 보석이 가끔 반짝여요 (보석마다 시간이 조금씩 달라요) */
function Twinkle({ delay, children }: { delay: number; children: React.ReactNode }) {
  const reduced = useReducedMotion();
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduced) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(v, { toValue: 1, duration: 450, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.timing(v, { toValue: 0, duration: 650, easing: Easing.in(Easing.quad), useNativeDriver: true }),
        Animated.delay(2600 - delay),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [reduced, delay, v]);
  return (
    <View>
      {children}
      <Animated.Text
        pointerEvents="none"
        style={{
          position: 'absolute',
          right: -7,
          top: 2,
          fontSize: 13,
          color: '#FFE27A',
          textShadowColor: 'rgba(150,90,0,0.7)',
          textShadowRadius: 4,
          opacity: v,
          transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1.2] }) }, { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '45deg'] }) }],
        }}
      >
        ✦
      </Animated.Text>
    </View>
  );
}

const BURST = Array.from({ length: 8 }, (_, i) => (i * Math.PI * 2) / 8);

/** 방금 단 보석: 위에서 톡 떨어져 매달리고, 반짝이 별이 퍼져요 */
function NewGem({ children }: { children: React.ReactNode }) {
  const reduced = useReducedMotion();
  const drop = useRef(new Animated.Value(reduced ? 1 : 0)).current;
  const burst = useRef(new Animated.Value(reduced ? 1 : 0)).current;
  useEffect(() => {
    if (reduced) return;
    Animated.parallel([
      Animated.spring(drop, { toValue: 1, friction: 4, tension: 120, useNativeDriver: true }),
      Animated.sequence([
        Animated.delay(180),
        Animated.timing(burst, { toValue: 1, duration: 900, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      ]),
    ]).start();
  }, [reduced, drop, burst]);
  return (
    <View>
      <Animated.View
        style={{
          transform: [
            { translateY: drop.interpolate({ inputRange: [0, 1], outputRange: [-60, 0] }) },
            { scale: drop.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1] }) },
          ],
        }}
      >
        {children}
      </Animated.View>
      {BURST.map((a, i) => (
        <Animated.Text
          key={i}
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: 5,
            top: 8,
            fontSize: i % 2 ? 12 : 16,
            color: i % 2 ? '#FFB800' : '#FFE27A',
            textShadowColor: 'rgba(150,90,0,0.7)',
            textShadowRadius: 4,
            opacity: burst.interpolate({ inputRange: [0, 0.15, 1], outputRange: [0, 1, 0] }),
            transform: [
              { translateX: burst.interpolate({ inputRange: [0, 1], outputRange: [0, Math.cos(a) * 34] }) },
              { translateY: burst.interpolate({ inputRange: [0, 1], outputRange: [0, Math.sin(a) * 34] }) },
              { scale: burst.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0.3, 1.2, 0.6] }) },
            ],
          }}
        >
          ✦
        </Animated.Text>
      ))}
    </View>
  );
}

type Hung = { date: string; gem: string };

/** 나무 한 그루. grow면 새로 심은 나무가 쑥 자라나요 */
function Tree({ gems, justHung, grow }: { gems: Hung[]; justHung: string | null; grow?: boolean }) {
  const reduced = useReducedMotion();
  const g = useRef(new Animated.Value(grow && !reduced ? 0 : 1)).current;
  useEffect(() => {
    if (grow && !reduced) Animated.spring(g, { toValue: 1, friction: 5, tension: 60, delay: 2300, useNativeDriver: true }).start();
  }, [grow, reduced, g]);
  return (
    <Animated.View
      style={{
        width: 260,
        height: 230,
        transform: [{ translateY: g.interpolate({ inputRange: [0, 1], outputRange: [115, 0] }) }, { scale: g }],
      }}
    >
      <View style={{ position: 'absolute', left: 117, top: 150, width: 26, height: 78, borderRadius: 8, backgroundColor: '#A8774F' }} />
      <View style={{ position: 'absolute', left: 15, top: 60, width: 110, height: 110, borderRadius: 55, backgroundColor: '#5FCB7E' }} />
      <View style={{ position: 'absolute', left: 135, top: 60, width: 110, height: 110, borderRadius: 55, backgroundColor: '#5FCB7E' }} />
      <View style={{ position: 'absolute', left: 50, top: 10, width: 160, height: 160, borderRadius: 80, backgroundColor: '#6FD98C' }} />
      {gems.map((h, i) => (
        <View key={h.date} style={{ position: 'absolute', left: SLOTS[i][0] - 10, top: SLOTS[i][1] - 16 }}>
          {h.date === justHung ? (
            <NewGem>
              <Gem id={h.gem} />
            </NewGem>
          ) : (
            <Twinkle delay={(i * 370) % 2400}>
              <Gem id={h.gem} />
            </Twinkle>
          )}
        </View>
      ))}
    </Animated.View>
  );
}

/** 보석을 20개씩 나무에 나눠요. 마지막 나무가 꽉 찼으면 옆에 새 나무를 심어요 */
export function forestOf(gems: Hung[]): Hung[][] {
  const out: Hung[][] = [];
  for (let i = 0; i < gems.length; i += TREE_SIZE) out.push(gems.slice(i, i + TREE_SIZE));
  if (!out.length || out[out.length - 1].length === TREE_SIZE) out.push([]);
  return out;
}

export function GemTree({ today }: { today: string }) {
  const { child, items, done, gems, hangGem } = useKids();
  const [pick, setPick] = useState<string | null>(null);
  const [justHung, setJustHung] = useState<string | null>(null);
  const forest = forestOf(gems);
  const current = forest[forest.length - 1];
  const trees = forest.length - 1; // 다 채운 나무
  const scroller = useRef<React.ComponentRef<typeof ScrollView>>(null);
  // 방금 단 보석으로 나무가 꽉 차서 새 나무를 심었는지
  const justPlanted = !!justHung && current.length === 0 && gems.some((g) => g.date === justHung);

  const hasToday = itemsToCheck(items, today).length > 0;
  const complete = dayComplete(items, done, today);
  const gotToday = gems.some((g) => g.date === today);
  const canGet = complete && !gotToday;

  const message = justPlanted
    ? '🎉 나무가 보석으로 가득 찼어요! 옆에 새 나무를 심었어요 🌱'
    : gotToday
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
          {current.length} / {TREE_SIZE}
        </Text>
      </View>
      <Text style={[type.caption, { alignSelf: 'stretch', marginTop: 2 }]}>{message}</Text>

      <ScrollView
        ref={scroller}
        horizontal
        showsHorizontalScrollIndicator={false}
        snapToInterval={276}
        decelerationRate="fast"
        onContentSizeChange={(w) => {
          if (!justPlanted) return scroller.current?.scrollToEnd({ animated: false });
          // 꽉 찬 나무에서 반짝이는 걸 먼저 보여 주고, 옆에 새로 심은 나무로 넘어가요
          scroller.current?.scrollTo({ x: Math.max(0, w - 276 * 2), animated: false });
          setTimeout(() => scroller.current?.scrollToEnd({ animated: true }), 1700);
        }}
        style={{ alignSelf: 'stretch', marginTop: 10 }}
        contentContainerStyle={{ gap: 16, paddingHorizontal: Math.max(0, (318 - 260) / 2) }}
      >
        {forest.map((t, n) => {
          const isCurrent = n === forest.length - 1;
          return (
            <View
              key={n}
              accessible
              accessibilityLabel={`${n + 1}번째 보석 나무, 보석 ${t.length}개${isCurrent ? ', 지금 키우는 나무' : ', 다 채운 나무'}`}
              style={{ alignItems: 'center' }}
            >
              <Tree gems={t} justHung={justHung} grow={isCurrent && justPlanted} />
              <Text style={[type.caption, { marginTop: 4, fontWeight: '700' }]}>
                {isCurrent ? (t.length ? `${n + 1}번째 나무 · 키우는 중` : `${n + 1}번째 나무 · 새로 심었어요 🌱`) : `${n + 1}번째 나무 · 다 채웠어요 ✨`}
              </Text>
            </View>
          );
        })}
      </ScrollView>
      {trees ? <Text style={[type.caption, { marginTop: 6 }]}>← 옆으로 밀면 지금까지 키운 나무 {trees}그루를 볼 수 있어요</Text> : null}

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
            onPress={() => {
              if (!pick) return;
              setJustHung(today);
              hangGem(today, pick);
            }}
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

    </Card>
  );
}
