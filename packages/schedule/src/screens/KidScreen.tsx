import { useKeepAwake } from 'expo-keep-awake';
import { router } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { Avatar, Card, colors, Icon, Muted, Screen, SectionTitle, type, Text } from '../ui';
import { useKids } from '../store';
import { BADGES, myRecord } from '../record';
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
 * 종이 체크리스트와 같은 내용(오늘 할 일 · 기분 · 나의 한마디 · 엄마·아빠 한마디)을 큰 글씨로 보여 줘요.
 * 체크는 앱의 완료 기록과 같아서 공부 분석의 실천률에도 들어가요. 기분·한마디는 이 휴대폰에만 저장해요.
 */
export function KidScreen() {
  // 아이 화면이 열려 있는 동안은 화면이 꺼지지 않게 해요 (패드·폰을 체크리스트처럼 세워 둘 때)
  useKeepAwake();
  const { child, items, allItems, done, toggleDone, diary, setDayNote, account } = useKids();
  const now = new Date();
  const today = toDateKey(now);
  const list = entriesOn(items, today).filter((e) => e.role === 'main');
  const checked = done[today] ?? [];
  const doneCount = list.filter((e) => checked.includes(e.item.id)).length;
  const all = list.length > 0 && doneCount === list.length;
  const note = diary[today] ?? {};
  const [parentEdit, setParentEdit] = useState(false);
  const rec = myRecord(allItems, done, today);

  return (
    <Screen noTabs>
      <Pressable
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/' as never))}
        accessibilityRole="button"
        accessibilityLabel="엄마·아빠 화면으로 돌아가기"
        style={{ flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', minHeight: 44, marginTop: 4 }}
      >
        <Icon name="chevron-back" size={20} color={colors.text} />
        <Text style={[type.caption, { color: colors.text, fontWeight: '700' }]}>엄마·아빠 화면</Text>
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

      {/* 엄마·아빠 한마디: 아이가 가장 먼저 보도록 맨 위에 */}
      <Card style={{ marginTop: 16, gap: 8, backgroundColor: '#FFF8E7', borderWidth: 1, borderColor: '#F5E3B5' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={[type.label, { color: '#8A5A00' }]}>💌 엄마·아빠 한마디</Text>
          <Text onPress={() => setParentEdit(!parentEdit)} accessibilityRole="button" style={[type.caption, { color: '#8A5A00', fontWeight: '800', paddingVertical: 6, paddingLeft: 8 }]}>
            {parentEdit ? '다 적었어요' : note.parent ? '고치기' : '엄마·아빠가 적기'}
          </Text>
        </View>
        {parentEdit ? (
          <NoteInput value={note.parent} onSave={(parent) => setDayNote(today, { parent })} placeholder="예: 오늘도 힘내! 저녁에 같이 책 읽자 ♡ 엄마" label="엄마·아빠 한마디" />
        ) : note.parent ? (
          <Text style={{ fontSize: 18, lineHeight: 27, color: colors.ink, fontWeight: '600' }}>{note.parent}</Text>
        ) : (
          <Muted>아직 없어요. 엄마·아빠가 아침에 한 줄 남겨 주세요.</Muted>
        )}
      </Card>

      <SectionTitle right={list.length ? <Text style={[type.caption, { fontWeight: '800', color: all ? '#1F7A47' : colors.text }]}>{list.length}개 중 {doneCount}개 했어요</Text> : null}>오늘 할 일</SectionTitle>
      {list.length ? (
        <View style={{ gap: 8 }}>
          {/* 얼마나 했는지 막대 */}
          <View style={{ height: 8, borderRadius: 4, backgroundColor: colors.surface, overflow: 'hidden', marginBottom: 4 }}>
            <View style={{ width: `${(doneCount / list.length) * 100}%`, height: 8, borderRadius: 4, backgroundColor: all ? '#2E9E5B' : colors.primary }} />
          </View>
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
                  minHeight: 64,
                  paddingHorizontal: 16,
                  borderRadius: 16,
                  backgroundColor: on ? '#E6F6EC' : colors.card,
                  borderWidth: 1,
                  borderColor: on ? '#BFE6CD' : colors.line,
                  opacity: pressed ? 0.8 : 1,
                })}
              >
                <View style={{ width: 30, height: 30, borderRadius: 9, borderWidth: on ? 0 : 2, borderColor: colors.line, backgroundColor: on ? '#2E9E5B' : colors.card, alignItems: 'center', justifyContent: 'center' }}>
                  {on ? <Icon name="checkmark" size={20} color="#fff" /> : null}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 18, lineHeight: 25, fontWeight: '700', color: on ? '#1F7A47' : colors.ink, textDecorationLine: on ? 'line-through' : 'none' }}>{e.item.title}</Text>
                  <Text style={[type.caption, type.num]}>{e.time ? timeWords(e.time) : '시간 자유'}</Text>
                </View>
              </Pressable>
            );
          })}
          {all ? (
            <View style={{ alignItems: 'center', paddingVertical: 14, borderRadius: 16, backgroundColor: '#E6F6EC', marginTop: 4 }}>
              <Text style={{ fontSize: 30 }}>🎉</Text>
              <Text style={[type.label, { color: '#1F7A47', marginTop: 4 }]}>오늘 할 일을 다 했어요!</Text>
            </View>
          ) : null}
        </View>
      ) : (
        <Card>
          <Muted>오늘은 정해진 할 일이 없어요. 신나게 놀아요!</Muted>
        </Card>
      )}

      {/* 나와의 기록: 친구와 비교하지 않고 어제·지난주의 나와 비교해요 */}
      <SectionTitle>나의 기록</SectionTitle>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1, padding: 14, borderRadius: 18, backgroundColor: '#FFF1E6', gap: 4 }}>
          <Text style={{ fontSize: 28 }}>🔥</Text>
          {rec.streak ? (
            <>
              <Text style={{ fontSize: 22, fontWeight: '800', color: '#B4483A' }}>{rec.streak}일 연속</Text>
              <Text style={[type.caption, { color: colors.text }]}>할 일을 다 했어요!</Text>
            </>
          ) : (
            <>
              <Text style={{ fontSize: 18, fontWeight: '800', color: '#B4483A' }}>오늘 시작!</Text>
              <Text style={[type.caption, { color: colors.text }]}>오늘 다 하면 1일 연속이에요</Text>
            </>
          )}
        </View>
        <View style={{ flex: 1, padding: 14, borderRadius: 18, backgroundColor: '#E8EFE3', gap: 4 }}>
          <Text style={{ fontSize: 28 }}>⭐</Text>
          <Text style={{ fontSize: 22, fontWeight: '800', color: '#4A6B3A' }}>이번 주 {rec.thisWeek}개</Text>
          <Text style={[type.caption, { color: colors.text }]}>
            {rec.thisWeek > rec.lastWeek ? `지난주보다 ${rec.thisWeek - rec.lastWeek}개 더!` : rec.thisWeek === rec.lastWeek ? '지난주만큼 했어요' : `지난주 이맘때는 ${rec.lastWeek}개`}
          </Text>
        </View>
      </View>

      {/* 배지 모으기 */}
      <SectionTitle right={<Text style={[type.caption, { fontWeight: '800', color: colors.text }]}>{BADGES.filter((b) => b.got(rec)).length} / {BADGES.length}</Text>}>내 배지</SectionTitle>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -4 }}>
        {BADGES.map((b) => {
          const on = b.got(rec);
          return (
            <View key={b.name} style={{ width: '25%', padding: 4 }} accessible accessibilityLabel={on ? `${b.name} 배지 받았어요` : `${b.name} 배지: ${b.how}`}>
              <View style={{ alignItems: 'center', paddingVertical: 10, borderRadius: 16, backgroundColor: on ? '#FFF8E7' : colors.surface, borderWidth: 1, borderColor: on ? '#F5E3B5' : colors.line, gap: 2 }}>
                <Text style={{ fontSize: 30, opacity: on ? 1 : 0.25 }}>{b.emoji}</Text>
                <Text style={{ fontSize: 12, fontWeight: '800', color: on ? '#8A5A00' : colors.muted }}>{b.name}</Text>
                {on ? null : <Text style={{ fontSize: 10.5, color: colors.muted, textAlign: 'center' }} numberOfLines={2}>{b.how}</Text>}
              </View>
            </View>
          );
        })}
      </View>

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
              style={{ flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 16, borderWidth: on ? 2 : 1, borderColor: on ? colors.ink : colors.line, backgroundColor: on ? colors.primarySoft : colors.card }}
            >
              <Text style={{ fontSize: 32, lineHeight: 40 }}>{m.emoji}</Text>
              <Text style={[type.caption, { fontSize: 11, color: on ? colors.ink : colors.muted, fontWeight: on ? '800' : '500' }]}>{m.label}</Text>
            </Pressable>
          );
        })}
      </View>

      <SectionTitle>✏️ 나의 한마디</SectionTitle>
      <NoteInput value={note.kid} onSave={(kid) => setDayNote(today, { kid })} placeholder="오늘 있었던 일, 엄마·아빠에게 하고 싶은 말" label="나의 한마디" />
      <Muted style={{ marginTop: 8, fontSize: 12 }}>🎤 글쓰기가 어려우면 키보드의 마이크 버튼을 눌러 말로 적어도 돼요.</Muted>

      {/* 지난 한마디를 날짜별로 모아 보는 교환일기 */}
      <Pressable
        onPress={() => router.push('/diary' as never)}
        accessibilityRole="button"
        accessibilityLabel="우리의 교환일기 보기"
        style={({ pressed }) => ({ marginTop: 18, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 16, backgroundColor: '#FFF8E7', borderWidth: 1, borderColor: '#F5E3B5', opacity: pressed ? 0.8 : 1 })}
      >
        <Text style={{ fontSize: 26 }}>📖</Text>
        <View style={{ flex: 1 }}>
          <Text style={[type.label, { color: '#5C3B00' }]}>우리의 교환일기</Text>
          <Text style={[type.caption, { color: '#8A5A00' }]}>엄마·아빠와 주고받은 한마디를 날짜별로 모아 봐요</Text>
        </View>
        <Icon name="chevron-forward" size={18} color="#8A5A00" />
      </Pressable>
      <Muted style={{ marginTop: 8, fontSize: 12 }}>
        {account ? '체크한 것은 공부 분석에 들어가요. 기분과 한마디도 계정에 함께 백업돼요.' : '체크한 것은 공부 분석에 들어가요. 기분과 한마디는 이 휴대폰에만 저장돼요. 설정에서 계정을 만들면 백업돼요.'}
      </Muted>
    </Screen>
  );
}
