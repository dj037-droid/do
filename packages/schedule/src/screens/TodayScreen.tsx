import React, { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { Card, colors, Divider, Icon, Muted, Screen, SectionTitle, SERIF, Snackbar, type, Wash } from '@woorizip/ui';
import { useKids } from '../store';
import { dateLabel, entriesOn, leftLabel, nextShuttle, toDateKey, WEEKDAY } from '../time';
import { dayComplete } from '../rewards';
import { describe } from '../parse';
import type { Item } from '../types';
import { EntryRow, VoicePanel } from './parts';

/** 1분마다 화면 시계를 갱신 (다음 셔틀 남은 시간) */
function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(t);
  }, []);
  return now;
}

export function TodayScreen() {
  const { child, items, done, toggleDone, removeItem, isSample } = useKids();
  const now = useNow();
  const today = toDateKey(now);
  const entries = entriesOn(items, today);
  const next = nextShuttle(items, now);
  const checked = done[today] ?? [];
  const complete = dayComplete(items, done, today);
  const [saved, setSaved] = useState<Item | null>(null);

  return (
    <Screen
      footer={
        saved ? (
          <Snackbar
            message={`저장했어요 · ${describe(saved)}`}
            actionLabel="되돌리기"
            onAction={() => {
              removeItem(saved.id);
              setSaved(null);
            }}
            onTimeout={() => setSaved(null)}
          />
        ) : null
      }
    >
      <Text style={type.numeral} accessibilityLabel={dateLabel(today)}>
        {today.slice(5).replace('-', '.')} {WEEKDAY[now.getDay()]}
      </Text>
      <Text style={[type.display, { marginTop: 2 }]} accessibilityRole="header">
        {child.name}의 오늘
      </Text>
      {isSample ? <Muted style={{ marginTop: 6 }}>6세 아이 샘플 일정이에요. ‘관리’ 탭에서 우리 아이에 맞게 바꿔 주세요.</Muted> : null}

      {/* 다음 셔틀: 가장 놓치기 쉬운 것 */}
      {next ? (
        <Wash style={{ borderRadius: 10, padding: 18, marginTop: 18, gap: 4 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Icon name="bus" size={16} color={colors.ink} />
            <Text style={type.label}>
              다음 셔틀 · {next.dateKey === today ? leftLabel(next.minutesLeft) : dateLabel(next.dateKey)}
            </Text>
          </View>
          <Text style={{ fontFamily: SERIF, fontSize: 44, lineHeight: 48, letterSpacing: -1.5, color: colors.ink }}>
            {next.entry.time}
          </Text>
          <Text style={{ fontFamily: SERIF, fontSize: 22, lineHeight: 28, color: colors.ink }}>
            {next.entry.item.title} {next.entry.role === 'pickup' ? '타러 가기' : '내리는 곳 마중'}
          </Text>
          <Text style={type.body}>
            {(next.entry.role === 'pickup' ? next.entry.item.shuttle?.pickupPlace : next.entry.item.shuttle?.dropPlace) ?? '장소 미정'}
            {next.entry.item.shuttle?.bus ? ` · ${next.entry.item.shuttle.bus}` : ''}
            {next.entry.item.shuttle?.phone ? ` · ${next.entry.item.shuttle.phone}` : ''}
          </Text>
        </Wash>
      ) : null}

      <SectionTitle>말로 등록하기</SectionTitle>
      <VoicePanel onSaved={setSaved} />

      <SectionTitle>오늘 할 일</SectionTitle>
      {complete ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.lime, borderRadius: 10, padding: 14, marginBottom: 12 }}>
          <Text style={{ fontSize: 24 }}>⭐</Text>
          <Text style={[type.label, { flex: 1 }]}>오늘 할 일을 모두 마쳤어요! 칭찬 스티커를 받았어요.</Text>
        </View>
      ) : null}
      {entries.length ? (
        <Card style={{ paddingVertical: 4 }}>
          {entries.map((e, i) => (
            <React.Fragment key={e.key}>
              {i > 0 ? <Divider /> : null}
              <EntryRow entry={e} checked={checked.includes(e.item.id)} onToggle={() => toggleDone(today, e.item.id)} />
            </React.Fragment>
          ))}
        </Card>
      ) : (
        <Muted>오늘은 정해진 일정이 없어요. 위에서 말로 추가해 보세요.</Muted>
      )}
      <Muted style={{ marginTop: 4 }}>동그라미를 누르면 완료 체크. 아이는 ‘칭찬’ 탭에서 큰 버튼으로 체크할 수 있어요.</Muted>
    </Screen>
  );
}
