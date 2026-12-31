/**
 * 미래의 나 (아이 화면) — 성장 자는 세이지 초록, 산 오르기는 노란 막대 + 검정보다 부드러운 슬레이트 바탕
 * - GrowthRuler: 나의 성장 자 — 달마다 쌓인 학원·공부 시간이 키재기처럼 올라가요
 * - Mountains: 과목별 산 오르기 — 과목마다 다음 봉우리(5·10·20·50·100시간…)까지
 */
import React from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { hoursText, type monthlyGrowth, type subjectMountains } from '../growth';
import { colors, Text } from '../ui';
import { KIND_TINT } from './WeekScreen';

const SAGE = KIND_TINT.kinder[1];
const SAGE_SOFT = KIND_TINT.kinder[0];
const BAR_H = 120;

const card = { padding: 20, borderRadius: 10, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line, gap: 18 } as const;

export function GrowthRuler({ months }: { months: ReturnType<typeof monthlyGrowth> }) {
  const max = Math.max(60, ...months.map((m) => m.min));
  const now = months[months.length - 1];
  const prev = months[months.length - 2];
  const first = months.find((m) => m.min > 0);
  const note = !now.min
    ? '이번 달 첫 공부를 하면 눈금이 올라가요'
    : prev && prev.min && now.min > prev.min
      ? `지난달의 나보다 ${hoursText(now.min - prev.min)} 더 자랐어요`
      : first && first !== now && now.min >= first.min * 2
        ? `${first.label}의 나보다 ${Math.floor(now.min / first.min)}배 자랐어요`
        : '조금씩 쌓이고 있어요';
  return (
    <View style={{ ...card, gap: 14 }}>
      <Text style={{ fontSize: 17, fontWeight: '800', color: colors.ink }}>나의 성장 자</Text>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 12, height: BAR_H + 44 }}>
        {months.map((m, i) => {
          const last = i === months.length - 1;
          const h = Math.max(6, (m.min / max) * BAR_H);
          return (
            <View key={m.key} style={{ flex: 1, alignItems: 'center', gap: 6 }}>
              <Text style={{ fontSize: last ? 15 : 12, fontWeight: '800', color: last ? SAGE : colors.muted, fontVariant: ['tabular-nums'] }}>{m.min ? hoursText(m.min) : '-'}</Text>
              <View style={{ width: '100%', height: h, borderTopLeftRadius: 10, borderTopRightRadius: 10, backgroundColor: last ? SAGE : SAGE_SOFT }} />
              <Text style={{ fontSize: 13, fontWeight: last ? '800' : '600', color: last ? colors.ink : colors.muted }}>{m.label}</Text>
            </View>
          );
        })}
      </View>
      <Text style={{ fontSize: 15, fontWeight: '700', color: SAGE, textAlign: 'center' }}>{note}</Text>
    </View>
  );
}

/** 정상에 빨간 깃발이 꽂힌 봉우리 */
function Peak({ color, flag = color }: { color: string; flag?: string }) {
  return (
    <Svg width={24} height={22} viewBox="0 0 24 22">
      <Path d="M1 21 L10 8 L13.5 13 L16 10 L23 21 Z" fill={color} opacity={0.9} />
      <Path d="M10 8 L10 1" stroke={flag} strokeWidth={1.4} strokeLinecap="round" />
      <Path d="M10 1.2 L15.5 3.2 L10 5.2 Z" fill={flag} />
    </Svg>
  );
}

/** 산 오르기 카드: 노란 막대가 잘 보이게 어두운 바탕, 단 검정보다 한 톤 낮춘 부드러운 슬레이트 */
const BG = '#4A4F59';
const TRACK = '#5F646E';
const YELLOW = '#F2C14E';
const SOFT_TEXT = '#D5D8DE';

export function Mountains({ list }: { list: ReturnType<typeof subjectMountains> }) {
  return (
    <View style={{ padding: 18, borderRadius: 10, backgroundColor: BG, gap: 18 }}>
      <View style={{ gap: 4 }}>
        <Text style={{ fontSize: 17, fontWeight: '800', color: '#fff' }}>과목별 산 오르기</Text>
        <Text style={{ fontSize: 13, lineHeight: 19, color: SOFT_TEXT }}>
          체크할 때마다 한 칸씩 올라가요. 정상에 닿으면 더 높은 산이 기다려요!
        </Text>
      </View>
      {list.length ? (
        list.map((s) => {
                    const pct = Math.max(3, Math.round(Math.min(1, s.hours / s.peak) * 100));
          return (
            <View key={s.title} style={{ gap: 6 }} accessible accessibilityLabel={`${s.title} ${hoursText(s.min)}, ${s.peak}시간 봉우리까지 ${hoursText(Math.ceil(s.left * 60))} 남았어요`}>
              <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
                <Text numberOfLines={1} style={{ flex: 1, fontSize: 16, fontWeight: '800', color: '#fff' }}>
                  {s.title}
                </Text>
                <Text style={{ fontSize: 16, fontWeight: '800', color: '#fff', fontVariant: ['tabular-nums'] }}>{hoursText(s.min)}</Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, height: 24 }}>
                <View style={{ flex: 1, height: 10, borderRadius: 5, backgroundColor: TRACK, overflow: 'hidden' }}>
                  <View style={{ width: `${pct}%`, height: 10, borderRadius: 5, backgroundColor: YELLOW }} />
                </View>
                <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 32, top: 0, bottom: 0, justifyContent: 'center' }}>
                  <View style={{ position: 'absolute', left: `${pct}%`, marginLeft: -8, width: 16, height: 16, borderRadius: 8, backgroundColor: BG, borderWidth: 3, borderColor: YELLOW }} />
                </View>
                <Peak color={YELLOW} flag="#E5533D" />
              </View>
              <Text style={{ fontSize: 13, color: SOFT_TEXT }}>
                정상({s.peak}시간)까지 <Text style={{ fontSize: 13, fontWeight: '800', color: YELLOW }}>{hoursText(Math.ceil(s.left * 60))}</Text>
              </Text>
            </View>
          );
        })
      ) : (
        <Text style={{ fontSize: 13, color: SOFT_TEXT }}>학원·공부를 하나 끝내면 첫 산이 생겨요</Text>
      )}
    </View>
  );
}
