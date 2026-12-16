import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { wonBig } from '../insight';
import { durationLabel, sinceLabel, spendLabel, spendOf, type SpendRow } from '../spend';
import { won } from '../standards';
import { useKids } from '../store';
import { Button, Card, Chip, colors, Muted, Row, type, Text } from '../ui';

type View_ = 'year' | 'total';

/** 학원별 지출 포트폴리오: 올해(1~12월) 또는 지금까지 누적을 학원마다 색으로 나눠 보여 줘요 */
export function SpendCard() {
  const { items, saveItem } = useKids();
  const sp = useMemo(() => spendOf(items), [items]);
  const [mode, setMode] = useState<View_>('year');
  const [editId, setEditId] = useState<string | null>(null);

  if (!sp.rows.length) {
    return (
      <Card style={{ gap: 6 }}>
        <Text style={type.label}>아직 학원비를 넣은 일정이 없어요</Text>
        <Muted>유치원·학원·학습지 일정을 눌러 한 달 비용을 넣으면, 학원별로 올해 지출과 누적 지출을 그래프로 보여 드려요.</Muted>
      </Card>
    );
  }

  const amountOf = (r: SpendRow) => (mode === 'year' ? r.year : r.total);
  const whole = mode === 'year' ? sp.year : sp.total;
  const missingSince = sp.rows.filter((r) => !r.sinceSet).length;

  return (
    <Card style={{ gap: 16 }}>
      <Row>
        <Chip label={`올해 (${sp.thisYear}년)`} selected={mode === 'year'} onPress={() => setMode('year')} />
        <Chip label="지금까지 누적" selected={mode === 'total'} onPress={() => setMode('total')} />
      </Row>

      <View style={{ gap: 2 }}>
        <Text style={type.caption}>{mode === 'year' ? `${sp.thisYear}년 1~12월 학원비 (예상)` : '다니기 시작한 달부터 지금까지'}</Text>
        <Text style={[type.display, type.num, { fontSize: 30, lineHeight: 38 }]}>{wonBig(whole)}</Text>
        <Text style={type.caption}>
          한 달 {wonBig(sp.monthly)} · {sp.rows.length}곳
        </Text>
      </View>

      {/* 포트폴리오 막대: 학원마다 차지하는 비율 */}
      <View style={{ flexDirection: 'row', height: 18, borderRadius: 9, overflow: 'hidden', backgroundColor: colors.surface }} accessible accessibilityLabel={`학원별 비율: ${sp.rows.map((r) => `${r.item.title} ${whole ? Math.round((amountOf(r) / whole) * 100) : 0}%`).join(', ')}`}>
        {sp.rows.map((r) => (amountOf(r) > 0 ? <View key={r.item.id} style={{ flex: amountOf(r), backgroundColor: r.color }} /> : null))}
      </View>

      {mode === 'year' ? <MonthColumns rows={sp.rows} byMonth={sp.byMonth} thisMonth={sp.thisMonth} /> : null}

      <View style={{ gap: 12 }}>
        {sp.rows.map((r) => {
          const pct = whole ? Math.round((amountOf(r) / whole) * 100) : 0;
          return (
            <View key={r.item.id} style={{ gap: 6 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: r.color }} />
                <Text style={[type.label, { flex: 1 }]} numberOfLines={1}>
                  {spendLabel(r.item)}
                </Text>
                <Text style={[type.label, type.num]}>{wonBig(amountOf(r))}</Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 22 }}>
                <View style={{ flex: 1 }}>
                  <Text style={type.caption}>
                    한 달 {won(r.monthly)} · {pct}%
                  </Text>
                  {mode === 'total' ? <Text style={type.caption}>{r.sinceSet ? `${sinceLabel(r.since)}부터 · ${durationLabel(r.months)}` : '시작한 달 입력 전'}</Text> : null}
                </View>
                <Text onPress={() => setEditId(editId === r.item.id ? null : r.item.id)} style={[type.caption, { color: colors.primaryInk, fontWeight: '800' }]} accessibilityRole="button">
                  {editId === r.item.id ? '닫기' : r.sinceSet ? '시작한 달 바꾸기' : '시작한 달 넣기'}
                </Text>
              </View>
              {editId === r.item.id ? (
                <SincePicker
                  value={r.sinceSet ? r.since : null}
                  onPick={(since) => {
                    saveItem({ ...r.item, since });
                    setEditId(null);
                  }}
                />
              ) : null}
            </View>
          );
        })}
      </View>

      <Muted>
        지금 한 달 비용이 그 기간 동안 같았다고 보고 계산한 어림값이에요. 영수증 금액과 다를 수 있어요.
        {mode === 'year' ? ' 이번 달 뒤는 지금처럼 다닌다고 보고 연한 색으로 보여 줘요.' : ''}
        {missingSince ? ` 시작한 달을 넣지 않은 ${missingSince}곳은 이번 달부터로 계산했어요.` : ''}
      </Muted>
    </Card>
  );
}

/** 올해 달마다 쌓은 막대 (1~12월). 지난달까지는 진하게, 앞으로는 연하게 */
function MonthColumns({ rows, byMonth, thisMonth }: { rows: SpendRow[]; byMonth: number[]; thisMonth: number }) {
  const max = Math.max(...byMonth, 1);
  const H = 110;
  return (
    <View style={{ gap: 6 }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: H, gap: 4 }}>
        {byMonth.map((sum, m) => (
          <View key={m} style={{ flex: 1, height: (sum / max) * H, borderRadius: 4, overflow: 'hidden', opacity: m > thisMonth ? 0.4 : 1, flexDirection: 'column-reverse' }} accessible accessibilityLabel={`${m + 1}월 ${wonBig(sum)}`}>
            {rows.map((r) => (r.byMonth[m] ? <View key={r.item.id} style={{ flex: r.byMonth[m], backgroundColor: r.color }} /> : null))}
          </View>
        ))}
      </View>
      <View style={{ flexDirection: 'row', gap: 4 }}>
        {byMonth.map((_, m) => (
          <Text key={m} style={[type.caption, { flex: 1, textAlign: 'center', fontSize: 11, fontWeight: m === thisMonth ? '800' : '400', color: m === thisMonth ? colors.text : colors.muted }]}>
            {m + 1}
          </Text>
        ))}
      </View>
    </View>
  );
}

/** 다니기 시작한 달 고르기: 연도 → 달 */
function SincePicker({ value, onPick }: { value: string | null; onPick: (since: string) => void }) {
  const now = new Date();
  const [year, setYear] = useState(value ? Number(value.slice(0, 4)) : now.getFullYear());
  const years = Array.from({ length: 6 }, (_, i) => now.getFullYear() - 5 + i);
  const lastMonth = year === now.getFullYear() ? now.getMonth() + 1 : 12;
  return (
    <View style={{ gap: 8, paddingLeft: 22 }}>
      <Row>
        {years.map((y) => (
          <Chip key={y} label={`${y}년`} selected={year === y} onPress={() => setYear(y)} />
        ))}
      </Row>
      <Row>
        {Array.from({ length: lastMonth }, (_, i) => i + 1).map((m) => {
          const k = `${year}-${String(m).padStart(2, '0')}`;
          return <Chip key={k} label={`${m}월`} selected={value === k} onPress={() => onPick(k)} />;
        })}
      </Row>
      {value ? null : <Button label="이번 달부터 다녔어요" variant="outline" onPress={() => onPick(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`)} />}
    </View>
  );
}
