import { router } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Linking, Platform, Pressable, TextInput, View } from 'react-native';
import { distanceLabel, useNearbyAcademies } from '../nearby';
import { FEATURES } from '../features';
import { pickSponsored } from '../ads';
import { Badge, Button, Card, Chip, colors, Glow, Icon, IconButton, Muted, Row, Screen, SectionTitle, type, Text, type IconName } from '../ui';
import {
  ACADEMY_CHECKLIST,
  AGE_BAND_LABEL,
  COMMON_BY_BAND,
  EDU_GOALS,
  GOAL_PATH,
  analyzePortfolio,
  domainOf,
  DOMAIN_INFO,
  LEVEL_LABEL,
  mapSearchUrls,
  planClass,
  recommendAcademies,
  type DomainStat,
  type Portfolio,
  type Recommendation,
  type Level,
  type Suggestion,
  SCHOOL_DISTRICTS,
} from '../portfolio';
import { KidSwitcher } from './parts';
import { SpendCard } from './SpendCard';
import {
  DEFAULT_BEDTIME,
  DEFAULT_WAKE,
  compareChecks,
  extrasOf,
  monthKey,
  officialChecks,
  previousCheck,
  snapshotOf,
  summaryLine,
  won,
  type OfficialCheck,
} from '../standards';
import { reportHtml } from '../report';
import { outputHtml } from '../printsheet';
import { useKids } from '../store';
import { CHILD_TYPES, josa } from '../personality';
import { WEEKDAY } from '../time';
import { shareText } from '../share';
import { aiPrompt, ASK_TOPICS, feeFuture, feeLevel, feeShareText, THINGS_NOTE, wonBig, type AskTopic } from '../insight';

/** 이대로 계속하면? 한 달 교육비가 이어질 때 모이는 금액 (재미용) */
function FeeFutureCard({ monthly, ageYears }: { monthly: number; ageYears: number }) {
  const [msg, setMsg] = useState('');
  const [open, setOpen] = useState(false);
  const lv = feeLevel(monthly);
  const list = feeFuture(monthly, ageYears);
  if (!lv) {
    return (
      <Card>
        <Muted>유치원·학원·학습 일정을 눌러 한 달 비용을 넣으면, 이대로 계속할 때 얼마가 모이는지 재미로 보여 드려요.</Muted>
      </Card>
    );
  }
  const share = async () => {
    const r = await shareText(feeShareText(monthly, ageYears));
    setMsg(r === 'copied' ? '복사했어요. 카톡에 붙여 넣어 보내 주세요.' : r === 'failed' ? '보내지 못했어요. 다시 눌러 주세요.' : '');
  };
  return (
    <Card style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Text style={{ fontSize: 40 }} accessibilityElementsHidden importantForAccessibility="no">
          {lv.emoji}
        </Text>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={type.caption}>우리 집 교육비 레벨</Text>
          <Text style={type.title}>{lv.label}</Text>
          <Muted>{lv.desc}</Muted>
        </View>
      </View>
      <Text style={type.caption}>한 달 {wonBig(monthly)}이 이대로 계속되면</Text>
      <View style={{ gap: 8 }}>
        {(open ? list : list.slice(-1)).map((m) => (
          <View key={m.label} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.surface, borderRadius: 14, padding: 12 }}>
            <View style={{ width: 92 }}>
              <Text style={type.caption}>{m.label}</Text>
              <Text style={[type.label, type.num]}>{wonBig(m.total)}</Text>
            </View>
            <Text style={[type.body, { flex: 1 }]}>{m.like ? `≈ ${m.like}` : ''}</Text>
          </View>
        ))}
      </View>
      {list.length > 1 ? (
        <Text onPress={() => setOpen(!open)} accessibilityRole="button" style={[type.caption, { fontWeight: '800', color: colors.text, alignSelf: 'center', paddingVertical: 4 }]}>
          {open ? '접기 ▴' : '1년 뒤부터 차례로 보기 ▾'}
        </Text>
      ) : null}
      <Muted>{open ? `지금 비용이 그대로 이어진다고 가정한 재미용 계산이에요. ${THINGS_NOTE}` : '지금 비용이 그대로 이어진다고 가정한 재미용 계산이에요.'}</Muted>
      <Button label="카톡으로 자랑하기" icon="chatbubble" onPress={share} />
      {msg ? <Muted>{msg}</Muted> : null}
    </Card>
  );
}

/** AI에게 물어볼 질문 만들기: 기록을 정리해 복사·공유해요 (아이 이름은 빼요) */
function AskAiCard({ make, ageYears }: { make: (t: AskTopic) => string; ageYears: number }) {
  const topics = ASK_TOPICS.filter((t) => t.id !== 'school' || (ageYears >= 4 && ageYears <= 7));
  const [topic, setTopic] = useState<AskTopic>('balance');
  const [msg, setMsg] = useState('');
  const [open, setOpen] = useState(false);
  const text = make(topic);
  const send = async () => {
    const r = await shareText(text);
    setMsg(r === 'copied' ? '질문을 복사했어요. AI 앱을 열고 붙여 넣어 주세요.' : r === 'failed' ? '보내지 못했어요. 다시 눌러 주세요.' : '');
  };
  if (!open) {
    return (
      <Pressable onPress={() => setOpen(true)} accessibilityRole="button" accessibilityLabel="AI에게 물어보기 열기">
        {({ pressed }) => (
          <Card style={[{ flexDirection: 'row', alignItems: 'center', gap: 12 }, pressed && { opacity: 0.8 }]}>
            <Icon name="sparkles" size={20} color={colors.primary} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={type.label}>AI에게 물어볼 질문, 대신 써 드려요</Text>
              <Muted>우리 아이 학원·일정을 정리한 질문이에요. 복사해서 ChatGPT·Claude에 붙여 넣기만 하면 돼요</Muted>
            </View>
            <Icon name="chevron-forward" size={18} color={colors.muted} />
          </Card>
        )}
      </Pressable>
    );
  }
  return (
    <Card style={{ gap: 12 }}>
      <Text style={type.body}>궁금한 것을 고르면, 이 앱의 기록을 정리한 질문 글을 만들어 드려요. ChatGPT나 Claude 같은 AI 앱에 붙여 넣어 물어보세요.</Text>
      <Row>
        {topics.map((t) => (
          <Chip key={t.id} label={t.label} selected={topic === t.id} onPress={() => setTopic(t.id)} />
        ))}
      </Row>
      <View style={{ backgroundColor: colors.surface, borderRadius: 14, padding: 12 }}>
        <Text style={[type.caption, { lineHeight: 18 }]} numberOfLines={6}>
          {text}
        </Text>
      </View>
      <Button label="질문 보내기 · 복사" icon="sparkles" onPress={send} />
      {msg ? <Muted>{msg}</Muted> : null}
      <Muted>아이 이름은 넣지 않아요. 보내는 곳은 부모님이 직접 골라요. AI 답변은 참고용이고 틀릴 수 있어요. 발달이나 건강이 걱정되면 소아과나 전문가와 상담해 주세요.</Muted>
    </Card>
  );
}

