import React, { useEffect, useMemo, useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { achievements, coinsEarned, interestOf, JARS, type Achievement, type Bank, type Jar } from '../achievements';
import { weekKey } from '../rewards';
import { useKids } from '../store';
import { dateLabel, toDateKey } from '../time';
import { Button, Card, Chip, colors, DISPLAY, Glow, inputStyle, Muted, PressableScale, Row, Screen, SectionTitle, Title, type } from '../ui';
import { KidSwitcher } from './parts';

function Bar({ now, goal, light }: { now: number; goal: number; light?: boolean }) {
  return (
    <View style={{ height: 8, borderRadius: 4, backgroundColor: light ? 'rgba(255,255,255,0.28)' : colors.surface, overflow: 'hidden' }}>
      <View style={{ width: `${Math.round((now / goal) * 100)}%`, height: '100%', borderRadius: 4, backgroundColor: light ? '#fff' : colors.primary }} />
    </View>
  );
}

function BadgeTile({ a }: { a: Achievement }) {
  return (
    <View
      accessible
      accessibilityLabel={`${a.title}, ${a.earned ? '달성' : `${a.now}/${a.goal}`}, 코인 ${a.coins}개. ${a.how}`}
      style={{
        width: '31%',
        flexGrow: 1,
        alignItems: 'center',
        paddingVertical: 14,
        paddingHorizontal: 6,
        borderRadius: 18,
        backgroundColor: a.earned ? colors.card : 'transparent',
        borderWidth: 1,
        borderColor: a.earned ? colors.line : colors.surface,
        borderStyle: a.earned ? 'solid' : 'dashed',
      }}
    >
      <View
        style={{
          width: 58,
          height: 58,
          borderRadius: 29,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: a.earned ? '#FFF3CC' : colors.surface,
          borderWidth: a.earned ? 2 : 0,
          borderColor: colors.gold,
        }}
      >
        <Text style={{ fontSize: 28, opacity: a.earned ? 1 : 0.35 }}>{a.emoji}</Text>
      </View>
      <Text style={[type.label, { fontSize: 13, marginTop: 8, textAlign: 'center', color: a.earned ? colors.text : colors.muted }]} numberOfLines={1}>
        {a.title}
      </Text>
      {a.earned ? (
        <Text style={{ fontSize: 12, fontWeight: '800', color: colors.primary, marginTop: 2 }}>달성 · 🪙{a.coins}</Text>
      ) : (
        <View style={{ width: '80%', marginTop: 6, gap: 3 }}>
          <Bar now={a.now} goal={a.goal} />
          <Text style={{ fontSize: 11, color: colors.faint, textAlign: 'center' }}>
            {a.now}/{a.goal} · 🪙{a.coins}
          </Text>
        </View>
      )}
    </View>
  );
}

const PRICES = [10, 20, 30, 50, 100];

/** 코인 한 통 */
function JarCard({ jar, amount, onAdd, canAdd }: { jar: Jar; amount: number; onAdd: () => void; canAdd: boolean }) {
  const j = JARS[jar];
  return (
    <View style={{ flex: 1 }}>
    <PressableScale
      onPress={onAdd}
      disabled={!canAdd}
      accessibilityRole="button"
      accessibilityLabel={`${j.label} 통 ${amount}코인${canAdd ? ', 눌러서 1코인 넣기' : ''}`}
      style={{
        alignItems: 'center',
        paddingVertical: 14,
        borderRadius: 18,
        backgroundColor: colors.card,
        borderWidth: canAdd ? 2 : 1,
        borderColor: canAdd ? colors.primary : colors.line,
      }}
    >
      <Text style={{ fontSize: 30 }}>{j.emoji}</Text>
      <Text style={[type.label, { fontSize: 14, marginTop: 4 }]}>{j.label}</Text>
      <Text style={{ fontFamily: DISPLAY, fontSize: 26, lineHeight: 32, color: colors.text }}>{amount}</Text>
      {canAdd ? <Text style={{ fontSize: 12, fontWeight: '800', color: colors.primary }}>+1 넣기</Text> : null}
    </PressableScale>
    </View>
  );
}

/** 도전 배지: 돈·스티커 대신, 해낸 기록이 배지로 모여요. */
export function AchievementScreen() {
  const { child, items, done, bank, setBank } = useKids();
  const today = toDateKey(new Date());
  const { list, stats, next } = useMemo(() => achievements(items, done, today), [items, done, today]);
  const earned = list.filter((a) => a.earned).length;
  const waiting = Math.max(0, coinsEarned(list, stats) - bank.put);
  const [goalTitle, setGoalTitle] = useState('');
  const [goalPrice, setGoalPrice] = useState(30);
  const [confirmBuy, setConfirmBuy] = useState(false);

  const log = (b: Bank, text: string): Bank => ({ ...b, log: [{ at: today, text }, ...b.log].slice(0, 30) });

  // 이자: 새 주가 되면 모으기 통 10코인마다 1코인
  const wk = weekKey(today);
  useEffect(() => {
    if (bank.interestWeek === wk) return;
    setBank((b) => {
      if (b.interestWeek === wk) return b;
      const add = b.interestWeek ? interestOf(b.save) : 0;
      const next = { ...b, interestWeek: wk };
      return add ? log({ ...next, save: b.save + add }, `🐷 이자 +${add}코인 (모으기 통 ${b.save}코인)`) : next;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wk, bank.interestWeek]);

  const put = (jar: Jar) => setBank((b) => ({ ...b, [jar]: b[jar] + 1, put: b.put + 1 }));
  const use = (jar: 'spend' | 'share') =>
    setBank((b) => (b[jar] > 0 ? log({ ...b, [jar]: b[jar] - 1 }, jar === 'spend' ? '🍭 1코인 썼어요' : '💝 1코인 나눴어요') : b));
  const goal = bank.goal;
  const reached = !!goal && bank.save >= goal.price;
  const nextInterest = interestOf(bank.save);

  return (
    <Screen>
      <KidSwitcher style={{ marginTop: 4 }} />
      <Title sub="해낸 만큼 코인이 생기고, 어디에 쓸지는 내가 정해요">{child.name}의 도전</Title>

      <Glow>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
          <View>
            <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 13, fontWeight: '700' }}>모은 배지 · 코인 {bank.save + bank.spend + bank.share}개</Text>
            <Text style={{ fontFamily: DISPLAY, fontSize: 44, lineHeight: 50, color: '#fff' }}>
              {earned}
              <Text style={{ fontSize: 22 }}> / {list.length}</Text>
            </Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 13, fontWeight: '700' }}>지금 연속</Text>
            <Text style={{ fontFamily: DISPLAY, fontSize: 28, lineHeight: 34, color: '#fff' }}>🔥 {stats.streak}일</Text>
          </View>
        </View>
        {next ? (
          <View style={{ marginTop: 16, gap: 8 }}>
            <Text style={{ color: '#fff', fontSize: 15, fontWeight: '800' }}>
              다음 도전 {next.emoji} {next.title} · {next.now}/{next.goal}
            </Text>
            <Bar now={next.now} goal={next.goal} light />
            <Text style={{ color: 'rgba(255,255,255,0.9)', fontSize: 13 }}>{next.how}</Text>
          </View>
        ) : (
          <Text style={{ color: '#fff', fontSize: 15, fontWeight: '800', marginTop: 16 }}>모든 배지를 모았어요! 정말 대단해요 👏</Text>
        )}
      </Glow>

      <SectionTitle>내 코인 통</SectionTitle>
      <Muted style={{ marginTop: -4, marginBottom: 12 }}>
        {waiting > 0 ? `🪙 ${waiting}코인이 기다려요! 넣고 싶은 통을 눌러요.` : '하루를 완성하면 1코인, 배지를 따면 배지 코인을 받아요.'}
      </Muted>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {(['save', 'spend', 'share'] as Jar[]).map((j) => (
          <JarCard key={j} jar={j} amount={bank[j]} canAdd={waiting > 0} onAdd={() => put(j)} />
        ))}
      </View>

      <Card style={{ marginTop: 14 }}>
        <Text style={type.label}>🐷 모으기 · 꿈 목표</Text>
        {goal ? (
          <View style={{ marginTop: 10, gap: 8 }}>
            <Text style={[type.body, { fontWeight: '700' }]}>
              {goal.title} · {Math.min(bank.save, goal.price)}/{goal.price}코인
            </Text>
            <Bar now={Math.min(bank.save, goal.price)} goal={goal.price} />
            {reached ? (
              <Button
                label={confirmBuy ? `한 번 더 누르면 ${goal.price}코인을 써요` : '🎉 목표 달성! 부모님과 사러 가기'}
                onPress={() => {
                  if (!confirmBuy) return setConfirmBuy(true);
                  setConfirmBuy(false);
                  setBank((b) => log({ ...b, save: b.save - goal.price, goal: undefined }, `🎁 꿈 목표 '${goal.title}' 달성! ${goal.price}코인`));
                }}
              />
            ) : (
              <Muted>앞으로 {goal.price - bank.save}코인 더 모으면 돼요.</Muted>
            )}
            <Button label="목표 바꾸기" variant="outline" onPress={() => setBank((b) => ({ ...b, goal: undefined }))} />
          </View>
        ) : (
          <View style={{ marginTop: 10, gap: 10 }}>
            <Muted>갖고 싶은 것을 정하고, 코인을 모아 봐요.</Muted>
            <TextInput value={goalTitle} onChangeText={setGoalTitle} placeholder="예: 레고, 인형, 놀이공원" accessibilityLabel="꿈 목표 이름" style={inputStyle} />
            <Row>
              {PRICES.map((p) => (
                <Chip key={p} label={`${p}코인`} selected={goalPrice === p} onPress={() => setGoalPrice(p)} />
              ))}
            </Row>
            <Button
              label="꿈 목표 정하기"
              disabled={!goalTitle.trim()}
              onPress={() => {
                setBank((b) => ({ ...b, goal: { title: goalTitle.trim(), price: goalPrice } }));
                setGoalTitle('');
              }}
            />
          </View>
        )}
        <Muted style={{ marginTop: 12 }}>
          💡 이자: 모으기 통에 10코인마다, 일주일이 지나면 1코인이 더 생겨요.{nextInterest ? ` 다음 주에 +${nextInterest}코인!` : ''}
        </Muted>
      </Card>

      <Row style={{ marginTop: 2 }}>
        <Button label="🍭 1코인 쓰기" variant="outline" disabled={bank.spend < 1} onPress={() => use('spend')} style={{ flex: 1 }} />
        <Button label="💝 1코인 나누기" variant="outline" disabled={bank.share < 1} onPress={() => use('share')} style={{ flex: 1 }} />
      </Row>

      <SectionTitle>배지 모음</SectionTitle>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {list.map((a) => (
          <BadgeTile key={a.id} a={a} />
        ))}
      </View>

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
          코인은 아이가 '번 것을 나눠서 관리하는' 연습이에요. 1코인을 얼마로 할지(예: 100원, 놀이 10분)는 부모님이 정해 주세요. 꿈 목표는 아이가 직접 고르게 하고, 모으기 통에서 꺼내 쓰기 전에 "정말 지금 쓸까, 더 모을까?"를 함께 이야기해 보세요. 배지가 열리면 결과보다 꾸준히 한 과정을 칭찬해 주세요.
        </Muted>
      </Card>
    </Screen>
  );
}
