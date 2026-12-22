import React, { useState } from 'react';
import { Platform, View } from 'react-native';
import { printChecklist, printMonth, sheetCount } from '../printsheet';
import { useKids } from '../store';
import { addDays, toDateKey, WEEKDAY } from '../time';
import { Button, Card, Chip, colors, Disclosure, Icon, Muted, Row, type, Text } from '../ui';

type Range = 'today' | 'tomorrow' | 'week' | 'days' | 'month';
const RANGES: { id: Range; label: string }[] = [
  { id: 'today', label: '오늘' },
  { id: 'tomorrow', label: '내일' },
  { id: 'week', label: '일주일' },
  { id: 'days', label: '요일 고르기' },
  { id: 'month', label: '한 달 달력' },
];
/** 요일 버튼 순서: 월~일 (0=일) */
const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];

/** 고른 요일: 오늘부터 7일 안에서 그 요일 날짜를 날짜 순서대로 */
function datesOf(range: Range, days: number[], now = new Date()): string[] {
  if (range === 'today') return [toDateKey(now)];
  if (range === 'tomorrow') return [toDateKey(addDays(now, 1))];
  const week = Array.from({ length: 7 }, (_, i) => addDays(now, i));
  if (range === 'days') return week.filter((d) => days.includes(d.getDay())).map(toDateKey);
  return week.map(toDateKey);
}

/** 아이에게 줄 종이 체크리스트. 아이는 휴대폰 없이, 종이에 연필로 체크해요 */
export function PrintCard() {
  const { kids, activeId } = useKids();
  const [range, setRange] = useState<Range>('today');
  /** 처음엔 '오늘'만 보이고, 다른 날·한 달은 눌러야 펼쳐져요 */
  const [more, setMore] = useState(false);
  const [days, setDays] = useState<number[]>([]);
  const [nextMonth, setNextMonth] = useState(false);
  const toggleDay = (d: number) => setDays((cur) => (cur.includes(d) ? cur.filter((x) => x !== d) : [...cur, d]));
  const [who, setWho] = useState<'all' | string>('all');
  const [failed, setFailed] = useState(false);
  /** PDF를 만드는 1~3초 동안 버튼에 '만드는 중'을 보여요 (반응이 없어 보이지 않게) */
  const [busy, setBusy] = useState(false);
  const chosen = (who === 'all' ? kids : kids.filter((k) => k.id === who)).map((k) => ({ child: k.child, items: k.items }));
  const monthly = range === 'month';
  const now = new Date();
  const ym = new Date(now.getFullYear(), now.getMonth() + (nextMonth ? 1 : 0), 1);
  const dates = monthly ? [] : datesOf(range, days);
  const picked = range === 'days';
  const count = monthly ? Math.max(1, chosen.length) : sheetCount(chosen, dates, picked);
  const empty = picked && !dates.length;
  const web = Platform.OS === 'web';

  return (
    <Card style={{ gap: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="print-outline" size={20} color={colors.text} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={type.label}>아이에게 줄 공부 체크리스트</Text>
          <Text style={type.caption}>학습 일정만 하루 한 장 A4로 뽑아요. 학원·셔틀은 빠져요</Text>
        </View>
      </View>
      {more ? (
        <Row>
          {RANGES.map((r) => (
            <Chip key={r.id} label={r.label} selected={range === r.id} onPress={() => setRange(r.id)} />
          ))}
        </Row>
      ) : null}
      {picked ? (
        <Row>
          {DAY_ORDER.map((d) => (
            <Chip key={d} label={WEEKDAY[d]} selected={days.includes(d)} onPress={() => toggleDay(d)} />
          ))}
        </Row>
      ) : null}
      {monthly ? (
        <Row>
          <Chip label={`이번 달 (${now.getMonth() + 1}월)`} selected={!nextMonth} onPress={() => setNextMonth(false)} />
          <Chip label={`다음 달 (${((now.getMonth() + 1) % 12) + 1}월)`} selected={nextMonth} onPress={() => setNextMonth(true)} />
        </Row>
      ) : null}
      {kids.length > 1 ? (
        <Row>
          <Chip label="모든 아이" selected={who === 'all'} onPress={() => setWho('all')} />
          {kids.map((k) => (
            <Chip key={k.id} label={k.child.name} selected={who === k.id} onPress={() => setWho(k.id)} />
          ))}
        </Row>
      ) : null}
      <Button
        label={empty ? '요일을 골라 주세요' : busy ? (web ? '인쇄 창을 여는 중…' : 'PDF 만드는 중… 잠시만요') : web ? `인쇄하기 · A4 ${Math.max(1, count)}장` : `카톡으로 보내기 · A4 ${Math.max(1, count)}장`}
        icon={busy ? 'hourglass-outline' : web ? 'print-outline' : 'chatbubble-outline'}
        disabled={empty || busy}
        onPress={async () => {
          if (busy) return;
          setBusy(true);
          setFailed(false);
          const who2 = chosen.length ? chosen : kids.filter((k) => k.id === activeId);
          try {
            setFailed(!(await (monthly ? printMonth(who2, ym.getFullYear(), ym.getMonth()) : printChecklist(who2, dates, picked))));
          } finally {
            setBusy(false);
          }
        }}
      />
      {!more ? (
        <Disclosure open={false} onPress={() => setMore(true)} label="내일 · 일주일 · 한 달 달력 뽑기" />
      ) : null}
      <Muted>
        {range === 'week' ? '오늘부터 7일 치를 한 번에 만들어요. 학습이 없는 날은 건너뛰어요. ' : ''}
        {monthly ? `${ym.getMonth() + 1}월 한 달을 달력 한 장에 담아요. 날마다 공부와 체크 네모가 들어가요. 냉장고에 붙여 두세요. ` : ''}
        {picked ? '고른 요일을 오늘부터 7일 안에서 날짜 순서대로 한 장씩 만들어요. 공부가 없는 요일도 손으로 적는 줄과 함께 뽑아요. ' : ''}
        {web
          ? "프린터가 없으면 인쇄 창에서 'PDF로 저장'을 골라 편의점·회사에서 뽑아도 돼요."
          : "PDF 파일이 만들어져요. 공유 창에서 카카오톡을 누르고, 아래 채팅방 목록에서 '나와의 채팅'을 골라 보내세요(맨 위 '나에게' 버튼은 안 눌릴 때가 있어요). PC 카톡에서 열어 출력하세요."}
      </Muted>
      {failed ? <Text style={{ color: colors.warn, fontWeight: '600' }}>{web ? '인쇄 창을' : '공유 창을'} 열지 못했어요. 잠시 뒤 다시 눌러 주세요.</Text> : null}
    </Card>
  );
}
