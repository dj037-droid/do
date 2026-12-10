import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Linking, Pressable, Text, View } from 'react-native';
import { Avatar, Button, Card, Celebration, colors, DISPLAY, Divider, Glow, Icon, Muted, Pill, Screen, SectionTitle, type } from '../ui';
import { KidSwitcher } from './parts';
import { useKids } from '../store';
import { dutyFor, needsDuty } from '../care';
import { entriesOn, leftLabel, toDateKey, toMin } from '../time';
import type { Caregiver, Entry } from '../types';
import { say } from '../voice';

/** 한 단계가 끝났는지 기록하는 키. 수업·학습은 일정 id 그대로(칭찬 별과 같이), 셔틀은 id:pickup / id:drop */
export const stepKey = (e: Entry) => (e.role === 'main' ? e.item.id : `${e.item.id}:${e.role}`);

function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(t);
  }, []);
  return now;
}

/** 받침이 있으면 a, 없으면 b (이/가, 이랑/랑) */
function josa(word: string, a: string, b: string) {
  const c = word.charCodeAt(word.length - 1) - 0xac00;
  return word + (c >= 0 && c <= 11171 && c % 28 !== 0 ? a : b);
}

/** 아이에게 들려줄 한 문장 */
function guide(e: Entry, who?: Caregiver): { head: string; where?: string; meet?: string; bring?: string[] } {
  const it = e.item;
  const s = it.shuttle;
  if (e.role === 'pickup')
    return {
      head: `${it.title} 셔틀 타러 가요`,
      where: [s?.pickupPlace, s?.bus].filter(Boolean).join(' · ') || undefined,
      meet: who ? `${josa(who.name, '이', '가')} 같이 나가 줘요` : undefined,
      bring: it.bring,
    };
  if (e.role === 'drop')
    return {
      head: `${it.title} 끝! 셔틀에서 내려요`,
      where: [s?.dropPlace, s?.bus].filter(Boolean).join(' · ') || undefined,
      meet: who ? `${josa(who.name, '이', '가')} 기다리고 있어요` : '내리는 곳에서 어른을 기다려요',
    };
  if (it.kind === 'study') return { head: `${it.title} 할 시간`, where: it.memo, bring: it.bring };
  if (s?.pickupTime) return { head: `${it.title} 수업 시간`, where: it.place };
  return {
    head: `${it.title} 가요`,
    where: it.place,
    meet: who ? `${josa(who.name, '이랑', '랑')} 같이 가요` : undefined,
    bring: it.bring,
  };
}

/**
 * 혼자서도 척척: 엄마 아빠가 없는 날에도 아이가 지금 할 일 하나만 크게 보고,
 * 챙길 것을 확인하고, 다 하면 눌러서 넘어갑니다. 누가 마중 나오는지와 연락처도 함께 보여 줍니다.
 */
