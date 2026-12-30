/**
 * 시간을 그림으로 (초심플)
 * - DayTimeline: 위에서 아래로 흐르는 하루 시간 띠. 블록마다 이름 전체와 '8:00–9:00'. 지금은 빨간 가로줄
 * - WeekGauge: 아이 화면 '이번 주 N%' 반원 게이지 (점수·순위·비교 없음)
 */
import React from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import type { Entry, Item } from '../types';
import { colors, Icon, Text, type } from '../ui';
import { KIND_TINT } from './WeekScreen';

const toMin = (t?: string) => {
  if (!t) return null;
  const [h, m] = t.split(':').map(Number);
  return Number.isFinite(h) ? h * 60 + (m || 0) : null;
};
/** 끝 시간이 없으면 1시간으로 봐요 */
const span = (item: Item): [number, number] | null => {
  const s = toMin(item.start);
  if (s === null) return null;
  let e = toMin(item.end) ?? s + 60;
  if (e <= s) e = s + 60;
  return [s, Math.min(e, 24 * 60)];
};
const hm = (m: number) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;

/* ---------- 하루 시간 띠 ---------- */

const HOUR = 44; // 1시간 높이
const MIN_H = 40; // 30분짜리도 이름·시간이 읽히게

export function DayTimeline({ entries, checked, now, onPick }: { entries: Entry[]; checked: string[]; now?: Date; onPick?: (e: Entry) => void }) {
  const list = entries
    .filter((e) => e.role === 'main')
    .map((e) => ({ e, s: span(e.item) }))
    .filter((x): x is { e: Entry; s: [number, number] } => !!x.s);
  const free = entries.filter((e) => e.role === 'main' && !e.item.start);
  if (!list.length) return null;
  const from = Math.floor(Math.min(...list.map((x) => x.s[0])) / 60);
  const to = Math.min(24, Math.ceil(Math.max(...list.map((x) => x.s[1])) / 60));
  const hours = Array.from({ length: to - from + 1 }, (_, i) => from + i);
  const y = (min: number) => ((min - from * 60) / 60) * HOUR;
  const nowMin = now ? now.getHours() * 60 + now.getMinutes() : null;
  const showNow = nowMin !== null && nowMin >= from * 60 && nowMin <= to * 60;

  // 겹치는 일정은 앞 블록이 끝난 자리부터 그려요 (글씨가 겹치지 않게)
  let bottom = -Infinity;
  const placed = list.map(({ e, s }) => {
    const top = Math.max(y(s[0]), bottom + 4);
    const h = Math.max(MIN_H, y(s[1]) - y(s[0]) - 4);
    bottom = top + h;
    return { e, s, top, h };
  });
  const height = Math.max((to - from) * HOUR, bottom + 4);

  return (
    <View>
      <View style={{ flexDirection: 'row', height }}>
        {/* 시간 */}
        <View style={{ width: 46 }}>
          {hours.map((h) => (
            <Text key={h} style={{ position: 'absolute', top: y(h * 60) - 8, right: 10, fontSize: 12, lineHeight: 16, color: colors.muted, fontVariant: ['tabular-nums'] }}>
              {h}:00
            </Text>
          ))}
        </View>
        <View style={{ flex: 1 }}>
          {hours.map((h) => (
            <View key={h} style={{ position: 'absolute', left: 0, right: 0, top: y(h * 60), borderTopWidth: 1, borderColor: '#EEEDE9' }} />
          ))}
          {placed.map(({ e, s, top, h }) => {
            const [bg, ink] = KIND_TINT[e.item.kind];
            const ok = checked.includes(e.item.id);
            const roomy = h >= 52;
            return (
              <Pressable
                key={e.key}
                onPress={onPick ? () => onPick(e) : undefined}
                accessibilityRole="button"
                accessibilityLabel={`${hm(s[0])}부터 ${hm(s[1])}까지 ${e.item.title}${ok ? ', 다 했어요' : ''}`}
                style={({ pressed }) => ({
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  top: top + 2,
                  height: h,
                  borderRadius: 12,
                  backgroundColor: bg,
                  flexDirection: 'row',
                  overflow: 'hidden',
                  opacity: pressed ? 0.75 : ok ? 0.55 : 1,
                })}
              >
                <View style={{ width: 4, backgroundColor: ink, opacity: 0.7 }} />
                <View style={{ flex: 1, paddingHorizontal: 12, justifyContent: 'flex-start', paddingTop: roomy ? 9 : 0, flexDirection: roomy ? 'column' : 'row', alignItems: roomy ? 'flex-start' : 'center', alignSelf: 'stretch', gap: roomy ? 1 : 8 }}>
                  <Text numberOfLines={1} style={{ fontSize: 15, lineHeight: 20, fontWeight: '700', color: colors.ink, flexShrink: 1, textDecorationLine: ok ? 'line-through' : 'none' }}>
                    {e.item.title}
                  </Text>
                  <Text style={{ fontSize: 12, lineHeight: 16, color: ink, fontVariant: ['tabular-nums'] }}>
                    {hm(s[0])}–{hm(s[1])}
                  </Text>
                </View>
                {ok ? (
                  <View style={{ justifyContent: 'center', paddingRight: 12 }}>
                    <Icon name="checkmark-circle" size={18} color={ink} />
                  </View>
                ) : null}
              </Pressable>
            );
          })}
          {/* 지금 */}
          {showNow ? (
            <View pointerEvents="none" style={{ position: 'absolute', left: -5, right: 0, top: y(nowMin!) - 1, flexDirection: 'row', alignItems: 'center' }}>
              <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: '#E0533D' }} />
              <View style={{ flex: 1, height: 2, backgroundColor: '#E0533D' }} />
            </View>
          ) : null}
        </View>
      </View>
      {free.length ? <Text style={[type.caption, { marginTop: 10, marginLeft: 46 }]}>시간 자유: {free.map((e) => e.item.title).join(', ')}</Text> : null}
    </View>
  );
}

