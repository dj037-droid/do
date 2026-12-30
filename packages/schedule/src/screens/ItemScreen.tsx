import { router, Stack } from 'expo-router';
import React, { useState } from 'react';
import { Linking, Modal, Pressable, TextInput, View } from 'react-native';
import { Button, Card, Chip, colors, Disclosure, Icon, Muted, Row, Screen, SectionTitle, SPECIAL_DOT, Title, type, Text } from '../ui';
import { uid, useKids } from '../store';
import { addDays, dateLabel, entriesOn, occursOn, fromDateKey, KIND_LABEL, monthDaysLabel, readTime, timeWords, toDateKey, WEEKDAY } from '../time';
import { DatePicker, MonthDayPicker } from './DatePicker';
import { KINDER_EVENTS, SCHOOL_EVENTS } from './KidEvent';
import type { Item, Kind, Shuttle } from '../types';
import { REACTION_LABEL } from '../standards';

const KINDS: Kind[] = ['kinder', 'academy', 'study', 'other'];
const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];

function Field({
  label,
  value,
  onChange,
  placeholder,
  error,
  keyboard,
  onBlur,
  hideLabel,
}: {
  label: string;
  hideLabel?: boolean;
  value?: string;
  onChange: (v: string) => void;
  onBlur?: () => void;
  placeholder?: string;
  error?: boolean;
  keyboard?: 'default' | 'phone-pad' | 'numbers-and-punctuation' | 'number-pad';
}) {
  return (
    <View style={{ gap: 4, flex: 1, minWidth: 140 }}>
      {hideLabel ? null : <Text style={type.caption}>{label}</Text>}
      <TextInput
        value={value ?? ''}
        onChangeText={onChange}
        onBlur={onBlur}
        placeholder={placeholder}
        placeholderTextColor={colors.placeholder}
        keyboardType={keyboard ?? 'default'}
        accessibilityLabel={label}
        style={{
          minHeight: 46,
          borderWidth: 1,
          borderColor: error ? colors.warn : colors.line,
          borderRadius: 8,
          paddingHorizontal: 12,
          fontSize: 16,
          color: colors.ink,
          backgroundColor: colors.card,
        }}
      />
    </View>
  );
}

/** 적어 둔 번호로 바로 전화 걸기 */
function CallLink({ phone }: { phone?: string }) {
  const num = phone?.replace(/[^0-9+]/g, '');
  if (!num || num.length < 3) return null;
  return (
    <Pressable onPress={() => Linking.openURL(`tel:${num}`)} accessibilityRole="button" accessibilityLabel={`${phone} 전화 걸기`} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', minHeight: 36 }}>
      <Icon name="call" size={16} color={colors.primary} />
      <Text style={[type.caption, { color: colors.primary, fontWeight: '700' }]}>전화 걸기</Text>
    </Pressable>
  );
}

/** 한 일정 자세히 고치기 (학원 정보, 셔틀, 학습 내용까지) */
/** 일정 종류마다 비용 칸의 이름과 예시 */
const FEE_TEXT: Record<'kinder' | 'academy' | 'study', { title: string; label: string; placeholder: string; note: string }> = {
  kinder: {
    title: '원비 · 아이 반응',
    label: '한 달 원비 (원)',
    placeholder: '예: 영어유치원 1500000',
    note: '영어유치원처럼 원비가 있으면 적어 주세요. 학원 탭의 한 달 교육비에 함께 더해져요.',
  },
  academy: {
    title: '학원비 · 아이 반응',
    label: '한 달 학원비 (원)',
    placeholder: '예: 150000',
    note: '학원 탭에서 교육비 비중, 일주일 바깥 시간, 아이가 힘들어하는 학원을 알려 드려요. 한 달에 한 번 반응을 바꿔 주세요.',
  },
  study: {
    title: '비용 · 아이 반응',
    label: '한 달 비용 (원)',
    placeholder: '예: 화상영어 120000',
    note: '화상영어(줌 수업), 학습지처럼 회비가 있으면 적어 주세요. 학원 탭의 한 달 교육비에 함께 더해져요.',
  },
};

/** 버튼 칸 하나 (시·분 고르기) */
function Cell({ label, on, onPress, cols }: { label: string; on: boolean; onPress: () => void; cols: number }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={label} style={{ width: `${Math.floor(10000 / cols) / 100}%`, padding: 3 }}>
      <View style={{ height: 42, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? colors.ink : colors.surface }}>
        <Text style={[type.body, { color: on ? '#fff' : colors.text, fontWeight: on ? '700' : '500', fontVariant: ['tabular-nums'] }]}>{label}</Text>
      </View>
    </Pressable>
  );
}

