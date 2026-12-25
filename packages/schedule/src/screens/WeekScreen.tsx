import { router } from 'expo-router';
import React, { useState } from 'react';
import { Modal, Pressable, View } from 'react-native';
import { Button, Card, colors, Divider, Icon, IconButton, Muted, Screen, SectionTitle, Title, type, Text } from '../ui';
import { useKids } from '../store';
import { dateLabel, entriesOn, fromDateKey, toDateKey, toMin, WEEKDAY } from '../time';
import type { Entry, Kind } from '../types';
import { EntryRow, KidSwitcher } from './parts';

const ORDER = [0, 1, 2, 3, 4, 5, 6]; // 보통 달력처럼 일요일부터

/** 일정 종류마다 달력 칸 색 (배경, 글자) */
export const KIND_TINT: Record<Kind, [string, string]> = {
  kinder: ['#E6F6EC', '#1F7A47'],
  academy: ['#FFEEDD', '#A8520F'],
  study: ['#E6EEFE', '#2457C5'],
  other: ['#F0F0F3', '#55585F'],
};

/**
 * 달력: 한 달 일정을 한눈에 보고, 날짜를 누르면 아래에 그날 일정이 나와요.
 * 일정을 누르면 바로 고치고, '이 날에 일정 넣기'로 새 일정을 넣어요.
 * 날짜를 길게 누르면 바로 고치기: 일정이 하나면 그 일정, 여러 개면 고를 목록, 없으면 새 일정.
 */
