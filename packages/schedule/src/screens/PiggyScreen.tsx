import React, { useEffect, useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { balanceOf, interestOf, type Bank } from '../coins';
import { weekDays, weekKey } from '../rewards';
import { useKids } from '../store';
import { dateLabel, toDateKey } from '../time';
import { Button, Card, Chip, colors, DISPLAY, Glow, inputStyle, Muted, Row, Screen, SectionTitle, Title, type } from '../ui';
import { KidSwitcher } from './parts';

const PRICES = [10, 20, 30, 50, 100];

function Bar({ now, goal }: { now: number; goal: number }) {
  return (
    <View style={{ height: 12, borderRadius: 6, backgroundColor: colors.surface, overflow: 'hidden' }}>
      <View style={{ width: `${Math.min(100, Math.round((now / goal) * 100))}%`, height: '100%', borderRadius: 6, backgroundColor: colors.gold }} />
    </View>
  );
}

/** ① 할 일 끝내기 → ② 🪙 1개 → ③ 모아서 사기 */
function HowItWorks() {
  const steps = [
    ['✅', '할 일 끝내기'],
    ['🪙', '코인 1개'],
    ['🎁', '모아서 사기'],
  ];
  return (
    <View accessible accessibilityLabel="할 일을 하나 끝내면 코인 1개, 모아서 갖고 싶은 것을 사요" style={{ flexDirection: 'row', alignItems: 'center', marginTop: 16 }}>
      {steps.map(([e, t], i) => (
        <React.Fragment key={t}>
          <View style={{ flex: 1, alignItems: 'center', gap: 4 }}>
            <Text style={{ fontSize: 26 }}>{e}</Text>
            <Text style={{ color: '#fff', fontSize: 13, fontWeight: '800' }}>{t}</Text>
          </View>
          {i < steps.length - 1 ? <Text style={{ color: 'rgba(255,255,255,0.7)', fontSize: 18, fontWeight: '800' }}>→</Text> : null}
        </React.Fragment>
      ))}
    </View>
  );
}

/** 저금통: 할 일 하나 = 🪙 1개. 모아서 갖고 싶은 것을 사요. */
export function PiggyScreen() {
  const { child, done, bank, setBank } = useKids();
  const today = toDateKey(new Date());
  const balance = balanceOf(done, bank);
  const thisWeek = weekDays(weekKey(today)).reduce((n, k) => n + (done[k]?.length ?? 0), 0);
  const [goalTitle, setGoalTitle] = useState('');
  const [goalPrice, setGoalPrice] = useState(30);
  const [confirmBuy, setConfirmBuy] = useState(false);
  const log = (b: Bank, text: string): Bank => ({ ...b, log: [{ at: today, text }, ...b.log].slice(0, 30) });

  // 이자: 새 주가 되면 10개마다 1개
  const wk = weekKey(today);
  useEffect(() => {
    if (bank.interestWeek === wk) return;
    setBank((b) => {
      if (b.interestWeek === wk) return b;
      const add = b.interestWeek ? interestOf(balanceOf(done, b)) : 0;
      const next = { ...b, interestWeek: wk };
      return add ? log({ ...next, bonus: b.bonus + add }, `🐷 이자 +${add}개`) : next;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wk, bank.interestWeek]);

  const goal = bank.goal;
  const left = goal ? Math.max(0, goal.price - balance) : 0;
  const nextInterest = interestOf(balance);

  return (
    <Screen>
      <KidSwitcher style={{ marginTop: 4 }} />
      <Title sub="할 일 하나 끝내면 🪙 1개가 저금통에 들어가요">{child.name}의 저금통</Title>

      <Glow>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <Text style={{ fontSize: 56 }}>🐷</Text>
          <View style={{ flex: 1 }}>
            <Text style={{ color: 'rgba(255,255,255,0.9)', fontSize: 14, fontWeight: '700' }}>지금 모은 코인</Text>
            <Text style={{ fontFamily: DISPLAY, fontSize: 48, lineHeight: 54, color: '#fff' }} accessibilityLabel={`코인 ${balance}개`}>
              <Text style={{ fontSize: 30 }}>🪙 </Text>
              {balance}
            </Text>
            <Text style={{ color: 'rgba(255,255,255,0.9)', fontSize: 13 }}>이번 주에 +{thisWeek}개 벌었어요</Text>
          </View>
        </View>
        <HowItWorks />
      </Glow>

      <SectionTitle>갖고 싶은 것</SectionTitle>
      <Card>
        {goal ? (
          <View style={{ gap: 10 }}>
            <Text style={[type.title, { fontSize: 19 }]}>🎁 {goal.title}</Text>
            <Bar now={balance} goal={goal.price} />
            <Text style={type.label}>
              🪙 {Math.min(balance, goal.price)} / {goal.price}
              {left ? <Text style={{ color: colors.muted, fontWeight: '600' }}>  ·  {left}개 남았어요</Text> : null}
            </Text>
            {left === 0 ? (
              <Button
                label={confirmBuy ? `한 번 더 누르면 🪙 ${goal.price}개를 써요` : '🎉 살 수 있어요! 부모님과 사러 가기'}
                onPress={() => {
                  if (!confirmBuy) return setConfirmBuy(true);
                  setConfirmBuy(false);
                  setBank((b) => log({ ...b, spent: b.spent + goal.price, goal: undefined }, `🎁 ${goal.title} 샀어요 (🪙 ${goal.price}개)`));
                }}
              />
            ) : null}
            <Button label="다른 것으로 바꾸기" variant="outline" onPress={() => setBank((b) => ({ ...b, goal: undefined }))} />
          </View>
        ) : (
          <View style={{ gap: 10 }}>
            <Muted>무엇을 사고 싶어? 이름과 코인 수를 정해 봐요.</Muted>
            <TextInput value={goalTitle} onChangeText={setGoalTitle} placeholder="예: 레고, 인형, 놀이공원" accessibilityLabel="갖고 싶은 것" style={inputStyle} />
            <Row>
              {PRICES.map((p) => (
                <Chip key={p} label={`🪙 ${p}`} selected={goalPrice === p} onPress={() => setGoalPrice(p)} />
              ))}
            </Row>
            <Button
              label="정했어요"
              disabled={!goalTitle.trim()}
              onPress={() => {
                setBank((b) => ({ ...b, goal: { title: goalTitle.trim(), price: goalPrice } }));
                setGoalTitle('');
              }}
            />
          </View>
        )}
      </Card>

      <Card style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
        <Text style={{ fontSize: 30 }}>🌱</Text>
        <View style={{ flex: 1 }}>
          <Text style={type.label}>꺼내지 않고 모아 두면 늘어나요</Text>
          <Muted style={{ marginTop: 2 }}>
            10개마다 일주일에 1개씩 더 생겨요(이자).{nextInterest ? ` 다음 월요일에 🪙 +${nextInterest}개!` : ' 10개를 모아 봐요!'}
          </Muted>
        </View>
      </Card>

      <Button
        label="🪙 1개 꺼내 쓰기"
        variant="outline"
        disabled={balance < 1}
        onPress={() => setBank((b) => log({ ...b, spent: b.spent + 1 }, '🍭 1개 꺼내 썼어요'))}
      />
      <Muted style={{ marginTop: 6, textAlign: 'center' }}>꺼내 쓰면 갖고 싶은 것이 멀어져요. 한 번 더 생각해 봐요!</Muted>

      {bank.log.length ? (
        <>
          <SectionTitle>최근 기록</SectionTitle>
          <Card>
            {bank.log.slice(0, 6).map((l, i) => (
              <Text key={i} style={[type.body, { paddingVertical: 4 }]}>
                <Text style={{ color: colors.faint }}>{dateLabel(l.at)} </Text>
                {l.text}
              </Text>
            ))}
          </Card>
        </>
      ) : null}

      <Card style={{ marginTop: 22 }}>
        <Text style={type.label}>부모님께</Text>
        <Muted style={{ marginTop: 6 }}>
          코인 1개를 얼마로 할지(예: 100원, 놀이 10분)는 부모님이 정해 주세요. 갖고 싶은 것은 아이가 직접 고르게 하고, 꺼내 쓰기 전에 "지금 쓸까, 더 모을까?"를 함께 이야기해 보세요. 모으고 기다리는 경험이 가장 좋은 경제 공부예요.
        </Muted>
      </Card>
    </Screen>
  );
}
