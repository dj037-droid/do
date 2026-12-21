import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { shuttleDayText, shuttleWeekText } from '../share';
import { Avatar, Button, Card, colors, FONT, Divider, Glow, Icon, Muted, Pill, PressableScale, Screen, SectionTitle, Snackbar, type, Text } from '../ui';
import { useKids } from '../store';
import { dateLabel, entriesOn, leftLabel, nextShuttle, toDateKey, WEEKDAY } from '../time';
import { dayComplete, itemsToCheck } from '../rewards';
import { describe } from '../parse';
import type { Item } from '../types';
import { EntryRow, SharePreview, QuickAddPanel, KidSwitcher } from './parts';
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
  const { child, items, done, toggleDone, removeItem, isSample, kids } = useKids();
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
      <Text style={[type.body, { color: complete ? colors.primaryInk : colors.muted, marginTop: 2 }]}>{status}</Text>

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

      {/* 아이가 앱으로 바로 체크하도록 맨 위에 둬요 (스크롤 없이) */}
      <PressableScale onPress={() => router.push('/kid' as never)} accessibilityRole="button" accessibilityLabel="아이 화면 열기" style={{ marginTop: 14 }}>
        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: '#FFF8E7', alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontSize: 20 }}>📱</Text>
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={type.label}>앱으로 직접 체크하기</Text>
            <Text style={type.caption}>프린터가 없을 때·초등 고학년이라면 휴대폰으로 체크·기분·한마디</Text>
          </View>
          <Icon name="chevron-forward" size={18} color={colors.muted} />
        </Card>
      </PressableScale>

      {/* 다음 셔틀: 가장 놓치기 쉬운 것 */}
      {next ? (
        <Glow style={{ marginTop: 18, gap: 4 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Icon name="bus-outline" size={16} color={colors.muted} />
            <Text style={{ color: colors.muted, fontSize: 13, fontWeight: '600' }}>
              다음 셔틀 · {next.dateKey === today ? leftLabel(next.minutesLeft) : dateLabel(next.dateKey)}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}>
            <Text style={[{ fontFamily: FONT.bold, fontSize: 40, lineHeight: 48, letterSpacing: -1, color: colors.ink }, type.num]}>{next.entry.time}</Text>
            <Text style={{ fontSize: 17, lineHeight: 24, fontWeight: '600', color: colors.ink, flexShrink: 1 }}>
              {next.entry.item.title} {next.entry.role === 'pickup' ? '승차' : '하차'}
            </Text>
          </View>
          <Text style={{ fontSize: 14, lineHeight: 20, color: colors.muted }}>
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
              <EntryRow entry={e} checked={checked.includes(e.item.id)} onToggle={() => toggleDone(today, e.item.id)} />
            </React.Fragment>
          ))}
        </Card>
      ) : (
        <Card>
          <Muted>오늘은 정해진 일정이 없어요. 아래에서 한 줄로 추가해 보세요.</Muted>
        </Card>
      )}
      {entries.length ? (
        <>
          <Muted style={{ marginTop: 2 }}>동그라미를 누르면 완료로 표시돼요.</Muted>
        </>
      ) : null}

      {/* 등하원 셔틀 시간만 가족과 나눠요 */}
      <SectionTitle>셔틀 시간 공유</SectionTitle>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Button label="오늘 셔틀" icon="bus-outline" variant="outline" onPress={() => setShareMsg(shuttleDayText(kids, today))} style={{ flex: 1 }} />
        <Button label="이번 주 셔틀" icon="calendar-outline" variant="outline" onPress={() => setShareMsg(shuttleWeekText(kids, now))} style={{ flex: 1 }} />
      </View>

      {/* 아이에게 줄 종이 체크리스트 */}
      <SectionTitle>종이 체크리스트</SectionTitle>
      <PrintCard />

      <SectionTitle>공부 분석</SectionTitle>
      <PressableScale onPress={() => router.push('/study' as never)} accessibilityRole="button" accessibilityLabel="공부 분석 보기">
        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="bar-chart-outline" size={20} color={colors.text} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={type.label}>우리 아이 공부 통계</Text>
            <Text style={type.caption}>과목별·요일별 그래프, 실천률, AI 상담 질문</Text>
          </View>
          <Icon name="chevron-forward" size={18} color={colors.muted} />
        </Card>
      </PressableScale>

      <SectionTitle>빠르게 등록하기</SectionTitle>
      <QuickAddPanel onSaved={setSaved} />
      <SharePreview text={shareMsg} title="셔틀 시간 보내기" onClose={() => setShareMsg(null)} />
    </Screen>
  );
}