type Seg = 'analysis' | 'fee' | 'near';
const SEGS: { id: Seg; label: string; icon: IconName }[] = [
  { id: 'analysis', label: '분석', icon: 'analytics-outline' },
  { id: 'fee', label: '교육비', icon: 'wallet-outline' },
  { id: 'near', label: '동네 학원', icon: 'location-outline' },
];

/** 학원 탭 위쪽의 세 칸 버튼: 분석 · 교육비 · 동네 학원 */
function SegmentBar({ value, onChange }: { value: Seg; onChange: (s: Seg) => void }) {
  return (
    <View
      accessibilityRole="tablist"
      style={{ flexDirection: 'row', marginTop: 16, padding: 4, gap: 4, borderRadius: 16, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line }}
    >
      {SEGS.map((t) => {
        const on = t.id === value;
        return (
          <Pressable
            key={t.id}
            onPress={() => onChange(t.id)}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            style={({ pressed }) => [
              { flex: 1, minHeight: 44, borderRadius: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
              on && { backgroundColor: colors.card, shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 2 },
              pressed && !on && { opacity: 0.7 },
            ]}
          >
            <Icon name={t.icon} size={17} color={on ? colors.ink : colors.muted} />
            <Text style={{ fontSize: 15, fontWeight: on ? '800' : '600', color: on ? colors.ink : colors.muted }}>{t.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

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
        <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: info.color }} />
        <Text style={[type.label, { flex: 1 }]}>{info.label}</Text>
        <Text style={[type.caption, { fontWeight: '700' }]}>주 {hm(s.minutes)}</Text>
        <Badge label={s.target === 0 && s.minutes === 0 ? '선택' : LEVEL_LABEL[s.level]} tone={s.target === 0 && s.minutes === 0 ? 'neutral' : LEVEL_TONE[s.level]} />
      </View>
      <View style={{ height: 8, borderRadius: 4, backgroundColor: colors.surface, overflow: 'hidden' }}>
        <View style={{ width: `${pct * 100}%`, height: '100%', borderRadius: 4, backgroundColor: info.color }} />
        {s.target ? <View style={{ position: 'absolute', left: '50%', top: -2, bottom: -2, width: 2, backgroundColor: colors.ink, opacity: 0.55 }} /> : null}
      </View>
      {s.items.length ? <Muted>{s.items.join(' · ')}</Muted> : null}
    </View>
  );
}

/** 영역별 균형: 신경 쓸 영역을 위로 올리고 3개만 먼저 보여요 */
function DomainList({ list }: { list: DomainStat[] }) {
  const [all, setAll] = useState(false);
  const rank = (s: DomainStat) => (s.target > 0 && s.level !== 'ok' ? 0 : 1);
  const sorted = list.map((s, i) => ({ s, i })).sort((a, b) => rank(a.s) - rank(b.s) || a.i - b.i).map((x) => x.s);
  const shown = all ? sorted : sorted.slice(0, 3);
  return (
    <>
      <Card style={{ paddingVertical: 6 }}>
        {shown.map((s) => (
          <DomainRow key={s.domain} s={s} />
        ))}
      </Card>
      {sorted.length > 3 ? (
        <View style={{ marginTop: 10 }}>
          <Button label={all ? '접기' : `나머지 ${sorted.length - 3}개 더 보기`} variant="outline" onPress={() => setAll(!all)} />
        </View>
      ) : null}
    </>
  );
}

function SuggestionCard({ s }: { s: Suggestion }) {
  const accent = s.tone === 'rest' ? colors.warn : colors.primary;
  const tag = s.tone === 'rest' ? '쉬어 가기' : '유지';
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
    </Card>
  );
}

/** 부족한 영역을 채울 추천 학원 한 장: 왜, 얼마나, 언제, 넣으면 점수가 어떻게 바뀌는지 */
/** 학원 광고 한 칸 (FEATURES.ads 가 켜졌을 때만). 추천 순위와 섞지 않고 '광고'라고 꼭 표시해요 */
function SponsoredCard({ domains, area }: { domains: string[]; area?: string }) {
  const ad = pickSponsored(domains, area);
  if (!ad) return null;
  return (
    <Pressable onPress={() => Linking.openURL(ad.url)} accessibilityRole="link" accessibilityLabel={`광고 ${ad.name}`}>
      <Card style={{ gap: 4 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Badge label="광고" />
          <Text style={type.label}>{ad.name}</Text>
        </View>
        <Muted>{ad.line}</Muted>
      </Card>
    </Pressable>
  );
}

function RecommendCard({ r, p, area }: { r: Recommendation; p: Portfolio; area?: string }) {
  const { items, child } = useKids();
  const [cls, setCls] = useState(r.cls);
  // 대안을 고르면 같은 빈 시간 기준으로 다시 계산합니다.
  const plan = useMemo(() => (cls === r.cls ? r : { ...r, ...planClass(items, child.ageYears, p, r.domain, cls) }), [cls, r, items, child.ageYears, p]);
  const info = DOMAIN_INFO[r.domain];
  const gain = plan.scoreAfter - plan.scoreBefore;
  const query = cls.includes('학원') ? cls : `${cls} 학원`;
  const urls = mapSearchUrls(area ?? '', query);
  const nearby = useNearbyAcademies(area, cls);
  return (
    <Card style={{ gap: 10, borderWidth: r.rank === 1 ? 1.5 : 0, borderColor: colors.primary }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Badge label={`추천 ${r.rank}`} tone={r.rank === 1 ? 'brand' : 'neutral'} />
        <Text style={[type.caption, { fontWeight: '800', color: info.color }]}>
          {info.label} 보완
        </Text>
      </View>
      <Text style={[type.title, { fontSize: 24, lineHeight: 30 }]}>{cls}</Text>
      <Text style={type.body}>{plan.good}</Text>
      <View style={{ backgroundColor: colors.surface, borderRadius: 14, padding: 12, gap: 6 }}>
        <Text style={[type.caption, { fontWeight: '800' }]}>왜 필요해요?</Text>
        <Text style={type.body}>{plan.reason}</Text>
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <View style={{ flex: 1, borderRadius: 14, padding: 12, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line, gap: 2 }}>
          <Text style={[type.caption, { fontWeight: '800' }]}>얼마나</Text>
          <Text style={type.label}>
            주 {plan.perWeek}회 · {plan.minutes}분
          </Text>
        </View>
        <View style={{ flex: 1.3, borderRadius: 14, padding: 12, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line, gap: 2 }}>
          <Text style={[type.caption, { fontWeight: '800' }]}>언제 (비어 있는 시간)</Text>
          {plan.slots.length ? (
            plan.slots.map((x) => (
              <Text key={x.day} style={type.label}>
                {WEEKDAY[x.day]} {x.start}~{x.end}
              </Text>
            ))
          ) : (
            <Text style={type.label}>빈 시간 없음</Text>
          )}
        </View>
      </View>
      {plan.slots.length ? (
        <Text style={[type.body, { fontWeight: '700' }]}>
          넣으면 균형 점수 {plan.scoreBefore} → <Text style={{ color: colors.primaryInk, fontWeight: '900' }}>{plan.scoreAfter}</Text>
          {gain > 0 ? ` (+${gain})` : ''}
        </Text>
      ) : (
        <Muted>
          평일 오후가 꽉 차 있어요.{plan.swapOut ? ` 시간이 많은 ‘${plan.swapOut}’ 하나를 이 수업으로 바꾸는 것을 고려해 보세요.` : ' 주말이나 다른 수업 대신 넣는 것을 고려해 보세요.'}
        </Muted>
      )}
      {r.alternatives.length > 1 ? (
        <View style={{ gap: 6 }}>
          <Muted>같은 영역의 다른 수업</Muted>
          <Row>
            {r.alternatives.map((c) => (
              <Chip key={c} label={c} selected={cls === c} onPress={() => setCls(c)} />
            ))}
          </Row>
        </View>
      ) : null}
      <Muted>학원 대신 집에서: {plan.atHome}</Muted>
      <View style={{ borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 12, gap: 8 }}>
        <Text style={type.label}>
          {area ? `${area} ` : '우리 동네 '}{query}
        </Text>
        {!area ? (
          <Muted>위에 동네를 넣으면 이 영역을 채울 동네 학원을 바로 찾아 드려요.</Muted>
        ) : nearby.status === 'loading' ? (
          <ActivityIndicator color={colors.primary} />
        ) : nearby.status === 'done' && nearby.places.length ? (
          <View style={{ gap: 8 }}>
            {nearby.places.slice(0, 3).map((pl) => (
              <Pressable
                key={pl.url}
                onPress={() => Linking.openURL(pl.url)}
                accessibilityRole="link"
                accessibilityLabel={`${pl.name} 자세히 보기`}
                style={({ pressed }) => [{ borderRadius: 14, padding: 12, backgroundColor: colors.surface, gap: 2 }, pressed && { opacity: 0.7 }]}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Text style={[type.label, { flex: 1 }]} numberOfLines={1}>
                    {pl.name}
                  </Text>
                  {pl.distance != null ? <Text style={[type.caption, { fontWeight: '800' }]}>{distanceLabel(pl.distance)}</Text> : null}
                </View>
                <Muted numberOfLines={1}>{pl.address}</Muted>
                {pl.phone ? (
                  <Text onPress={() => Linking.openURL(`tel:${pl.phone!.replace(/[^0-9+]/g, '')}`)} style={[type.caption, { color: colors.primaryInk, fontWeight: '800' }]}>
                    📞 {pl.phone}
                  </Text>
                ) : null}
              </Pressable>
            ))}
            <Muted>카카오맵에 학원으로 등록된 곳 중 가까운 순으로 안내해요. 지도에 없는 학원은 나오지 않을 수 있어요. 광고·제휴와 관계없어요.</Muted>
          </View>
        ) : nearby.status === 'done' ? (
          <Muted>주변 지도에 등록된 학원을 찾지 못했어요. 지도에 없는 학원도 있으니, 지도 앱에서 넓게 찾아보거나 주변 추천을 참고해 주세요.</Muted>
        ) : null}
        {/* 추천마다 아래에 늘 지도 버튼: 목록이 있어도 지도 앱에서 더 넓게 볼 수 있게 */}
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Button label="네이버 지도" icon="map" variant="outline" onPress={() => Linking.openURL(urls.naver)} style={{ flex: 1 }} />
          <Button label="카카오맵" icon="navigate" variant="outline" onPress={() => Linking.openURL(urls.kakao)} style={{ flex: 1 }} />
        </View>
      </View>
    </Card>
  );
}

/** 동네 학원 찾기 아래 안내: 검색 결과를 어떻게 보고, 상담 전에 무엇을 확인할지 */
const SEARCH_TIPS = [
  '검색 범위: 입력하신 동네를 기준으로 반경 약 3km(결과가 없으면 6km) 안에서, 카카오맵에 학원으로 등록된 곳만 가까운 순으로 안내해요.',
  '빠진 학원이 있을 수 있어요: 지도에 등록하지 않았거나 다른 업종으로 등록된 학원, 공부방·교습소·개인 레슨은 결과에 나오지 않을 수 있어요. 지역 맘카페나 주변 추천도 함께 참고해 주세요.',
  '참고용 정보예요: 결과는 지도 서비스의 공개 정보를 그대로 보여 주는 것이고, 앱이 학원의 수업 질이나 운영 상태를 평가하거나 보증하지 않아요. 광고·제휴와도 관계없어요.',
  '등록 여부 확인: 교육청에 정식 등록된 학원·교습소인지와 교습과목·교습비는 교육부 나이스(NEIS) 학원민원서비스에서 조회할 수 있어요.',
  '상담 때 확인할 것: 게시된 수강료 외에 교재비·차량비 같은 추가 비용, 셔틀이라면 어린이 통학버스 신고 여부와 보호자(동승자) 탑승 여부를 꼭 물어보세요.',
  '체험 수업 먼저: 등록 전에는 체험 수업으로 아이 반응을 먼저 보고, 다녀온 뒤 학원 일정의 ‘아이 반응’에 기록해 두면 다음 분석에 반영돼요.',
];
/**
 * 학군지 학원 구경하기: 서울·경기·광역시로 나눠 한눈에 보여 줘요.
 * 눌러도 '우리 동네'는 그대로이고, 추천 학원 검색만 그 동네로 잠깐 바뀌어요.
 */
function DistrictCard({ peek, onPeek }: { peek: string | null; onPeek: (q: string | null) => void }) {
  const [info, setInfo] = useState(false);
  return (
    <Card style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="school" size={19} color={colors.primaryInk} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={type.label}>학군지 학원가 구경하기</Text>
          <Text style={[type.caption, { marginTop: 1 }]}>눌러도 우리 동네는 바뀌지 않아요</Text>
        </View>
      </View>
      {SCHOOL_DISTRICTS.map((g, gi) => (
        <View key={g.region} style={{ flexDirection: 'row', gap: 10, paddingTop: gi ? 10 : 0, borderTopWidth: gi ? 1 : 0, borderTopColor: colors.line }}>
          <Text style={[type.caption, { width: 44, paddingTop: 9, fontWeight: '800', color: colors.text }]}>{g.region}</Text>
          <View style={{ flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {g.places.map((x) => (
              <Chip key={x.q} label={x.label} selected={peek === x.q} onPress={() => onPeek(peek === x.q ? null : x.q)} />
            ))}
          </View>
        </View>
      ))}
      <Text onPress={() => setInfo(!info)} accessibilityRole="button" style={[type.caption, { color: colors.muted, paddingVertical: 2 }]}>
        ⓘ 공식 지정이나 순위가 아니에요 · {info ? '접기 ▴' : '자세히 ▾'}
      </Text>
      {info ? (
      <View style={{ backgroundColor: colors.surface, borderRadius: 12, padding: 12, gap: 6 }}>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          <Icon name="information-circle-outline" size={16} color={colors.muted} />
          <Text style={[type.caption, { flex: 1, color: colors.text, lineHeight: 19 }]}>
            공식 지정이나 순위가 아니에요. 신문·방송에서 ‘학군지’로 자주 소개되는 학원가를 지역마다 골고루 몇 곳 모았어요. 여기 없는 동네에도 좋은 학원가가 많아요.
          </Text>
        </View>
        <Text style={[type.caption, { color: colors.text, lineHeight: 19, paddingLeft: 22 }]}>다른 동네는 위 ‘우리 동네’ 칸에 적으면 전국 어디나 찾을 수 있어요.</Text>
        <Text
          onPress={() =>
            Linking.openURL(
              `mailto:woorizipofficial@gmail.com?subject=${encodeURIComponent('[우리아이 하루] 우리 동네 학원가도 넣어 주세요')}&body=${encodeURIComponent('동네 이름:\n(예: 수원 영통동, 인천 송도동)\n')}`,
            ).catch(() => {})
          }
          accessibilityRole="link"
          style={[type.caption, { color: colors.primaryInk, fontWeight: '800', paddingLeft: 22, paddingVertical: 4 }]}
        >
          ✉️ 우리 동네 학원가도 넣어 주세요
        </Text>
      </View>
      ) : null}
    </Card>
  );
}

function SearchGuide() {
  const [open, setOpen] = useState(false);
  if (!open) {
    return (
      <Text onPress={() => setOpen(true)} accessibilityRole="button" style={[type.caption, { color: colors.muted, paddingVertical: 2 }]}>
        ⓘ 검색 결과 안내 ▾
      </Text>
    );
  }
  return (
    <View style={{ marginTop: 6, borderRadius: 14, backgroundColor: colors.surface, padding: 14, gap: 6 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Icon name="information-circle-outline" size={16} color={colors.muted} />
        <Text style={[type.caption, { fontWeight: '700', color: colors.text }]}>동네 학원 검색 결과 안내</Text>
      </View>
      {SEARCH_TIPS.map((t) => {
        const i = t.indexOf(': ');
        return (
          <Text key={t} style={{ fontSize: 13, lineHeight: 19, color: colors.muted }}>
            · {i > 0 ? <Text style={{ fontSize: 13, fontWeight: '600', color: colors.text }}>{t.slice(0, i)} </Text> : null}
            {i > 0 ? t.slice(i + 2) : t}
          </Text>
        );
      })}
    </View>
  );
}

/** 공식 기준 한 줄 카드: 상태 · 제목 · 설명 · 출처 */
const TONE = {
  good: { bg: '#E7F6EF', fg: '#12805C', label: '좋아요' },
  warn: { bg: colors.warnSoft, fg: colors.warn, label: '살펴봐요' },
  info: { bg: colors.primarySoft, fg: colors.primaryInk, label: '참고' },
};

/** 공식 기준: 한 줄씩 보여 주고, 눌러야 자세한 설명과 출처가 펼쳐져요 (살펴볼 항목은 처음부터 펼쳐요) */
function OfficialList({ list }: { list: OfficialCheck[] }) {
  const [open, setOpen] = useState<string[]>(() => list.filter((c) => c.status === 'warn').map((c) => c.id));
  return (
    <Card style={{ paddingVertical: 4 }}>
      {list.map((c, i) => {
        const tone = TONE[c.status];
        const on = open.includes(c.id);
        return (
          <View key={c.id} style={i > 0 ? { borderTopWidth: 1, borderTopColor: colors.line } : undefined}>
            <Pressable
              onPress={() => setOpen(on ? open.filter((x) => x !== c.id) : [...open, c.id])}
              accessibilityRole="button"
              accessibilityState={{ expanded: on }}
              accessibilityLabel={`${tone.label}, ${c.title}`}
              style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48, paddingVertical: 8 }, pressed && { opacity: 0.7 }]}
            >
              <View style={{ backgroundColor: tone.bg, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 2 }}>
                <Text style={{ color: tone.fg, fontSize: 12, fontWeight: '700' }}>{tone.label}</Text>
              </View>
              <Text style={[type.label, { flex: 1 }]}>{c.title}</Text>
              <Icon name={on ? 'chevron-up' : 'chevron-down'} size={18} color={colors.muted} />
            </Pressable>
            {on ? (
              <View style={{ gap: 4, paddingBottom: 12 }}>
                <Text style={type.body}>{c.text}</Text>
                {c.source ? (
                  <Text style={[type.caption, { fontSize: 12 }]}>
                    출처 · {c.source.org} 「{c.source.title}」
                  </Text>
                ) : null}
              </View>
            ) : null}
          </View>
        );
      })}
    </Card>
  );
}

/** 잠드는·일어나는 시간: 한 줄로 보여 주고 '바꾸기'를 누르면 고를 수 있어요 */
export function SleepRow({ bedtime, wakeTime, onChange }: { bedtime: string; wakeTime: string; onChange: (v: { bedtime?: string; wakeTime?: string }) => void }) {
  const [edit, setEdit] = useState(false);
  return (
    <Card style={{ marginTop: 10, gap: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Icon name="moon-outline" size={18} color={colors.muted} />
        <Text style={[type.body, { flex: 1 }]}>
          잠 {bedtime} · 일어남 {wakeTime}
        </Text>
        <Button label={edit ? '닫기' : '바꾸기'} variant="outline" onPress={() => setEdit(!edit)} style={{ minHeight: 36, paddingVertical: 6, paddingHorizontal: 14 }} />
      </View>
      {edit ? (
        <>
          <Text style={type.caption}>잠드는 시간</Text>
          <Row>
            {['20:00', '20:30', '21:00', '21:30', '22:00', '22:30'].map((t) => (
              <Chip key={t} label={t} selected={bedtime === t} onPress={() => onChange({ bedtime: t })} />
            ))}
          </Row>
          <Text style={type.caption}>일어나는 시간</Text>
          <Row>
            {['06:30', '07:00', '07:30', '08:00', '08:30'].map((t) => (
              <Chip key={t} label={t} selected={wakeTime === t} onPress={() => onChange({ wakeTime: t })} />
            ))}
          </Row>
        </>
      ) : null}
    </Card>
  );
}

/** 일정 점검: 먼저 2개만 보여 주고 나머지는 '더 보기'로 */
function SuggestionList({ list }: { list: Suggestion[] }) {
  const [all, setAll] = useState(false);
  const shown = all ? list : list.slice(0, 2);
  return (
    <View style={{ gap: 12 }}>
      {shown.map((x) => (
        <SuggestionCard key={x.id} s={x} />
      ))}
      {list.length > 2 ? <Button label={all ? '접기' : `더 보기 (${list.length - 2}개)`} variant="outline" onPress={() => setAll(!all)} /> : null}
    </View>
  );
}

/** 학원 분석 화면 (양육자 전용 앱이라 따로 확인 없이 열려요) */
export function PortfolioScreen({ asTab = false }: { asTab?: boolean } = {}) {
  return <PortfolioBody asTab={asTab} />;
}

function PortfolioBody({ asTab }: { asTab: boolean }) {
  const { child, items, settings, setSettings, family, setGoal, checks: monthChecks, saveMonthCheck, setSleep, isSample } = useKids();
  const goal = child.goal ?? 'balance';
  const [area, setArea] = useState(settings.area ?? '');
  const [peek, setPeek] = useState<string | null>(null);
  const peekLabel = peek ? SCHOOL_DISTRICTS.flatMap((g) => g.places).find((x) => x.q === peek)?.label : null;
  const searchArea = peek ?? settings.area;
  const saveArea = () => area.trim() !== (settings.area ?? '') && setSettings({ ...settings, area: area.trim() || undefined });
  const p = useMemo(() => analyzePortfolio(items, child.ageYears, goal), [items, child.ageYears, goal]);
  const recs = useMemo(() => recommendAcademies(items, child.ageYears, goal), [items, child.ageYears, goal]);
  const path = GOAL_PATH[goal][p.band];
  const checks = p.suggestions.filter((s) => s.tone !== 'add');
  const official = useMemo(() => officialChecks(p, items, child), [p, items, child]);
  const ex = useMemo(() => extrasOf(items, domainOf), [items]);
  const summary = summaryLine(p, child.name);
  const month = monthKey();
  const cur = useMemo(() => snapshotOf(p, ex), [p, ex]);
  const prev = previousCheck(monthChecks, month);
  useEffect(() => saveMonthCheck(month, cur), [month, cur, saveMonthCheck]);
  const [reportErr, setReportErr] = useState(false);
  const [seg, setSeg] = useState<Seg>('analysis');
  const [detail, setDetail] = useState(false);
  const [goalInfo, setGoalInfo] = useState(false);
  const [allRecs, setAllRecs] = useState(false);
  const [checkOpen, setCheckOpen] = useState(false);
  const sendReport = async () =>
    setReportErr(!(await outputHtml(reportHtml({ child, month, p, summary, official, ex, prev, cur }), '학원 리포트 보내기')));
  const maxDay = Math.max(60, ...p.days.map((d) => d.minutes));
  const verdict =
    p.score >= 85 ? '균형이 아주 좋아요' : p.score >= 70 ? '대체로 균형이 좋아요' : p.score >= 50 ? '조금만 다듬으면 좋아요' : '살펴볼 점이 있어요';

  return (
    <Screen>
      <KidSwitcher style={{ marginTop: 4 }} />
      {asTab ? null : (
        <View style={{ flexDirection: 'row', alignItems: 'center', marginLeft: -10 }}>
          <IconButton
            name="arrow-back"
            label="뒤로"
            color={colors.ink}
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/' as never))}
          />
        </View>
      )}
      <Text style={[type.display, asTab && { marginTop: 8 }]} accessibilityRole="header">
        우리 아이 학원
      </Text>
      <Text style={[type.body, { color: colors.muted, marginTop: 6 }]}>
        {child.name} · 만 {child.ageYears}세 · {AGE_BAND_LABEL[p.band]} 기준으로 일주일을 살펴봤어요
      </Text>

      <SegmentBar value={seg} onChange={setSeg} />

      {seg === 'analysis' ? (
        <>
        {/* 후킹 카드: 교육비 레벨 · AI에게 물어보기 · 동네 학원 */}
        <SectionTitle>🚘 재미로 보는 우리 집 교육비 레벨</SectionTitle>
        <FeeFutureCard monthly={ex.fee} ageYears={child.ageYears} />

        <SectionTitle>🤖 AI에게 물어보기 (학습 컨설팅 프롬프트)</SectionTitle>
        <AskAiCard ageYears={child.ageYears} make={(topic) => aiPrompt({ child, p, official, ex, items, topic })} />

        <Pressable
          onPress={() => setSeg('near')}
          accessibilityRole="button"
          accessibilityLabel="동네 학원 찾기"
          style={({ pressed }) => [
            { marginTop: 10, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 18, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line },
            pressed && { opacity: 0.85 },
          ]}
        >
          <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="location-outline" size={20} color={colors.text} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={type.label}>📍 동네 학원 찾기</Text>
            <Text style={type.caption}>우리 동네 추천 학원 · 학군지 학원가 구경하기</Text>
          </View>
          <Icon name="chevron-forward" size={18} color={colors.muted} />
        </Pressable>

        <Pressable
          onPress={() => setDetail((v) => !v)}
          accessibilityRole="button"
          accessibilityState={{ expanded: detail }}
          style={({ pressed }) => [{ marginTop: 22, paddingVertical: 12, alignItems: 'center' }, pressed && { opacity: 0.6 }]}
        >
          <Text style={[type.label, { color: colors.muted }]}>{detail ? '자세한 분석 접기 ▴' : '균형 점수 · 공식 기준 · 요일별 자세히 보기 ▾'}</Text>
        </Pressable>

        {detail ? (
        <>
        {/* 요약 */}
        <Glow style={{ marginTop: 18, gap: 14 }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 10 }}>
            <Text style={[type.numeral, { color: colors.ink, fontSize: 52, lineHeight: 58 }]}>{p.score}</Text>
            <View style={{ paddingBottom: 8 }}>
              <Text style={{ color: colors.ink, fontSize: 13, fontWeight: '700', opacity: 0.85 }}>균형 점수</Text>
              <Text style={{ color: colors.ink, fontSize: 17, fontWeight: '800' }}>{verdict}</Text>
            </View>
          </View>
          <Text style={{ color: colors.ink, fontSize: 15, lineHeight: 22, fontWeight: '600' }}>{summary}</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {[
              { k: '학원', v: `${p.academyCount}곳 · 주 ${p.academySessions}회` },
              { k: '주간 학원', v: hm(p.academyMinutes) },
              { k: '주간 집 학습', v: hm(p.studyMinutes) },
            ].map((x) => (
              <View key={x.k} style={{ flex: 1, backgroundColor: 'rgba(255,255,255,0.65)', borderRadius: 14, padding: 10, gap: 2 }}>
                <Text style={{ color: colors.ink, fontSize: 12, fontWeight: '700', opacity: 0.85 }}>{x.k}</Text>
                <Text style={{ color: colors.ink, fontSize: 14, fontWeight: '800' }}>{x.v}</Text>
              </View>
            ))}
          </View>
        </Glow>

        {/* 재미로 보는 우리 가족 성향 */}
        <Pressable
          onPress={() => router.push('/family' as never)}
          accessibilityRole="link"
          accessibilityLabel="재미로 보는 우리 가족 성향 보기"
          style={({ pressed }) => [
            { marginTop: 10, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 18, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line },
            pressed && { opacity: 0.85 },
          ]}
        >
          <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="people-outline" size={20} color={colors.text} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={type.label}>{family.child ? `${josa(child.name, '은', '는')} ${family.child} ${CHILD_TYPES[family.child]?.name ?? ''}` : '재미로 보는 우리 가족 성향'}</Text>
            <Text style={type.caption}>{family.child ? '엄마·아빠와의 궁합과 상황별 육아법 보기' : '아이 성향 · 엄마 아빠와의 궁합 · 상황별 육아법'}</Text>
          </View>
          <Icon name="chevron-forward" size={18} color={colors.muted} />
        </Pressable>

        <SectionTitle>공식 기준으로 점검</SectionTitle>
        <OfficialList list={official} />
        <SleepRow bedtime={child.bedtime ?? DEFAULT_BEDTIME} wakeTime={child.wakeTime ?? DEFAULT_WAKE} onChange={setSleep} />

        <SectionTitle>영역별 균형</SectionTitle>
        <DomainList list={p.domains} />
        <Muted style={{ marginTop: 8 }}>막대 가운데 세로선이 {AGE_BAND_LABEL[p.band]} 참고 기준이에요. 학원과 집 학습을 합친 시간이에요.</Muted>

        <SectionTitle>요일별 바쁜 정도</SectionTitle>
        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6, height: 130 }}>
            {p.days.map((d) => {
              const over = d.tight.length > 0 || d.academies > (p.band === 'toddler' ? 1 : p.band === 'preschool' ? 2 : 3);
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

        {checks.length ? (
          <>
            <SectionTitle>일정 점검</SectionTitle>
            <SuggestionList list={checks} />
          </>
        ) : null}
        {p.unknown.length ? (
          <Muted style={{ marginTop: 10 }}>
            ‘{p.unknown.join('’, ‘')}’은(는) 어떤 수업인지 알 수 없어 분석에서 뺐어요. 일정 이름에 ‘수영’, ‘미술’처럼 종류를 넣어 주세요.
          </Muted>
        ) : null}

        <SectionTitle>한 달 점검</SectionTitle>
        <Card style={{ gap: 8 }}>
          {prev ? (
            <>
              <Text style={type.label}>{Number(prev.month.split('-')[1])}월 기록과 비교</Text>
              {compareChecks(prev.check, cur).map((c) => (
                <Text key={c} style={type.body}>
                  · {c}
                </Text>
              ))}
            </>
          ) : (
            <Muted>{isSample ? '우리 아이로 시작하면 달마다 분석 결과를 기록해 비교해 드려요.' : '이번 달 분석을 기록해 두었어요. 다음 달에 열면 이번 달과 비교해 드려요.'}</Muted>
          )}
          <Button label={Platform.OS === 'web' ? '이번 달 학원 리포트 인쇄' : '이번 달 학원 리포트 카톡으로 보내기'} icon="document-text-outline" onPress={sendReport} style={{ marginTop: 6 }} />
          {reportErr ? <Text style={{ color: colors.warn }}>리포트를 열지 못했어요. 잠시 뒤 다시 눌러 주세요.</Text> : null}
          <Muted>A4 한 장에 균형 점수, 공식 기준 점검, 교육비·반응, 지난달 비교를 담아요.</Muted>
        </Card>

        <Muted style={{ marginTop: 16 }}>
          영역별 참고 기준은 앱이 정한 대략적인 값이고, ‘공식 기준으로 점검’은 각 기관의 공개 권고를 쉽게 옮긴 거예요. 아이의 흥미와 컨디션, 가정 상황이 가장 중요해요. 아이가 힘들어하면 줄이는 것도 좋은 선택이에요.
        </Muted>
        </>
        ) : null}
        </>
      ) : null}

      {seg === 'fee' ? (
        <>
        <SectionTitle>교육비 · 이동 · 아이 반응</SectionTitle>
        <Card style={{ gap: 12 }}>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {[
              { k: '한 달 교육비', v: ex.fee ? won(ex.fee) : '입력 전' },
              { k: '일주일 바깥 시간', v: hm(ex.outsideWeek) },
              { k: '그중 오가는 시간', v: hm(ex.travelWeek) },
            ].map((x) => (
              <View key={x.k} style={{ flex: 1, backgroundColor: colors.surface, borderRadius: 14, padding: 10, gap: 2 }}>
                <Text style={type.caption}>{x.k}</Text>
                <Text style={[type.label, type.num]}>{x.v}</Text>
              </View>
            ))}
          </View>
          {ex.feeByKind.length ? <Muted>{ex.feeByKind.map((f) => `${f.label} ${won(f.fee)}`).join(' · ')}</Muted> : null}
          {ex.feeByDomain.length ? (
            <Muted>
              분야별 비중: {ex.feeByDomain.map((f) => `${DOMAIN_INFO[f.domain].label} ${Math.round((f.fee / ex.fee) * 100)}%`).join(' · ')}
            </Muted>
          ) : null}
          {ex.hard.length ? (
            <Text style={[type.body, { color: colors.warn }]}>
              힘들어하는 학원: {ex.hard.map((i) => `${i.title}(주 ${i.days.length}회)`).join(', ')}. 횟수를 줄이거나 쉬어 가는 것도 방법이에요.
            </Text>
          ) : null}
          {ex.like.length ? <Muted>좋아하는 학원: {ex.like.map((i) => i.title).join(', ')}</Muted> : null}
          <Muted>
            {ex.feeMissing ? `학원 ${ex.feeMissing}곳의 학원비가 비어 있어요. ` : ''}유치원·학원·화상 수업 일정을 눌러 한 달 비용과 아이 반응을 넣으면 더 정확해져요.
          </Muted>
        </Card>

        <SectionTitle>학원별 지출 포트폴리오</SectionTitle>
        <SpendCard />


        </>
      ) : null}

      {seg === 'near' ? (
        <>
        <View style={{ height: 18 }} />
        <Card style={{ gap: 8 }}>
          <Text style={type.label}>우리 동네</Text>
          <TextInput
            value={area}
            onChangeText={setArea}
            onBlur={saveArea}
            onSubmitEditing={saveArea}
            placeholder="예: 마포구 망원동"
            placeholderTextColor={colors.placeholder}
            accessibilityLabel="우리 동네"
            returnKeyType="search"
            style={{ minHeight: 48, borderWidth: 1, borderColor: colors.line, borderRadius: 12, paddingHorizontal: 14, fontSize: 16, color: colors.ink, backgroundColor: colors.card }}
          />
          <Muted>한 번 넣어 두면 추천 학원마다 우리 동네 지도에 등록된 학원을 자동으로 찾아 드려요.</Muted>
          <SearchGuide />
        </Card>
        <View style={{ height: 12 }} />
        <DistrictCard peek={peek} onPeek={setPeek} />

        <SectionTitle>우리 집 교육 목표</SectionTitle>
        <Row>
          {EDU_GOALS.map((g) => (
            <Chip key={g.id} label={g.label} selected={goal === g.id} onPress={() => setGoal(g.id)} />
          ))}
        </Row>
        <Text onPress={() => setGoalInfo(!goalInfo)} accessibilityRole="button" style={[type.caption, { color: colors.muted, paddingVertical: 8 }]}>
          고르면 추천 학원이 목표에 맞게 바뀌어요 · {goalInfo ? '접기 ▴' : `만 ${child.ageYears}세 준비 흐름 보기 ▾`}
        </Text>
        {goalInfo ? (
        <Card style={{ gap: 8 }}>
          <Text style={type.label}>
            {EDU_GOALS.find((g) => g.id === goal)!.label} · {EDU_GOALS.find((g) => g.id === goal)!.desc}
          </Text>
          {p.band === 'toddler' ? (
            <Muted>만 1~2세는 목표와 관계없이 어린이집 생활, 바깥 놀이, 그림책이 가장 좋아요. 목표에 맞춘 추천은 만 3세부터 달라져요.</Muted>
          ) : path ? (
            <>
              <Text style={[type.caption, { fontWeight: '800', color: colors.primaryInk }]}>{AGE_BAND_LABEL[p.band]} · 흔히 알려진 준비 흐름</Text>
              <Text style={type.body}>{path}</Text>
            </>
          ) : null}
          <View style={{ height: 1, backgroundColor: colors.line, marginVertical: 4 }} />
          <Text style={[type.caption, { fontWeight: '800', color: colors.text }]}>만 {child.ageYears}세 또래가 많이 다니는 학원</Text>
          <Row>
            {COMMON_BY_BAND[p.band].map((c) => (
              <Badge key={c} label={c} />
            ))}
          </Row>
          <Muted style={{ fontSize: 12 }}>일반적으로 알려진 경향을 정리한 참고 정보예요. 설문·통계 자료는 아니에요.</Muted>
        </Card>

        ) : null}

        <SectionTitle right={recs.length ? <Badge label={`${recs.length}곳`} tone="brand" /> : null}>추천 학원</SectionTitle>
        {recs.length ? (
          <>
            <Muted style={{ marginTop: -4, marginBottom: 12 }}>{child.name}의 일주일에서 부족한 영역부터 골랐어요.</Muted>
            {peek ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.primarySoft, borderRadius: 14, paddingVertical: 10, paddingLeft: 14, paddingRight: 8, marginBottom: 12 }}>
                <Icon name="eye-outline" size={18} color={colors.primaryInk} />
                <Text style={[type.body, { flex: 1, color: colors.primaryInk, fontWeight: '700' }]}>지금 {peekLabel} 학원을 보고 있어요</Text>
                <Pressable onPress={() => setPeek(null)} accessibilityRole="button" accessibilityLabel="우리 동네로 돌아가기" style={{ minHeight: 36, paddingHorizontal: 12, borderRadius: 10, backgroundColor: colors.card, justifyContent: 'center' }}>
                  <Text style={[type.caption, { color: colors.ink, fontWeight: '800' }]}>우리 동네로</Text>
                </Pressable>
              </View>
            ) : null}
            <View style={{ gap: 12 }}>
              {(allRecs ? recs : recs.slice(0, 3)).map((r) => (
                <RecommendCard key={`${r.id}-${r.cls}`} r={r} p={p} area={searchArea} />
              ))}
              {recs.length > 3 ? (
                <Button
                  label={allRecs ? '접기' : `추천 학원 ${recs.length - 3}곳 더 보기`}
                  variant="outline"
                  icon={allRecs ? 'chevron-up' : 'chevron-down'}
                  onPress={() => setAllRecs(!allRecs)}
                />
              ) : null}
              {FEATURES.ads ? <SponsoredCard domains={recs.map((r) => r.domain)} area={searchArea} /> : null}
            </View>
          </>
        ) : (
          <Card style={{ gap: 6 }}>
            <Text style={type.label}>더 보탤 학원이 없어요 👏</Text>
            <Muted>모든 영역이 참고 기준을 채우고 있어요. 지금처럼 꾸준히 이어 가세요.</Muted>
          </Card>
        )}

        <Pressable onPress={() => setCheckOpen(!checkOpen)} accessibilityRole="button" accessibilityState={{ expanded: checkOpen }} style={({ pressed }) => [{ marginTop: 22, paddingVertical: 12, alignItems: 'center' }, pressed && { opacity: 0.6 }]}>
          <Text style={[type.label, { color: colors.muted }]}>{checkOpen ? '학원 고를 때 확인할 것 접기 ▴' : '☑️ 학원 고를 때 확인할 것 ▾'}</Text>
        </Pressable>
        {checkOpen ? (
        <Card style={{ gap: 10 }}>
          {ACADEMY_CHECKLIST.map((c) => (
            <View key={c} style={{ flexDirection: 'row', gap: 10 }}>
              <Text style={{ fontSize: 15 }}>☑️</Text>
              <Text style={[type.body, { flex: 1 }]}>{c}</Text>
            </View>
          ))}
        </Card>
        ) : null}

          <Muted style={{ marginTop: 16 }}>추천은 앱이 일정의 빈 영역과 빈 시간을 보고 고른 참고 정보예요. 아이의 흥미와 가정 상황에 맞춰 골라 주세요.</Muted>
        </>
      ) : null}
    </Screen>
  );
}
