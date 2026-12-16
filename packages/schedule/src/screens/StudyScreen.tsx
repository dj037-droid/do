import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { shareText } from '../share';
import { useKids } from '../store';
import { analyzeStudy, hoursLabel, STUDY_TOPICS, studyPrompt, SUBJECT_INFO, type StudyStats, type StudyTopic } from '../study';
import { WEEKDAY } from '../time';
import { Button, Card, Chip, colors, IconButton, Muted, Row, Screen, SectionTitle, type, Text } from '../ui';
import { KidSwitcher } from './parts';

/** 내 아이 학습 분석 통계: 앱에 적은 공부 일정과 완료 기록으로 그래프를 그려요 */
export function StudyScreen() {
  const { child, items, done } = useKids();
  const s = useMemo(() => analyzeStudy(items, done), [items, done]);

  return (
    <Screen>
      <KidSwitcher style={{ marginTop: 4 }} />
      <View style={{ flexDirection: 'row', alignItems: 'center', marginLeft: -10 }}>
        <IconButton name="arrow-back" label="뒤로" color={colors.ink} onPress={() => (router.canGoBack() ? router.back() : router.replace('/' as never))} />
      </View>
      <Text style={type.display} accessibilityRole="header">
        공부 분석
      </Text>
      <Text style={[type.body, { color: colors.muted, marginTop: 6 }]}>{child.name}의 공부 일정과 완료 기록을 숫자와 그래프로 정리했어요</Text>

      {s.weekly.length ? (
        <>
          <Summary s={s} />
          <SectionTitle>과목별 공부</SectionTitle>
          <SubjectBars s={s} />
          <SectionTitle>요일별 공부</SectionTitle>
          <DayColumns s={s} />
          <SectionTitle>최근 4주 실천</SectionTitle>
          <WeekDoneBars s={s} />
          <SectionTitle>AI에게 공부 상담하기</SectionTitle>
          <AskStudy make={(t) => studyPrompt(child, s, t)} />
        </>
      ) : (
        <Card style={{ marginTop: 20, gap: 8 }}>
          <Text style={type.label}>아직 매주 하는 공부 일정이 없어요</Text>
          <Muted>일정을 추가할 때 종류를 '학습'으로 고르고 요일을 정하면, 여기에서 과목별·요일별 통계를 볼 수 있어요.</Muted>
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
                {info.emoji} {info.label}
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
      <Muted>{byTime ? '막대 길이는 일주일 공부 시간이에요.' : '막대 길이는 일주일 공부 횟수예요.'} 과목은 일정 이름과 메모로 나눴어요.</Muted>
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
      <Text style={type.body}>궁금한 것을 고르면 위 통계를 정리한 상담 질문을 만들어 드려요. ChatGPT나 Claude 같은 AI 앱에 붙여 넣어 물어보세요.</Text>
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
      <Muted>아이 이름은 넣지 않아요. AI 답변은 참고용이고 틀릴 수 있어요. 아이를 어떤 유형으로 단정하지 마시고, 걱정되는 점은 선생님이나 전문가와 상담해 주세요.</Muted>
    </Card>
  );
}