/** 'HH:MM'에서 몇 분 앞뒤 (5분 단위로 맞춰요) */
const shift = (t: string | null | undefined, d: number): string | undefined => {
  if (!t) return undefined;
  const [h, m] = t.split(':').map(Number);
  const x = (((h * 60 + m + d) % 1440) + 1440) % 1440;
  const r = Math.round(x / 5) * 5;
  return `${String(Math.floor(r / 60) % 24).padStart(2, '0')}:${String(r % 60).padStart(2, '0')}`;
};

const MINUTES = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];
const hhmm = (h: number, m: number) => `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;

/**
 * 시간 칸: 키보드 없이 눌러서 골라요 (오전·오후 → 시 → 분). 가장 흔한 휴대폰 알람 방식이에요.
 * 1분 단위는 '− 1분 / + 1분' 또는 '숫자로 직접 적기'("4:37", "437", "4시 37분")로 넣어요.
 */
function TimeField({ label, value, onChange, error, optional, fallback }: { label: string; value?: string; onChange: (v: string) => void; placeholder?: string; error?: boolean; optional?: boolean; fallback?: string }) {
  const [open, setOpen] = useState(false);
  const [typing, setTyping] = useState(false);
  const t = readTime(value);
  const cur = t ?? fallback ?? '15:00';
  const [h, m] = cur.split(':').map(Number);
  const pm = h >= 12;
  const h12 = h % 12 === 0 ? 12 : h % 12;
  const pick = (nh: number, nm: number) => onChange(hhmm(nh, nm));
  const to24 = (hour12: number, isPm: boolean) => (hour12 % 12) + (isPm ? 12 : 0);

  return (
    <View style={{ flexGrow: 1, flexBasis: open ? '100%' : 140, gap: 6 }}>
      <Text style={type.caption}>{label}</Text>
      {typing ? (
        <View style={{ gap: 4 }}>
          <Field hideLabel label={`${label} 직접 적기`} value={value} onChange={onChange} onBlur={() => t && t !== value && onChange(t)} placeholder="예: 4:37, 437, 4시 37분" error={error} keyboard="numbers-and-punctuation" />
          {t ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text style={[type.caption, { color: colors.text, fontWeight: '700' }]}>{timeWords(t)}</Text>
              <Text onPress={() => onChange(hhmm((h + 12) % 24, m))} accessibilityRole="button" style={[type.caption, { color: colors.primaryInk, fontWeight: '800' }]}>
                {pm ? '오전으로 바꾸기' : '오후로 바꾸기'}
              </Text>
            </View>
          ) : value?.trim() ? (
            <Text style={[type.caption, { color: colors.warn }]}>4:37, 4시 37분처럼 적어 주세요</Text>
          ) : null}
        </View>
      ) : (
        <Pressable
          onPress={() => {
            if (!t) onChange(cur);
            setOpen(!open);
          }}
          accessibilityRole="button"
          accessibilityLabel={`${label} ${t ? timeWords(t) : '고르기'}`}
          style={{ minHeight: 46, borderWidth: open ? 1.5 : 1, borderColor: error ? colors.warn : open ? colors.ink : colors.line, borderRadius: 8, paddingHorizontal: 12, justifyContent: 'center', backgroundColor: colors.card }}
        >
          <Text style={[type.body, { fontSize: 17, fontWeight: t ? '700' : '400', color: t ? colors.ink : colors.placeholder }]}>{t ? timeWords(t) : '눌러서 고르기'}</Text>
        </Pressable>
      )}
      {open && !typing ? (
        <View style={{ gap: 8, paddingVertical: 4 }}>
          <View style={{ flexDirection: 'row', marginHorizontal: -3 }}>
            <Cell label="오전" on={!pm} cols={2} onPress={() => pick(to24(h12, false), m)} />
            <Cell label="오후" on={pm} cols={2} onPress={() => pick(to24(h12, true), m)} />
          </View>
          <Text style={type.caption}>시</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -3 }}>
            {Array.from({ length: 12 }, (_, i) => i + 1).map((x) => (
              <Cell key={x} label={`${x}`} on={x === h12} cols={6} onPress={() => pick(to24(x, pm), m)} />
            ))}
          </View>
          <Text style={type.caption}>분</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -3 }}>
            {MINUTES.map((x) => (
              <Cell key={x} label={String(x).padStart(2, '0')} on={x === m} cols={6} onPress={() => pick(h, x)} />
            ))}
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Pressable onPress={() => pick(Math.floor((((h * 60 + m - 1) % 1440) + 1440) % 1440 / 60), (((m - 1) % 60) + 60) % 60)} accessibilityRole="button" accessibilityLabel="1분 빼기" style={{ flex: 1, height: 42, borderRadius: 10, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={type.label}>− 1분</Text>
            </Pressable>
            <Text style={[type.label, { flex: 1.2, textAlign: 'center', fontVariant: ['tabular-nums'] }]}>{timeWords(cur)}</Text>
            <Pressable onPress={() => pick(Math.floor(((h * 60 + m + 1) % 1440) / 60), (m + 1) % 60)} accessibilityRole="button" accessibilityLabel="1분 더하기" style={{ flex: 1, height: 42, borderRadius: 10, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={type.label}>+ 1분</Text>
            </Pressable>
          </View>
          <Button label="확인" onPress={() => setOpen(false)} />
          {optional ? (
            <Text
              onPress={() => {
                onChange('');
                setOpen(false);
              }}
              accessibilityRole="button"
              style={[type.caption, { color: colors.muted, fontWeight: '700', textAlign: 'center' }]}
            >
              시간 지우기
            </Text>
          ) : null}
        </View>
      ) : null}
      <Text
        onPress={() => {
          setTyping(!typing);
          setOpen(false);
        }}
        accessibilityRole="button"
        style={[type.caption, { color: colors.primaryInk, fontWeight: '700' }]}
      >
        {typing ? '눌러서 고르기로' : '숫자로 직접 적기'}
      </Text>
    </View>
  );
}

/** 고른 날에 이미 있는 다른 일정 (겹치지 않게 보면서 넣어요) */
function AlreadyThere({ it, repeat, items, startOpen }: { it: Item; repeat: 'week' | 'month' | 'once'; items: Item[]; startOpen: boolean }) {
  const [open, setOpen] = useState(startOpen);
  const others = items.filter((x) => x.id !== it.id);
  const now = new Date();
  // 보여 줄 날짜: 매주 → 고른 요일마다 다가오는 날, 매달 → 다가오는 그 날짜(최대 3개), 하루만 → 그 날
  let keys: string[] = [];
  if (repeat === 'week') {
    keys = DAY_ORDER.filter((d) => it.days.includes(d)).map((d) => toDateKey(addDays(now, (d - now.getDay() + 7) % 7)));
  } else if (repeat === 'month') {
    for (let i = 0; i < 62 && keys.length < 3; i++) {
      const d = addDays(now, i);
      const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
      if ((it.monthDays ?? []).some((m) => Math.min(m, last) === d.getDate())) keys.push(toDateKey(d));
    }
  } else if (it.date) keys = [it.date];
  if (!keys.length) return null;
  if (!open) return <Disclosure open={false} onPress={() => setOpen(true)} label="이 날 이미 있는 일정 보기" align="left" icon="calendar-outline" />;
  return (
    <View style={{ backgroundColor: colors.surface, borderRadius: 12, padding: 12, gap: 8 }}>
      <Pressable onPress={() => setOpen(false)} accessibilityRole="button" accessibilityLabel="이 날 이미 있는 일정 접기" style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Text style={[type.caption, { fontWeight: '700', color: colors.text, flex: 1 }]}>이 날 이미 있는 일정</Text>
        <Icon name="chevron-up" size={14} color={colors.muted} />
      </Pressable>
      {keys.map((k) => {
        const list = entriesOn(others, k).filter((e) => e.role === 'main');
        const d = fromDateKey(k);
        const head = repeat === 'week' ? `${WEEKDAY[d.getDay()]}요일` : dateLabel(k);
        return (
          <View key={k} style={{ flexDirection: 'row', gap: 10 }}>
            <Text style={[type.caption, { width: 64, fontWeight: '700', color: colors.text }]}>{head}</Text>
            <View style={{ flex: 1, gap: 2 }}>
              {list.length ? (
                list.map((e) => (
                  <Text key={e.key} style={[type.caption, { color: colors.text }]} numberOfLines={1}>
                    {e.item.start ? `${e.item.start}${e.item.end ? `~${e.item.end}` : ''}` : '시간 자유'} · {e.item.title}
                  </Text>
                ))
              ) : (
                <Text style={type.caption}>비어 있어요</Text>
              )}
            </View>
          </View>
        );
      })}
    </View>
  );
}

export function ItemScreen({ id, draft, on }: { id: string; draft?: Partial<Item>; on?: string }) {
  const { items, allItems, saveItem, removeItem, kids, child } = useKids();
  // 끝난 일정도 달력의 지난 날짜에서 열 수 있어요
  const existing = allItems.find((i) => i.id === id);
  const [it, setIt] = useState<Item>(
    existing ?? { id: '', kind: 'academy', title: '', days: [], date: toDateKey(new Date()), start: '', remindMins: 10, alarm: true, ...draft },
  );
  const [tried, setTried] = useState(false);
  const [askDelete, setAskDelete] = useState(false);
  const [editAsk, setEditAsk] = useState<Item | null>(null);
  // 접어 둔 칸: 이미 적어 둔 게 있으면 처음부터 펼쳐요
  const [more, setMore] = useState(!!(existing?.phone || existing?.bring?.length));
  const [showFee, setShowFee] = useState(!!(existing?.fee || existing?.reaction || existing?.travelMins));
  const [showShuttle, setShowShuttle] = useState(!!(existing?.shuttle && Object.values(existing.shuttle).some(Boolean)));
  // 장소·메모·연락처·학원비·셔틀은 '더 적기' 하나로 접어 둬요 (적어 둔 게 있으면 펼쳐요)
  const [extra, setExtra] = useState(!!(existing?.place || existing?.memo || existing?.phone || existing?.bring?.length || existing?.fee || existing?.reaction || existing?.travelMins || (existing?.shuttle && Object.values(existing.shuttle).some(Boolean))));
  const [bringText, setBringText] = useState((existing?.bring ?? []).join(', '));
  const set = (p: Partial<Item>) => setIt((x) => ({ ...x, ...p }));
  // 반복: 매주(요일) · 매달(날짜) · 하루만(달력)
  const [repeat, setRepeat] = useState<'week' | 'month' | 'once'>(it.days.length ? 'week' : it.monthDays?.length ? 'month' : draft?.days?.length ? 'week' : 'once');
  const setS = (p: Partial<Shuttle>) => setIt((x) => ({ ...x, shuttle: { ...x.shuttle, ...p } }));
  const s = it.shuttle ?? {};
  const fee = it.kind === 'other' ? null : FEE_TEXT[it.kind];

  const badTime = (v?: string) => !!v?.trim() && !readTime(v);
  const errors = [
    !it.title.trim() && '이름을 적어 주세요',
    badTime(it.start) && '시작 시간을 알아볼 수 없어요. 3시, 15:30처럼 적어 주세요',
    badTime(it.end) && '끝 시간을 알아볼 수 없어요. 4시, 16:30처럼 적어 주세요',
    badTime(s.pickupTime) && '승차 시간을 알아볼 수 없어요. 2시 40분처럼 적어 주세요',
    badTime(s.dropTime) && '하차 시간을 알아볼 수 없어요. 4시 10분처럼 적어 주세요',
    repeat === 'week' && !it.days.length && '반복할 요일을 골라 주세요',
    repeat === 'month' && !it.monthDays?.length && '매달 반복할 날을 골라 주세요',
    repeat === 'once' && !it.date && '날짜를 골라 주세요',
  ].filter(Boolean) as string[];

  const save = () => {
    setTried(true);
    if (errors.length) return;
    const norm = (v?: string) => (v?.trim() ? readTime(v) ?? undefined : undefined);
    const clean = Object.fromEntries(Object.entries({ ...s, pickupTime: norm(s.pickupTime), dropTime: norm(s.dropTime) }).filter(([, v]) => v)) as Shuttle;
    const bring = bringText.split(/[,，、\n]/).map((x) => x.trim()).filter(Boolean);
    const next: Item = { ...it, bring: bring.length && it.kind !== 'study' ? bring : undefined, id: it.id || uid(), title: it.title.trim(), days: repeat === 'week' ? it.days : [], monthDays: repeat === 'month' ? it.monthDays : undefined, date: repeat === 'once' ? it.date : undefined, special: repeat === 'once' && it.special ? true : undefined, shuttle: Object.keys(clean).length ? clean : undefined, start: norm(it.start) ?? '', end: norm(it.start) ? norm(it.end) : undefined, fee: it.kind === 'other' ? undefined : it.fee };
    // 반복 일정을 고쳤으면 구글 달력처럼 '이 일정 · 이 일정 및 향후 일정 · 모든 일정' 중에서 골라요
    const changed = !!existing && same(next) !== same(existing);
    if (existing && changed && isRepeating(existing) && isRepeating(next)) {
      setEditAsk(next);
      return;
    }
    if (changed || !existing) saveItem(next);
    router.back();
  };
  const applyEdit = (scope: Scope, asked: Item | null = editAsk) => {
    const editAsk = asked;
    if (!existing || !editAsk) return;
    const day = instanceDay(existing, on);
    const today = toDateKey(new Date());
    if (scope === 'one') {
      // 그날만 빼고, 그날 하루짜리 일정을 새로 만들어요
      saveItem({ ...existing, skip: [...(existing.skip ?? []).filter((k) => k >= today && k !== day), day] });
      saveItem({ ...editAsk, id: uid(), days: [], monthDays: undefined, date: day, from: undefined, until: undefined, skip: undefined });
    } else if (scope === 'after') {
      // 예전 일정은 그 전날까지, 고친 일정은 그날부터 (지난 기록은 예전 일정에 남아요)
      saveItem({ ...existing, until: toDateKey(addDays(fromDateKey(day), -1)) });
      saveItem({ ...editAsk, id: uid(), from: day, skip: editAsk.skip?.filter((k) => k >= day) });
    } else saveItem(editAsk);
    setEditAsk(null);
    router.back();
  };
  // 요일·날짜 규칙을 바꿨으면 '이 일정'만 고르기는 빼요 (구글 달력과 같아요)
  const ruleChanged = !!editAsk && !!existing && (same(editAsk.days) !== same(existing.days) || same(editAsk.monthDays ?? []) !== same(existing.monthDays ?? []));

  const todayKey = toDateKey(new Date());
  const ended = existing?.until && existing.until < todayKey ? existing.until : undefined;
  // '이 일정 및 향후 일정'으로 고친 일정이면 이어지는 새 일정이 있어요 → 되살리면 두 번 생기니 버튼을 안 보여요
  const nextDay = ended ? toDateKey(addDays(fromDateKey(ended), 1)) : '';
  const continued = !!ended && allItems.some((i) => i.id !== existing!.id && i.from === nextDay);

  return (
    <Screen noTabs footer={<Button label="저장" icon="checkmark" onPress={save} />}>
      <Stack.Screen options={{ title: existing ? existing.title : '새 일정', headerTitle: '', headerShadowVisible: false }} />
      <Title sub={it.byKid ? `${child.name}이(가) 스스로 넣은 일정이에요` : kids.length > 1 ? `${child.avatar ?? '🧒'} ${child.name}의 일정이에요` : undefined}>{existing ? '일정 고치기' : '새 일정'}</Title>

      {ended ? (
        <Card style={{ gap: 10, marginBottom: 12, backgroundColor: colors.surface }}>
          <Text style={[type.body, { fontWeight: '700', color: colors.ink }]}>{dayName(ended)}에 끝난 일정이에요</Text>
          <Muted>{continued ? `${dayName(nextDay)}부터는 고친 일정으로 이어져요.` : '지난 기록은 그대로 남아 있어요.'}</Muted>
          {continued ? null : (
            <Button
              label="다시 이어서 하기"
              icon="refresh"
              onPress={() => {
                saveItem({ ...existing!, until: undefined });
                router.back();
              }}
            />
          )}
        </Card>
      ) : null}

      <Card style={{ gap: 12 }}>
        <Row>
          {KINDS.map((k) => (
            <Chip key={k} label={KIND_LABEL[k]} selected={it.kind === k} onPress={() => set({ kind: k })} />
          ))}
        </Row>
        <Field label="이름" value={it.title} onChange={(title) => set({ title })} placeholder="예: 태권도, 한글 쓰기" error={tried && !it.title.trim()} />
        <Text style={type.caption}>언제 하나요?</Text>
        <Row>
          <Chip label="매주" selected={repeat === 'week'} onPress={() => setRepeat('week')} />
          <Chip label="매달" selected={repeat === 'month'} onPress={() => setRepeat('month')} />
          <Chip label="하루만" selected={repeat === 'once'} onPress={() => setRepeat('once')} />
        </Row>
        {repeat === 'week' ? (
          <Row>
            {DAY_ORDER.map((d) => (
              <Chip
                key={d}
                label={WEEKDAY[d]}
                selected={it.days.includes(d)}
                onPress={() => set({ days: it.days.includes(d) ? it.days.filter((x) => x !== d) : [...it.days, d] })}
              />
            ))}
          </Row>
        ) : repeat === 'month' ? (
          <View style={{ gap: 6 }}>
            <Text style={[type.label, { color: it.monthDays?.length ? colors.text : colors.muted }]}>{it.monthDays?.length ? monthDaysLabel(it.monthDays) : '매달 할 날을 골라 주세요 (여러 개 가능)'}</Text>
            <MonthDayPicker value={it.monthDays ?? []} onChange={(monthDays) => set({ monthDays })} />
            {it.monthDays?.some((d) => d > 28) ? <Muted>29·30·31일이 없는 달에는 그달 마지막 날에 해요.</Muted> : null}
          </View>
        ) : (
          <View style={{ gap: 6 }}>
            <Text style={[type.label, { color: it.date ? colors.text : colors.muted }]}>{it.date ? dateLabel(it.date) : '날짜를 골라 주세요'}</Text>
            <DatePicker value={it.date} onPick={(date) => set({ date })} />
            {/* 행사 빠르게 고르기: 누르면 이름이 채워지고 빨간 점 표시가 켜져요 (초등 이상은 시험·현장 체험학습) */}
            <Text style={[type.caption, { marginTop: 6 }]}>학교·유치원 행사라면 눌러서 고르기</Text>
            <Row>
              {(child.ageYears >= 7 ? SCHOOL_EVENTS : KINDER_EVENTS).map((t) => (
                <Chip key={t} label={t} selected={it.special === true && it.title.trim() === t} onPress={() => set({ title: t, special: true })} />
              ))}
            </Row>
            {/* 학교·유치원 행사: 달력 날짜 아래 빨간 점 */}
            <Pressable
              onPress={() => set({ special: !it.special })}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: !!it.special }}
              style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48, opacity: pressed ? 0.6 : 1 })}
            >
              <View style={{ width: 24, height: 24, borderRadius: 5, borderWidth: 1.8, borderColor: colors.ink, alignItems: 'center', justifyContent: 'center' }}>
                {it.special ? <Icon name="checkmark-sharp" size={18} color={colors.primary} /> : null}
              </View>
              <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: SPECIAL_DOT }} />
              <View style={{ flex: 1 }}>
                <Text style={type.label}>학교·유치원 행사</Text>
                <Text style={type.caption}>{child.ageYears >= 7 ? '시험·소풍·견학' : '소풍·견학·운동회'}처럼 특별한 날은 달력에 빨간 점이 찍혀요</Text>
              </View>
            </Pressable>
          </View>
        )}
        <AlreadyThere it={it} repeat={repeat} items={items} startOpen={!existing} />
        <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
          <TimeField label="시작 (없어도 돼요)" value={it.start} onChange={(start) => set({ start })} error={tried && badTime(it.start)} optional />
          {it.start ? <TimeField label="끝 (없어도 돼요)" value={it.end} onChange={(end) => set({ end })} error={tried && badTime(it.end)} optional fallback={shift(readTime(it.start), 60)} /> : null}
        </View>
      </Card>

      <SectionTitle>알림</SectionTitle>
      <Row>
        <Chip label="알림 끄기" selected={!it.alarm} onPress={() => set({ alarm: !it.alarm })} />
        {[0, 5, 10, 20, 30].map((m) => (
          <Chip key={m} label={m ? `${m}분 전` : '정각'} selected={it.alarm && it.remindMins === m} onPress={() => set({ remindMins: m, alarm: true })} />
        ))}
      </Row>
      {it.alarm ? <Muted style={{ marginTop: 8 }}>확인할 때까지 1분마다 다시 울려요(최대 10분). 휴대폰이 무음·진동 모드면 진동만 울려요.</Muted> : null}

      {extra ? null : (
        <Disclosure open={false} onPress={() => setExtra(true)} label={it.kind === 'study' ? '더 적기 (공부 내용·장소·연락처·비용)' : '더 적기 (장소·메모·학원비·셔틀)'} align="left" icon="add" style={{ marginTop: 14 }} />
      )}
      {extra ? (
        <>
      <SectionTitle>더 적기</SectionTitle>
      <Card style={{ gap: 12 }}>
        <Field label="장소 · 학원 이름" value={it.place} onChange={(place) => set({ place })} />
        <Field label={it.kind === 'study' ? '공부 내용' : '메모'} value={it.memo} onChange={(memo) => set({ memo })} placeholder={it.kind === 'study' ? '예: 학습지 1장' : '예: 2층 201호'} />
        {more ? (
          <>
            <Field label="연락처" value={it.phone} onChange={(phone) => set({ phone })} placeholder="010-0000-0000" keyboard="phone-pad" />
            <CallLink phone={it.phone} />
            {it.kind !== 'study' ? (
              <>
                <Field label="챙길 것 (쉼표로 나눠 적기)" value={bringText} onChange={setBringText} placeholder="예: 도복, 띠, 물병" />
                <Muted>오늘·달력 일정에 챙길 것이 함께 보여요.</Muted>
              </>
            ) : null}
          </>
        ) : (
          <Disclosure open={false} onPress={() => setMore(true)} label={it.kind === 'study' ? '연락처 적기' : '연락처 · 챙길 것 적기'} align="left" icon="add" />
        )}
      </Card>

      {fee && !showFee ? (
        <Disclosure open={false} onPress={() => setShowFee(true)} label={`${fee.title} 적기`} align="left" icon="add" style={{ marginTop: 14 }} />
      ) : null}
      {fee && showFee ? (
        <>
          <SectionTitle>{fee.title}</SectionTitle>
          <Card style={{ gap: 12 }}>
            <Field
              label={fee.label}
              value={it.fee ? String(it.fee) : ''}
              onChange={(v) => set({ fee: Number(v.replace(/[^0-9]/g, '')) || undefined })}
              placeholder={fee.placeholder}
              keyboard="number-pad"
            />
            <Text style={type.caption}>요즘 아이 반응</Text>
            <Row>
              {(['like', 'ok', 'hard'] as const).map((r) => (
                <Chip key={r} label={REACTION_LABEL[r]} selected={it.reaction === r} onPress={() => set({ reaction: it.reaction === r ? undefined : r })} />
              ))}
            </Row>
            {it.kind === 'academy' && !s.pickupTime && !s.dropTime ? (
              <>
                <Text style={type.caption}>오가는 시간 (편도, 셔틀이 없을 때)</Text>
                <Row>
                  {[0, 10, 20, 30, 45].map((m) => (
                    <Chip key={m} label={m ? `${m}분` : '바로 옆'} selected={(it.travelMins ?? 0) === m} onPress={() => set({ travelMins: m || undefined })} />
                  ))}
                </Row>
              </>
            ) : null}
            <Muted>{fee.note}</Muted>
          </Card>
        </>
      ) : null}

      {it.kind !== 'study' && !showShuttle ? (
        <Disclosure open={false} onPress={() => setShowShuttle(true)} label="셔틀 타요 (승차·하차 시간 적기)" align="left" icon="bus-outline" style={{ marginTop: 6 }} />
      ) : null}
      {showShuttle ? (
        <>
      <SectionTitle>셔틀</SectionTitle>
      <Card style={{ gap: 12 }}>
        <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
          <TimeField label="승차 시간" value={s.pickupTime} onChange={(pickupTime) => setS({ pickupTime })} error={tried && badTime(s.pickupTime)} optional fallback={shift(readTime(it.start), -20)} />
          <Field label="승차 장소" value={s.pickupPlace} onChange={(pickupPlace) => setS({ pickupPlace })} placeholder="아파트 정문" />
        </View>
        <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
          <TimeField label="하차 시간" value={s.dropTime} onChange={(dropTime) => setS({ dropTime })} error={tried && badTime(s.dropTime)} optional fallback={shift(readTime(it.end) ?? shift(readTime(it.start), 60), 10)} />
          <Field label="하차 장소" value={s.dropPlace} onChange={(dropPlace) => setS({ dropPlace })} placeholder="놀이터 앞" />
        </View>
        <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
          <Field label="차량" value={s.bus} onChange={(bus) => setS({ bus })} placeholder="노란 버스 3호차" />
          <View style={{ flex: 1, minWidth: 140, gap: 4 }}>
            <Field label="기사님 연락처" value={s.phone} onChange={(phone) => setS({ phone })} placeholder="010-0000-0000" keyboard="phone-pad" />
            <CallLink phone={s.phone} />
          </View>
        </View>
        <Muted>셔틀이 없으면 비워 두세요. 승차 시간이 있으면 그 전에 알려 드려요.</Muted>
      </Card>
        </>
      ) : null}

        </>
      ) : null}

      {tried && errors.length ? (
        <View style={{ marginTop: 14, gap: 2 }}>
          {errors.map((e) => (
            <Text key={e} style={{ color: colors.warn, fontSize: 14 }}>
              · {e}
            </Text>
          ))}
        </View>
      ) : null}
      {existing && editAsk ? (
        <ScopeDialog
          title="반복 일정 수정"
          day={instanceDay(existing, on)}
          one={!ruleChanged}
          onCancel={() => setEditAsk(null)}
          onConfirm={(scope) => applyEdit(scope)}
        />
      ) : null}
      {existing ? (
        <DeleteChoices
          item={existing}
          on={on}
          open={askDelete}
          onOpen={() => setAskDelete(true)}
          onCancel={() => setAskDelete(false)}
          onSave={(next) => {
            saveItem(next);
            router.back();
          }}
          onRemove={() => {
            removeItem(existing.id);
            router.back();
          }}
        />
      ) : null}
    </Screen>
  );
}

export type Scope = 'one' | 'after' | 'all';
/** 값 비교용: 키 순서·빈 값과 상관없이 같은 내용이면 같은 글자 */
const same = (v: unknown): string =>
  JSON.stringify(v, (_, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).filter(([, y]) => y !== undefined).sort(([a], [b]) => (a < b ? -1 : 1))) : x));
const isRepeating = (item: Item) => item.days.length > 0 || !!item.monthDays?.length;
const dayName = (k: string) => {
  const d = fromDateKey(k);
  return `${d.getMonth() + 1}월 ${d.getDate()}일(${WEEKDAY[d.getDay()]})`;
};

/** 어느 날의 일정인지: 달력·오늘에서 눌렀으면 그날, 목록에서 왔으면 오늘부터 가장 가까운 날 */
function instanceDay(item: Item, on?: string): string {
  if (on) return on;
  const today = toDateKey(new Date());
  for (let i = 0; i < 400; i++) {
    const k = toDateKey(addDays(fromDateKey(today), i));
    if (occursOn(item, k)) return k;
  }
  return today;
}

/** 구글 달력처럼 '이 일정 · 이 일정 및 향후 일정 · 모든 일정'을 고르는 창 */
export function ScopeDialog({ title, day, one = true, removing, onCancel, onConfirm }: { title: string; day: string; one?: boolean; removing?: boolean; onCancel: () => void; onConfirm: (scope: Scope) => void }) {
  const [pick, setPick] = useState<Scope>(one ? 'one' : 'after');
  const options: [Scope, string, string][] = [
    ...(one ? [['one', '이 일정', dayName(day)] as [Scope, string, string]] : []),
    ['after', '이 일정 및 향후 일정', `${dayName(day)}부터 · 지난 기록은 그대로예요`],
    ['all', '모든 일정', removing ? '지난 기록까지 지워요' : '지난 날에도 모두 바뀌어요'],
  ];
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onCancel}>
      <View style={{ flex: 1, backgroundColor: 'rgba(17,19,22,0.45)', justifyContent: 'center', padding: 24 }}>
        <View style={{ backgroundColor: colors.card, borderRadius: 24, padding: 22, gap: 4, width: '100%', maxWidth: 420, alignSelf: 'center' }}>
          <Text style={[type.title, { marginBottom: 8 }]}>{title}</Text>
          {options.map(([k, label, sub]) => (
            <Pressable
              key={k}
              onPress={() => setPick(k)}
              accessibilityRole="radio"
              accessibilityState={{ checked: pick === k }}
              style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52, paddingVertical: 6, opacity: pressed ? 0.6 : 1 })}
            >
              <Icon name={pick === k ? 'radio-button-on' : 'radio-button-off'} size={22} color={pick === k ? colors.primary : colors.muted} />
              <View style={{ flex: 1 }}>
                <Text style={[type.body, { color: colors.ink, fontWeight: '600' }]}>{label}</Text>
                <Text style={type.caption}>{sub}</Text>
              </View>
            </Pressable>
          ))}
          <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 12 }}>
            <Button label="취소" variant="outline" onPress={onCancel} />
            <Button label="확인" onPress={() => onConfirm(pick)} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

/** 지우기: 반복 일정이면 '반복 일정 삭제' 창을 띄워요 */
function DeleteChoices({ item, on, open, onOpen, onCancel, onSave, onRemove }: { item: Item; on?: string; open: boolean; onOpen: () => void; onCancel: () => void; onSave: (next: Item) => void; onRemove: () => void }) {
  const today = toDateKey(new Date());
  const ending = item.until && item.until >= today ? item.until : undefined;
  if (!isRepeating(item)) return <Button label="삭제" variant="outline" onPress={onRemove} style={{ marginTop: 10 }} />;
  const day = instanceDay(item, on);
  const confirm = (pick: Scope) => {
    if (pick === 'one') onSave({ ...item, skip: [...(item.skip ?? []).filter((k) => k >= today && k !== day), day] });
    else if (pick === 'after') onSave({ ...item, until: toDateKey(addDays(fromDateKey(day), -1)) });
    else onRemove();
  };
  return (
    <View style={{ marginTop: 10, gap: 10 }}>
      {ending ? (
        <Card style={{ gap: 8 }}>
          <Text style={type.body}>{dayName(ending)}까지만 하고 끝나요.</Text>
          <Button label="끝내지 않고 계속하기" variant="outline" onPress={() => onSave({ ...item, until: undefined })} />
        </Card>
      ) : null}
      <Button label="삭제" variant="outline" onPress={onOpen} />
      {open ? <ScopeDialog title="반복 일정 삭제" day={day} removing onCancel={onCancel} onConfirm={confirm} /> : null}
    </View>
  );
}
