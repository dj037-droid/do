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
import { EntryRow, PEN, RULE, SharePreview, QuickAddPanel, KidSwitcher, ScheduleShareCard } from './parts';
import { PrintCard } from './PrintCard';
import { isQuiet } from '../quiet';
import { DayTimeline } from './TimeViz';
import { MOODS } from './KidScreen';
import type { DayNote } from '../store';

/** 받침이 있으면 '이'(하린이), 없으면 '가'(태호가) */
const josa = (name: string) => {
  const c = name.charCodeAt(name.length - 1);
  return c >= 0xac00 && c <= 0xd7a3 ? ((c - 0xac00) % 28 ? '이' : '가') : '가';
};

/** 30초마다 화면 시계를 갱신 (다음 셔틀 남은 시간) */
/** 공책 스타일 제목 줄: 굵은 글씨 + 아래 진한 선 (상자 카드 대신) */
function NoteTitle({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 30, paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: colors.ink }}>
      <Text style={{ fontSize: 15, fontWeight: '800', color: colors.ink }} accessibilityRole="header">
        {children}
      </Text>
      {right}
    </View>
  );
}

/** 공책 스타일 한 줄 버튼: 테두리 상자 + 파란 펜 글씨 */
function NoteButton({ label, action, onPress }: { label: string; action: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${label} ${action}`} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', marginTop: 14, paddingHorizontal: 16, height: 52, borderWidth: 1.5, borderColor: colors.ink, borderRadius: 10, backgroundColor: pressed ? '#F1EFEA' : 'transparent' })}>
      <Text style={{ flex: 1, fontSize: 15, fontWeight: '800', color: colors.ink }}>{label}</Text>
      <Text style={{ fontSize: 15, fontWeight: '800', color: PEN }}>{action} →</Text>
    </Pressable>
  );
}

/** 아이가 오늘 남긴 기분·한마디 (아이 기기에서 쓴 것도 여기 보여요). 없으면 안 보여요 */
function KidWord({ name, note }: { name: string; note?: DayNote }) {
  const mood = note?.mood !== undefined ? MOODS[note.mood] : undefined;
  const word = note?.kid?.trim();
  if (!mood && !word) return null;
  return (
    <Pressable
      onPress={() => router.push('/kid' as never)}
      accessibilityRole="button"
      accessibilityLabel={`${name}의 오늘 ${mood ? `기분 ${mood.label}` : ''} ${word ?? ''}`}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 10, paddingLeft: 14, paddingVertical: 6, borderLeftWidth: 3, borderLeftColor: PEN, opacity: pressed ? 0.6 : 1 })}
    >
      {mood ? <Text style={{ fontSize: 28, lineHeight: 34 }}>{mood.emoji}</Text> : null}
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[type.caption, { fontWeight: '800', color: PEN }]}>{name}의 오늘{mood && !word ? ` · ${mood.label}` : ''}</Text>
        {word ? <Text style={{ fontSize: 16, lineHeight: 23, fontWeight: '600', color: colors.ink }} numberOfLines={2}>{word}</Text> : null}
      </View>
    </Pressable>
  );
}

/** 앱을 켠 뒤 아이 화면을 이미 열었는지 (아이 기기) */
let kidOpened = false;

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
  const { child, items, done, toggleDone, removeItem, isSample, kids, deviceRole, diary } = useKids();
  // 아이 기기는 앱을 열면 바로 아이 화면 (앱을 켤 때 한 번만)
  useEffect(() => {
    if (deviceRole === 'kid' && !kidOpened) {
      kidOpened = true;
      router.push('/kid' as never);
    }
  }, [deviceRole]);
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
  const status = complete ? '오늘, 다 했어요' : left ? `오늘, ${left}개 남았어요` : '오늘은 쉬는 날이에요';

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
      {/* 머리: 날짜 · 아이 한 줄, 그 아래 크게 '오늘, N개 남았어요' (공책 첫 줄처럼) */}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 14 }}>
        <Text style={[type.caption, type.num]}>
          {Number(today.slice(5, 7))}.{Number(today.slice(8))} {WEEKDAY[now.getDay()]}요일
        </Text>
        <Text style={type.caption}>
          {child.name} · 만 {child.ageYears}세
        </Text>
      </View>
      <Text style={{ fontSize: 28, lineHeight: 36, fontWeight: '800', letterSpacing: -0.8, color: colors.ink, marginTop: 6 }} accessibilityRole="header">
        {status}
      </Text>

      {/* 아이 화면: 원래 공책 모양 버튼을 제목 바로 아래로 (예전엔 맨 아래 '아이와 한마디') */}
      <NoteButton label={`${child.name}${josa(child.name)} 직접 체크해요`} action="열기" onPress={() => router.push('/kid' as never)} />
      <KidWord name={child.name} note={diary[today]} />

      {isSample ? (
        <Pressable onPress={() => router.push('/welcome?step=1' as never)} accessibilityRole="button" style={({ pressed }) => ({ marginTop: 8, opacity: pressed ? 0.6 : 1 })}>
          <Text style={{ fontSize: 14, color: colors.muted }}>
            지금은 샘플 일정이에요 · <Text style={{ fontSize: 14, fontWeight: '800', color: PEN }}>우리 아이로 시작하기 →</Text>
          </Text>
        </Pressable>
      ) : null}

      {/* 다음 셔틀: 가장 놓치기 쉬운 것 */}
      {next ? (
        <View style={{ marginTop: 18, paddingVertical: 12, borderTopWidth: 2, borderTopColor: colors.ink, borderBottomWidth: 1, borderBottomColor: RULE, gap: 2 }}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}>
            <Text style={{ fontSize: 12, fontWeight: '700', color: colors.muted }}>다음 셔틀</Text>
            <Text style={[{ fontFamily: FONT.bold, fontSize: 32, lineHeight: 40, letterSpacing: -1, color: colors.ink }, type.num]}>{next.entry.time}</Text>
            <Text style={{ fontSize: 15, lineHeight: 22, fontWeight: '700', color: colors.ink, flexShrink: 1 }}>
              {next.entry.item.title} {next.entry.role === 'pickup' ? '승차' : '하차'}
            </Text>
          </View>
          <Text style={{ fontSize: 13, lineHeight: 19, color: colors.muted }}>
            {next.dateKey === today ? leftLabel(next.minutesLeft) : dateLabel(next.dateKey)} ·{' '}
            {(next.entry.role === 'pickup' ? next.entry.item.shuttle?.pickupPlace : next.entry.item.shuttle?.dropPlace) ?? '장소 미정'}
            {next.entry.item.shuttle?.bus ? ` · ${next.entry.item.shuttle.bus}` : ''}
          </Text>
        </View>
      ) : null}

      {starting ? (
        <>
      {/* 처음 쓰는 사람: 3단계만 크게 보여요 */}
      <Card style={{ marginTop: 18, gap: 14, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E7E3DB' }}>
        <Text style={[type.title, { color: '#22252B' }]}>이렇게 시작해요</Text>
        {[
          ['1', '일정 넣기', '“월수금 3시 태권도” 한 줄이면 돼요'],
          ['2', '종이 뽑기', '아이가 연필로 ✓'],
          ['3', '한마디 남기기', '교환일기로 모여요'],
        ].map(([n, t, d]) => (
          <View key={n} style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
            <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: n === '1' ? colors.ink : '#E9D9AE', alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: n === '1' ? '#fff' : '#22252B', fontWeight: '800' }}>{n}</Text>
            </View>
            <View style={{ flex: 1, gap: 1 }}>
              <Text style={[type.label, { color: '#3E2A00' }]}>{t}</Text>
              <Text style={[type.caption, { color: '#2F5D8C' }]}>{d}</Text>
            </View>
          </View>
        ))}
      </Card>
      <View style={{ height: 20 }} />
      <QuickAddPanel onSaved={setSaved} />
        </>
      ) : (
        <>
      {/* 첫 화면은 3가지만: ① 오늘 일정 ② 종이 체크리스트 (아이 화면은 맨 위 버튼). 나머지는 '더 보기' */}
      <NoteTitle
        right={
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            {entries.length
              ? (['list', 'clock'] as const).map((v) => (
                  <Pressable key={v} onPress={() => setLook(v)} accessibilityRole="tab" accessibilityState={{ selected: look === v }} hitSlop={8}>
                    <Text style={{ fontSize: 13, fontWeight: '800', color: look === v ? PEN : colors.faint, textDecorationLine: look === v ? 'underline' : 'none' }}>{v === 'list' ? '목록' : '시간표'}</Text>
                  </Pressable>
                ))
              : null}
            {toCheck.length ? <Text style={[{ fontSize: 13, fontWeight: '700', color: colors.muted }, type.num]}>{toCheck.length - left} / {toCheck.length}</Text> : null}
          </View>
        }
      >
        오늘 일정
      </NoteTitle>
      {entries.length && look === 'clock' ? (
        <View style={{ paddingTop: 14, paddingRight: 4 }}>
          <DayTimeline entries={entries} checked={checked} now={now} onPick={(e) => router.push(`/item/${e.item.id}` as never)} />
        </View>
      ) : entries.length ? (
        <View>
          {/* 셔틀 승차·하차는 따로 줄을 두지 않고 그 일정 줄 안에 한 줄로 (목록이 짧아져요). 다음 셔틀은 위 큰 글씨로 */}
          {entries.filter((e) => e.role === 'main').map((e) => (
            <View key={e.key} style={{ borderBottomWidth: 1, borderBottomColor: RULE }}>
              <EntryRow entry={e} day={today} rides={entries.filter((r) => r.role !== 'main' && r.item.id === e.item.id)} checked={checked.includes(e.item.id)} onToggle={e.item.special ? undefined : () => toggleDone(today, e.item.id)} />
            </View>
          ))}
        </View>
      ) : (
        <Muted style={{ paddingVertical: 14 }}>오늘은 정해진 일정이 없어요.</Muted>
      )}
      {adding ? (
        <View style={{ marginTop: 10, gap: 8 }}>
          <QuickAddPanel onSaved={(it) => { setSaved(it); setAdding(false); }} />
        </View>
      ) : (
        <Disclosure open={false} onPress={() => setAdding(true)} label="일정 추가하기" align="left" icon="add" style={{ marginTop: 6 }} />
      )}

      {/* 아이에게 줄 종이 체크리스트: 이 앱의 핵심 */}
      <NoteTitle>종이 체크리스트</NoteTitle>
      <View style={{ height: 12 }} />
      <PrintCard />

      {/* 아이 화면: 앱으로 체크·기분·마음 메시지 */}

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
