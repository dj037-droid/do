import { router } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { Button, Card, Chip, colors, Divider, Icon, IconButton, Muted, Screen, Title, type, Text, SPECIAL_DOT } from '../ui';
import { uid, useKids } from '../store';
import { guessKind } from '../parse';
import { TimeField } from './ItemScreen';
import { inputStyle } from '../ui';
import { addDays, dateLabel, entriesOn, fromDateKey, timeWords, toDateKey, WEEKDAY } from '../time';
import type { Entry, Item, Kind } from '../types';
import { EntryRow, KidSwitcher } from './parts';
import { holidayName } from '../holidays';

/** 달력 칸에 들어갈 짧은 공휴일 이름 ('대체공휴일(설날)' → '대체휴일') */
const shortHoliday = (n?: string) => (n ? (n.startsWith('대체') ? '대체휴일' : n.split('·')[0]) : undefined);

const ORDER = [0, 1, 2, 3, 4, 5, 6]; // 보통 달력처럼 일요일부터
const STRIPE = '#FAFAF8'; // 하루 걸러 옅은 줄
const CELL = 80; // 한 달 날짜 칸 높이 (날짜 + 공휴일 이름 + 중요한 날 이름 + 다 한 날 체크)

/** 그 주 일요일 (달력처럼 일요일부터) */
const startOfWeek = (key: string) => {
  const d = fromDateKey(key);
  return toDateKey(addDays(d, -d.getDay()));
};

/** 일정 종류마다 달력 칸 색 (배경, 글자) */
export const KIND_TINT: Record<Kind, [string, string]> = {
  // 차분한 자연색 (2026-12-27 사용자 선택): 세이지 · 머스터드 · 하늘
  kinder: ['#E8EFE3', '#4A6B3A'],
  academy: ['#FAF0D4', '#8A6512'],
  study: ['#E2EFF6', '#2F6B8A'],
  other: ['#F0F0F3', '#55585F'],
};

/**
 * 달력: 한 달 일정을 한눈에 보고, 날짜를 누르면 아래에 그날 일정이 나와요.
 * 일정을 누르면 바로 고치고, '이 날에 일정 넣기'로 새 일정을 넣어요.
 * 날짜를 한 번 누르면 아래에 그날 일정(일정을 누르면 고치기, 네모 칸은 다 했어요), 길게 누르면 그날에 새 일정, 목록 아래 '이 날에 일정 넣기'는 늘 보여요.
 */
/** 이 날에 학교·유치원 행사(특별한 날)가 있나요? */
const isSpecial = (items: Item[], key: string) => items.some((it) => it.special && it.date === key);

