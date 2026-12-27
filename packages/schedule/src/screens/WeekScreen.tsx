import { router } from 'expo-router';
import React, { useState } from 'react';
import { Modal, Pressable, View } from 'react-native';
import { Button, Card, colors, Divider, Icon, IconButton, Muted, Screen, Snackbar, Title, type, Text } from '../ui';
import { useKids } from '../store';
import { dateLabel, entriesOn, fromDateKey, toDateKey, WEEKDAY } from '../time';
import type { Entry, Item, Kind } from '../types';
import { EntryRow, KidSwitcher } from './parts';
import { ScopeDialog, type Scope } from './ItemScreen';

const ORDER = [0, 1, 2, 3, 4, 5, 6]; // 보통 달력처럼 일요일부터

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
 * 날짜를 길게 누르면 바로 고치기: 일정이 하나면 그 일정, 여러 개면 고를 목록, 없으면 새 일정.
 */
export function WeekScreen() {
  const { items, done, toggleDone, kids, child, saveItem, removeItem, restoreItem } = useKids();
  // 달력에서 일정을 누르면: 이 날만 고치기 · 이 날만 빼기 · 전체 고치기 (구글 캘린더처럼 그날 기준)
  const [act, setAct] = useState<{ item: Item; day: string } | null>(null);
  const [undo, setUndo] = useState<{ msg: string; run: () => void } | null>(null);
  // 구글 캘린더처럼: 반복 일정을 지우면 '이 일정 · 이 일정 및 향후 일정 · 모든 일정'을 물어봐요
  const [askDel, setAskDel] = useState<{ item: Item; day: string } | null>(null);
  const del = (item: Item, day: string) => {
    if (item.days.length > 0 || !!item.monthDays?.length) return setAskDel({ item, day });
    const removed = removeItem(item.id);
    if (removed) setUndo({ msg: '일정을 삭제했어요', run: () => restoreItem(removed) });
  };
  const confirmDel = (scope: Scope) => {
    if (!askDel) return;
    const { item, day } = askDel;
    setAskDel(null);
    if (scope === 'all') {
      const removed = removeItem(item.id);
      if (removed) setUndo({ msg: '반복 일정을 모두 삭제했어요', run: () => restoreItem(removed) });
      return;
    }
    if (scope === 'one') saveItem({ ...item, skip: [...(item.skip ?? []).filter((k) => k >= today && k !== day), day] });
    else saveItem({ ...item, until: toDateKey(new Date(fromDateKey(day).getTime() - 86400000)) });
    setUndo({ msg: scope === 'one' ? '이 일정을 삭제했어요' : '이 일정 및 향후 일정을 삭제했어요', run: () => saveItem(item) });
  };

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

  // 달력 아래 목록은 구글 캘린더처럼 한 줄 목록 (셔틀 승·하차는 '오늘' 탭에서 봐요)
  const entries = entriesOn(items, selected).filter((e) => e.role === 'main');
  const checked = done[selected] ?? [];
  const sel = fromDateKey(selected);

  const longPress = (key: string) => {
    setSelected(key);
    const list = entriesOn(items, key).filter((e) => e.role === 'main');
    if (list.length === 0) router.push(`/item/new?on=${key}` as never);
    else if (list.length === 1) setAct({ item: list[0].item, day: key });
    else setQuick(key);
  };
  const quickList = quick ? entriesOn(items, quick).filter((e) => e.role === 'main') : [];
  const quickDay = quick ? fromDateKey(quick) : null;

  const goMonth = (d: Date) => setMonth(new Date(d.getFullYear(), d.getMonth(), 1));
  const goToday = () => {
    setSelected(today);
    goMonth(new Date());
  };

  const block = (list: Entry[]) =>
    list.length ? (
      <View style={{ marginTop: 10 }}>
        <Card style={{ paddingVertical: 4 }}>
          {list.map((e, i) => (
            <React.Fragment key={e.key}>
              {i > 0 ? <Divider /> : null}
              <EntryRow entry={e} day={selected} onOpen={() => setAct({ item: e.item, day: selected })} checked={checked.includes(e.item.id)} onToggle={() => toggleDone(selected, e.item.id)} />
            </React.Fragment>
          ))}
        </Card>
      </View>
    ) : null;

  return (
    <Screen
      footer={
        // 구글 캘린더처럼 오른쪽 아래 + 버튼: 고른 날에 새 일정
        <View pointerEvents="box-none" style={{ alignItems: 'flex-end' }}>
          <Pressable
            onPress={() => router.push(`/item/new?on=${selected}` as never)}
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
      <Title sub="날짜를 누르면 아래에 그날 일정이 나와요">{kids.length > 1 ? `${child.name}의 달력` : '달력'}</Title>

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
      {entries.length ? (
        block(entries)
      ) : (
        <>
          <Muted>이 날은 일정이 없어요.</Muted>
          <Button label="이 날에 일정 넣기" icon="add" variant="outline" onPress={() => router.push(`/item/new?on=${selected}` as never)} style={{ marginTop: 12 }} />
        </>
      )}
      {/* + 버튼이 마지막 일정을 가리지 않게 */}
      <View style={{ height: 72 }} />

      <Modal visible={!!quick} transparent animationType="fade" onRequestClose={() => setQuick(null)}>
        <Pressable onPress={() => setQuick(null)} accessibilityLabel="닫기" style={{ flex: 1, backgroundColor: 'rgba(17,19,22,0.45)', justifyContent: 'flex-end' }}>
          <Pressable onPress={() => {}} style={{ backgroundColor: colors.card, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, paddingBottom: 32, gap: 10, width: '100%', maxWidth: 520, alignSelf: 'center' }}>
            <Text style={type.title}>{quickDay ? `${quickDay.getMonth() + 1}월 ${quickDay.getDate()}일(${WEEKDAY[quickDay.getDay()]})` : ''} 어떤 일정을 수정하거나 삭제할까요?</Text>
            {quickList.map((e) => {
              const [bg, ink] = KIND_TINT[e.item.kind];
              return (
                <View key={e.key} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Pressable
                    onPress={() => {
                      setQuick(null);
                      setAct({ item: e.item, day: quick! });
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={`${e.item.title} 고치기`}
                    style={({ pressed }) => ({ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 52, paddingHorizontal: 14, borderRadius: 14, backgroundColor: pressed ? colors.surface : bg })}
                  >
                    <Text style={[type.num, { width: 64, color: ink, fontWeight: '700' }]}>{e.time || '시간 자유'}</Text>
                    <Text numberOfLines={1} style={[type.body, { flex: 1, color: colors.ink, fontWeight: '600' }]}>{e.item.title}</Text>
                    <Icon name="create-outline" size={18} color={ink} />
                  </Pressable>
                  {/* 바로 삭제 (반복 일정이면 구글 캘린더처럼 범위를 물어봐요) */}
                  <Pressable
                    onPress={() => {
                      const k = quick!;
                      setQuick(null);
                      del(e.item, k);
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={`${e.item.title} 삭제`}
                    style={({ pressed }) => ({ width: 52, height: 52, borderRadius: 14, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.line, backgroundColor: pressed ? colors.surface : colors.card })}
                  >
                    <Icon name="trash-outline" size={20} color={colors.warn} />
                  </Pressable>
                </View>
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

      {/* 일정을 누르면 뜨는 창: 그날 하나만 바로 고치거나 뺄 수 있어요 */}
      <Modal visible={!!act} transparent animationType="fade" onRequestClose={() => setAct(null)}>
        <Pressable onPress={() => setAct(null)} accessibilityLabel="닫기" style={{ flex: 1, backgroundColor: 'rgba(17,19,22,0.45)', justifyContent: 'flex-end' }}>
          {act ? (() => {
            const { item, day } = act;
            const d = fromDateKey(day);
            const dayName = `${d.getMonth() + 1}월 ${d.getDate()}일(${WEEKDAY[d.getDay()]})`;
            const repeating = item.days.length > 0 || !!item.monthDays?.length;
            const close = () => setAct(null);
            const row = (icon: React.ComponentProps<typeof Icon>['name'], label: string, sub: string, onPress: () => void, danger?: boolean) => (
              <Pressable
                onPress={onPress}
                accessibilityRole="button"
                accessibilityLabel={label}
                style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingHorizontal: 14, borderRadius: 14, backgroundColor: pressed ? colors.surface : 'transparent' })}
              >
                <Icon name={icon} size={20} color={danger ? colors.warn : colors.text} />
                <View style={{ flex: 1 }}>
                  <Text style={[type.body, { fontWeight: '600', color: danger ? colors.warn : colors.ink }]}>{label}</Text>
                  {sub ? <Text style={type.caption}>{sub}</Text> : null}
                </View>
              </Pressable>
            );
            return (
              <Pressable onPress={() => {}} style={{ backgroundColor: colors.card, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, paddingBottom: 32, gap: 4, width: '100%', maxWidth: 520, alignSelf: 'center' }}>
                <Text style={type.title}>{item.title}</Text>
                <Muted style={{ marginBottom: 8 }}>{dayName}{item.start ? ` · ${item.start}` : ''}</Muted>
                {row('create-outline', '수정', repeating ? '저장할 때 이 일정만·향후·모두 중에서 골라요' : '', () => {
                  close();
                  router.push(`/item/${item.id}?on=${day}` as never);
                })}
                {row('trash-outline', '삭제', repeating ? '이 일정만·향후·모두 중에서 골라요' : '', () => {
                  close();
                  del(item, day);
                }, true)}
                {row('add-circle-outline', '이 날에 새 일정 넣기', '', () => {
                  close();
                  router.push(`/item/new?on=${day}` as never);
                })}
                <Button label="닫기" variant="outline" onPress={close} style={{ marginTop: 8 }} />
              </Pressable>
            );
          })() : null}
        </Pressable>
      </Modal>
      {askDel ? <ScopeDialog title="반복 일정 삭제" day={askDel.day} removing onCancel={() => setAskDel(null)} onConfirm={confirmDel} /> : null}
      {undo ? <Snackbar message={undo.msg} actionLabel="되돌리기" onAction={() => { undo.run(); setUndo(null); }} onTimeout={() => setUndo(null)} /> : null}
    </Screen>
  );
}
