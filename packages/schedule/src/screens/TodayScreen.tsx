import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { dayText } from '../share';
import { Avatar, Button, Card, colors, DISPLAY, Divider, Glow, Icon, Muted, Pill, PressableScale, Screen, SectionTitle, Snackbar, type, Text } from '../ui';
import { useKids } from '../store';
import { dateLabel, entriesOn, leftLabel, nextShuttle, toDateKey, WEEKDAY } from '../time';
import { dayComplete, itemsToCheck } from '../rewards';
import { describe } from '../parse';
import type { Item } from '../types';
import { EntryRow, SharePreview, VoicePanel, KidSwitcher } from './parts';
import { PrintCard } from './PrintCard';

/** 30초마다 화면 시계를 갱신 (다음 셔틀 남은 시간) */
function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(t);
  }, []);
  return now;
}

export function TodayScreen() {
  const { child, items, done, toggleDone, removeItem, isSample, caregivers, kids } = useKids();
  const now = useNow();
  const today = toDateKey(now);
  const entries = entriesOn(items, today);
  const next = nextShuttle(items, now);
  const checked = done[today] ?? [];
  const complete = dayComplete(items, done, today);
  const toCheck = itemsToCheck(items, today);
  const left = toCheck.filter((i) => !checked.includes(i.id)).length;
  const [saved, setSaved] = useState<Item | null>(null);
  const [shareMsg, setShareMsg] = useState<string | null>(null);
  const status = complete ? '오늘 일정을 모두 마쳤어요' : left ? `남은 일정 ${left}개` : '오늘은 쉬는 날이에요';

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
      <KidSwitcher style={{ marginTop: 4 }} showAdd />
      {/* 머리: 이름과 날짜, 오른쪽에 작은 아바타 */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 12 }}>
        <View style={{ flex: 1 }}>
          <Text style={[type.caption, type.num]}>
            {Number(today.slice(5, 7))}월 {Number(today.slice(8))}일 {WEEKDAY[now.getDay()]}요일 · 만 {child.ageYears}세
          </Text>
          <Text style={[type.display, { marginTop: 2 }]} accessibilityRole="header">
            {child.name}의 오늘
          </Text>
        </View>
        <Avatar emoji={child.avatar ?? '🐰'} size={48} />
      </View>
      <Text style={[type.body, { color: complete ? colors.primary : colors.muted, marginTop: 2 }]}>{status}</Text>

      {isSample ? (
        <Pressable
          onPress={() => router.push('/welcome?step=1' as never)}
          accessibilityRole="button"
          style={({ pressed }) => [{ marginTop: 14, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 14, backgroundColor: colors.primarySoft }, pressed && { opacity: 0.8 }]}
        >
          <Icon name="sparkles-outline" size={20} color={colors.primaryInk} />
          <View style={{ flex: 1 }}>
            <Text style={[type.label, { color: colors.primaryInk }]}>지금은 샘플 일정이에요</Text>
            <Text style={[type.caption, { color: colors.primaryInk }]}>눌러서 우리 아이로 시작하기</Text>
          </View>
          <Icon name="chevron-forward" size={18} color={colors.primaryInk} />
        </Pressable>
      ) : null}

      {/* 다음 셔틀: 가장 놓치기 쉬운 것 */}
      {next ? (
        <Glow style={{ marginTop: 16, gap: 4 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Icon name="bus-outline" size={16} color="rgba(255,255,255,0.75)" />
            <Text style={{ color: 'rgba(255,255,255,0.75)', fontSize: 13, fontWeight: '600' }}>
              다음 셔틀 · {next.dateKey === today ? leftLabel(next.minutesLeft) : dateLabel(next.dateKey)}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}>
            <Text style={[{ fontFamily: DISPLAY, fontSize: 40, lineHeight: 48, letterSpacing: -1, color: '#fff' }, type.num]}>{next.entry.time}</Text>
            <Text style={{ fontSize: 17, lineHeight: 24, fontWeight: '600', color: '#fff', flexShrink: 1 }}>
              {next.entry.item.title} {next.entry.role === 'pickup' ? '타러 가기' : '내리는 곳 마중'}
            </Text>
          </View>
          <Text style={{ fontSize: 14, lineHeight: 20, color: 'rgba(255,255,255,0.75)' }}>
            {(next.entry.role === 'pickup' ? next.entry.item.shuttle?.pickupPlace : next.entry.item.shuttle?.dropPlace) ?? '장소 미정'}
            {next.entry.item.shuttle?.bus ? ` · ${next.entry.item.shuttle.bus}` : ''}
            {next.entry.item.shuttle?.phone ? ` · ${next.entry.item.shuttle.phone}` : ''}
          </Text>
        </Glow>
      ) : null}

      <SectionTitle right={toCheck.length ? <Pill tone={complete ? 'gold' : 'dark'}>{toCheck.length - left}/{toCheck.length} 완료</Pill> : null}>오늘 일정</SectionTitle>
      {entries.length ? (
        <Card style={{ paddingVertical: 4 }}>
          {entries.map((e, i) => (
            <React.Fragment key={e.key}>
              {i > 0 ? <Divider /> : null}
              <EntryRow entry={e} checked={checked.includes(e.item.id)} onToggle={() => toggleDone(today, e.item.id)} dateKey={today} />
            </React.Fragment>
          ))}
        </Card>
      ) : (
        <Card>
          <Muted>오늘은 정해진 일정이 없어요. 아래에서 말로 추가해 보세요.</Muted>
        </Card>
      )}
      {entries.length ? (
        <>
          <Muted style={{ marginTop: 2 }}>동그라미를 누르면 완료, 담당 이름을 누르면 배웅·마중 담당을 바꿔요.</Muted>
          <Button label="오늘 일정 가족에게 보내기" icon="share-outline" variant="outline" onPress={() => setShareMsg(dayText(kids, caregivers, today))} style={{ marginTop: 12 }} />
        </>
      ) : null}

      {/* 아이에게 줄 종이 체크리스트 (아이는 휴대폰이 없어요) */}
      <SectionTitle>종이 체크리스트</SectionTitle>
      <PrintCard />

      <SectionTitle>말로 등록하기</SectionTitle>
      <VoicePanel onSaved={setSaved} />
      <SharePreview text={shareMsg} title="오늘 일정 보내기" onClose={() => setShareMsg(null)} />
    </Screen>
  );
}