export function WeekScreen() {
  // 끝난 일정도 지난 날짜에는 그대로 보여요 (occursOn이 끝난 날 뒤는 빼 줘요)
  const { allItems: items, done, toggleDone, kids, child } = useKids();
  // 일정을 누르면 바로 고치기 화면으로 가요 (삭제도 그 화면 맨 아래에서)
  const open = (item: Item, day: string) => router.push(`/item/${item.id}?on=${day}` as never);

  const today = toDateKey(new Date());
  const [selected, setSelected] = useState(today);
  // 한 달 달력에서 날짜를 누르면 아래 '그날 일정'이 보이게 내려 줘요 (달력이 화면을 거의 채워서)
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const listY = useRef(0);
  const [addTick, setAddTick] = useState(0);
  const pick = (key: string) => {
    setSelected(key);
    scroll.current?.scrollTo({ y: Math.max(0, listY.current - 140), animated: true });
  };
  const [month, setMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const y = month.getFullYear();
  const m = month.getMonth();
  const lead = month.getDay(); // 1일 앞 빈칸 (일요일 시작)
  const last = new Date(y, m + 1, 0).getDate();
  const cells = [...Array.from({ length: lead }, () => 0), ...Array.from({ length: last }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(0);

  // 달력 아래 목록은 구글 캘린더처럼 한 줄 목록 (셔틀 승·하차는 '오늘' 탭에서 봐요)
  const entries = entriesOn(items, selected).filter((e) => e.role === 'main');
  const checked = done[selected] ?? [];
  const sel = fromDateKey(selected);

  // 한 번 누르면 아래에 그날 일정, 길게 누르면 그날에 새 일정 (아이도 쉽게: 보기는 짧게 누르기)
  const longPress = (key: string) => {
    setSelected(key);
    router.push(`/item/new?on=${key}` as never);
  };

  // 기본은 '이번 주': 하루 한 줄, 일정 이름이 잘리지 않게 다 보여요. 한 달 달력은 버튼으로
  const [view, setView] = useState<'week' | 'month'>('week');
  const [weekStart, setWeekStart] = useState(() => startOfWeek(today));
  const weekDays = Array.from({ length: 7 }, (_, i) => toDateKey(addDays(fromDateKey(weekStart), i)));
  const wFirst = fromDateKey(weekDays[0]);
  const wLast = fromDateKey(weekDays[6]);

  const goMonth = (d: Date) => setMonth(new Date(d.getFullYear(), d.getMonth(), 1));
  const goToday = () => {
    setSelected(today);
    goMonth(new Date());
    setWeekStart(startOfWeek(today));
  };

  const block = (list: Entry[]) =>
    list.length ? (
      <View style={{ marginTop: 10 }}>
        <Card style={{ paddingVertical: 4 }}>
          {list.map((e, i) => (
            <React.Fragment key={e.key}>
              {i > 0 ? <Divider /> : null}
              <EntryRow leading={<View style={{ width: 3, height: 22, borderRadius: 2, backgroundColor: e.item.special ? SPECIAL_DOT : KIND_TINT[e.item.kind][1] }} />} entry={e} day={selected} onOpen={() => open(e.item, selected)} checked={checked.includes(e.item.id)} onToggle={e.item.special ? undefined : () => toggleDone(selected, e.item.id)} />
            </React.Fragment>
          ))}
        </Card>
      </View>
    ) : null;

  return (
    <Screen
      scrollRef={scroll}
      footer={
        // 구글 캘린더처럼 오른쪽 아래 + 버튼: 고른 날에 새 일정
        <View pointerEvents="box-none" style={{ alignItems: 'flex-end' }}>
          <Pressable
            onPress={() => {
              // 한 달 달력: 화면을 넘기지 않고 아래 '이 날에 일정 넣기' 칸을 열어요
              if (view === 'month') {
                setAddTick((n) => n + 1);
                scroll.current?.scrollTo({ y: Math.max(0, listY.current - 140), animated: true });
              } else router.push(`/item/new?on=${selected}` as never);
            }}
            accessibilityRole="button"
            accessibilityLabel={`${sel.getMonth() + 1}월 ${sel.getDate()}일에 새 일정 넣기`}
            style={({ pressed }) => ({ width: 60, height: 60, borderRadius: 20, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.85 : 1, shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 6 })}
          >
            <Icon name="add" size={30} color="#fff" />
          </Pressable>
        </View>
      }
    >
      <KidSwitcher style={{ marginTop: 4 }} />
      <Title sub={view === 'week' ? '일정을 누르면 바로 고칠 수 있어요' : '날짜를 누르면 그날 일정, 길게 누르면 새 일정'}>{kids.length > 1 ? `${child.name}의 달력` : '달력'}</Title>

      <View style={{ flexDirection: 'row', marginTop: 4, borderBottomWidth: 1, borderBottomColor: colors.line }}>
        {(['week', 'month'] as const).map((v) => (
          <Pressable
            key={v}
            onPress={() => setView(v)}
            accessibilityRole="tab"
            accessibilityState={{ selected: view === v }}
            style={{ flex: 1, height: 44, alignItems: 'center', justifyContent: 'center', marginBottom: -1, borderBottomWidth: 2, borderBottomColor: view === v ? colors.primary : 'transparent' }}
          >
            <Text style={[type.body, { fontWeight: '800', color: view === v ? colors.primary : colors.muted }]}>{v === 'week' ? '이번 주' : '한 달'}</Text>
          </Pressable>
        ))}
      </View>

      {view === 'week' ? (
        <View style={{ backgroundColor: colors.card, borderRadius: 20, paddingVertical: 8, borderWidth: 1, borderColor: colors.line, marginTop: 6 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: 16, paddingRight: 2, gap: 2 }}>
            <Text style={[type.title, { flex: 1, fontSize: 18 }]}>
              {wFirst.getMonth() + 1}월 {wFirst.getDate()}일 ~ {wLast.getMonth() !== wFirst.getMonth() ? `${wLast.getMonth() + 1}월 ` : ''}{wLast.getDate()}일
            </Text>
            <Pressable
              onPress={goToday}
              accessibilityRole="button"
              accessibilityLabel="이번 주로 가기"
              style={({ pressed }) => ({ height: 36, paddingHorizontal: 14, borderRadius: 18, borderWidth: 1, borderColor: colors.line, justifyContent: 'center', backgroundColor: pressed ? colors.surface : colors.card, marginRight: 2 })}
            >
              <Text style={[type.caption, { color: colors.ink, fontWeight: '700' }]}>오늘</Text>
            </Pressable>
            <IconButton name="chevron-back" label="지난주" color={colors.ink} onPress={() => setWeekStart(toDateKey(addDays(wFirst, -7)))} />
            <IconButton name="chevron-forward" label="다음 주" color={colors.ink} onPress={() => setWeekStart(toDateKey(addDays(wFirst, 7)))} />
          </View>
          {weekDays.map((key, i) => {
            const d = fromDateKey(key);
            const wd = d.getDay();
            const isToday = key === today;
            // 학교 행사(빨간 점)는 그날 맨 위에
            const list = entriesOn(items, key).filter((e) => e.role === 'main').sort((a, b) => Number(!!b.item.special) - Number(!!a.item.special));
            const doneIds = done[key] ?? [];
            const hol = holidayName(key);
            return (
              <View key={key} style={{ flexDirection: 'row', gap: 10, paddingVertical: 10, paddingHorizontal: 12, borderTopWidth: i ? 1 : 0, borderTopColor: colors.line, backgroundColor: isToday ? colors.primarySoft : 'transparent' }}>
                {/* 요일·날짜: 누르면 이 날에 새 일정 */}
                <Pressable
                  onPress={() => router.push(`/item/new?on=${key}` as never)}
                  accessibilityRole="button"
                  accessibilityLabel={`${d.getMonth() + 1}월 ${d.getDate()}일에 새 일정 넣기`}
                  style={{ width: 44, alignItems: 'center', paddingTop: 2 }}
                >
                  <Text style={[type.caption, { fontWeight: '700', color: wd === 0 || hol ? colors.warn : wd === 6 ? colors.primary : colors.muted }]}>{WEEKDAY[wd]}</Text>
                  <View style={{ width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: isToday ? colors.ink : 'transparent' }}>
                    <Text style={[type.num, { fontSize: 16, fontWeight: '700', color: isToday ? '#fff' : hol ? colors.warn : colors.ink }]}>{d.getDate()}</Text>
                  </View>
                  {hol ? <Text numberOfLines={1} style={{ fontSize: 10, lineHeight: 13, fontWeight: '700', color: colors.warn, letterSpacing: -0.4 }}>{shortHoliday(hol)}</Text> : null}
                  {/* 학교·유치원 행사가 있는 날: 빨간 점 */}
                  {isSpecial(items, key) ? <View accessibilityLabel="중요한 날" style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: SPECIAL_DOT, marginTop: 3 }} /> : null}
                </Pressable>
                {/* 일정: 시간 + 이름 그대로, 누르면 바로 고치기 */}
                <View style={{ flex: 1, gap: 2, paddingTop: 2 }}>
                  {list.length ? (
                    list.map((e) => {
                      const ink = KIND_TINT[e.item.kind][1];
                      const ok = doneIds.includes(e.item.id);
                      return (
                        <Pressable
                          key={e.key}
                          onPress={() => open(e.item, key)}
                          accessibilityRole="button"
                          accessibilityLabel={`${e.time ? timeWords(e.time) + ' ' : ''}${e.item.title} 고치기`}
                          style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 28, opacity: pressed ? 0.6 : 1 })}
                        >
                          {/* 간결하게: 종류 색 가는 줄 + 시간 + 이름 한 줄 (다 한 일정은 줄 긋기) */}
                          <View style={{ width: 3, height: 16, borderRadius: 2, backgroundColor: e.item.special ? SPECIAL_DOT : ink }} />
                          <Text style={{ width: 42, fontSize: 13, fontWeight: '700', color: colors.muted, fontVariant: ['tabular-nums'] }}>{e.time || ''}</Text>
                          <Text numberOfLines={1} style={{ flex: 1, fontSize: 14, fontWeight: '600', color: ok ? colors.faint : e.item.special ? SPECIAL_DOT : colors.ink, textDecorationLine: ok ? 'line-through' : 'none' }}>{e.item.title}</Text>
                        </Pressable>
                      );
                    })
                  ) : (
                    <Text style={[type.caption, { paddingVertical: 6 }]}>일정 없음</Text>
                  )}
                </View>
              </View>
            );
          })}
        </View>
      ) : (
        <>
      <View style={{ backgroundColor: colors.card, borderRadius: 20, paddingVertical: 8, paddingHorizontal: 4, borderWidth: 1, borderColor: colors.line, marginTop: 6 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: 12, paddingRight: 2, gap: 2 }}>
          <Text style={[type.title, { flex: 1, fontSize: 20 }]}>
            {y}년 {m + 1}월
          </Text>
          <Pressable
            onPress={goToday}
            accessibilityRole="button"
            accessibilityLabel="오늘로 가기"
            style={({ pressed }) => ({ height: 36, paddingHorizontal: 14, borderRadius: 18, borderWidth: 1, borderColor: colors.line, justifyContent: 'center', backgroundColor: pressed ? colors.surface : colors.card, marginRight: 2 })}
          >
            <Text style={[type.caption, { color: colors.ink, fontWeight: '700' }]}>오늘</Text>
          </Pressable>
          <IconButton name="chevron-back" label="지난달" color={colors.ink} onPress={() => goMonth(new Date(y, m - 1, 1))} />
          <IconButton name="chevron-forward" label="다음 달" color={colors.ink} onPress={() => goMonth(new Date(y, m + 1, 1))} />
        </View>
        <View style={{ flexDirection: 'row', marginTop: 6, backgroundColor: '#33363D', borderTopLeftRadius: 12, borderTopRightRadius: 12, paddingVertical: 9 }}>
          {ORDER.map((d) => (
            <Text key={d} style={{ flex: 1, textAlign: 'center', fontSize: 13, fontWeight: '800', color: d === 0 ? '#F2A99C' : d === 6 ? '#9CC3DE' : 'rgba(255,255,255,0.88)', letterSpacing: 0.5 }}>
              {WEEKDAY[d]}
            </Text>
          ))}
        </View>
        <View style={{ marginTop: 4 }}>
          {Array.from({ length: cells.length / 7 }, (_, w) => (
          <View key={`w${w}`} style={{ flexDirection: 'row' }}>
          {cells.slice(w * 7, w * 7 + 7).map((day, j) => {
            const i = w * 7 + j;
            if (!day) return <View key={`e${i}`} style={{ flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0, height: CELL, borderTopWidth: 1, borderColor: colors.line, backgroundColor: j % 2 ? STRIPE : 'transparent' }} />;
            const key = toDateKey(new Date(y, m, day));
            const on = key === selected;
            const list = entriesOn(items, key).filter((e) => e.role === 'main');
            const wd = new Date(y, m, day).getDay();
            const todo = list.filter((e) => !e.item.special);
            const specials = list.filter((e) => e.item.special);
            const doneAll = todo.length > 0 && todo.every((e) => (done[key] ?? []).includes(e.item.id));
            const isToday = key === today;
            const hol = holidayName(key);
            return (
              <Pressable
                key={key}
                onPress={() => pick(key)}
                onLongPress={() => longPress(key)}
                delayLongPress={400}
                accessibilityHint="누르면 아래에 그날 일정, 길게 누르면 새 일정"
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                accessibilityLabel={`${m + 1}월 ${day}일${hol ? ` ${hol}` : ''}${isSpecial(items, key) ? ', 중요한 날' : ''}, 일정 ${list.length}개${doneAll ? ', 다 했어요' : ''}`}
                style={{ flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0, overflow: 'hidden', height: CELL, paddingTop: 4, borderTopWidth: 1, borderColor: colors.line, backgroundColor: on ? colors.primarySoft : j % 2 ? STRIPE : 'transparent' }}
              >
                <View style={{ alignItems: 'center', paddingTop: 3 }}>
                    <View style={{ width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: isToday ? colors.primary : 'transparent' }}>
                      <Text style={[type.num, { fontSize: 17, fontWeight: '800', color: isToday ? '#fff' : wd === 0 || hol ? colors.warn : wd === 6 ? colors.primary : colors.text }]}>{day}</Text>
                    </View>
                    {/* 공휴일 이름 (작게, 빨강) */}
                    {hol ? <Text numberOfLines={1} style={{ fontSize: 10, lineHeight: 13, fontWeight: '700', color: colors.warn, letterSpacing: -0.4 }}>{shortHoliday(hol)}</Text> : null}
                </View>
                {/* 한 달은 '특별한 것'만: 중요한 날 이름(빨강), 다 한 날 초록 체크. 매일 하는 일정은 '이번 주'와 아래 목록에서 봐요 */}
                <View style={{ marginTop: 2, gap: 2, paddingHorizontal: 2, alignItems: 'stretch' }}>
                  {specials.slice(0, 1).map((e) => (
                    <Text key={e.key} numberOfLines={1} ellipsizeMode="clip" style={{ fontSize: 10.5, lineHeight: 15, fontWeight: '700', letterSpacing: -0.6, color: '#B4352B', backgroundColor: '#FBE4E1', borderRadius: 3, paddingHorizontal: 2, textAlign: 'center' }}>
                      {e.item.title.replace(/\s+/g, '')}
                    </Text>
                  ))}
                  {specials.length > 1 ? <Text style={{ fontSize: 10, lineHeight: 13, fontWeight: '700', color: '#B4352B', textAlign: 'center' }}>+{specials.length - 1}</Text> : null}
                  {/* 할 일을 다 한 날: 초록 체크 (아이의 실천 기록) */}
                  {doneAll ? <View style={{ alignItems: 'center' }}><Icon name="checkmark-circle" size={16} color="#3E7A55" /></View> : null}
                </View>

              </Pressable>
            );
          })}
          </View>
          ))}
        </View>
      </View>

      <Text onLayout={(ev) => (listY.current = ev.nativeEvent.layout.y)} style={[type.title, { marginTop: 18 }]}>{dateLabel(selected)}</Text>
      {entries.length ? block(entries) : <Muted>이 날은 일정이 없어요.</Muted>}
      {/* 그날 일정을 보면서 달력 아래에서 바로 넣기 (화면을 넘기지 않아요) */}
      <DayQuickAdd key={selected} day={selected} openTick={addTick} />
        </>
      )}
      {/* + 버튼이 마지막 일정을 가리지 않게 */}
      <View style={{ height: 72 }} />


    </Screen>
  );
}