/* ---------- 이번 주 반원 게이지 ---------- */

const GW = 190;
const GR = 78;
const GS = 16; // 두께
function half(p: number) {
  const a = Math.PI * (1 - p); // 왼쪽(π)에서 오른쪽(0)으로
  const cx = GW / 2;
  const cy = GR + GS / 2 + 2;
  const x = cx + GR * Math.cos(a);
  const yy = cy - GR * Math.sin(a);
  return `M ${cx - GR} ${cy} A ${GR} ${GR} 0 0 1 ${x} ${yy}`;
}

export function WeekGauge({ done, total, ink = '#2F5D8C', soft = '#E9EEF4' }: { done: number; total: number; ink?: string; soft?: string }) {
  const p = total ? Math.min(1, done / total) : 0;
  const h = GR + GS + 4;
  return (
    <View style={{ alignItems: 'center' }}>
      <View style={{ width: GW, height: h }}>
        <Svg width={GW} height={h}>
          <Path d={half(1)} stroke={soft} strokeWidth={GS} strokeLinecap="round" fill="none" />
          {p > 0 ? <Path d={half(Math.max(p, 0.02))} stroke={ink} strokeWidth={GS} strokeLinecap="round" fill="none" /> : null}
        </Svg>
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 2, alignItems: 'center' }}>
          <Text style={{ fontSize: 32, lineHeight: 38, fontWeight: '800', color: '#22252B', fontVariant: ['tabular-nums'] }}>{done}개</Text>
        </View>
      </View>
      {/* 퍼센트·남은 개수 대신 해낸 것을 칭찬해요 */}
      <Text style={{ fontSize: 17, lineHeight: 24, fontWeight: '800', color: ink, marginTop: 8, textAlign: 'center' }}>
        {done ? `이번 주 ${done}가지나 해냈어요!` : '오늘 하나 해 볼까요?'}
      </Text>
    </View>
  );
}
