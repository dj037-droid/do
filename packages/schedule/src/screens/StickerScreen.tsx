import React, { useEffect, useRef, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { Button, Card, Celebration, colors, DISPLAY, Divider, Gem, Glow, inputStyle, Muted, Pill, Screen, SectionTitle, type, Text } from '../ui';
import { useKids } from '../store';
import {
  dayComplete,
  itemsToCheck,
  monthBadges,
  monthEarned,
  monthKey,
  payslip,
  prevMonth,
  treeStage,
  type Payslip,
  weekDays,
  weekEarned,
  weekKey,
  weeksOfMonth,
} from '../rewards';
import { fromDateKey, toDateKey, WEEKDAY } from '../time';
import type { Kind } from '../types';
import { say } from '../voice';

const KIND_EMOJI: Record<Kind, string> = { kinder: '🏫', academy: '🎒', study: '📚', other: '⭐' };
const won = (n: number) => `${n.toLocaleString('ko-KR')}원`;

/** 그라데이션 판 위의 진행 막대 */
function Progress({ value, max }: { value: number; max: number }) {
  const pct = Math.min(1, max ? value / max : 0);
  return (
    <View style={{ height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.25)', overflow: 'hidden' }}>
      <View style={{ width: `${pct * 100}%`, height: 8, borderRadius: 4, backgroundColor: '#fff' }} />
    </View>
  );
}

/** 월급을 나누는 세 칸. 아이가 읽기 쉬운 말로만 씁니다 */
export const JARS = [
  { key: 'save', emoji: '🐷', name: '모으기', say: '저금통에 쏙', bg: '#FFF4D1' },
  { key: 'spend', emoji: '🍭', name: '쓰기', say: '사고 싶은 것', bg: '#FFE9F4' },
  { key: 'invest', emoji: '🌱', name: '투자해 보기', say: '회사 공부하기', bg: '#E3F6EC' },
] as const;

/** 월급 명세서: "⭐ 별 27개 → 13,500원"처럼 곱셈 없이 보여 줍니다 */
function SlipTable({ slip, light = false }: { slip: Payslip; light?: boolean }) {
  const fg = light ? '#fff' : colors.text;
  const sub = light ? 'rgba(255,255,255,0.85)' : colors.muted;
  return (
    <View style={{ gap: 8 }}>
      {slip.lines.map((l) => (
        <View key={l.label} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, opacity: l.count ? 1 : 0.55 }}>
          <Text style={{ fontSize: 24, width: 30, textAlign: 'center' }}>{l.emoji}</Text>
          <View style={{ flex: 1 }}>
            <Text style={{ color: fg, fontSize: 16, fontWeight: '800' }}>
              {l.label} {l.count}개
            </Text>
            <Text style={{ color: sub, fontSize: 12 }}>
              하나에 {won(l.unit)}
            </Text>
          </View>
          <Text style={{ color: fg, fontSize: 16, fontWeight: '800' }}>{won(l.amount)}</Text>
        </View>
      ))}
      <View style={{ height: 1, backgroundColor: light ? 'rgba(255,255,255,0.4)' : colors.line, marginVertical: 2 }} />
      <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
        <Text style={{ color: fg, fontFamily: DISPLAY, fontSize: 20, flex: 1 }}>모두</Text>
        <Text style={{ color: fg, fontFamily: DISPLAY, fontSize: 26 }}>{won(slip.total)}</Text>
      </View>
      {slip.total > 0 ? (
        <>
          <Text style={{ color: sub, fontSize: 13, fontWeight: '700', marginTop: 4 }}>이렇게 나눠요</Text>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {JARS.map((j) => (
              <View key={j.key} style={{ flex: 1, borderRadius: 14, padding: 10, alignItems: 'center', backgroundColor: light ? 'rgba(255,255,255,0.18)' : j.bg }}>
                <Text style={{ fontSize: 26 }}>{j.emoji}</Text>
                <Text style={{ color: fg, fontSize: 15, fontWeight: '800' }}>{won(slip[j.key])}</Text>
                <Text style={{ color: sub, fontSize: 12, textAlign: 'center' }}>{j.say}</Text>
              </View>
            ))}
          </View>
        </>
      ) : null}
    </View>
  );
}

