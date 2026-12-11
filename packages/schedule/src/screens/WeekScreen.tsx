import * as Haptics from 'expo-haptics';
import React, { useRef, useState } from 'react';
import { Animated, PanResponder, Platform, View } from 'react-native';
import { Card, colors, DateStrip, DISPLAY, Divider, Icon, Muted, Screen, SectionTitle, Snackbar, Title, type, Text } from '../ui';
import { useKids } from '../store';
import { weekDays, weekKey } from '../rewards';
import { dateLabel, entriesOn, fromDateKey, fromMin, toDateKey, toMin, WEEKDAY } from '../time';
import type { Entry, Item } from '../types';
import { EntryRow, KidSwitcher } from './parts';

type Rect = { x: number; y: number; w: number; h: number };
/** 화면 위치를 잴 수 있는 요소 */
type Host = { measureInWindow: (cb: (x: number, y: number, w: number, h: number) => void) => void };
type Target = { kind: 'day'; key: string } | { kind: 'row'; id: string };

const HANDLE = 28;
const inside = (r: Rect, x: number, y: number) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
const measure = (v: Host | null) =>
  new Promise<Rect | null>((res) => (v ? v.measureInWindow((x, y, w, h) => res({ x, y, w, h })) : res(null)));

/** 시작·끝·셔틀 시간을 함께 옮깁니다 (하루 안에서만). */
function shiftItem(item: Item, newStart: string): Item {
  const d = toMin(newStart) - toMin(item.start);
  const mv = (t?: string) => (t ? fromMin(Math.min(23 * 60 + 59, Math.max(0, toMin(t) + d))) : t);
  const s = item.shuttle;
  return { ...item, start: newStart, end: mv(item.end), shuttle: s ? { ...s, pickupTime: mv(s.pickupTime), dropTime: mv(s.dropTime) } : s };
}

/**
 * 일주일 보기: 요일을 고르면 오전·오후로 나눠 보여 줍니다.
 * 일정 왼쪽 손잡이(≡)를 끌어서
 * - 위쪽 요일 칸에 놓으면 그 요일로 옮기고,
 * - 다른 일정 위에 놓으면 두 일정의 시간(순서)을 바꿉니다.
 * 바꾼 뒤에는 '되돌리기'로 바로 되돌릴 수 있습니다.
 */
