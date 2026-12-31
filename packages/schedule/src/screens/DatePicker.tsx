import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { holidayName } from '../holidays';
import { fromDateKey, toDateKey, WEEKDAY } from '../time';
import { colors, IconButton, type, Text } from '../ui';

const ORDER = [0, 1, 2, 3, 4, 5, 6]; // 보통 달력처럼 일요일부터

/** 달력에서 날짜 하나 고르기 (‹ › 로 달을 넘겨요) */
export function DatePicker({ value, onPick }: { value?: string; onPick: (dateKey: string) => void }) {
  const picked = value ? fromDateKey(value) : new Date();
  const [month, setMonth] = useState(new Date(picked.getFullYear(), picked.getMonth(), 1));
  const today = toDateKey(new Date());
  const y = month.getFullYear();
  const m = month.getMonth();
  const lead = month.getDay(); // 1일 앞 빈칸 (일요일 시작)
  const last = new Date(y, m + 1, 0).getDate();
  const cells = [...Array.from({ length: lead }, () => 0), ...Array.from({ length: last }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(0);

  return (
    <View style={{ gap: 6 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <IconButton name="chevron-back" label="지난달" color={colors.ink} onPress={() => setMonth(new Date(y, m - 1, 1))} />
        <Text style={type.label}>
          {y}년 {m + 1}월
        </Text>
        <IconButton name="chevron-forward" label="다음 달" color={colors.ink} onPress={() => setMonth(new Date(y, m + 1, 1))} />
      </View>
      <View style={{ flexDirection: 'row' }}>
        {ORDER.map((d) => (
          <Text key={d} style={[type.caption, { flex: 1, textAlign: 'center', color: d === 0 ? colors.warn : d === 6 ? colors.primary : colors.muted }]}>
            {WEEKDAY[d]}
          </Text>
        ))}
      </View>
      <View>
        {Array.from({ length: Math.ceil(cells.length / 7) }, (_, w) => (
        <View key={`w${w}`} style={{ flexDirection: 'row' }}>
        {Array.from({ length: 7 }, (_, j) => cells[w * 7 + j] ?? 0).map((day, j) => {
          const i = w * 7 + j;
          if (!day) return <View key={`e${i}`} style={{ flex: 1, height: 42 }} />;
          const key = toDateKey(new Date(y, m, day));
          const on = key === value;
          const hol = holidayName(key);
          // 보통 달력처럼 일요일·공휴일은 빨강, 토요일은 파랑
          const dayColor = on ? '#fff' : hol || j === 0 ? colors.warn : j === 6 ? colors.primary : colors.text;
          return (
            <Pressable
              key={key}
              onPress={() => onPick(key)}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              accessibilityLabel={`${m + 1}월 ${day}일${hol ? ` ${hol}` : ''}`}
              style={{ flex: 1, height: 42, alignItems: 'center', justifyContent: 'center' }}
            >
              <View style={{ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? colors.ink : 'transparent', borderWidth: key === today && !on ? 1.5 : 0, borderColor: colors.line }}>
                <Text style={[type.body, { color: dayColor, fontWeight: on ? '700' : '400' }]}>{day}</Text>
              </View>
            </Pressable>
          );
        })}
        </View>
        ))}
      </View>
    </View>
  );
}

/** 매달 반복할 날 고르기 (1~31일, 여러 개) */
export function MonthDayPicker({ value, onChange }: { value: number[]; onChange: (v: number[]) => void }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
      {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => {
        const on = value.includes(d);
        return (
          <Pressable
            key={d}
            onPress={() => onChange(on ? value.filter((x) => x !== d) : [...value, d].sort((a, b) => a - b))}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            accessibilityLabel={`매달 ${d}일`}
            style={{ width: `${Math.floor(10000 / 7) / 100}%`, height: 42, alignItems: 'center', justifyContent: 'center' }}
          >
            <View style={{ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? colors.ink : colors.surface }}>
              <Text style={[type.body, { color: on ? '#fff' : colors.text, fontWeight: on ? '700' : '400' }]}>{d}</Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}
