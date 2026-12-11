import React, { useState } from 'react';
import { View } from 'react-native';
import { Card, colors, DateStrip, Divider, Muted, Screen, SectionTitle, Title, type, Text } from '../ui';
import { useKids } from '../store';
import { weekDays, weekKey } from '../rewards';
import { dateLabel, entriesOn, fromDateKey, toDateKey, toMin, WEEKDAY } from '../time';
import type { Entry } from '../types';
import { EntryRow, KidSwitcher } from './parts';

/**
 * 일주일 보기: 요일을 고르면 그날 일정을 오전·오후로 나눠 보여 줍니다.
 * 일정을 옮기거나 바꾸려면 일정을 눌러 고칩니다.
 */
export function WeekScreen() {
  const { items, done, toggleDone, kids, child } = useKids();
  const today = toDateKey(new Date());
  const days = weekDays(weekKey(today));
  const [selected, setSelected] = useState(today);
  const entries = entriesOn(items, selected);
  const am = entries.filter((e) => toMin(e.time) < 12 * 60);
  const pm = entries.filter((e) => toMin(e.time) >= 12 * 60);
  const checked = done[selected] ?? [];

  const block = (label: string, list: Entry[]) => (
    <View>
      <SectionTitle>{label}</SectionTitle>
      {list.length ? (
        <Card style={{ paddingVertical: 4 }}>
          {list.map((e, i) => (
            <React.Fragment key={e.key}>
              {i > 0 ? <Divider /> : null}
              <EntryRow entry={e} checked={checked.includes(e.item.id)} onToggle={() => toggleDone(selected, e.item.id)} />
            </React.Fragment>
          ))}
        </Card>
      ) : (
        <Muted>{label} 일정이 없어요.</Muted>
      )}
    </View>
  );

  return (
    <Screen>
      <KidSwitcher style={{ marginTop: 4 }} />
      <Title sub="요일을 누르면 그날 일정이 보여요">{kids.length > 1 ? `${child.name}의 일주일` : '일주일'}</Title>
      <View style={{ backgroundColor: colors.card, borderRadius: 20, padding: 10, borderWidth: 1, borderColor: colors.line, marginTop: 6 }}>
        <DateStrip
          days={days.map((k) => ({ key: k, weekday: WEEKDAY[fromDateKey(k).getDay()], day: String(fromDateKey(k).getDate()), isToday: k === today }))}
          selected={selected}
          onSelect={setSelected}
        />
      </View>
      <Text style={[type.title, { marginTop: 18 }]}>{dateLabel(selected)}</Text>
      {block('오전', am)}
      {block('오후', pm)}
    </Screen>
  );
}
