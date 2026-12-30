import React, { useMemo, useState } from 'react';
import { TextInput, View } from 'react-native';
import { wonBig } from '../insight';
import { durationLabel, sinceLabel, spendLabel, spendOf, type SpendRow } from '../spend';
import { won } from '../standards';
import { useKids } from '../store';
import { Button, Card, Chip, colors, Disclosure, inputStyle, Muted, Row, type, Text } from '../ui';

type View_ = 'year' | 'total';

/** 학원별 지출 포트폴리오: 올해(1~12월) 또는 지금까지 누적을 학원마다 색으로 나눠 보여 줘요 */
export function SpendCard() {
  const { items, saveItem, settings, activeId } = useKids();
  const budget = settings.feeBudget?.[activeId] ?? 0;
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

      {mode === 'year' ? <MonthColumns rows={sp.rows} byMonth={sp.byMonth} thisMonth={sp.thisMonth} budget={budget} /> : null}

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
        지금 학원비로 계산한 어림값이에요(영수증과 다를 수 있어요).
        {mode === 'year' ? ' 연한 색은 앞으로 낼 예상이에요.' : ''}
        {missingSince ? ` 시작한 달이 없는 ${missingSince}곳은 이번 달부터 셌어요.` : ''}
      </Muted>
    </Card>
  );
}

/** 올해 달마다 쌓은 막대 (1~12월). 지난달까지는 진하게, 앞으로는 연하게 */
function MonthColumns({ rows, byMonth, thisMonth, budget = 0 }: { rows: SpendRow[]; byMonth: number[]; thisMonth: number; budget?: number }) {
  const max = Math.max(...byMonth, budget, 1);
  const H = 110;
  return (
    <View style={{ gap: 6 }}>
      {budget > 0 ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 6 }} accessible accessibilityLabel={`점선은 한 달 예산 ${wonBig(budget)}`}>
          <View style={{ width: 18, borderTopWidth: 1.5, borderStyle: 'dashed', borderColor: colors.ink }} />
          <Text style={[type.caption, { fontSize: 12, color: colors.text }]}>예산 {wonBig(budget)}</Text>
        </View>
      ) : null}
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: H, gap: 4 }}>
        {budget > 0 ? (
          <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: (budget / max) * H, borderTopWidth: 1.5, borderStyle: 'dashed', borderColor: colors.ink, zIndex: 2 }} />
        ) : null}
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

/** 수업 한 번에 드는 어림값: 매주면 한 달 4.3주로, 매달이면 그달 횟수로 나눠요 */
export function perSession(it: { fee?: number; days: number[]; monthDays?: number[] }): number | null {
  if (!it.fee) return null;
  if (it.days.length) return Math.round(it.fee / (it.days.length * 4.345) / 100) * 100;
  if (it.monthDays?.length) return Math.round(it.fee / it.monthDays.length / 100) * 100;
  return null;
}


/**
 * 우리 집 교육비 한눈에: 이번 달 교육비 · 한 달 예산 · 학원별 비율과 1회당 금액 · 이대로 계속하면.
 * 차·시계 같은 재미 비유는 맨 아래 '재미로 보기'에 접어 둬요 (fun).
 */
