import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { shareText } from '../share';
import { useKids } from '../store';
import { analyzeDay, analyzeStudy, hoursLabel, PART_INFO, PARTS, type DayTime, STUDY_TOPICS, studyPrompt, SUBJECT_INFO, type StudyStats, type StudyTopic } from '../study';
import { WEEKDAY } from '../time';
import { Button, Card, Chip, colors, Disclosure, IconButton, Muted, Row, Screen, SectionTitle, type, Text } from '../ui';
import { KidSwitcher } from './parts';
import { SleepRow } from './PortfolioScreen';
import { DEFAULT_BEDTIME, DEFAULT_WAKE } from '../standards';

/** 내 아이 학습 분석 통계: 앱에 적은 공부 일정과 완료 기록으로 그래프를 그려요 */
export function StudyScreen() {
  const { child, items, done, setSleep } = useKids();
  const s = useMemo(() => analyzeStudy(items, done), [items, done]);
  const t = useMemo(() => analyzeDay(child, items, { bedtime: DEFAULT_BEDTIME, wakeTime: DEFAULT_WAKE }), [child, items]);
  const [more, setMore] = useState(false); // 그래프는 하나만 먼저, 나머지는 '자세히'

  return (
    <Screen>
      <KidSwitcher style={{ marginTop: 4 }} />
      <View style={{ flexDirection: 'row', alignItems: 'center', marginLeft: -10 }}>
        <IconButton name="arrow-back" label="뒤로" color={colors.ink} onPress={() => (router.canGoBack() ? router.back() : router.replace('/' as never))} />
      </View>
      <Text style={type.display} accessibilityRole="header">
        공부 분석
      </Text>
      <Text style={[type.body, { color: colors.muted, marginTop: 6 }]}>{child.name}의 이번 주 공부</Text>

      {s.weekly.length ? (
        <>
          <Summary s={s} />
          <View style={{ height: 12 }} />
          <SubjectBars s={s} />
          <Disclosure open={more} onPress={() => setMore(!more)} label="더 보기 (요일별 · 하루 시간 · AI)" openLabel="접기" style={{ marginTop: 18 }} />
          {more ? (
            <>
              <SectionTitle>AI에게 물어보기</SectionTitle>
              <AskStudy make={(t) => studyPrompt(child, s, t)} />
              <SectionTitle>요일별 공부</SectionTitle>
              <DayColumns s={s} />
              <SectionTitle>최근 4주 실천</SectionTitle>
              <WeekDoneBars s={s} />
              <SectionTitle>하루 시간 나눠 보기</SectionTitle>
              <DayTimeCard t={t} />
              <SleepRow bedtime={child.bedtime ?? DEFAULT_BEDTIME} wakeTime={child.wakeTime ?? DEFAULT_WAKE} onChange={setSleep} />
            </>
          ) : null}
        </>
      ) : (
        <Card style={{ marginTop: 20, gap: 8 }}>
          <Text style={type.label}>아직 매주 하는 공부 일정이 없어요</Text>
          <Muted>일정 종류를 '학습'으로 넣으면 여기에 그래프가 생겨요.</Muted>
        </Card>
      )}
    </Screen>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View style={{ flex: 1, gap: 2 }}>
      <Text style={[type.numeral, { fontSize: 20, lineHeight: 26 }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{value}</Text>
      <Text style={type.caption}>{label}</Text>
    </View>
  );
}

function Summary({ s }: { s: StudyStats }) {
  const rate = s.planned28 ? Math.round((s.done28 / s.planned28) * 100) : 0;
  return (
    <Card style={{ marginTop: 20, gap: 12 }}>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Stat value={`${s.sessionsPerWeek}번`} label="일주일 공부" />
        <Stat value={s.minutesPerWeek ? hoursLabel(s.minutesPerWeek) : '-'} label="일주일 공부 시간" />
        <Stat value={s.hasDoneRecords ? `${rate}%` : '-'} label="최근 4주 실천" />
      </View>
      {s.unknownTime ? <Muted>끝나는 시간이나 'N분'을 적지 않은 공부 {s.unknownTime}번은 시간 합계에서 빠졌어요.</Muted> : null}
    </Card>
  );
}

function SubjectBars({ s }: { s: StudyStats }) {
  const byTime = s.minutesPerWeek > 0;
  const max = Math.max(1, ...s.subjects.map((x) => (byTime ? x.minutes : x.sessions)));
  return (
    <Card style={{ gap: 12 }}>
      {s.subjects.map((x) => {
        const info = SUBJECT_INFO[x.subject];
        const v = byTime ? x.minutes : x.sessions;
        return (
          <View key={x.subject} style={{ gap: 6 }} accessible accessibilityLabel={`${info.label} 일주일 ${x.sessions}번${x.minutes ? `, ${hoursLabel(x.minutes)}` : ''}`}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={type.label}>
                {info.label}
              </Text>
              <Text style={type.caption}>
                {x.sessions}번{x.minutes ? ` · ${hoursLabel(x.minutes)}` : ''}
              </Text>
            </View>
            <View style={{ height: 10, borderRadius: 5, backgroundColor: colors.surface, overflow: 'hidden' }}>
              <View style={{ width: `${Math.max(4, (v / max) * 100)}%`, height: '100%', borderRadius: 5, backgroundColor: info.color }} />
            </View>
          </View>
        );
      })}
      <Muted>{byTime ? '일주일 공부 시간이에요.' : '일주일 공부 횟수예요.'}</Muted>
    </Card>
  );
}

function DayColumns({ s }: { s: StudyStats }) {
  const byTime = s.minutesPerWeek > 0;
  const max = Math.max(1, ...s.days.map((d) => (byTime ? d.minutes : d.sessions)));
  const H = 120;
  return (
    <Card style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', height: H + 22 }}>
        {s.days.map((d) => {
          const v = byTime ? d.minutes : d.sessions;
          const weekend = d.day === 0 || d.day === 6;
          return (
            <View key={d.day} style={{ flex: 1, alignItems: 'center', gap: 4 }} accessible accessibilityLabel={`${WEEKDAY[d.day]}요일 ${d.sessions}번${d.minutes ? `, ${d.minutes}분` : ''}`}>
              <Text style={[type.caption, { fontSize: 11 }]}>{v ? (byTime ? `${d.minutes}분` : `${d.sessions}번`) : ''}</Text>
              <View style={{ width: 22, height: Math.max(v ? 6 : 2, (v / max) * H), borderRadius: 6, backgroundColor: v ? colors.primary : colors.line }} />
            </View>
          );
        })}
      </View>
      <View style={{ flexDirection: 'row' }}>
        {s.days.map((d) => (
          <Text key={d.day} style={[type.caption, { flex: 1, textAlign: 'center', color: d.day === 0 ? colors.warn : colors.text }]}>
            {WEEKDAY[d.day]}
          </Text>
        ))}
      </View>
      <Muted>{byTime ? '요일마다 공부하는 시간이에요.' : '요일마다 공부하는 횟수예요.'} 한 요일에 너무 몰렸는지 살펴보세요.</Muted>
    </Card>
  );
}

function WeekDoneBars({ s }: { s: StudyStats }) {
  if (!s.hasDoneRecords) {
    return (
      <Card style={{ gap: 6 }}>
        <Text style={type.label}>아직 완료 기록이 없어요</Text>
        <Muted>오늘 화면에서 끝낸 공부의 동그라미를 눌러 주세요. 종이에 체크한 것도 저녁에 앱에서 한 번 눌러 두면, 주마다 얼마나 실천했는지 그래프로 볼 수 있어요.</Muted>
      </Card>
    );
  }
  return (
    <Card style={{ gap: 12 }}>
      {s.weeks.map((w) => {
        const pct = w.planned ? Math.round((w.done / w.planned) * 100) : 0;
        return (
          <View key={w.label} style={{ gap: 6 }} accessible accessibilityLabel={`${w.label} 계획 ${w.planned}번 중 ${w.done}번 완료`}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={type.label}>{w.label}</Text>
              <Text style={type.caption}>{w.planned ? `${w.done}/${w.planned}번 · ${pct}%` : '계획 없음'}</Text>
            </View>
            <View style={{ height: 10, borderRadius: 5, backgroundColor: colors.surface, overflow: 'hidden' }}>
              <View style={{ width: `${pct}%`, height: '100%', borderRadius: 5, backgroundColor: colors.primary }} />
            </View>
          </View>
        );
      })}
      <Muted>오늘을 포함한 7일씩 묶었어요. 앱에서 동그라미를 누른 공부만 완료로 세요.</Muted>
    </Card>
  );
}

/** 기록을 정리한 상담 질문을 만들어 AI 앱에 붙여 넣어요 (아이 이름은 빼요) */
function AskStudy({ make }: { make: (t: StudyTopic) => string }) {
  const [topic, setTopic] = useState<StudyTopic>('habit');
  const [msg, setMsg] = useState('');
  const text = make(topic);
  const send = async () => {
    const r = await shareText(text);
    setMsg(r === 'copied' ? '질문을 복사했어요. AI 앱을 열고 붙여 넣어 주세요.' : r === 'failed' ? '보내지 못했어요. 다시 눌러 주세요.' : '');
  };
  return (
    <Card style={{ gap: 12 }}>
      <Text style={type.body}>궁금한 것을 고르면 질문 글을 만들어 드려요.</Text>
      <Row>
        {STUDY_TOPICS.map((t) => (
          <Chip key={t.id} label={t.label} selected={topic === t.id} onPress={() => setTopic(t.id)} />
        ))}
      </Row>
      <View style={{ backgroundColor: colors.surface, borderRadius: 14, padding: 12 }}>
        <Text style={[type.caption, { lineHeight: 18 }]} numberOfLines={6}>
          {text}
        </Text>
      </View>
      <Button label="상담 질문 보내기 · 복사" icon="sparkles" onPress={send} />
      {msg ? <Muted>{msg}</Muted> : null}
      <Muted>아이 이름은 넣지 않아요. AI 답변은 참고용이에요. 걱정되면 선생님·전문가와 상담해 주세요.</Muted>
    </Card>
  );
}

/** 하루 24시간 막대 하나 (수면 · 유치원·학원 · 집공부 · 쉬는 시간) */
function DayBar({ p, h = 14 }: { p: Record<'sleep' | 'school' | 'study' | 'rest', number>; h?: number }) {
  return (
    <View style={{ flexDirection: 'row', height: h, borderRadius: h / 2, overflow: 'hidden', backgroundColor: colors.surface }}>
      {PARTS.map((k) => (p[k] > 0 ? <View key={k} style={{ flex: p[k], backgroundColor: PART_INFO[k].color }} /> : null))}
    </View>
  );
}

/** 하루 시간 나눠 보기: 평균 하루 한 줄 + 요일마다 한 줄 */
function DayTimeCard({ t }: { t: DayTime }) {
  return (
    <Card style={{ gap: 14 }}>
      <Text style={type.caption}>일주일 평균 하루 (24시간)</Text>
      <DayBar p={t.avg} h={22} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 10 }}>
        {PARTS.map((k) => (
          <View key={k} style={{ width: '50%', flexDirection: 'row', alignItems: 'center', gap: 8 }} accessible accessibilityLabel={`${PART_INFO[k].label} 하루 평균 ${hoursLabel(t.avg[k])}`}>
            <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: PART_INFO[k].color }} />
            <View>
              <Text style={type.caption}>
                {PART_INFO[k].label}
              </Text>
              <Text style={[type.label, { fontVariant: ['tabular-nums'] }]}>{hoursLabel(t.avg[k])}</Text>
            </View>
          </View>
        ))}
      </View>
      <View style={{ gap: 8, marginTop: 4 }}>
        {t.days.map((d) => (
          <View key={d.day} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }} accessible accessibilityLabel={`${WEEKDAY[d.day]}요일: ${PARTS.map((k) => `${PART_INFO[k].label} ${hoursLabel(d[k])}`).join(', ')}`}>
            <Text style={[type.caption, { width: 16, color: d.day === 0 ? colors.warn : colors.text, fontWeight: '700' }]}>{WEEKDAY[d.day]}</Text>
            <View style={{ flex: 1 }}>
              <DayBar p={d} />
            </View>
          </View>
        ))}
      </View>
      <Muted>
        쉬는 시간은 깨어 있는 시간에서 유치원·학원·집공부를 뺀 시간이에요(밥·씻기·이동 포함).
        {t.sleepSet ? '' : ' 잠드는·일어나는 시간을 아직 정하지 않아 기본값(21:30~07:30)으로 계산했어요. 아래에서 바꿔 주세요.'}
        {t.unknownSchool ? ` 끝나는 시간을 적지 않은 유치원·학원 ${t.unknownSchool}번은 빠졌어요.` : ''}
      </Muted>
    </Card>
  );
}