/**
 * 칭찬 규칙 사다리: 별 → 메달 → 트로피 → 월급.
 * 글을 못 읽는 아이도 그림 순서로 알 수 있게 크게 그리고, [읽어 주기]로 소리 내어 들려줍니다.
 */
export function RuleLadder({ weekGoal, monthGoal, perStar }: { weekGoal: number; monthGoal: number; perStar: number }) {
  const steps = [
    { emoji: '⭐', when: '오늘 할 일을 다 하면', get: '별 1개' },
    { emoji: '🏅', when: `별 ${weekGoal}개를 모으면`, get: '메달 + 작은 소원' },
    { emoji: '🏆', when: `메달 ${monthGoal}개를 모으면`, get: '트로피 + 큰 소원' },
    { emoji: '💰', when: '다음 달 1일에', get: '모은 만큼 월급' },
  ];
  const script = `별 하나에 ${perStar}원. ` + steps.map((x) => `${x.when}, ${x.get}.`).join(' ').replace(/\+/g, '이랑');
  return (
    <Card style={{ gap: 4 }}>
      {steps.map((x, i) => (
        <View key={x.emoji} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 6 }}>
          <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontSize: 26 }}>{x.emoji}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[type.caption, { fontSize: 14 }]}>{x.when}</Text>
            <Text style={{ fontFamily: DISPLAY, fontSize: 19, lineHeight: 25, color: colors.text }}>{x.get}</Text>
          </View>
          {i < steps.length - 1 ? <Text style={{ color: colors.faint, fontSize: 18 }}>↓</Text> : null}
        </View>
      ))}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 }}>
        <Pill tone="gold">⭐ 별 하나 = {won(perStar)}</Pill>
        <View style={{ flex: 1 }} />
        <Button label="읽어 주기" icon="volume-high" variant="outline" onPress={() => say(script, true)} style={{ minHeight: 44, paddingHorizontal: 14 }} />
      </View>
    </Card>
  );
}

/** 소원 카드 (주간 = 보라, 한 달 = 파랑). 모으면 소원을 하나 고를 수 있습니다. */
function WishPlan({
  tone,
  emoji,
  name,
  price,
  have,
  need,
  unit,
  wishes,
  earned,
  chosen,
  onChoose,
}: {
  tone: 'violet' | 'blue';
  emoji: string;
  name: string;
  price: string;
  have: number;
  need: number;
  unit: string;
  wishes: string[];
  earned: boolean;
  chosen?: string;
  onChoose: (w: string) => void;
}) {
  const open = earned && !chosen;
  return (
    <Glow tone={tone} style={{ marginBottom: 12, gap: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: DISPLAY, fontSize: 28, lineHeight: 34, color: '#fff' }}>{name}</Text>
          <Text style={{ color: '#fff', fontSize: 15, fontWeight: '700' }}>{price}</Text>
        </View>
        <Text style={{ fontSize: 52, lineHeight: 60 }}>{emoji}</Text>
      </View>
      <Progress value={have} max={need} />
      <Text style={{ color: '#fff', fontSize: 13, fontWeight: '600' }}>
        {chosen ? `고른 소원: ${chosen}` : earned ? '다 모았어요! 소원 하나를 골라요' : `${unit} ${have}개 모았어요 · ${need - have}개 더!`}
      </Text>
      <View style={{ gap: 6, marginTop: 2 }}>
        {wishes.map((w) => (
          <Pressable
            key={w}
            disabled={!open}
            onPress={() => onChoose(w)}
            accessibilityRole={open ? 'button' : undefined}
            accessibilityLabel={open ? `${w} 고르기` : w}
            style={({ pressed }) => [
              { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: open ? 44 : 26, borderRadius: 12 },
              open && { backgroundColor: 'rgba(255,255,255,0.16)', paddingHorizontal: 12 },
              chosen === w && { backgroundColor: '#fff', paddingHorizontal: 12, minHeight: 44 },
              pressed && { backgroundColor: 'rgba(255,255,255,0.3)' },
            ]}
          >
            <Text style={{ color: chosen === w ? '#4B39E0' : '#fff', fontSize: 14 }}>{chosen === w ? '✓' : '✦'}</Text>
            <Text style={{ color: chosen === w ? '#4B39E0' : '#fff', fontSize: 14, fontWeight: chosen === w ? '800' : '500', flex: 1 }}>{w}</Text>
          </Pressable>
        ))}
      </View>
    </Glow>
  );
}

