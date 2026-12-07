import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, Text, TextInput, View } from 'react-native';
import { Button, Card, Chip, colors, Divider, Muted, Row, Screen, SectionTitle, SERIF, type, useReducedMotion, Wash } from '@woorizip/ui';
import { useKids } from '../store';
import {
  dayComplete,
  itemsToCheck,
  monthBadges,
  monthEarned,
  monthKey,
  treeStage,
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

/** 스티커가 붙는 순간: 작게 시작해 300ms 동안 또렷하게 커집니다 (동작 줄이기면 바로 표시). */
function PopIn({ show, children }: { show: boolean; children: React.ReactNode }) {
  const reduced = useReducedMotion();
  const v = useRef(new Animated.Value(show ? 1 : 0)).current;
  useEffect(() => {
    if (reduced) return v.setValue(show ? 1 : 0);
    Animated.timing(v, { toValue: show ? 1 : 0, duration: 300, easing: Easing.bezier(0.23, 1, 0.32, 1), useNativeDriver: false }).start();
  }, [show, reduced, v]);
  return (
    <Animated.View style={{ opacity: v, transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) }] }}>
      {children}
    </Animated.View>
  );
}

export function StickerScreen() {
  const { child, items, done, toggleDone, settings, wishes, coupons, claimCoupon, markCouponUsed, investments, addInvestment } = useKids();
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
  const investedThisMonth = investments.some((i) => i.date.slice(0, 7) === mk);

  // 오늘 다 하면 한 번 칭찬해 줍니다.
  const praised = useRef(complete);
  useEffect(() => {
    if (complete && !praised.current) say(`${child.name}, 오늘 할 일 다 했어! 정말 최고야!`, settings.speak);
    praised.current = complete;
  }, [complete, child.name, settings.speak]);

  const [company, setCompany] = useState('');
  const [why, setWhy] = useState('');
  const [amount, setAmount] = useState(String(settings.allowance));
  const tree = treeStage(investments.length);
  const total = investments.reduce((s, i) => s + i.amount, 0);
  const unused = coupons.filter((c) => !c.usedAt);

  return (
    <Screen>
      <Text style={type.display} accessibilityRole="header">
        {child.name}의{'\n'}칭찬 스티커
      </Text>

      {/* 오늘: 아이가 직접 누르는 큰 버튼 */}
      <SectionTitle>오늘 할 일</SectionTitle>
      {todays.length ? (
        <View style={{ gap: 8 }}>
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
                  minHeight: 76,
                  paddingHorizontal: 16,
                  borderRadius: 10,
                  borderWidth: 1.5,
                  borderColor: colors.ink,
                  backgroundColor: on ? colors.lime : colors.card,
                  transform: [{ scale: pressed ? 0.98 : 1 }],
                })}
              >
                <Text style={{ fontSize: 32 }}>{KIND_EMOJI[it.kind]}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: SERIF, fontSize: 24, lineHeight: 30, color: colors.ink }}>{it.title}</Text>
                  <Text style={type.caption}>{it.start}</Text>
                </View>
                <Text style={{ fontSize: on ? 30 : 15, fontWeight: '700', color: colors.ink }}>{on ? '⭐' : '눌러요'}</Text>
              </Pressable>
            );
          })}
        </View>
      ) : (
        <Muted>오늘은 쉬는 날이에요.</Muted>
      )}
      <PopIn show={complete}>
        <View style={{ alignItems: 'center', backgroundColor: colors.lime, borderRadius: 10, padding: 18, marginTop: 12 }}>
          <Text style={{ fontSize: 48 }}>⭐</Text>
          <Text style={{ fontFamily: SERIF, fontSize: 24, color: colors.ink }}>오늘 다 했어요!</Text>
        </View>
      </PopIn>

      {/* 이번 주 */}
      <SectionTitle>이번 주 · ⭐ {weekStarsN}/{goals.weekGoal}</SectionTitle>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        {week.map((k) => {
          const star = dayComplete(items, done, k);
          return (
            <View key={k} style={{ alignItems: 'center', gap: 4, width: 42 }}>
              <View
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 21,
                  borderWidth: 1,
                  borderColor: k === today ? colors.ink : colors.line,
                  backgroundColor: star ? colors.lime : colors.card,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text style={{ fontSize: star ? 22 : 13, color: colors.muted }}>{star ? '⭐' : ''}</Text>
              </View>
              <Text style={type.caption}>{WEEKDAY[fromDateKey(k).getDay()]}</Text>
            </View>
          );
        })}
      </View>
      {weekWon && !weekCoupon ? (
        <Wash style={{ borderRadius: 10, padding: 16, marginTop: 14, gap: 10 }}>
          <Text style={{ fontFamily: SERIF, fontSize: 26, color: colors.ink }}>🏅 주간 스티커를 받았어요!</Text>
          <Text style={type.body}>소원 하나를 골라요</Text>
          <Row>
            {wishes.small.map((w) => (
              <Chip key={w} label={w} onPress={() => (claimCoupon({ kind: 'week', period: wk, wish: w }), say(`소원 쿠폰, ${w}!`, settings.speak))} />
            ))}
          </Row>
        </Wash>
      ) : (
        <Muted style={{ marginTop: 10 }}>
          {weekCoupon ? `🏅 이번 주 소원: ${weekCoupon.wish}` : `⭐ ${Math.max(0, goals.weekGoal - weekStarsN)}개 더 모으면 🏅 주간 스티커와 소원 쿠폰!`}
        </Muted>
      )}

      {/* 이번 달 */}
      <SectionTitle>이번 달 · 🏅 {badges}/{goals.monthGoal}</SectionTitle>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {weeksOfMonth(mk).map((w, i) => {
          const got = weekEarned(items, done, w, goals);
          return (
            <View key={w} style={{ flex: 1, alignItems: 'center', paddingVertical: 12, borderRadius: 10, backgroundColor: got ? colors.lime : colors.card, borderWidth: 1, borderColor: colors.line }}>
              <Text style={{ fontSize: 24 }}>{got ? '🏅' : '·'}</Text>
              <Text style={type.caption}>{i + 1}주</Text>
            </View>
          );
        })}
      </View>
      {monthWon && !monthCoupon ? (
        <Wash style={{ borderRadius: 10, padding: 16, marginTop: 14, gap: 10 }}>
          <Text style={{ fontFamily: SERIF, fontSize: 26, color: colors.ink }}>🏆 한 달 스티커! 큰 소원을 골라요</Text>
          <Row>
            {wishes.big.map((w) => (
              <Chip key={w} label={w} onPress={() => (claimCoupon({ kind: 'month', period: mk, wish: w }), say(`큰 소원, ${w}! 그리고 오늘은 투자의 날이에요!`, settings.speak))} />
            ))}
          </Row>
        </Wash>
      ) : (
        <Muted style={{ marginTop: 10 }}>
          {monthCoupon ? `🏆 이번 달 큰 소원: ${monthCoupon.wish}` : `🏅 ${Math.max(0, goals.monthGoal - badges)}개 더 모으면 🏆 큰 소원과 투자의 날!`}
        </Muted>
      )}

      {/* 소원 쿠폰함 */}
      {unused.length ? (
        <>
          <SectionTitle>소원 쿠폰함</SectionTitle>
          <Card style={{ paddingVertical: 4 }}>
            {unused.map((c, i) => (
              <React.Fragment key={c.id}>
                {i > 0 ? <Divider /> : null}
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 56 }}>
                  <Text style={{ fontSize: 22 }}>{c.kind === 'month' ? '🏆' : '🏅'}</Text>
                  <Text style={[type.label, { flex: 1 }]}>{c.wish}</Text>
                  <Button label="썼어요" variant="outline" onPress={() => markCouponUsed(c.id)} style={{ minHeight: 40, paddingHorizontal: 14 }} />
                </View>
              </React.Fragment>
            ))}
          </Card>
        </>
      ) : null}

      {/* 나의 주식 통장 */}
      <SectionTitle>나의 주식 통장</SectionTitle>
      <Card style={{ alignItems: 'center', gap: 4 }}>
        <Text style={{ fontSize: 64 }}>{tree.emoji}</Text>
        <Text style={{ fontFamily: SERIF, fontSize: 24, color: colors.ink }}>{tree.name}</Text>
        <Text style={type.body}>
          모은 돈 {won(total)} · 투자 {investments.length}번
        </Text>
        {tree.next ? <Muted>{tree.next - investments.length}번 더 투자하면 나무가 자라요</Muted> : null}
      </Card>
      <Muted style={{ marginBottom: 10 }}>
        주식은 회사의 아주 작은 조각을 사는 거예요. 내가 좋아하는 물건을 만드는 회사가 잘 되면 내 조각도 함께 자라요.
      </Muted>

      {monthWon && !investedThisMonth ? (
        <Wash style={{ borderRadius: 10, padding: 16, gap: 10 }}>
          <Text style={{ fontFamily: SERIF, fontSize: 26, color: colors.ink }}>오늘은 투자의 날!</Text>
          <Text style={type.body}>어떤 회사의 조각을 살까요? 좋아하는 장난감·과자·게임을 만드는 회사를 생각해 봐요.</Text>
          <TextInput value={company} onChangeText={setCompany} placeholder="회사 이름" placeholderTextColor={colors.muted} accessibilityLabel="회사 이름" style={inputStyle} />
          <TextInput value={why} onChangeText={setWhy} placeholder="왜 이 회사를 골랐어?" placeholderTextColor={colors.muted} accessibilityLabel="고른 이유" style={inputStyle} />
          <TextInput
            value={amount}
            onChangeText={(t) => setAmount(t.replace(/[^0-9]/g, ''))}
            keyboardType="number-pad"
            accessibilityLabel="투자할 용돈 (원)"
            style={inputStyle}
          />
          <Button
            label="투자 기록하기"
            disabled={!company.trim() || !Number(amount)}
            onPress={() => {
              addInvestment({ date: today, company: company.trim(), amount: Number(amount), why: why.trim() || undefined });
              say(`${company} 회사에 투자했어요! 나무가 자라요!`, settings.speak);
              setCompany('');
              setWhy('');
            }}
          />
          <Muted>실제 주식은 부모님 증권 계좌에서 아이와 함께 사 주세요. 이 앱은 기록장이에요.</Muted>
        </Wash>
      ) : !monthWon ? (
        <Muted>🏆 한 달 스티커를 모으면 ‘투자의 날’이 열려요. 그날 용돈 {won(settings.allowance)}으로 회사 조각을 사요.</Muted>
      ) : null}

      {investments.length ? (
        <Card style={{ paddingVertical: 4, marginTop: 12 }}>
          {[...investments].reverse().map((inv, i) => (
            <React.Fragment key={inv.id}>
              {i > 0 ? <Divider /> : null}
              <View style={{ paddingVertical: 10, gap: 2 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text style={type.label}>{inv.company}</Text>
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
  );
}

const inputStyle = {
  minHeight: 48,
  borderWidth: 1,
  borderColor: colors.ink,
  borderRadius: 8,
  paddingHorizontal: 14,
  fontSize: 16,
  color: colors.ink,
  backgroundColor: colors.card,
} as const;
