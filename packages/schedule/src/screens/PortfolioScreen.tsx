import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Linking, Text, TextInput, View } from 'react-native';
import { Badge, Button, Card, Chip, colors, Glow, IconButton, Muted, Row, Screen, SectionTitle, type } from '../ui';
import {
  ACADEMY_CHECKLIST,
  AGE_BAND_LABEL,
  analyzePortfolio,
  DOMAIN_INFO,
  LEVEL_LABEL,
  mapSearchUrls,
  type DomainStat,
  type Level,
  type Suggestion,
} from '../portfolio';
import { useKids } from '../store';
import { WEEKDAY } from '../time';

const hm = (min: number) => (min >= 60 ? `${Math.floor(min / 60)}시간${min % 60 ? ` ${min % 60}분` : ''}` : `${min}분`);
const LEVEL_TONE: Record<Level, 'neutral' | 'green' | 'brand' | 'warn'> = { none: 'warn', low: 'brand', ok: 'green', much: 'neutral' };

/** 영역 한 줄: 막대가 참고 기준(세로선)까지 차면 충분해요. */
function DomainRow({ s }: { s: DomainStat }) {
  const info = DOMAIN_INFO[s.domain];
  // 막대 전체 = 기준의 2배 (기준이 0이면 2시간)
  const full = s.target ? s.target * 2 : 120;
  const pct = Math.min(1, s.minutes / full);
  return (
    <View style={{ gap: 6, paddingVertical: 10 }} accessible accessibilityLabel={`${info.label} 일주일 ${s.minutes}분, 참고 기준 ${s.target}분, ${LEVEL_LABEL[s.level]}`}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Text style={{ fontSize: 18 }}>{info.emoji}</Text>
        <Text style={[type.label, { flex: 1 }]}>{info.label}</Text>
        <Text style={[type.caption, { fontWeight: '700' }]}>주 {hm(s.minutes)}</Text>
        <Badge label={s.target === 0 && s.minutes === 0 ? '선택' : LEVEL_LABEL[s.level]} tone={s.target === 0 && s.minutes === 0 ? 'neutral' : LEVEL_TONE[s.level]} />
      </View>
      <View style={{ height: 10, borderRadius: 5, backgroundColor: colors.surface, overflow: 'hidden' }}>
        <View style={{ width: `${pct * 100}%`, height: '100%', borderRadius: 5, backgroundColor: info.color }} />
        {s.target ? <View style={{ position: 'absolute', left: '50%', top: -2, bottom: -2, width: 2, backgroundColor: colors.ink, opacity: 0.55 }} /> : null}
      </View>
      {s.items.length ? <Muted>{s.items.join(' · ')}</Muted> : null}
    </View>
  );
}

function SuggestionCard({ s, onPickClass, picked }: { s: Suggestion; onPickClass: (c: string) => void; picked?: string }) {
  const accent = s.tone === 'add' ? colors.primary : s.tone === 'rest' ? colors.warn : '#2BB673';
  const tag = s.tone === 'add' ? '보완' : s.tone === 'rest' ? '쉬어 가기' : '유지';
  return (
    <Card style={{ gap: 8, borderLeftWidth: 4, borderLeftColor: accent }}>
      <Text style={{ fontSize: 12, fontWeight: '800', color: accent }}>{tag}</Text>
      <Text style={[type.title, { fontSize: 18, lineHeight: 24 }]}>{s.title}</Text>
      <Text style={type.body}>{s.why}</Text>
      {s.actions.map((a) => (
        <View key={a} style={{ flexDirection: 'row', gap: 8 }}>
          <Text style={[type.body, { color: accent, fontWeight: '800' }]}>›</Text>
          <Text style={[type.body, { flex: 1 }]}>{a}</Text>
        </View>
      ))}
      {s.classes?.length ? (
        <View style={{ gap: 6, marginTop: 4 }}>
          <Muted>눌러서 근처 학원 찾기 ↓</Muted>
          <Row>
            {s.classes.map((c) => (
              <Chip key={c} label={c} selected={picked === c} onPress={() => onPickClass(c)} />
            ))}
          </Row>
        </View>
      ) : null}
    </Card>
  );
}