export function StickerScreen() {
  const { child, items, done, toggleDone, settings, wishes, coupons, claimCoupon, markCouponUsed, investments, addInvestment, paydays, receivePay, markPaydayInvested } = useKids();
  const today = toDateKey(new Date());
  const todays = itemsToCheck(items, today).sort((a, b) => a.start.localeCompare(b.start));
  const checked = done[today] ?? [];
  const complete = dayComplete(items, done, today);
  const goals = settings.goals;

  const wk = weekKey(today);
  const week = weekDays(wk);
  const weekStarsN = week.filter((k) => dayComplete(items, done, k)).length;
  const weekWon = weekEarned(items, done, wk, goals);
  const weekCoupon = coupons.find((c) => c.kind === 'week' && c.period === wk);

  const mk = monthKey(today);
  const badges = monthBadges(items, done, mk, goals);
  const monthWon = monthEarned(items, done, mk, goals);
  const monthCoupon = coupons.find((c) => c.kind === 'month' && c.period === mk);
  const slip = payslip(items, done, mk, goals, settings.pay);
  const lastMonth = prevMonth(mk);
  const lastSlip = payslip(items, done, lastMonth, goals, settings.pay);
  const lastPaid = paydays.some((p) => p.month === lastMonth);
  const pending = paydays.find((p) => !p.invested && p.invest > 0);

  const [party, setParty] = useState<{ title: string; body: string } | null>(null);

  // 오늘 다 하는 순간 축하 화면을 띄우고 소리 내어 칭찬합니다 (처음 열 때 이미 끝난 상태면 띄우지 않음).
  const praised = useRef(complete);
  useEffect(() => {
    if (complete && !praised.current) {
      setParty({ title: `별을 모았어요! ⭐ ${weekStarsN}개`, body: `${child.name}, 오늘 할 일을 다 했어! 별 ${Math.max(0, goals.weekGoal - weekStarsN)}개 더 모으면 소원 쿠폰이 생겨요.` });
      say(`${child.name}, 오늘 할 일 다 했어! 정말 최고야!`, settings.speak);
    }
    praised.current = complete;
  }, [complete, child.name, settings.speak, weekStarsN, goals.weekGoal]);

  const [company, setCompany] = useState('');
  const [why, setWhy] = useState('');
  const [amount, setAmount] = useState('');
  useEffect(() => {
    if (pending) setAmount(String(pending.invest));
  }, [pending?.month, pending?.invest]);
  const [real, setReal] = useState(false);
  const tree = treeStage(paydays.length);
  const saved = paydays.reduce((s, p) => s + (p.save ?? 0), 0);
  const unused = coupons.filter((c) => !c.usedAt);

  return (
    <View style={{ flex: 1 }}>
      <Screen>
        {/* 머리: 떠 있는 보석과 이번 주 별 */}
        <View style={{ alignItems: 'center', marginTop: 8 }}>
          <Gem size={132} dim={weekStarsN === 0} spin={weekStarsN > 0} />
          <Text style={[type.display, { textAlign: 'center', marginTop: 10 }]} accessibilityRole="header">
            {child.name}의 칭찬 별
          </Text>
          <Text style={[type.body, { color: colors.muted, textAlign: 'center', marginTop: 4 }]}>
            이번 주 별 ⭐ {weekStarsN}개 · 이번 달 메달 🏅 {badges}개
          </Text>
        </View>

        {/* 칭찬 규칙: 무엇을 하면 무엇을 받는지 그림 사다리로 */}
        <SectionTitle>이렇게 모아요</SectionTitle>
        <RuleLadder weekGoal={goals.weekGoal} monthGoal={goals.monthGoal} perStar={settings.pay.perStar} />

        {/* 오늘: 아이가 직접 누르는 큰 버튼 */}
        <SectionTitle right={<Pill>{checked.filter((id) => todays.some((t) => t.id === id)).length} / {todays.length}</Pill>}>오늘 할 일</SectionTitle>
        {todays.length ? (
          <View style={{ gap: 10 }}>
            {todays.map((it) => {
              const on = checked.includes(it.id);
              return (
                <Pressable
                  key={it.id}
                  onPress={() => {
                    toggleDone(today, it.id);
                    if (!on) say(`${it.title} 다 했어요!`, settings.speak);
                  }}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  accessibilityLabel={`${it.title} ${on ? '했어요' : '아직'}`}
                  style={({ pressed }) => ({
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 14,
                    minHeight: 78,
                    paddingHorizontal: 16,
                    borderRadius: 20,
                    borderWidth: on ? 2 : 1,
                    borderColor: on ? '#9C8FFF' : colors.line,
                    backgroundColor: on ? colors.primary : colors.card,
                    transform: [{ scale: pressed ? 0.98 : 1 }],
                  })}
                >
                  <View style={{ width: 50, height: 50, borderRadius: 16, backgroundColor: on ? 'rgba(255,255,255,0.18)' : colors.surface, alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ fontSize: 28 }}>{KIND_EMOJI[it.kind]}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontFamily: DISPLAY, fontSize: 22, lineHeight: 28, color: on ? '#fff' : colors.text }}>{it.title}</Text>
                    <Text style={[type.caption, on && { color: '#fff' }]}>{it.start}</Text>
                  </View>
                  {on ? <Text style={{ fontSize: 30 }}>⭐</Text> : <Pill>눌러요</Pill>}
                </Pressable>
              );
            })}
          </View>
        ) : (
          <Muted>오늘은 쉬는 날이에요.</Muted>
        )}

        {/* 이번 주 별 */}
        <SectionTitle right={<Pill tone="gold">⭐ {weekStarsN}/{goals.weekGoal}</Pill>}>이번 주 별</SectionTitle>
        <Card style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 10 }}>
          {week.map((k) => {
            const star = dayComplete(items, done, k);
            return (
              <View key={k} style={{ alignItems: 'center', gap: 6, width: 40 }}>
                <View
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 20,
                    borderWidth: 2,
                    borderColor: star ? colors.gold : k === today ? colors.primary : colors.line,
                    backgroundColor: star ? '#FFF4D1' : colors.surface,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Text style={{ fontSize: 20 }}>{star ? '⭐' : ''}</Text>
                </View>
                <Text style={[type.caption, k === today && { color: colors.primaryInk, fontWeight: '800' }]}>{WEEKDAY[fromDateKey(k).getDay()]}</Text>
              </View>
            );
          })}
        </Card>

        {/* 소원 카드 */}
        <SectionTitle>소원</SectionTitle>
        <WishPlan
          tone="violet"
          emoji="🏅"
          name="작은 소원"
          price={`별 ${goals.weekGoal}개 모으면 🏅 메달`}
          have={Math.min(weekStarsN, goals.weekGoal)}
          need={goals.weekGoal}
          unit="⭐"
          wishes={wishes.small}
          earned={weekWon}
          chosen={weekCoupon?.wish}
          onChoose={(w) => {
            claimCoupon({ kind: 'week', period: wk, wish: w });
            setParty({ title: '메달을 받았어요!', body: `🏅 ${w}\n소원 쿠폰에 넣어 두었어요. 부모님께 보여 드려요.` });
            say(`소원 쿠폰, ${w}!`, settings.speak);
          }}
        />
        <WishPlan
          tone="blue"
          emoji="🏆"
          name="큰 소원"
          price={`메달 ${goals.monthGoal}개 모으면 🏆 트로피`}
          have={Math.min(badges, goals.monthGoal)}
          need={goals.monthGoal}
          unit="🏅"
          wishes={wishes.big}
          earned={monthWon}
          chosen={monthCoupon?.wish}
          onChoose={(w) => {
            claimCoupon({ kind: 'month', period: mk, wish: w });
            setParty({ title: '트로피를 받았어요!', body: `🏆 ${w}\n다음 달 월급에 ${won(settings.pay.monthBonus)}이 더 붙어요!` });
            say(`큰 소원, ${w}! 월급 보너스도 받아요!`, settings.speak);
          }}
        />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {weeksOfMonth(mk).map((w, i) => {
            const got = weekEarned(items, done, w, goals);
            return (
              <View
                key={w}
                style={{ flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 14, backgroundColor: got ? '#FFF4D1' : colors.card, borderWidth: 1, borderColor: got ? colors.gold : colors.line }}
              >
                <Text style={{ fontSize: 22, opacity: got ? 1 : 0.3 }}>🏅</Text>
                <Text style={type.caption}>{i + 1}주</Text>
              </View>
            );
          })}
        </View>

        {/* 쿠폰함 */}
        {unused.length ? (
          <>
            <SectionTitle right={<Pill>{unused.length}장</Pill>}>소원 쿠폰</SectionTitle>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
              {unused.map((c) => (
                <Card key={c.id} style={{ width: '48%', flexGrow: 1, gap: 8, marginBottom: 0 }}>
                  <Glow tone="night" style={{ alignItems: 'center', paddingVertical: 14, borderRadius: 14 }}>
                    <Text style={{ fontSize: 40 }}>{c.kind === 'month' ? '🏆' : '🏅'}</Text>
                  </Glow>
                  <Text style={[type.label, { minHeight: 40 }]}>{c.wish}</Text>
                  <Button label="썼어요" onPress={() => markCouponUsed(c.id)} style={{ minHeight: 44 }} />
                </Card>
              ))}
            </View>
          </>
        ) : null}

        {/* 칭찬 월급: 한 달 동안 한 만큼 받고, 모으기·쓰기·투자해 보기로 나눠요 */}
        <SectionTitle right={<Pill tone="gold">{won(slip.total)}</Pill>}>이번 달 월급</SectionTitle>
        {!lastPaid && lastSlip.total > 0 ? (
          <Glow tone="violet" style={{ gap: 10, marginBottom: 12 }}>
            <Text style={{ fontFamily: DISPLAY, fontSize: 28, lineHeight: 34, color: '#fff' }}>💰 월급날이에요!</Text>
            <Text style={[type.body, { color: '#fff' }]}>{Number(lastMonth.slice(5))}월에 모은 별·메달·트로피만큼 받아요.</Text>
            <SlipTable slip={lastSlip} light />
            <Button
              label={`월급 ${won(lastSlip.total)} 받기`}
              variant="light"
              onPress={() => {
                receivePay({ month: lastMonth, total: lastSlip.total, invest: lastSlip.invest, save: lastSlip.save });
                setParty({ title: `월급 ${won(lastSlip.total)}!`, body: `🐷 저금통에 ${won(lastSlip.save)}\n🍭 사고 싶은 것에 ${won(lastSlip.spend)}\n🌱 회사 공부에 ${won(lastSlip.invest)}` });
                say(`${child.name}, 월급 ${lastSlip.total}원을 받았어요! 한 달 동안 정말 잘했어!`, settings.speak);
              }}
            />
            <Text style={{ color: '#fff', fontSize: 13 }}>진짜 돈은 부모님이 주세요.</Text>
          </Glow>
        ) : null}
        <Card style={{ gap: 10 }}>
          <SlipTable slip={slip} />
          <Muted>지금까지 모은 만큼이에요. 다음 달 1일에 받아요.</Muted>
        </Card>

        {/* 경제 습관: 월급을 받아 나눌 때마다 나무가 자라요 */}
        <SectionTitle>나의 경제 습관</SectionTitle>
        <Card style={{ alignItems: 'center', gap: 4, paddingVertical: 22 }}>
          <Text style={{ fontSize: 68, lineHeight: 80 }}>{tree.emoji}</Text>
          <Text style={{ fontFamily: DISPLAY, fontSize: 24, color: colors.text }}>{tree.name}</Text>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
            <Pill>💰 월급 {paydays.length}번</Pill>
            <Pill>🐷 저금통 {won(saved)}</Pill>
          </View>
          {tree.next ? <Muted style={{ marginTop: 6 }}>월급을 {tree.next - paydays.length}번 더 받으면 나무가 자라요</Muted> : null}
        </Card>
        <Muted style={{ marginBottom: 12 }}>
          🐷 모으면 점점 커져요. 🍭 쓰면 즐거워요. 🌱 회사를 공부하면 세상이 보여요.{'\n'}주식은 회사의 아주 작은 조각이에요. 값이 오를 때도, 내릴 때도 있어요.
        </Muted>

        {pending ? (
          <Glow tone="violet" style={{ gap: 10 }}>
            <Text style={{ fontFamily: DISPLAY, fontSize: 26, color: '#fff' }}>투자 공부의 날!</Text>
            <Text style={[type.body, { color: '#fff' }]}>
              내가 좋아하는 장난감·과자·게임은 어느 회사가 만들까? 부모님과 같이 찾아보고, 고른 까닭을 적어 봐요.
            </Text>
            <TextInput value={company} onChangeText={setCompany} placeholder="회사 이름" placeholderTextColor={colors.placeholder} accessibilityLabel="회사 이름" style={inputStyle} />
            <TextInput value={why} onChangeText={setWhy} placeholder="왜 이 회사를 골랐어?" placeholderTextColor={colors.placeholder} accessibilityLabel="고른 이유" style={inputStyle} />
            <TextInput value={amount} onChangeText={(t) => setAmount(t.replace(/[^0-9]/g, ''))} keyboardType="number-pad" accessibilityLabel="투자해 보기 금액 (원)" style={inputStyle} />
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {[
                { on: false, label: '연습으로 기록만' },
                { on: true, label: '부모님과 실제로 샀어요' },
              ].map((o) => (
                <Pressable
                  key={o.label}
                  onPress={() => setReal(o.on)}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: real === o.on }}
                  style={{ flex: 1, minHeight: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8, backgroundColor: real === o.on ? '#fff' : 'rgba(255,255,255,0.16)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.6)' }}
                >
                  <Text style={{ fontSize: 14, fontWeight: '800', color: real === o.on ? '#4B39E0' : '#fff', textAlign: 'center' }}>{o.label}</Text>
                </Pressable>
              ))}
            </View>
            <Button
              label="기록하기"
              variant="light"
              disabled={!company.trim() || !Number(amount)}
              onPress={() => {
                addInvestment({ date: today, company: company.trim(), amount: Number(amount), why: why.trim() || undefined, real });
                markPaydayInvested(pending.month);
                const firm = `${company.trim().replace(/\s*회사$/, '')} 회사`;
                setParty({
                  title: '투자 공부 완료!',
                  body: real ? `부모님과 ${firm}의 조각을 ${won(Number(amount))}어치 샀어요.` : `${firm}를 ${won(Number(amount))}만큼 응원해 보기로 했어요. 다음 달에 어떻게 됐는지 같이 봐요.`,
                });
                say(`${firm}를 골랐어요! 이유도 멋져요!`, settings.speak);
                setCompany('');
                setWhy('');
              }}
            />
            <Text style={{ color: '#fff', fontSize: 13 }}>
              이 앱은 주식을 사고팔지 않고 기록만 해요. 실제로 사는 것은 부모님이 원할 때 자녀 명의 계좌에서 함께 하는 선택이에요. 주식은 원금보다 줄어들 수 있어요.
            </Text>
          </Glow>
        ) : settings.pay.investPct > 0 ? (
          <Muted>💰 월급을 받으면 ‘투자 공부의 날’이 열려요. 좋아하는 회사를 골라 봐요.</Muted>
        ) : null}

        {investments.length ? (
          <Card style={{ paddingVertical: 4, marginTop: 12 }}>
            {[...investments].reverse().map((inv, i) => (
              <React.Fragment key={inv.id}>
                {i > 0 ? <Divider /> : null}
                <View style={{ paddingVertical: 10, gap: 2 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Text style={type.label}>
                      {inv.company} <Text style={[type.caption, { fontWeight: '800', color: inv.real ? colors.primary : colors.muted }]}>{inv.real ? '실제' : '연습'}</Text>
                    </Text>
                    <Text style={type.label}>{won(inv.amount)}</Text>
                  </View>
                  <Muted>
                    {inv.date}
                    {inv.why ? ` · “${inv.why}”` : ''}
                  </Muted>
                </View>
              </React.Fragment>
            ))}
          </Card>
        ) : null}
      </Screen>
      <Celebration visible={!!party} title={party?.title ?? ''} body={party?.body} onClose={() => setParty(null)} />
    </View>
  );
}