export function SoloScreen() {
  const { child, items, done, toggleDone, duty, caregivers, settings } = useKids();
  const now = useNow();
  const today = toDateKey(now);
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const entries = entriesOn(items, today);
  const finished = done[today] ?? [];
  const isDone = (e: Entry) => finished.includes(stepKey(e));
  // 한 시간 넘게 지난 것은 건너뛰고, 아직 안 한 가장 이른 것
  const current = entries.find((e) => !isDone(e) && toMin(e.time) + 60 >= nowMin);
  const rest = entries.filter((e) => e !== current && !isDone(e) && toMin(e.time) >= nowMin);
  const who = current && needsDuty(current) ? dutyFor(duty, caregivers, current, today).who : undefined;
  const g = current ? guide(current, who) : null;
  const [packed, setPacked] = useState<string[]>([]);
  const [party, setParty] = useState<string | null>(null);
  useEffect(() => setPacked([]), [current?.key]);

  const minutes = current ? toMin(current.time) - nowMin : 0;
  const when = !current ? '' : minutes > 0 ? leftLabel(minutes) : minutes > -5 ? '지금!' : '조금 늦었어요, 괜찮아요';
  const sentence = g ? [`${current!.time}, ${g.head}.`, g.where && `${g.where}.`, g.meet && `${g.meet}.`, g.bring?.length && `${g.bring.join(', ')} 챙겨요.`].filter(Boolean).join(' ') : '';

  const phones = [
    ...caregivers.filter((c) => c.phone).map((c) => ({ key: c.id, label: `${c.emoji} ${c.name}`, phone: c.phone! })),
    ...(current?.item.shuttle?.phone ? [{ key: 'bus', label: `🚌 ${current.item.shuttle.bus ?? '셔틀'}`, phone: current.item.shuttle.phone }] : []),
  ];

  return (
    <View style={{ flex: 1 }}>
      <Screen>
        <KidSwitcher style={{ marginTop: 4 }} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 4 }}>
          <Pressable
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/' as never))}
            accessibilityRole="button"
            accessibilityLabel="나가기"
            style={({ pressed }) => [{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' }, pressed && { opacity: 0.7 }]}
          >
            <Icon name="chevron-back" size={22} color={colors.text} />
          </Pressable>
          <Avatar emoji={child.avatar ?? '🐰'} size={52} />
          <View style={{ flex: 1 }}>
            <Text style={[type.title, { fontFamily: DISPLAY }]} accessibilityRole="header">
              {child.name}, 혼자서도 척척
            </Text>
            <Muted>하나씩 하고 눌러요</Muted>
          </View>
        </View>

        {current && g ? (
          <Glow tone={current.role === 'main' ? 'violet' : 'blue'} style={{ marginTop: 18, gap: 10, padding: 22 }}>
            <Text style={[type.label, { color: '#fff' }]}>{minutes > 0 ? '다음 할 일' : '지금 할 일'} · {when}</Text>
            <Text style={{ fontFamily: DISPLAY, fontSize: 56, lineHeight: 64, color: '#fff' }}>{current.time}</Text>
            <Text style={{ fontFamily: DISPLAY, fontSize: 27, lineHeight: 35, color: '#fff' }}>{g.head}</Text>
            {g.where ? (
              <Text style={{ color: '#fff', fontSize: 18, fontWeight: '700' }}>📍 {g.where}</Text>
            ) : null}
            {g.meet ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: 14, padding: 12 }}>
                <Text style={{ fontSize: 30 }}>{who?.emoji ?? '🙋'}</Text>
                <Text style={{ color: '#fff', fontSize: 17, fontWeight: '800', flex: 1 }}>{g.meet}</Text>
              </View>
            ) : null}
            {g.bring?.length ? (
              <View style={{ gap: 8 }}>
                <Text style={{ color: '#fff', fontSize: 15, fontWeight: '800' }}>
                  🎒 챙길 것 {packed.length}/{g.bring.length}
                </Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {g.bring.map((b) => {
                    const on = packed.includes(b);
                    return (
                      <Pressable
                        key={b}
                        onPress={() => setPacked((p) => (on ? p.filter((x) => x !== b) : [...p, b]))}
                        accessibilityRole="checkbox"
                        accessibilityState={{ checked: on }}
                        accessibilityLabel={`${b} 챙겼어요`}
                        style={{ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, paddingHorizontal: 14, borderRadius: 22, backgroundColor: on ? '#fff' : 'rgba(255,255,255,0.18)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.6)' }}
                      >
                        <Text style={{ fontSize: 16 }}>{on ? '✅' : '⬜'}</Text>
                        <Text style={{ fontSize: 16, fontWeight: '800', color: on ? '#4B39E0' : '#fff' }}>{b}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ) : null}
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 6 }}>
              <Button label="읽어 주기" icon="volume-high" variant="ghost" onPress={() => say(sentence, true)} style={{ flex: 1 }} />
              <Button
                label="다 했어요"
                icon="checkmark"
                variant="light"
                style={{ flex: 1.4 }}
                onPress={() => {
                  toggleDone(today, stepKey(current));
                  const msg = current.role === 'drop' ? '잘 다녀왔어요!' : current.role === 'pickup' ? '잘 탔어요!' : `${current.item.title} 다 했어요!`;
                  setParty(msg);
                  say(`${child.name}, ${msg} 최고야!`, settings.speak);
                }}
              />
            </View>
          </Glow>
        ) : (
          <Glow tone="violet" style={{ marginTop: 18, alignItems: 'center', gap: 8, padding: 28 }}>
            <Text style={{ fontSize: 64 }}>🌙</Text>
            <Text style={{ fontFamily: DISPLAY, fontSize: 28, color: '#fff', textAlign: 'center' }}>오늘 할 일 끝!</Text>
            <Text style={{ color: '#fff', fontSize: 16, textAlign: 'center' }}>혼자서도 정말 잘했어요. 엄마 아빠한테 자랑해요!</Text>
          </Glow>
        )}

        {rest.length ? (
          <>
            <SectionTitle right={<Pill>{rest.length}개</Pill>}>그다음에</SectionTitle>
            <Card style={{ paddingVertical: 4 }}>
              {rest.slice(0, 6).map((e, i) => {
                const w = needsDuty(e) ? dutyFor(duty, caregivers, e, today).who : undefined;
                return (
                  <React.Fragment key={e.key}>
                    {i > 0 ? <Divider /> : null}
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52 }}>
                      <Text style={{ fontFamily: DISPLAY, fontSize: 18, width: 58, color: colors.ink }}>{e.time}</Text>
                      <Text style={[type.label, { flex: 1 }]}>{guide(e, w).head}</Text>
                      {w ? <Text style={{ fontSize: 22 }} accessibilityLabel={w.name}>{w.emoji}</Text> : null}
                    </View>
                  </React.Fragment>
                );
              })}
            </Card>
          </>
        ) : null}

        {phones.length ? (
          <>
            <SectionTitle>도움이 필요하면 전화해요</SectionTitle>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
              {phones.map((p) => (
                <Pressable
                  key={p.key}
                  onPress={() => Linking.openURL(`tel:${p.phone.replace(/[^0-9+]/g, '')}`)}
                  accessibilityRole="button"
                  accessibilityLabel={`${p.label} 전화하기`}
                  style={({ pressed }) => [
                    { flexGrow: 1, flexBasis: '45%', flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 56, paddingHorizontal: 14, borderRadius: 16, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line },
                    pressed && { backgroundColor: colors.surface },
                  ]}
                >
                  <Text style={[type.label, { flex: 1 }]}>{p.label}</Text>
                  <Icon name="call" size={20} color={colors.primary} />
                </Pressable>
              ))}
            </View>
          </>
        ) : null}
        <Muted style={{ marginTop: 14 }}>셔틀 시간에는 휴대폰 알림도 울려요. 모르는 사람이 데리러 오면 따라가지 말고 전화해요.</Muted>
      </Screen>
      <Celebration visible={!!party} title={party ?? ''} body="다음 할 일로 넘어가요" onClose={() => setParty(null)} />
    </View>
  );
}
