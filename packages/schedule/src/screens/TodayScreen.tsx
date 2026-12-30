import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { scheduleText } from '../share';
import { Avatar, Button, Card, colors, Disclosure, FONT, Divider, Glow, Icon, Muted, Pill, PressableScale, Screen, SectionTitle, Snackbar, type, Text } from '../ui';
import { useKids } from '../store';
import { dateLabel, entriesOn, leftLabel, nextShuttle, toDateKey, WEEKDAY } from '../time';
import { dayComplete, itemsToCheck } from '../rewards';
import { describe } from '../parse';
import type { Item } from '../types';
import { EntryRow, SharePreview, QuickAddPanel, KidSwitcher, ScheduleShareCard } from './parts';
import { PrintCard } from './PrintCard';
import { isQuiet } from '../quiet';
import { DayTimeline } from './TimeViz';

/** 30초마다 화면 시계를 갱신 (다음 셔틀 남은 시간) */
function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    // 공유 창(카톡)이 떠 있는 동안은 화면을 다시 그리지 않아요
    const t = setInterval(() => !isQuiet() && setNow(new Date()), 30000);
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
  const [adding, setAdding] = useState(false); // 일정 추가 칸 펼치기
  const [look, setLook] = useState<'list' | 'clock'>('list'); // 목록 / 시간표(위에서 아래로 흐르는 시간 띠)
  const [more, setMore] = useState(false); // 더 보기 (일정 보내기·공부 분석)
  /** 일정이 하나도 없으면 '3단계 시작 안내'만 보여 줘요 (처음 쓰는 사람이 헷갈리지 않게) */
  const starting = !isSample && items.length === 0;
  const hasShuttle = items.some((i) => i.shuttle);
  const hasStudy = items.some((i) => i.kind === 'study');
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

      {starting ? (
        <>
      {/* 처음 쓰는 사람: 3단계만 크게 보여요 */}
      <Card style={{ marginTop: 18, gap: 14, backgroundColor: '#FFF8E7', borderWidth: 1, borderColor: '#F5E3B5' }}>
        <Text style={[type.title, { color: '#5C3B00' }]}>이렇게 시작해요</Text>
        {[
          ['1', '일정 하나 넣기', '아래 칸에 “월수금 3시 태권도”처럼 한 줄로 적어요'],
          ['2', '종이 한 장 뽑기', '아이는 연필로 ✓ (프린터가 없으면 앱으로 체크)'],
          ['3', '엄마·아빠 한마디', '아이와 주고받은 한마디가 교환일기로 모여요'],
        ].map(([n, t, d]) => (
          <View key={n} style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
            <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: n === '1' ? colors.ink : '#E9D9AE', alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: n === '1' ? '#fff' : '#5C3B00', fontWeight: '800' }}>{n}</Text>
            </View>
            <View style={{ flex: 1, gap: 1 }}>
              <Text style={[type.label, { color: '#3E2A00' }]}>{t}</Text>
              <Text style={[type.caption, { color: '#8A5A00' }]}>{d}</Text>
            </View>
          </View>
        ))}
      </Card>
      <View style={{ height: 20 }} />
      <QuickAddPanel onSaved={setSaved} />
        </>
      ) : (
        <>
      {/* 첫 화면은 3가지만: ① 오늘 일정 ② 종이 체크리스트 ③ 아이와 한마디. 나머지는 '더 보기' */}
      <SectionTitle right={toCheck.length ? <Pill tone={complete ? 'gold' : 'dark'}>{toCheck.length - left}/{toCheck.length} 완료</Pill> : null}>① 오늘 일정</SectionTitle>
      {entries.length ? (
        <View style={{ flexDirection: 'row', backgroundColor: colors.surface, borderRadius: 12, padding: 3, marginBottom: 8 }}>
          {(['list', 'clock'] as const).map((v) => (
            <Pressable key={v} onPress={() => setLook(v)} accessibilityRole="tab" accessibilityState={{ selected: look === v }} style={{ flex: 1, height: 34, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: look === v ? colors.card : 'transparent' }}>
              <Text style={[type.caption, { fontWeight: '700', color: look === v ? colors.ink : colors.muted }]}>{v === 'list' ? '목록' : '시간표'}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}
      {entries.length && look === 'clock' ? (
        <Card style={{ paddingVertical: 18, paddingRight: 14, paddingLeft: 4 }}>
          <DayTimeline entries={entries} checked={checked} now={now} onPick={(e) => router.push(`/item/${e.item.id}` as never)} />
        </Card>
      ) : entries.length ? (
        <Card style={{ paddingVertical: 4 }}>
          {entries.map((e, i) => (
            <React.Fragment key={e.key}>
              {i > 0 ? <Divider /> : null}
              <EntryRow entry={e} day={today} checked={checked.includes(e.item.id)} onToggle={() => toggleDone(today, e.item.id)} />
            </React.Fragment>
          ))}
        </Card>
      ) : (
        <Card>
          <Muted>오늘은 정해진 일정이 없어요.</Muted>
        </Card>
      )}
      {adding ? (
        <View style={{ marginTop: 10, gap: 8 }}>
          <QuickAddPanel onSaved={(it) => { setSaved(it); setAdding(false); }} />
        </View>
      ) : (
        <Disclosure open={false} onPress={() => setAdding(true)} label="일정 추가하기" align="left" icon="add" style={{ marginTop: 6 }} />
      )}

      {/* 아이에게 줄 종이 체크리스트: 이 앱의 핵심 */}
      <SectionTitle>② 종이 체크리스트</SectionTitle>
      <PrintCard />

      {/* 아이 화면: 앱으로 체크·기분·엄마·아빠와 한마디 */}
      <SectionTitle>③ 아이와 한마디</SectionTitle>
      <PressableScale onPress={() => router.push('/kid' as never)} accessibilityRole="button" accessibilityLabel="아이 화면 열기">
        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="chatbubble-ellipses-outline" size={20} color={colors.primaryInk} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={type.label}>아이 화면 열기</Text>
            <Text style={type.caption}>엄마·아빠 한마디 · 아이 기분과 한마디 · 앱으로 체크</Text>
          </View>
          <Icon name="chevron-forward" size={18} color={colors.muted} />
        </Card>
      </PressableScale>

      {/* 나머지는 접어 둬요 */}
      <Disclosure open={more} onPress={() => setMore((v) => !v)} label={hasStudy ? '더 보기 (일정 보내기 · 공부 분석)' : '더 보기 (일정 보내기)'} style={{ marginTop: 22 }} />
      {more ? (
        <>
          <SectionTitle>일정 보내기</SectionTitle>
          <ScheduleShareCard hasShuttle={hasShuttle} onMake={(days, o) => setShareMsg(scheduleText(kids, days === -1 ? new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1) : now, days === -1 ? 1 : days, o))} />
          {hasStudy ? (
            <>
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
            </>
          ) : null}
        </>
      ) : null}
        </>
      )}
      <SharePreview text={shareMsg} title="일정 보내기" onClose={() => setShareMsg(null)} />
    </Screen>
  );
}