export function PortfolioScreen() {
  const { child, items, settings, setSettings } = useKids();
  const p = useMemo(() => analyzePortfolio(items, child.ageYears), [items, child.ageYears]);
  const classOptions = useMemo(() => {
    const fromGaps = p.suggestions.flatMap((s) => s.classes ?? []);
    const current = items.filter((i) => i.kind === 'academy').map((i) => i.title);
    return [...new Set([...fromGaps, ...current])];
  }, [p, items]);
  const [picked, setPicked] = useState<string | undefined>(classOptions[0]);
  const [area, setArea] = useState(settings.area ?? '');
  const saveArea = () => area.trim() !== (settings.area ?? '') && setSettings({ ...settings, area: area.trim() });
  const urls = picked ? mapSearchUrls(area, picked) : null;
  const maxDay = Math.max(60, ...p.days.map((d) => d.minutes));
  const verdict =
    p.score >= 85 ? '균형이 아주 좋아요' : p.score >= 70 ? '대체로 균형이 좋아요' : p.score >= 50 ? '조금만 다듬으면 좋아요' : '살펴볼 점이 있어요';

  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginLeft: -10 }}>
        <IconButton
          name="arrow-back"
          label="뒤로"
          color={colors.ink}
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/manage' as never))}
        />
      </View>
      <Text style={type.display} accessibilityRole="header">
        학원 포트폴리오
      </Text>
      <Text style={[type.body, { color: colors.muted, marginTop: 6 }]}>
        {child.name} · {child.ageYears}세 · {AGE_BAND_LABEL[p.band]} 기준으로 일주일을 살펴봤어요
      </Text>

      {/* 요약 */}
      <Glow style={{ marginTop: 18, gap: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 10 }}>
          <Text style={[type.numeral, { color: '#fff', fontSize: 52, lineHeight: 58 }]}>{p.score}</Text>
          <View style={{ paddingBottom: 8 }}>
            <Text style={{ color: '#fff', fontSize: 13, fontWeight: '700', opacity: 0.85 }}>균형 점수</Text>
            <Text style={{ color: '#fff', fontSize: 17, fontWeight: '800' }}>{verdict}</Text>
          </View>
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {[
            { k: '학원', v: `${p.academyCount}곳 · 주 ${p.academySessions}회` },
            { k: '주간 학원', v: hm(p.academyMinutes) },
            { k: '주간 집 학습', v: hm(p.studyMinutes) },
          ].map((x) => (
            <View key={x.k} style={{ flex: 1, backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: 14, padding: 10, gap: 2 }}>
              <Text style={{ color: '#fff', fontSize: 12, fontWeight: '700', opacity: 0.85 }}>{x.k}</Text>
              <Text style={{ color: '#fff', fontSize: 14, fontWeight: '800' }}>{x.v}</Text>
            </View>
          ))}
        </View>
      </Glow>

      <SectionTitle>영역별 균형</SectionTitle>
      <Card style={{ paddingVertical: 6 }}>
        {p.domains.map((s) => (
          <DomainRow key={s.domain} s={s} />
        ))}
      </Card>
      <Muted style={{ marginTop: 8 }}>막대 가운데 세로선이 {AGE_BAND_LABEL[p.band]} 참고 기준이에요. 학원과 집 학습을 합친 시간이에요.</Muted>

      <SectionTitle>요일별 바쁜 정도</SectionTitle>
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6, height: 130 }}>
          {p.days.map((d) => {
            const over = d.tight.length > 0 || d.academies > (p.band === 'preschool' ? 2 : 3);
            return (
              <View key={d.day} style={{ flex: 1, alignItems: 'center', gap: 4 }} accessible accessibilityLabel={`${WEEKDAY[d.day]}요일 학원 ${d.academies}개, 오후 ${d.minutes}분`}>
                <Text style={{ fontSize: 11, fontWeight: '800', color: colors.muted }}>{d.minutes ? hm(d.minutes).replace('시간', 'h').replace('분', 'm').replace(' ', '') : ''}</Text>
                <View
                  style={{
                    width: '70%',
                    height: Math.max(4, (d.minutes / maxDay) * 84),
                    borderRadius: 6,
                    backgroundColor: over ? colors.warn : d.academies ? colors.primary : colors.line,
                  }}
                />
                <Text style={{ fontSize: 13, fontWeight: '800', color: d.day === 0 ? colors.warn : colors.ink }}>{WEEKDAY[d.day]}</Text>
              </View>
            );
          })}
        </View>
        <Muted style={{ marginTop: 10 }}>
          {p.freeWeekdays.length
            ? `학원 없는 평일: ${p.freeWeekdays.map((d) => WEEKDAY[d]).join(', ')}`
            : '평일마다 학원이 있어요.'}{' '}
          · 빨간 막대는 학원이 너무 많거나 쉬는 시간이 없는 날이에요.
        </Muted>
      </Card>

      <SectionTitle>이렇게 해 보세요</SectionTitle>
      <View style={{ gap: 12 }}>
        {p.suggestions.map((s) => (
          <SuggestionCard key={s.id} s={s} picked={picked} onPickClass={setPicked} />
        ))}
      </View>
      {p.unknown.length ? (
        <Muted style={{ marginTop: 10 }}>
          ‘{p.unknown.join('’, ‘')}’은(는) 어떤 수업인지 알 수 없어 분석에서 뺐어요. 일정 이름에 ‘수영’, ‘미술’처럼 종류를 넣어 주세요.
        </Muted>
      ) : null}

      <SectionTitle>근처 학원 찾기</SectionTitle>
      <Card style={{ gap: 12 }}>
        <Text style={type.label}>우리 동네</Text>
        <TextInput
          value={area}
          onChangeText={setArea}
          onBlur={saveArea}
          onSubmitEditing={saveArea}
          placeholder="예: 마포구 망원동"
          placeholderTextColor={colors.faint}
          accessibilityLabel="우리 동네"
          returnKeyType="done"
          style={{ minHeight: 48, borderWidth: 1, borderColor: colors.line, borderRadius: 12, paddingHorizontal: 14, fontSize: 16, color: colors.ink, backgroundColor: colors.card }}
        />
        <Text style={type.label}>찾을 수업</Text>
        <Row>
          {classOptions.map((c) => (
            <Chip key={c} label={c} selected={picked === c} onPress={() => setPicked(c)} />
          ))}
        </Row>
        {urls && area.trim() ? (
          <View style={{ gap: 8 }}>
            <Text style={type.body}>
              ‘{area.trim()} {picked}’ 실제 학원을 지도에서 보여 드려요.
            </Text>
            <Button label="네이버 지도에서 보기" icon="map" onPress={() => (saveArea(), Linking.openURL(urls.naver))} />
            <Button label="카카오맵에서 보기" icon="navigate" variant="outline" onPress={() => (saveArea(), Linking.openURL(urls.kakao))} />
          </View>
        ) : (
          <Muted>동네를 넣으면 지도에서 그 동네의 실제 학원 목록(위치·전화·후기)을 바로 볼 수 있어요.</Muted>
        )}
        <Muted>이 앱은 학원 광고를 받거나 순위를 매기지 않아요. 지도 앱의 검색 결과를 그대로 연결해요.</Muted>
      </Card>

      <SectionTitle>학원 고를 때 확인할 것</SectionTitle>
      <Card style={{ gap: 10 }}>
        {ACADEMY_CHECKLIST.map((c) => (
          <View key={c} style={{ flexDirection: 'row', gap: 10 }}>
            <Text style={{ fontSize: 15 }}>☑️</Text>
            <Text style={[type.body, { flex: 1 }]}>{c}</Text>
          </View>
        ))}
      </Card>

      <Muted style={{ marginTop: 16 }}>
        참고 기준은 일반적인 권장 활동을 바탕으로 한 대략적인 값이에요. 아이의 흥미와 컨디션, 가정 상황이 가장 중요해요. 아이가 힘들어하면 줄이는 것도 좋은 선택이에요.
      </Muted>
    </Screen>
  );
}
