import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Chip, colors, Row, SPECIAL_DOT, Text, type } from '../ui';
import { uid, useKids } from '../store';
import { dateLabel, toDateKey } from '../time';
import { DatePicker } from './DatePicker';
import type { Item } from '../types';

/** 아이가 고르는 행사: 초등학생 이상 / 유치원·어린이집 */
export const SCHOOL_EVENTS = ['시험', '소풍', '현장 체험학습', '운동회', '공개수업', '방학식'];
export const KINDER_EVENTS = ['소풍', '견학', '운동회', '재롱잔치', '참여수업', '방학'];

/**
 * 아이가 스스로 넣는 학교 행사 (시험·소풍·견학 날).
 * 넣으면 엄마·아빠 달력에도 같은 일정으로 보이고(빨간 점), 일정 화면에 '아이가 넣은 일정'이라고 나와요.
 */
export function KidEventAdd() {
  const { child, allItems, saveItem } = useKids();
  const [title, setTitle] = useState<string | null>(null);
  const [date, setDate] = useState<string | undefined>(undefined);
  const [saved, setSaved] = useState<string | null>(null);
  const today = toDateKey(new Date());
  const upcoming = allItems
    .filter((i) => i.special && i.date && i.date >= today)
    .sort((a, b) => (a.date! < b.date! ? -1 : 1))
    .slice(0, 4);

  const add = () => {
    if (!title || !date) return;
    const it: Item = { id: uid(), kind: 'other', title, days: [], date, special: true, byKid: true, start: '', remindMins: 0, alarm: false };
    saveItem(it);
    setSaved(`${dateLabel(date)} ${title}`);
    setTitle(null);
    setDate(undefined);
  };

  return (
    <View style={{ gap: 10 }}>
      {upcoming.length ? (
        <View style={{ gap: 6 }}>
          {upcoming.map((i) => (
            <View key={i.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: SPECIAL_DOT }} />
              <Text style={[type.body, { fontWeight: '700' }]}>{dateLabel(i.date!)}</Text>
              <Text style={type.body}>{i.title}</Text>
            </View>
          ))}
        </View>
      ) : null}
      <Text style={type.caption}>시험·소풍·견학 날을 넣으면 엄마·아빠 달력에도 빨간 점이 찍혀요.</Text>
      <Row>
        {(child.ageYears >= 7 ? SCHOOL_EVENTS : KINDER_EVENTS).map((t) => (
          <Chip key={t} label={t} selected={title === t} onPress={() => { setTitle(title === t ? null : t); setSaved(null); }} />
        ))}
      </Row>
      {title ? (
        <>
          <Text style={type.label}>{date ? `${dateLabel(date)} · ${title}` : `${title}은 언제예요?`}</Text>
          <DatePicker value={date} onPick={setDate} />
          <Pressable
            onPress={add}
            disabled={!date}
            accessibilityRole="button"
            style={({ pressed }) => ({ height: 52, borderRadius: 10, borderWidth: 1.5, borderColor: colors.ink, alignItems: 'center', justifyContent: 'center', opacity: !date ? 0.4 : pressed ? 0.6 : 1 })}
          >
            <Text style={{ fontSize: 16, fontWeight: '800', color: colors.primary }}>달력에 넣기</Text>
          </Pressable>
        </>
      ) : null}
      {saved ? <Text style={[type.caption, { color: '#1F7A47', fontWeight: '700' }]}>✓ {saved} 넣었어요. 엄마·아빠 달력에도 보여요.</Text> : null}
    </View>
  );
}