export function WeekScreen() {
  const { items, done, toggleDone, kids, child } = useKids();
  const today = toDateKey(new Date());
  const [selected, setSelected] = useState(today);
  const [quick, setQuick] = useState<string | null>(null);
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

  const entries = entriesOn(items, selected);
  const am = entries.filter((e) => toMin(e.time) < 12 * 60);
  const pm = entries.filter((e) => toMin(e.time) >= 12 * 60);
  const checked = done[selected] ?? [];
  const sel = fromDateKey(selected);

  const longPress = (key: string) => {
    setSelected(key);
    const list = entriesOn(items, key).filter((e) => e.role === 'main');
    if (list.length === 0) router.push(`/item/new?on=${key}` as never);
    else if (list.length === 1) router.push(`/item/${list[0].item.id}?on=${key}` as never);
    else setQuick(key);
  };
  const quickList = quick ? entriesOn(items, quick).filter((e) => e.role === 'main') : [];
  const quickDay = quick ? fromDateKey(quick) : null;

  const goMonth = (d: Date) => setMonth(new Date(d.getFullYear(), d.getMonth(), 1));
  const goToday = () => {
    setSelected(today);
    goMonth(new Date());
  };

  const block = (label: string, list: Entry[]) =>
    list.length ? (
      <View>
        <SectionTitle>{label}</SectionTitle>
        <Card style={{ paddingVertical: 4 }}>
          {list.map((e, i) => (
            <React.Fragment key={e.key}>
              {i > 0 ? <Divider /> : null}
              <EntryRow entry={e} day={selected} checked={checked.includes(e.item.id)} onToggle={() => toggleDone(selected, e.item.id)} />
            </React.Fragment>
          ))}
        </Card>
      </View>
    ) : null;

  return (
    <Screen>
      <KidSwitcher style={{ marginTop: 4 }} />
      <Title sub="날짜를 누르면 그날 일정이 나오고, 길게 누르면 바로 고쳐요">{kids.length > 1 ? `${child.name}의 달력` : '달력'}</Title>

      <View style={{ backgroundColor: colors.card, borderRadius: 20, paddingVertical: 8, paddingHorizontal: 4, borderWidth: 1, borderColor: colors.line, marginTop: 6 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 4 }}>
          <IconButton name="chevron-back" label="지난달" color={colors.ink} onPress={() => goMonth(new Date(y, m - 1, 1))} />
          <Pressable onPress={goToday} accessibilityRole="button" accessibilityLabel="오늘로 가기" style={{ alignItems: 'center' }}>
            <Text style={type.label}>
              {y}년 {m + 1}월
            </Text>
            {toDateKey(month).slice(0, 7) !== today.slice(0, 7) || selected !== today ? <Text style={[type.caption, { color: colors.primary }]}>오늘로</Text> : null}
          </Pressable>
          <IconButton name="chevron-forward" label="다음 달" color={colors.ink} onPress={() => goMonth(new Date(y, m + 1, 1))} />
        </View>
        <View style={{ flexDirection: 'row', marginTop: 2 }}>
          {ORDER.map((d) => (
            <Text key={d} style={[type.caption, { flex: 1, textAlign: 'center', color: d === 0 ? colors.warn : d === 6 ? colors.primary : colors.muted }]}>
              {WEEKDAY[d]}
            </Text>
          ))}
        </View>
        <View style={{ marginTop: 4 }}>
          {Array.from({ length: cells.length / 7 }, (_, w) => (
          <View key={`w${w}`} style={{ flexDirection: 'row' }}>
          {cells.slice(w * 7, w * 7 + 7).map((day, j) => {
            const i = w * 7 + j;
            if (!day) return <View key={`e${i}`} style={{ flex: 1, height: 84 }} />;
            const key = toDateKey(new Date(y, m, day));
            const on = key === selected;
            const list = entriesOn(items, key).filter((e) => e.role === 'main');
            const wd = new Date(y, m, day).getDay();
            const doneAll = list.length > 0 && list.every((e) => (done[key] ?? []).includes(e.item.id));
            return (
              <Pressable
                key={key}
                onPress={() => setSelected(key)}
                onLongPress={() => longPress(key)}
                delayLongPress={400}
                accessibilityHint="길게 누르면 이 날 일정을 바로 고쳐요"
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                accessibilityLabel={`${m + 1}월 ${day}일, 일정 ${list.length}개`}
                style={{ flex: 1, height: 84, padding: 1.5 }}
              >
                <View style={{ flex: 1, borderRadius: 10, paddingTop: 3, paddingHorizontal: 2, backgroundColor: on ? colors.primarySoft : 'transparent', borderWidth: on ? 1.5 : 0, borderColor: colors.primary, overflow: 'hidden' }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 2 }}>
                    <View style={{ minWidth: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: key === today ? colors.ink : 'transparent' }}>
                      <Text style={[type.num, { fontSize: 12, fontWeight: '700', color: key === today ? '#fff' : wd === 0 ? colors.warn : wd === 6 ? colors.primary : colors.text }]}>{day}</Text>
                    </View>
                    {doneAll ? <Icon name="checkmark-circle" size={11} color="#1F7A47" /> : null}
                  </View>
                  {list.slice(0, 3).map((e) => {
                    const [bg, ink] = KIND_TINT[e.item.kind];
                    return (
                      <View key={e.key} style={{ backgroundColor: bg, borderRadius: 4, paddingHorizontal: 2, marginTop: 2 }}>
                        <Text numberOfLines={1} style={{ fontSize: 9.5, lineHeight: 13, color: ink, fontWeight: '600', letterSpacing: -0.4 }}>
                          {e.item.title}
                        </Text>
                      </View>
                    );
                  })}
                  {list.length > 3 ? <Text style={{ fontSize: 9.5, lineHeight: 12, color: colors.muted, textAlign: 'center' }}>+{list.length - 3}</Text> : null}
                </View>
              </Pressable>
            );
          })}
          </View>
          ))}
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center', paddingTop: 6, paddingBottom: 2 }}>
          {(['kinder', 'academy', 'study', 'other'] as Kind[]).map((k) => (
            <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: KIND_TINT[k][0], borderWidth: 1, borderColor: KIND_TINT[k][1] }} />
              <Text style={[type.caption, { fontSize: 11 }]}>{k === 'kinder' ? '유치원' : k === 'academy' ? '학원' : k === 'study' ? '학습' : '일정'}</Text>
            </View>
          ))}
        </View>
      </View>

      <Text style={[type.title, { marginTop: 18 }]}>{dateLabel(selected)}</Text>
      {entries.length ? <Muted>일정을 누르면 바로 고칠 수 있어요.</Muted> : <Muted>이 날은 일정이 없어요.</Muted>}
      {block('오전', am)}
      {block('오후', pm)}
      <Button
        label={`${sel.getMonth() + 1}월 ${sel.getDate()}일(${WEEKDAY[sel.getDay()]})에 일정 넣기`}
        icon="add"
        variant="outline"
        onPress={() => router.push(`/item/new?on=${selected}` as never)}
        style={{ marginTop: 16 }}
      />

      <Modal visible={!!quick} transparent animationType="fade" onRequestClose={() => setQuick(null)}>
        <Pressable onPress={() => setQuick(null)} accessibilityLabel="닫기" style={{ flex: 1, backgroundColor: 'rgba(17,19,22,0.45)', justifyContent: 'flex-end' }}>
          <Pressable onPress={() => {}} style={{ backgroundColor: colors.card, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, paddingBottom: 32, gap: 10, width: '100%', maxWidth: 520, alignSelf: 'center' }}>
            <Text style={type.title}>{quickDay ? `${quickDay.getMonth() + 1}월 ${quickDay.getDate()}일(${WEEKDAY[quickDay.getDay()]})` : ''} 어떤 일정을 고칠까요?</Text>
            {quickList.map((e) => {
              const [bg, ink] = KIND_TINT[e.item.kind];
              return (
                <Pressable
                  key={e.key}
                  onPress={() => {
                    setQuick(null);
                    router.push(`/item/${e.item.id}?on=${quick}` as never);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={`${e.item.title} 고치기`}
                  style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 52, paddingHorizontal: 14, borderRadius: 14, backgroundColor: pressed ? colors.surface : bg })}
                >
                  <Text style={[type.num, { width: 64, color: ink, fontWeight: '700' }]}>{e.time || '시간 자유'}</Text>
                  <Text numberOfLines={1} style={[type.body, { flex: 1, color: colors.ink, fontWeight: '600' }]}>{e.item.title}</Text>
                  <Icon name="create-outline" size={18} color={ink} />
                </Pressable>
              );
            })}
            <Button
              label="이 날에 새 일정 넣기"
              icon="add"
              variant="outline"
              onPress={() => {
                const k = quick;
                setQuick(null);
                router.push(`/item/new?on=${k}` as never);
              }}
            />
            <Button label="닫기" variant="outline" onPress={() => setQuick(null)} />
          </Pressable>
        </Pressable>
      </Modal>
    </Screen>
  );
}