export function WeekScreen() {
  const { items, done, toggleDone, saveItem, kids, child } = useKids();
  const today = toDateKey(new Date());
  const days = weekDays(weekKey(today));
  const [selected, setSelected] = useState(today);
  const entries = entriesOn(items, selected);
  const am = entries.filter((e) => toMin(e.time) < 12 * 60);
  const pm = entries.filter((e) => toMin(e.time) >= 12 * 60);
  const checked = done[selected] ?? [];

  // ── 끌어다 놓기 ──
  const root = useRef<Host>(null);
  const dayViews = useRef(new Map<string, Host | null>());
  const rowViews = useRef(new Map<string, Host | null>());
  const rects = useRef<{ target: Target; r: Rect }[]>([]);
  const origin = useRef({ x: 0, y: 0 });
  const pos = useRef(new Animated.ValueXY()).current;
  const [drag, setDrag] = useState<{ item: Item; time: string } | null>(null);
  const [hover, setHover] = useState<Target | null>(null);
  const hoverRef = useRef<Target | null>(null);
  const [undo, setUndo] = useState<{ message: string; before: Item[] } | null>(null);

  const startDrag = async (entry: Entry, pageX: number, pageY: number) => {
    if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
    const rootRect = await measure(root.current);
    origin.current = { x: rootRect?.x ?? 0, y: rootRect?.y ?? 0 };
    const list: { target: Target; r: Rect }[] = [];
    for (const [key, v] of dayViews.current) {
      const r = await measure(v);
      if (r) list.push({ target: { kind: 'day', key }, r });
    }
    for (const [id, v] of rowViews.current) {
      const r = await measure(v);
      if (r && id !== entry.item.id) list.push({ target: { kind: 'row', id }, r });
    }
    rects.current = list;
    pos.setValue({ x: pageX - origin.current.x, y: pageY - origin.current.y });
    setDrag({ item: entry.item, time: entry.time });
  };

  const moveDrag = (x: number, y: number) => {
    pos.setValue({ x: x - origin.current.x, y: y - origin.current.y });
    const hit = rects.current.find((t) => inside(t.r, x, y))?.target ?? null;
    const prev = hoverRef.current;
    const same = prev && hit && (prev.kind === 'day' ? hit.kind === 'day' && hit.key === prev.key : hit.kind === 'row' && hit.id === prev.id);
    if (!same && (prev || hit)) {
      hoverRef.current = hit;
      setHover(hit);
      if (hit && Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
    }
  };

  const drop = (item: Item) => {
    const t = hoverRef.current;
    hoverRef.current = null;
    setHover(null);
    setDrag(null);
    if (!t) return;
    if (t.kind === 'day') {
      if (t.key === selected) return;
      const fromDay = fromDateKey(selected).getDay();
      const toDay = fromDateKey(t.key).getDay();
      if (item.days.length) {
        if (item.days.includes(toDay)) {
          setUndo({ message: `${item.title}은(는) 이미 ${WEEKDAY[toDay]}요일에도 있어요`, before: [] });
          return;
        }
        saveItem({ ...item, days: [...item.days.filter((d) => d !== fromDay), toDay].sort() });
      } else {
        saveItem({ ...item, date: t.key });
      }
      setUndo({ message: `${item.title} → ${WEEKDAY[toDay]}요일로 옮겼어요`, before: [item] });
      setSelected(t.key);
      return;
    }
    const other = items.find((i) => i.id === t.id);
    if (!other) return;
    saveItem(shiftItem(item, other.start));
    saveItem(shiftItem(other, item.start));
    setUndo({ message: `${item.title} ↔ ${other.title} 시간을 바꿨어요`, before: [item, other] });
  };

  const makeHandle = (entry: Entry) => {
    const responder = PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => startDrag(entry, e.nativeEvent.pageX, e.nativeEvent.pageY),
      onPanResponderMove: (_, g) => moveDrag(g.moveX, g.moveY),
      onPanResponderRelease: () => drop(entry.item),
      onPanResponderTerminate: () => {
        hoverRef.current = null;
        setHover(null);
        setDrag(null);
      },
    });
    return (
      <View
        {...responder.panHandlers}
        accessibilityLabel={`${entry.item.title} 끌어서 옮기기`}
        accessibilityHint="요일 칸에 놓으면 그 요일로, 다른 일정 위에 놓으면 시간을 바꿔요"
        style={[{ width: HANDLE, height: 44, alignItems: 'center', justifyContent: 'center', marginLeft: -6 }, Platform.OS === 'web' && ({ cursor: 'grab', touchAction: 'none', userSelect: 'none' } as object)]}
      >
        <Icon name="reorder-three" size={24} color={drag?.item.id === entry.item.id ? colors.primary : colors.faint} />
      </View>
    );
  };

  const block = (label: string, list: Entry[]) => (
    <View>
      <SectionTitle>{label}</SectionTitle>
      {list.length ? (
        <Card style={{ paddingVertical: 4 }}>
          {list.map((e, i) => {
            const main = e.role === 'main';
            const isHover = hover?.kind === 'row' && hover.id === e.item.id && main;
            const isDragged = drag?.item.id === e.item.id;
            return (
              <React.Fragment key={e.key}>
                {i > 0 ? <Divider /> : null}
                <View
                  ref={(v) => {
                    if (main) rowViews.current.set(e.item.id, v as Host | null);
                  }}
                  style={[
                    { borderRadius: 12, marginHorizontal: -8, paddingHorizontal: 8 },
                    isHover && { backgroundColor: colors.primarySoft, borderWidth: 2, borderColor: colors.primary, borderStyle: 'dashed' },
                    isDragged && { opacity: 0.35 },
                  ]}
                >
                  <EntryRow
                    entry={e}
                    leading={main ? makeHandle(e) : <View style={{ width: HANDLE - 6 }} />}
                    checked={checked.includes(e.item.id)}
                    onToggle={() => toggleDone(selected, e.item.id)}
                    dateKey={selected}
                  />
                </View>
              </React.Fragment>
            );
          })}
        </Card>
      ) : (
        <Muted>{label} 일정이 없어요.</Muted>
      )}
    </View>
  );

  const hint =
    hover?.kind === 'day'
      ? `${WEEKDAY[fromDateKey(hover.key).getDay()]}요일로 옮기기`
      : hover?.kind === 'row'
        ? `${items.find((i) => i.id === hover.id)?.title ?? ''}와(과) 시간 바꾸기`
        : '요일 칸이나 다른 일정 위에 놓아요';

  return (
    <View ref={root as never} style={{ flex: 1 }}>
      <Screen
        scrollEnabled={!drag}
        stickyHeaderIndices={[1]}
        footer={
          undo ? (
            <Snackbar
              message={undo.message}
              actionLabel={undo.before.length ? '되돌리기' : '확인'}
              onAction={() => {
                undo.before.forEach(saveItem);
                setUndo(null);
              }}
              onTimeout={() => setUndo(null)}
            />
          ) : null
        }
      >
        <View>
          <KidSwitcher style={{ marginTop: 4 }} />
          <Title sub="≡ 손잡이를 끌어서 요일 칸에 놓으면 그 요일로, 다른 일정 위에 놓으면 시간이 바뀌어요">{kids.length > 1 ? `${child.name}의 일주일` : '일주일'}</Title>
        </View>
        {/* 요일 줄은 스크롤해도 위에 붙어 있어서, 아래쪽 일정도 바로 끌어다 놓을 수 있어요 */}
        <View style={{ backgroundColor: 'transparent', paddingVertical: 6, marginHorizontal: -20, paddingHorizontal: 20 }}>
        <View style={{ backgroundColor: colors.card, borderRadius: 20, padding: 10, borderWidth: 1, borderColor: colors.line }}>
          <DateStrip
            days={days.map((k) => ({ key: k, weekday: WEEKDAY[fromDateKey(k).getDay()], day: String(fromDateKey(k).getDate()), isToday: k === today }))}
            selected={selected}
            onSelect={setSelected}
            registerCell={(k, v) => dayViews.current.set(k, v as Host | null)}
            hoverKey={hover?.kind === 'day' ? hover.key : undefined}
          />
        </View>
        </View>
        <Text style={[type.title, { marginTop: 18 }]}>{dateLabel(selected)}</Text>
        {block('오전', am)}
        {block('오후', pm)}
      </Screen>

      {/* 손가락을 따라오는 일정 카드 */}
      {drag ? (
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            transform: [{ translateX: Animated.add(pos.x, -40) }, { translateY: Animated.add(pos.y, 28) }],
            backgroundColor: colors.primary,
            borderRadius: 16,
            paddingHorizontal: 16,
            paddingVertical: 10,
            minWidth: 200,
            shadowColor: '#000',
            shadowOpacity: 0.35,
            shadowRadius: 16,
            shadowOffset: { width: 0, height: 8 },
            elevation: 10,
            zIndex: 100,
          }}
        >
          <Text style={{ fontSize: 16, fontWeight: '700', color: colors.ink }}>
            {drag.time} {drag.item.title}
          </Text>
          <Text style={{ fontSize: 12, color: colors.ink, marginTop: 2 }}>{hint}</Text>
        </Animated.View>
      ) : null}
    </View>
  );
}
