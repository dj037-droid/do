import { useKeepAwake } from 'expo-keep-awake';
import { router } from 'expo-router';
import { WeekGauge } from './TimeViz';
import { itemIcon } from '../icon';
import { GrowthRuler, Mountains } from './GrowthViz';
import { KidEventAdd } from './KidEvent';
import { monthlyGrowth, subjectMountains } from '../growth';
import React, { useEffect, useRef, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { Avatar, Card, colors, Disclosure, Icon, Muted, PENS, penOf, Screen, SectionTitle, type, Text } from '../ui';
import { messagesOf, useKids } from '../store';
import { WriterPicker } from './FamilyShare';
import { myRecord } from '../record';
import { entriesOn, timeWords, toDateKey, WEEKDAY } from '../time';

/** 종이와 같은 기분 4개 */
export const MOODS = [
  { emoji: '😀', label: '아주 좋아요' },
  { emoji: '🙂', label: '좋아요' },
  { emoji: '😐', label: '그냥 그래요' },
  { emoji: '😢', label: '속상해요' },
];

/** 따로 저장 버튼 없이: 글을 멈추면 1초 뒤, 칸을 벗어나거나 화면을 나가면 바로 저장해요 */
function NoteInput({ value, onSave, placeholder, label }: { value?: string; onSave: (v: string) => void; placeholder: string; label: string }) {
  const [text, setText] = useState(value ?? '');
  const [saved, setSaved] = useState(false);
  const latest = useRef({ text: value ?? '', value: value ?? '', onSave });
  latest.current.onSave = onSave;
  useEffect(() => {
    setText(value ?? '');
    latest.current.text = value ?? '';
    latest.current.value = value ?? '';
  }, [value]);
  const flush = () => {
    const { text: t, value: v, onSave: save } = latest.current;
    if (t.trim() === v.trim()) return;
    latest.current.value = t.trim();
    save(t.trim());
    setSaved(true);
  };
  useEffect(() => {
    if (text === latest.current.value) return;
    const id = setTimeout(flush, 1000);
    return () => clearTimeout(id);
  }, [text]);
  useEffect(() => flush, []);
  return (
    <View style={{ gap: 4 }}>
      <TextInput
        value={text}
        onChangeText={(t) => {
          latest.current.text = t;
          setSaved(false);
          setText(t);
        }}
        onBlur={flush}
        placeholder={placeholder}
        placeholderTextColor={colors.placeholder}
        accessibilityLabel={label}
        multiline
        maxLength={200}
        style={{ minHeight: 72, borderWidth: 1, borderColor: colors.line, borderRadius: 12, padding: 12, fontSize: 16, lineHeight: 23, color: colors.ink, backgroundColor: colors.card, textAlignVertical: 'top' }}
      />
      {saved ? <Text style={[type.caption, { color: colors.muted }]}>✓ 자동으로 저장됐어요</Text> : null}
    </View>
  );
}

/**
 * 아이 화면: 프린터가 없거나 초등 고학년이면 휴대폰·태블릿으로 직접 체크해요.
 * 종이 체크리스트와 같은 내용(오늘 할 일 · 기분 · 나의 한마디 · 마음 메시지)을 큰 글씨로 보여 줘요.
 * 체크는 앱의 완료 기록과 같아서 공부 분석의 실천률에도 들어가요. 기분·한마디는 이 휴대폰에만 저장해요.
 */
export function KidScreen() {
  // 아이 화면이 열려 있는 동안은 화면이 꺼지지 않게 해요 (패드·폰을 체크리스트처럼 세워 둘 때)
  useKeepAwake();
  const { child, items, allItems, done, toggleDone, diary, setDayNote, setPen, account, deviceRole, link, writer, setWriter } = useKids();
  const kidDevice = deviceRole === 'kid';
  const pen = penOf(child.pen);
  /** 만 7세 이하는 크게 보기 (큰 글씨·큰 체크 칸·할 일 그림) */
  const big = child.ageYears <= 7;
  const now = new Date();
  const today = toDateKey(now);
  const list = entriesOn(items, today).filter((e) => e.role === 'main' && !e.item.special);
  const checked = done[today] ?? [];
  const doneCount = list.filter((e) => checked.includes(e.item.id)).length;
  const all = list.length > 0 && doneCount === list.length;
  const note = diary[today] ?? {};
  const [parentEdit, setParentEdit] = useState(false);
  const [pickWriter, setPickWriter] = useState(false);
  const msgs = messagesOf(note);
  const mine = writer ? note.msgs?.[writer] : undefined;
  const [moreGrowth, setMoreGrowth] = useState(false); // 달마다 성장 자는 접어 둬요
  const [growth, setGrowth] = useState<boolean | null>(null); // null = 저절로 (다 하면 펼침)
  const [extra, setExtra] = useState<'event' | 'pen' | null>(null);
  const growthOpen = growth ?? all;
  const rec = myRecord(allItems, done, today);

  return (
    <Screen noTabs>
      {/* 아이 기기에서는 길게 눌러야 어른 화면으로 가요 (아이가 실수로 나가지 않게) */}
      <Pressable
        onPress={kidDevice ? undefined : () => (router.canGoBack() ? router.back() : router.replace('/' as never))}
        onLongPress={kidDevice ? () => (router.canGoBack() ? router.back() : router.replace('/' as never)) : undefined}
        delayLongPress={1200}
        accessibilityRole="button"
        accessibilityLabel={kidDevice ? '길게 누르면 어른 화면으로 가요' : '어른 화면으로 돌아가기'}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', minHeight: 44, marginTop: 4 }}
      >
        <Icon name={kidDevice ? 'lock-closed-outline' : 'chevron-back'} size={kidDevice ? 16 : 20} color={kidDevice ? colors.faint : colors.text} />
        <Text style={[type.caption, { color: kidDevice ? colors.faint : colors.text, fontWeight: '700' }]}>{kidDevice ? '어른 화면 (길게 누르기)' : '어른 화면'}</Text>
      </Pressable>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 4 }}>
        <Avatar emoji={child.avatar ?? '🐰'} size={56} />
        <View style={{ flex: 1 }}>
          <Text style={[type.caption, type.num]}>
            {now.getMonth() + 1}월 {now.getDate()}일 {WEEKDAY[now.getDay()]}요일
          </Text>
          <Text style={[type.display, { marginTop: 2 }]} accessibilityRole="header">
            {child.name}의 오늘 할 일
          </Text>
        </View>
      </View>

      {/* 마음 메시지: 아이가 가장 먼저 보도록 맨 위에. 적은 사람 이름(엄마·할머니…)이 붙어요 */}
      <View style={{ marginTop: 20, gap: 10, paddingLeft: 14, paddingVertical: 4, borderLeftWidth: 3, borderLeftColor: pen.ink }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={[type.label, { color: pen.ink }]}>마음 메시지</Text>
          {kidDevice ? null : (
            <Text
              onPress={() => (parentEdit ? (setParentEdit(false), setPickWriter(false)) : (setParentEdit(true), setPickWriter(!writer)))}
              accessibilityRole="button"
              style={[type.caption, { color: pen.ink, fontWeight: '800', paddingVertical: 6, paddingLeft: 8 }]}
            >
              {parentEdit ? '다 적었어요' : mine?.trim() ? '고치기' : '적기'}
            </Text>
          )}
        </View>
        {msgs
          .filter((m) => !(parentEdit && !pickWriter && m.who === writer))
          .map((m) => (
            <View key={m.who || 'old'} style={{ gap: 2 }}>
              {m.who ? <Text style={[type.caption, { fontWeight: '800', color: colors.text }]}>{m.who}</Text> : null}
              <Text style={{ fontSize: 18, lineHeight: 27, color: colors.ink, fontWeight: '600' }}>{m.text}</Text>
            </View>
          ))}
        {parentEdit && pickWriter ? (
          <View style={{ gap: 8 }}>
            <Text style={type.caption}>누가 적나요? 한 번 고르면 이 기기가 기억해요.</Text>
            <WriterPicker value={writer} onPick={(n) => (setWriter(n), setPickWriter(false))} />
          </View>
        ) : parentEdit && writer ? (
          <View style={{ gap: 4 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Text style={[type.caption, { fontWeight: '800', color: colors.text }]}>{writer}</Text>
              <Text onPress={() => setPickWriter(true)} accessibilityRole="button" style={[type.caption, { color: colors.muted, fontWeight: '700', paddingVertical: 4 }]}>
                적는 사람 바꾸기
              </Text>
            </View>
            <NoteInput key={writer} value={mine} onSave={(v) => setDayNote(today, { msgs: { [writer]: v } })} placeholder={`예: 오늘도 힘내! 저녁에 같이 책 읽자 ♡ ${writer}`} label={`${writer}의 마음 메시지`} />
          </View>
        ) : null}
        {!msgs.length && !parentEdit ? <Muted>{kidDevice ? '아직 없어요. 가족이 한 줄 남겨 줄 거예요.' : '아직 없어요. 아침에 한 줄 남겨 주세요.'}</Muted> : null}
      </View>

      <SectionTitle right={list.length ? <Text style={[type.caption, { fontWeight: '800', color: all ? pen.ink : colors.muted }]}>{list.length}개 중 {doneCount}개 했어요</Text> : null}>오늘 할 일</SectionTitle>
      {list.length ? (
        <View>
          {list.map((e) => {
            const on = checked.includes(e.item.id);
            return (
              <Pressable
                key={e.key}
                onPress={() => toggleDone(today, e.item.id)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                accessibilityLabel={`${e.item.title}${e.time ? `, ${e.time}` : ''}`}
                style={({ pressed }) => ({
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 14,
                  minHeight: big ? 80 : 64,
                  borderBottomWidth: 1,
                  borderBottomColor: colors.line,
                  opacity: pressed ? 0.6 : 1,
                })}
              >
                {/* 공책 네모 칸 + 파란 펜 ✓ */}
                <View style={{ width: big ? 40 : 30, height: big ? 40 : 30, borderRadius: big ? 8 : 6, borderWidth: 2, borderColor: colors.ink, alignItems: 'center', justifyContent: 'center' }}>
                  {on ? <View style={{ position: 'absolute', left: 2, top: big ? -14 : -10 }}><Icon name="checkmark-sharp" size={big ? 46 : 34} color={pen.ink} /></View> : null}
                </View>
                {/* 만 7세 이하: 글을 다 못 읽어도 그림으로 알아봐요 */}
                {big ? <Text style={{ fontSize: 30, lineHeight: 38 }}>{itemIcon(e.item)}</Text> : null}
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: big ? 22 : 18, lineHeight: big ? 30 : 25, fontWeight: '700', color: on ? colors.faint : colors.ink, textDecorationLine: on ? 'line-through' : 'none' }}>{e.item.title}</Text>
                  <Text style={[type.caption, type.num]}>{e.time ? timeWords(e.time) : '시간 자유'}</Text>
                </View>
              </Pressable>
            );
          })}
          {all ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 14 }}>
              <Icon name="checkmark-circle" size={24} color={pen.ink} />
              <Text style={[type.label, { color: pen.ink }]}>오늘 할 일을 다 했어요!</Text>
            </View>
          ) : null}
        </View>
      ) : (
        <Card>
          <Muted>오늘은 정해진 할 일이 없어요. 신나게 놀아요!</Muted>
        </Card>
      )}

      <SectionTitle>오늘 기분</SectionTitle>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {MOODS.map((m, i) => {
          const on = note.mood === i;
          return (
            <Pressable
              key={m.emoji}
              onPress={() => setDayNote(today, { mood: on ? undefined : i })}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              accessibilityLabel={m.label}
              style={{ flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 10, borderWidth: on ? 2 : 1, borderColor: on ? pen.ink : colors.line, backgroundColor: on ? pen.soft : 'transparent' }}
            >
              <Text style={{ fontSize: big ? 38 : 32, lineHeight: big ? 46 : 40 }}>{m.emoji}</Text>
              <Text style={[type.caption, { fontSize: big ? 13 : 11, color: on ? pen.ink : colors.muted, fontWeight: on ? '800' : '500' }]}>{m.label}</Text>
            </Pressable>
          );
        })}
      </View>

      <SectionTitle>나의 한마디</SectionTitle>
      <NoteInput value={note.kid} onSave={(kid) => setDayNote(today, { kid })} placeholder="오늘 있었던 일, 가족에게 하고 싶은 말" label="나의 한마디" />
      <Muted style={{ marginTop: 8, fontSize: 12 }}>글쓰기가 어려우면 키보드의 마이크 버튼을 눌러 말로 적어도 돼요.</Muted>

      {/* 나의 성장: 접어 두고, 오늘 할 일을 다 하면 저절로 펼쳐져요 (비교는 예전의 나와만) */}
      <Disclosure open={growthOpen} onPress={() => setGrowth(!growthOpen)} label={all ? '다 했어요! 나의 성장 보기' : '나의 성장 보기'} />
      {growthOpen ? (
        <>
          <View style={{ paddingVertical: 8, gap: 10 }}>
            <WeekGauge done={rec.thisWeek} total={rec.weekAll} ink={pen.ink} soft={pen.soft} />
            <View style={{ height: 1, backgroundColor: colors.line }} />
            <Text style={{ fontSize: 15, fontWeight: '700', color: colors.text, textAlign: 'center' }}>
              {rec.monthDays ? `이번 달 다 한 날 ${rec.monthDays}일` : '오늘 다 하면 이번 달 첫날이에요'}
            </Text>
          </View>
          <View style={{ marginTop: 12 }}>
            <Mountains list={subjectMountains(allItems, done, today)} />
          </View>
          <Disclosure open={moreGrowth} onPress={() => setMoreGrowth((v) => !v)} label="달마다 자란 나 보기" />
          {moreGrowth ? <GrowthRuler months={monthlyGrowth(allItems, done, today)} /> : null}
        </>
      ) : null}

      {/* 가끔 쓰는 것: 작은 버튼 3개 (중요한 날 · 교환일기 · 펜 색) */}
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 24 }}>
        {(
          [
            { key: 'event', icon: 'calendar-outline', label: '중요한 날' },
            { key: 'diary', icon: 'book-outline', label: '교환일기' },
            { key: 'pen', icon: 'color-palette-outline', label: '펜 색' },
          ] as const
        ).map((b) => {
          const on = extra === b.key;
          return (
            <Pressable
              key={b.key}
              onPress={() => (b.key === 'diary' ? router.push('/diary' as never) : setExtra(on ? null : b.key))}
              accessibilityRole="button"
              accessibilityState={{ expanded: b.key === 'diary' ? undefined : on }}
              style={({ pressed }) => ({ flex: 1, alignItems: 'center', gap: 4, paddingVertical: 12, borderRadius: 10, borderWidth: on ? 2 : 1.5, borderColor: on ? pen.ink : colors.line, backgroundColor: on ? pen.soft : pressed ? '#F1EFEA' : 'transparent' })}
            >
              <Icon name={b.icon} size={22} color={on ? pen.ink : colors.text} />
              <Text style={{ fontSize: 14, fontWeight: '800', color: on ? pen.ink : colors.text }}>{b.label}</Text>
            </Pressable>
          );
        })}
      </View>
      {extra === 'event' ? (
        <View style={{ marginTop: 12 }}>
          <KidEventAdd />
        </View>
      ) : null}
      {extra === 'pen' ? (
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 16 }} accessibilityRole="radiogroup">
          {PENS.map((p) => {
            const on = p.key === pen.key;
            return (
              <Pressable
                key={p.key}
                onPress={() => setPen(p.key)}
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
                accessibilityLabel={`${p.name} 펜`}
                style={{ alignItems: 'center', gap: 6, minWidth: 52 }}
              >
                <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: p.ink, alignItems: 'center', justifyContent: 'center', borderWidth: on ? 3 : 0, borderColor: colors.bg }}>
                  {on ? <Icon name="checkmark" size={22} color="#fff" /> : null}
                </View>
                <Text style={[type.caption, { fontSize: 12, color: on ? p.ink : colors.muted, fontWeight: on ? '800' : '500' }]}>{p.name}</Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}
      <Muted style={{ marginTop: 20, fontSize: 12 }}>
        {link ? '체크·기분·한마디는 연결된 가족 기기에도 함께 보여요.' : account ? '체크한 것은 공부 분석에 들어가요. 기분과 한마디도 계정에 함께 백업돼요.' : '체크한 것은 공부 분석에 들어가요. 기분과 한마디는 이 휴대폰에만 저장돼요. 설정에서 계정을 만들면 백업돼요.'}
      </Muted>
    </Screen>
  );
}