export function FeeOverviewCard({ ageYears, future, fun }: { ageYears: number; future: { label: string; total: number }[]; fun: React.ReactNode }) {
  const { items, settings, setSettings, activeId } = useKids();
  const sp = useMemo(() => spendOf(items), [items]);
  const budget = settings.feeBudget?.[activeId] ?? 0;
  const [pick, setPick] = useState(false);
  const [draft, setDraft] = useState('');
  const [showFun, setShowFun] = useState(false); // '더 보기': 1회 금액·이대로 계속하면·예산·재미로 보기
  const draftWon = Math.round(Number(draft.replace(/[^0-9.]/g, '')) * 10000) || 0;
  const openPick = () => {
    setDraft(budget ? String(budget / 10000) : '');
    setPick(!pick);
  };
  const setBudget = (n: number) => {
    const next = { ...(settings.feeBudget ?? {}) };
    if (n > 0) next[activeId] = n;
    else delete next[activeId];
    setSettings({ ...settings, feeBudget: next });
    setPick(false);
  };

  if (!sp.rows.length) {
    return (
      <Card style={{ gap: 6 }}>
        <Text style={type.label}>학원비를 넣으면 한눈에 보여 드려요</Text>
        <Muted>유치원·학원·학습지 일정을 눌러 한 달 비용을 넣으면, 이번 달 교육비와 학원별 비율, 1회당 금액을 그래프로 보여 드려요.</Muted>
      </Card>
    );
  }
  const m = sp.monthly;
  const over = budget > 0 ? m - budget : 0;
  // 짧게: '3년 뒤'는 빼고 가까운 시점 3개만 (예: 1년 뒤 · 초등 입학 · 초등 졸업)
  const shown = (future.length > 3 ? future.filter((f) => f.label !== '3년 뒤') : future).slice(0, 3);
  const maxFuture = Math.max(...shown.map((f) => f.total), 1);
  void ageYears;

  return (
    <Card style={{ gap: 16 }}>
      <View style={{ gap: 2 }}>
        <Text style={type.caption}>이번 달 교육비</Text>
        <Text style={[type.display, type.num, { fontSize: 30, lineHeight: 38 }]}>{wonBig(m)}</Text>
        <Text style={type.caption}>
          {sp.rows.length}곳 · 1년이면 {wonBig(m * 12)}
        </Text>
      </View>

      {/* 한 달 예산: 정하면 막대와 함께 넘었는지 보여 줘요 */}
      {budget > 0 ? (
        <View style={{ gap: 6 }}>
          <View style={{ height: 12, borderRadius: 6, backgroundColor: colors.surface, overflow: 'hidden' }} accessible accessibilityLabel={`예산 ${wonBig(budget)} 중 ${wonBig(m)}`}>
            <View style={{ width: `${Math.min(100, (m / budget) * 100)}%`, height: '100%', backgroundColor: over > 0 ? '#E07A5F' : '#7FA06B', borderRadius: 6 }} />
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={[type.caption, { flex: 1, color: over > 0 ? '#B4483A' : '#4A6B3A', fontWeight: '700' }]}>
              {over > 0 ? `예산 ${wonBig(budget)}보다 ${wonBig(over)} 많아요` : over === 0 ? `예산 ${wonBig(budget)}에 딱 맞아요` : `예산 ${wonBig(budget)}까지 ${wonBig(-over)} 남았어요`}
            </Text>
            <Text onPress={openPick} style={[type.caption, { color: colors.primaryInk, fontWeight: '800' }]} accessibilityRole="button">
              {pick ? '닫기' : '예산 바꾸기'}
            </Text>
          </View>
        </View>
      ) : showFun ? (
        <Text onPress={openPick} style={[type.caption, { color: colors.primaryInk, fontWeight: '800' }]} accessibilityRole="button">
          {pick ? '닫기' : '+ 한 달 예산 정하기'}
        </Text>
      ) : null}
      {pick ? (
        <View style={{ gap: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <TextInput
              value={draft}
              onChangeText={(t) => setDraft(t.replace(/[^0-9.]/g, '').slice(0, 6))}
              keyboardType="decimal-pad"
              placeholder="예: 70"
              placeholderTextColor={colors.placeholder}
              accessibilityLabel="한 달 예산 (만 원)"
              onSubmitEditing={() => draftWon > 0 && setBudget(draftWon)}
              style={[inputStyle, { flex: 1, minWidth: 0, width: 0, fontSize: 18, fontWeight: '700' }]}
            />
            <Text style={type.label}>만 원</Text>
            <Button label="정하기" onPress={() => setBudget(draftWon)} disabled={draftWon <= 0} style={{ minHeight: 48, paddingHorizontal: 18 }} />
          </View>
          {draftWon > 0 ? <Muted>한 달 {wonBig(draftWon)}으로 정해요.</Muted> : <Muted>한 달에 쓰고 싶은 교육비를 만 원 단위로 적어 주세요.</Muted>}
          {budget > 0 ? <Text onPress={() => setBudget(0)} style={[type.caption, { color: colors.muted, fontWeight: '700' }]} accessibilityRole="button">예산 없애기</Text> : null}
        </View>
      ) : null}

      {/* 학원별 비율 + 1회당 금액 */}
      <View style={{ flexDirection: 'row', height: 18, borderRadius: 9, overflow: 'hidden', backgroundColor: colors.surface }} accessible accessibilityLabel={`학원별 비율: ${sp.rows.map((r) => `${r.item.title} ${Math.round((r.monthly / m) * 100)}%`).join(', ')}`}>
        {sp.rows.map((r) => (
          <View key={r.item.id} style={{ flex: r.monthly, backgroundColor: r.color }} />
        ))}
      </View>
      <View style={{ gap: 10 }}>
        {sp.rows.map((r) => {
          const one = perSession(r.item);
          return (
            <View key={r.item.id} style={{ gap: 2 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: r.color }} />
                <Text style={[type.label, { flex: 1 }]} numberOfLines={1}>
                  {spendLabel(r.item)}
                </Text>
                <Text style={[type.label, type.num]}>{won(r.monthly)}</Text>
              </View>
              {showFun ? <Text style={[type.caption, { paddingLeft: 22 }]}>
                {Math.round((r.monthly / m) * 100)}%{one ? ` · 1회 약 ${won(one)}` : ''}
                {r.item.days.length ? ` (주 ${r.item.days.length}회)` : r.item.monthDays?.length ? ` (한 달 ${r.item.monthDays.length}회)` : ''}
              </Text> : null}
            </View>
          );
        })}
      </View>

      {/* 이대로 계속하면: 시점마다 모이는 금액 막대 */}
      {showFun && shown.length ? (
        <View style={{ gap: 8 }}>
          <Text style={type.label}>이대로 계속하면</Text>
          {shown.map((f) => (
            <View key={f.label} style={{ gap: 4 }} accessible accessibilityLabel={`${f.label} ${wonBig(f.total)}`}>
              <View style={{ flexDirection: 'row' }}>
                <Text style={[type.caption, { flex: 1 }]}>{f.label}</Text>
                <Text style={[type.caption, type.num, { color: colors.text, fontWeight: '700' }]}>{wonBig(f.total)}</Text>
              </View>
              <View style={{ height: 8, borderRadius: 4, backgroundColor: colors.surface, overflow: 'hidden' }}>
                <View style={{ width: `${Math.max(2, (f.total / maxFuture) * 100)}%`, height: '100%', backgroundColor: '#5E8FB0', borderRadius: 4 }} />
              </View>
            </View>
          ))}
        </View>
      ) : null}

      {showFun ? <Muted>지금 학원비가 그대로 이어진다고 본 어림값이에요. 1회 금액은 한 달을 4.3주로 나눴어요.</Muted> : null}
      {showFun ? fun : null}
      <Disclosure open={showFun} onPress={() => setShowFun(!showFun)} label="예산 · 1회 금액 · 이대로 계속하면" openLabel="접기" />
    </Card>
  );
}