/** 자주 쓰는 시간 (한 번 누르면 끝) */
const QUICK_TIMES = ['14:00', '15:00', '16:00', '17:00', '18:00'];

/**
 * 달력 아래에서 바로 일정 넣기 (어렵지 않게): 이름 → (시간 칩) → 넣기.
 * 이름만 적고 키보드 '완료'를 눌러도 넣어져요. 종류는 이름을 보고 골라요(태권도 → 학원, 한글 쓰기 → 학습).
 * 넣은 뒤 '되돌리기'로 바로 지울 수 있어요. 장소·셔틀·학원비는 자세한 화면에서.
 */
function DayQuickAdd({ day, openTick }: { day: string; openTick: number }) {
  const { saveItem, removeItem } = useKids();
  const [open, setOpen] = useState(false);
  const first = useRef(openTick);
  // 오른쪽 아래 + 버튼을 누르면 이 칸이 열려요
  useEffect(() => {
    if (openTick !== first.current) setOpen(true);
  }, [openTick]);
  const [title, setTitle] = useState('');
  const [start, setStart] = useState('');
  const [other, setOther] = useState(false); // '다른 시간' 고르기 칸
  const [weekly, setWeekly] = useState(false);
  const [saved, setSaved] = useState<Item | null>(null);
  const wd = fromDateKey(day).getDay();

  const reset = () => {
    setTitle('');
    setStart('');
    setOther(false);
    setWeekly(false);
  };
  const build = (): Item => ({
    id: uid(),
    kind: guessKind(title),
    title: title.trim(),
    days: weekly ? [wd] : [],
    date: weekly ? undefined : day,
    start,
    remindMins: 10,
    alarm: true,
  });
  const save = () => {
    if (!title.trim()) return;
    const it = build();
    saveItem(it);
    setSaved(it);
    reset();
    setOpen(false);
  };
  const undo = () => {
    if (saved) removeItem(saved.id);
    setSaved(null);
  };
  const detail = () => {
    if (!title.trim()) return router.push(`/item/new?on=${day}` as never);
    const it = build();
    saveItem(it);
    router.push(`/item/${it.id}` as never);
  };
  const custom = !!start && !QUICK_TIMES.includes(start);

  if (!open)
    return (
      <View style={{ marginTop: 12, marginBottom: 72, gap: 10 }}>
        {saved ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Icon name="checkmark-circle" size={18} color="#3E7A55" />
            <Text style={[type.body, { flex: 1 }]} numberOfLines={1}>넣었어요: {saved.title}</Text>
            <Text onPress={undo} accessibilityRole="button" style={[type.label, { color: colors.primaryInk }]}>
              되돌리기
            </Text>
          </View>
        ) : null}
        <Button label="이 날에 일정 넣기" icon="add" variant="outline" onPress={() => { setSaved(null); setOpen(true); }} />
      </View>
    );
  return (
    <Card style={{ marginTop: 12, marginBottom: 96, gap: 12 }}>
      <Text style={type.caption}>이름</Text>
      <TextInput
        autoFocus
        value={title}
        onChangeText={setTitle}
        onSubmitEditing={save}
        placeholder="예: 태권도, 친구 생일 파티"
        placeholderTextColor={colors.placeholder}
        accessibilityLabel="일정 이름"
        returnKeyType="done"
        style={inputStyle}
      />
      <Text style={type.caption}>시간</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <Chip label="시간 없음" selected={!start && !other} onPress={() => { setStart(''); setOther(false); }} />
        {QUICK_TIMES.map((t) => (
          <Chip key={t} label={`오후 ${Number(t.slice(0, 2)) - 12}시`} selected={start === t && !other} onPress={() => { setStart(t); setOther(false); }} />
        ))}
        <Chip label={custom && !other ? timeWords(start) : '다른 시간'} selected={other || custom} onPress={() => { if (!start) setStart('15:00'); setOther(true); }} />
      </View>
      {other ? (
        <View style={{ flexDirection: 'row' }}>
          <TimeField label="다른 시간" value={start} onChange={setStart} simple startOpen />
        </View>
      ) : null}
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Chip label="이 날만" selected={!weekly} onPress={() => setWeekly(false)} />
        <Chip label={`매주 ${WEEKDAY[wd]}요일`} selected={weekly} onPress={() => setWeekly(true)} />
      </View>
      <Button label="넣기" icon="checkmark" onPress={save} disabled={!title.trim()} />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text onPress={() => { reset(); setOpen(false); }} accessibilityRole="button" style={[type.caption, { color: colors.muted, fontWeight: '700' }]}>
          닫기
        </Text>
        <Text onPress={detail} accessibilityRole="button" style={[type.caption, { color: colors.primaryInk, fontWeight: '700' }]}>
          장소·셔틀·학원비도 적기 →
        </Text>
      </View>
    </Card>
  );
}
