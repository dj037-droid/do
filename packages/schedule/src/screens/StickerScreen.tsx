import React, { useEffect, useRef, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { Button, Card, Celebration, colors, DISPLAY, Divider, Gem, Glow, inputStyle, Muted, Pill, Screen, SectionTitle, type } from '../ui';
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

/** 월급 명세서 표 */
function SlipTable({ slip, light = false }: { slip: Payslip; light?: boolean }) {
  const fg = light ? '#fff' : colors.text;
  const sub = light ? 'rgba(255,255,255,0.85)' : colors.muted;
  return (
    <View style={{ gap: 6 }}>
      {slip.lines.map((l) => (
        <View key={l.label} style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
          <Text style={{ color: fg, fontSize: 15, fontWeight: '700', flex: 1 }}>{l.label}</Text>
          <Text style={{ color: sub, fontSize: 13 }}>
            {l.count} × {won(l.unit)}
          </Text>
          <Text style={{ color: fg, fontSize: 15, fontWeight: '800', minWidth: 76, textAlign: 'right' }}>{won(l.amount)}</Text>
        </View>
      ))}
      <View style={{ height: 1, backgroundColor: light ? 'rgba(255,255,255,0.4)' : colors.line, marginVertical: 2 }} />
      <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
        <Text style={{ color: fg, fontFamily: DISPLAY, fontSize: 20, flex: 1 }}>합계</Text>
        <Text style={{ color: fg, fontFamily: DISPLAY, fontSize: 24 }}>{won(slip.total)}</Text>
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <View style={{ flex: 1, borderRadius: 12, padding: 10, backgroundColor: light ? 'rgba(255,255,255,0.18)' : '#EAF0FF' }}>
          <Text style={{ color: sub, fontSize: 12, fontWeight: '700' }}>📈 주식 통장</Text>
          <Text style={{ color: fg, fontSize: 17, fontWeight: '800' }}>{won(slip.invest)}</Text>
        </View>
        <View style={{ flex: 1, borderRadius: 12, padding: 10, backgroundColor: light ? 'rgba(255,255,255,0.18)' : '#FFF4D1' }}>
          <Text style={{ color: sub, fontSize: 12, fontWeight: '700' }}>🐷 저금·쓰기</Text>
          <Text style={{ color: fg, fontSize: 17, fontWeight: '800' }}>{won(slip.keep)}</Text>
        </View>
      </View>
    </View>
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
        {chosen ? `고른 소원: ${chosen}` : earned ? '다 모았어요! 소원 하나를 골라요' : `${unit} ${have}/${need} · ${need - have}개 더 모으면 열려요`}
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
  const tree = treeStage(investments.length);
  const total = investments.reduce((s, i) => s + i.amount, 0);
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
            이번 주 ⭐ {weekStarsN}개 · 이번 달 🏅 {badges}개
          </Text>
        </View>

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
        <SectionTitle right={<Pill tone="gold">⭐ {weekStarsN}/{goals.weekGoal}</Pill>}>이번 주</SectionTitle>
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
                <Text style={[type.caption, k === today && { color: colors.primary, fontWeight: '800' }]}>{WEEKDAY[fromDateKey(k).getDay()]}</Text>
              </View>
            );
          })}
        </Card>

        {/* 소원 카드 */}
        <SectionTitle>소원 쿠폰</SectionTitle>
        <WishPlan
          tone="violet"
          emoji="🏅"
          name="작은 소원"
          price={`별 ${goals.weekGoal}개 · 매주`}
          have={Math.min(weekStarsN, goals.weekGoal)}
          need={goals.weekGoal}
          unit="⭐"
          wishes={wishes.small}
          earned={weekWon}
          chosen={weekCoupon?.wish}
          onChoose={(w) => {
            claimCoupon({ kind: 'week', period: wk, wish: w });
            setParty({ title: '소원 쿠폰을 받았어요!', body: `🏅 ${w}\n쿠폰함에 넣어 두었어요. 부모님께 보여 드려요.` });
            say(`소원 쿠폰, ${w}!`, settings.speak);
          }}
        />
        <WishPlan
          tone="blue"
          emoji="🏆"
          name="큰 소원"
          price={`메달 ${goals.monthGoal}개 · 한 달 + 월급 보너스`}
          have={Math.min(badges, goals.monthGoal)}
          need={goals.monthGoal}
          unit="🏅"
          wishes={wishes.big}
          earned={monthWon}
          chosen={monthCoupon?.wish}
          onChoose={(w) => {
            claimCoupon({ kind: 'month', period: mk, wish: w });
            setParty({ title: '큰 소원을 받았어요!', body: `🏆 ${w}\n이번 달 월급에 보너스 ${won(settings.pay.monthBonus)}도 붙어요!` });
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
            <SectionTitle right={<Pill>{unused.length}장</Pill>}>쿠폰함</SectionTitle>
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

        {/* 칭찬 월급: 한 달 동안 한 만큼 받고, 일부는 주식으로 */}
        <SectionTitle right={<Pill tone="gold">{won(slip.total)}</Pill>}>이번 달 월급</SectionTitle>
        {!lastPaid && lastSlip.total > 0 ? (
          <Glow tone="violet" style={{ gap: 10, marginBottom: 12 }}>
            <Text style={{ fontFamily: DISPLAY, fontSize: 28, lineHeight: 34, color: '#fff' }}>💰 월급날이에요!</Text>
            <Text style={[type.body, { color: '#fff' }]}>{Number(lastMonth.slice(5))}월에 열심히 한 만큼 월급을 받아요.</Text>
            <SlipTable slip={lastSlip} light />
            <Button
              label={`월급 ${won(lastSlip.total)} 받기`}
              variant="light"
              onPress={() => {
                receivePay({ month: lastMonth, total: lastSlip.total, invest: lastSlip.invest });
                setParty({ title: `월급 ${won(lastSlip.total)}!`, body: `${won(lastSlip.invest)}은 주식 통장으로, ${won(lastSlip.keep)}은 저금하거나 써요.` });
                say(`${child.name}, 월급 ${lastSlip.total}원을 받았어요! 한 달 동안 정말 잘했어!`, settings.speak);
              }}
            />
            <Text style={{ color: '#fff', fontSize: 13 }}>실제 돈은 부모님이 주세요. 이 앱은 월급 명세서예요.</Text>
          </Glow>
        ) : null}
        <Card style={{ gap: 10 }}>
          <SlipTable slip={slip} />
          <Muted>
            월급날: 다음 달 1일 · 그중 {settings.pay.investPct}%는 주식 통장으로 가요.
          </Muted>
        </Card>

        {/* 나의 주식 통장 */}
        <SectionTitle>나의 주식 통장</SectionTitle>
        <Card style={{ alignItems: 'center', gap: 4, paddingVertical: 22 }}>
          <Text style={{ fontSize: 68, lineHeight: 80 }}>{tree.emoji}</Text>
          <Text style={{ fontFamily: DISPLAY, fontSize: 24, color: colors.text }}>{tree.name}</Text>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
            <Pill>모은 돈 {won(total)}</Pill>
            <Pill>투자 {investments.length}번</Pill>
          </View>
          {tree.next ? <Muted style={{ marginTop: 6 }}>{tree.next - investments.length}번 더 투자하면 나무가 자라요</Muted> : null}
        </Card>
        <Muted style={{ marginBottom: 12 }}>
          주식은 회사의 아주 작은 조각을 사는 거예요. 내가 좋아하는 물건을 만드는 회사가 잘 되면 내 조각도 함께 자라요.
        </Muted>

        {pending ? (
          <Glow tone="violet" style={{ gap: 10 }}>
            <Text style={{ fontFamily: DISPLAY, fontSize: 26, color: '#fff' }}>오늘은 투자의 날!</Text>
            <Text style={[type.body, { color: '#fff' }]}>
              월급 중 {won(pending.invest)}으로 어떤 회사의 조각을 살까요? 좋아하는 장난감·과자·게임을 만드는 회사를 생각해 봐요.
            </Text>
            <TextInput value={company} onChangeText={setCompany} placeholder="회사 이름" placeholderTextColor={colors.muted} accessibilityLabel="회사 이름" style={inputStyle} />
            <TextInput value={why} onChangeText={setWhy} placeholder="왜 이 회사를 골랐어?" placeholderTextColor={colors.muted} accessibilityLabel="고른 이유" style={inputStyle} />
            <TextInput value={amount} onChangeText={(t) => setAmount(t.replace(/[^0-9]/g, ''))} keyboardType="number-pad" accessibilityLabel="투자할 용돈 (원)" style={inputStyle} />
            <Button
              label="투자 기록하기"
              variant="light"
              disabled={!company.trim() || !Number(amount)}
              onPress={() => {
                addInvestment({ date: today, company: company.trim(), amount: Number(amount), why: why.trim() || undefined });
                markPaydayInvested(pending.month);
                setParty({ title: '나무가 자랐어요!', body: `${company.trim()} 회사의 조각을 ${won(Number(amount))}어치 샀어요.` });
                say(`${company} 회사에 투자했어요! 나무가 자라요!`, settings.speak);
                setCompany('');
                setWhy('');
              }}
            />
            <Text style={{ color: '#fff', fontSize: 13 }}>실제 주식은 부모님 증권 계좌(자녀 계좌)에서 아이와 함께 사 주세요. 이 앱은 기록장이에요.</Text>
          </Glow>
        ) : (
          <Muted>💰 월급을 받으면 ‘투자의 날’이 열려요. 월급의 {settings.pay.investPct}%로 회사 조각을 사요.</Muted>
        )}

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
      <Celebration visible={!!party} title={party?.title ?? ''} body={party?.body} onClose={() => setParty(null)} />
    </View>
  );
}
