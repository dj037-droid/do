import React, { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { colors, inputStyle, SPECIAL_DOT, Text, type } from '../ui';
import { uid, useKids } from '../store';
import { dateLabel, fromDateKey, toDateKey } from '../time';
import { DatePicker } from './DatePicker';
import type { Item } from '../types';

/**
 * 아이가 스스로 넣는 '중요한 날' (시험·소풍·생일…). 달력에서 날짜를 고르고 이름을 적어요.
 * 넣으면 엄마·아빠 달력에도 같은 일정으로 보이고(빨간 점), 일정 화면에 '아이가 넣은 일정'이라고 나와요.
 */
/** 남은 날: 오늘! · 내일 · D-3 (가까울수록 진하게) */
function DDay({ date, today }: { date: string; today: string }) {
  const n = Math.round((fromDateKey(date).getTime() - fromDateKey(today).getTime()) / 86400000);
  const label = n <= 0 ? '오늘!' : n === 1 ? '내일' : `D-${n}`;
  const near = n <= 3;
  return (
    <View style={{ minWidth: 48, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, alignItems: 'center', backgroundColor: near ? SPECIAL_DOT : 'transparent', borderWidth: 1.5, borderColor: SPECIAL_DOT }}>
      <Text style={{ fontSize: 13, lineHeight: 18, fontWeight: '800', color: near ? '#fff' : SPECIAL_DOT, fontVariant: ['tabular-nums'] }}>{label}</Text>
    </View>
  );
}

export function KidEventAdd() {
  const { allItems, saveItem } = useKids();
  const [title, setTitle] = useState<string | null>(null);
  const [date, setDate] = useState<string | undefined>(undefined);
  const [saved, setSaved] = useState<string | null>(null);
  const today = toDateKey(new Date());
  const upcoming = allItems
    .filter((i) => i.special && i.date && i.date >= today)
    .sort((a, b) => (a.date! < b.date! ? -1 : 1))
    .slice(0, 4);

  const name = (title ?? '').trim();
  const add = () => {
    if (!name || !date) return;
    const it: Item = { id: uid(), kind: 'other', title: name, days: [], date, special: true, byKid: true, start: '', remindMins: 0, alarm: false };
    saveItem(it);
    setSaved(`${dateLabel(date)} ${name}`);
    setTitle(null);
    setDate(undefined);
  };

  return (
    <View style={{ gap: 10 }}>
      {upcoming.length ? (
        <View style={{ gap: 6 }}>
          {upcoming.map((i) => (
            <View key={i.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 30 }}>
              <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: SPECIAL_DOT }} />
              <Text style={[type.body, { fontWeight: '700' }]}>{dateLabel(i.date!)}</Text>
              <Text numberOfLines={1} style={[type.body, { flex: 1 }]}>{i.title}</Text>
              <DDay date={i.date!} today={today} />
            </View>
          ))}
        </View>
      ) : null}
      <Text style={type.caption}>달력에서 날짜를 누르고 이름을 적으면 엄마·아빠 달력에도 빨간 점이 찍혀요.</Text>
      {/* 1. 달력에서 날짜 고르기 → 2. 이름 적기 → 3. 달력에 넣기 */}
      <DatePicker value={date} onPick={(d) => { setDate(d); setSaved(null); }} />
      {date ? (
        <>
          <Text style={type.label}>{dateLabel(date)}, 무슨 날이에요?</Text>
          <TextInput
            value={title ?? ''}
            onChangeText={(t) => { setTitle(t); setSaved(null); }}
            placeholder="예: 수학 단원평가, 친구 생일 파티"
            placeholderTextColor={colors.placeholder}
            accessibilityLabel="중요한 날 이름"
            style={inputStyle}
          />
          <Pressable
            onPress={add}
            disabled={!name}
            accessibilityRole="button"
            style={({ pressed }) => ({ height: 52, borderRadius: 10, borderWidth: 1.5, borderColor: colors.ink, alignItems: 'center', justifyContent: 'center', opacity: !name ? 0.4 : pressed ? 0.6 : 1 })}
          >
            <Text style={{ fontSize: 16, fontWeight: '800', color: colors.primary }}>달력에 넣기</Text>
          </Pressable>
        </>
      ) : null}
      {saved ? <Text style={[type.caption, { color: '#1F7A47', fontWeight: '700' }]}>✓ {saved} 넣었어요. 엄마·아빠 달력에도 보여요.</Text> : null}
    </View>
  );
}
