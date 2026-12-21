import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Button, Card, Chip, colors, DISPLAY, Glow, Icon, IconButton, Muted, Pill, Row, Screen, SectionTitle, type, Text } from '../ui';
import { KidSwitcher } from './parts';
import { useKids } from '../store';
import { shareText, withAppLink } from '../share';
import {
  AXES,
  AXIS_WORDS,
  CHILD_QUESTIONS,
  CHILD_TYPES,
  codeFrom,
  knownAxes,
  matchOf,
  parentNote,
  SITUATIONS,
  situationTip,
} from '../personality';

const PARENTS = [
  { key: 'mom', label: '엄마', emoji: '👩' },
  { key: 'dad', label: '아빠', emoji: '👨' },
] as const;

/**
 * 재미로 보는 우리 가족 성향: 아이 성향 테스트(12문제) → 엄마·아빠와의 궁합 → 상황별 육아법.
 */
export function FamilyTypeScreen() {
  const { child, family, setFamily } = useKids();
  const [quiz, setQuiz] = useState<boolean[] | null>(null);
  const [situation, setSituation] = useState(SITUATIONS[0].key);
  const [toast, setToast] = useState<string | null>(null);
  const kid = family.child ? CHILD_TYPES[family.child] : undefined;

  if (quiz) {
    const i = quiz.length;
    const q = CHILD_QUESTIONS[i];
    const answer = (a: boolean) => {
      const next = [...quiz, a];
      if (next.length === CHILD_QUESTIONS.length) {
        setFamily({ child: codeFrom(next) });
        setQuiz(null);
      } else setQuiz(next);
    };
    return (
      <Screen>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginLeft: -10 }}>
          <IconButton name="chevron-back" label="이전" color={colors.text} onPress={() => setQuiz(i ? quiz.slice(0, -1) : null)} />
          <Text style={[type.label, { flex: 1, textAlign: 'center', marginRight: 34 }]}>
            {i + 1} / {CHILD_QUESTIONS.length}
          </Text>
        </View>
        <View style={{ height: 8, borderRadius: 4, backgroundColor: colors.line, overflow: 'hidden', marginTop: 6 }}>
          <View style={{ width: `${(i / CHILD_QUESTIONS.length) * 100}%`, height: 8, backgroundColor: colors.primary }} />
        </View>
        <Text style={[type.caption, { marginTop: 22 }]}>평소 {child.name}의 모습에 더 가까운 쪽을 골라 주세요</Text>
        <Text style={[type.display, { fontSize: 28, lineHeight: 36, marginTop: 6 }]} accessibilityRole="header">
          {q.q}
        </Text>
        <View style={{ gap: 12, marginTop: 22 }}>
          {[
            { v: true, t: q.a },
            { v: false, t: q.b },
          ].map((o) => (
            <Pressable
              key={o.t}
              onPress={() => answer(o.v)}
              accessibilityRole="button"
              style={({ pressed }) => [
                { minHeight: 76, borderRadius: 20, padding: 18, justifyContent: 'center', backgroundColor: colors.card, borderWidth: 2, borderColor: colors.line },
                pressed && { borderColor: colors.primary, backgroundColor: colors.surface },
              ]}
            >
              <Text style={{ fontSize: 17, fontWeight: '700', color: colors.text }}>{o.t}</Text>
            </Pressable>
          ))}
        </View>
      </Screen>
    );
  }

  const sit = SITUATIONS.find((s) => s.key === situation) ?? SITUATIONS[0];
  const share = async () => {
    if (!family.child || !kid) return;
    const lines = [`[우리아이 하루] 재미로 보는 우리 가족 성향`, `${kid.emoji} ${child.name}: ${family.child} ${kid.name}`, kid.desc];
    for (const p of PARENTS) {
      const code = family[p.key];
      const m = code ? matchOf(code, family.child) : null;
      if (m && code) lines.push(`${p.emoji} ${p.label}(${code.replace(/-/g, '?')})와 궁합 ${m.score}점 · ${m.title}`);
    }
    const r = await shareText(withAppLink(lines.join('\n'), '🙋 우리 가족도 해 보기'));
    setToast(r === 'copied' ? '복사했어요. 카톡에 붙여 넣어 보내세요.' : r === 'failed' ? '보내지 못했어요.' : null);
  };

  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginLeft: -10 }}>
        <IconButton
          name="arrow-back"
          label="뒤로"
          color={colors.text}
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/academy' as never))}
        />
      </View>
      <KidSwitcher />
      <Text style={type.display} accessibilityRole="header">
        우리 가족 성향
      </Text>
      <Text style={[type.body, { color: colors.muted, marginTop: 6 }]}>재미로 보는 4글자 성향과 궁합, 상황별 육아 팁이에요.</Text>

      {/* 아이 */}
      <SectionTitle>{child.name}의 성향</SectionTitle>
      {kid && family.child ? (
        <Glow style={{ gap: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <Text style={{ fontSize: 60, lineHeight: 70 }}>{kid.emoji}</Text>
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: DISPLAY, fontSize: 30, lineHeight: 36, color: colors.ink }}>{family.child}</Text>
              <Text style={{ color: colors.ink, fontSize: 17, fontWeight: '800' }}>{kid.name}</Text>
            </View>
          </View>
          <Text style={[type.body, { color: colors.ink }]}>{kid.desc}</Text>
          <Row>
            {kid.strengths.map((s) => (
              <Pill key={s} tone="light">
                💪 {s}
              </Pill>
            ))}
          </Row>
          <Text style={{ color: colors.ink, fontSize: 14, fontWeight: '700' }}>잘 맞는 활동: {kid.activities.join(' · ')}</Text>
          <Text style={{ color: colors.ink, fontSize: 14 }}>💡 {kid.tip}</Text>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
            <Button label="다시 해 보기" variant="ghost" onPress={() => setQuiz([])} style={{ flex: 1 }} />
            <Button label="카톡으로 보내기" variant="light" onPress={share} style={{ flex: 1 }} />
          </View>
          {toast ? <Text style={{ color: colors.ink, fontSize: 13 }}>{toast}</Text> : null}
        </Glow>
      ) : (
        <Card style={{ alignItems: 'center', gap: 10, paddingVertical: 24 }}>
          <View style={{ width: 52, height: 52, borderRadius: 16, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' }}><Icon name="people-outline" size={24} color={colors.text} /></View>
          <Text style={[type.title, { textAlign: 'center' }]}>12문제로 알아봐요</Text>
          <Muted style={{ textAlign: 'center' }}>평소 {child.name}의 모습을 떠올리며 골라 주세요. 1분이면 끝나요.</Muted>
          <Button label="시작하기" onPress={() => setQuiz([])} style={{ alignSelf: 'stretch' }} />
        </Card>
      )}

      {/* 엄마·아빠 */}
      <SectionTitle>엄마 · 아빠 성향</SectionTitle>
      <Muted style={{ marginBottom: 10 }}>알고 있는 성향 4글자(예: ENFP)를 골라 주세요. 모르는 칸은 비워 둬도 돼요.</Muted>
      <View style={{ gap: 10 }}>
        {PARENTS.map((p) => {
          const code = family[p.key] ?? '----';
          const pick = (axis: number, letter: string) => {
            const chars = [...code.padEnd(4, '-')];
            chars[axis] = chars[axis] === letter ? '-' : letter;
            setFamily({ [p.key]: chars.join('') });
          };
          return (
            <Card key={p.key} style={{ gap: 10, marginBottom: 0 }}>
              <Text style={type.label}>
                {p.emoji} {p.label} {knownAxes(code) ? <Text style={{ color: colors.primaryInk }}>{code.replace(/-/g, '?')}</Text> : null}
              </Text>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                {AXES.map((pair, axis) => (
                  <View key={axis} style={{ flex: 1, gap: 4 }}>
                    {pair.map((letter, k) => {
                      const on = code[axis] === letter;
                      return (
                        <Pressable
                          key={letter}
                          onPress={() => pick(axis, letter)}
                          accessibilityRole="checkbox"
                          accessibilityState={{ checked: on }}
                          accessibilityLabel={`${p.label} ${letter} ${AXIS_WORDS[axis][k]}`}
                          style={{ minHeight: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? colors.primary : colors.surface }}
                        >
                          <Text style={{ fontSize: 16, fontWeight: '800', color: on ? '#fff' : colors.text }}>{letter}</Text>
                          <Text style={{ fontSize: 11, color: on ? '#fff' : colors.muted }}>{AXIS_WORDS[axis][k]}</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                ))}
              </View>
            </Card>
          );
        })}
      </View>

      {/* 궁합 */}
      {family.child ? (
        <>
          <SectionTitle>궁합</SectionTitle>
          {PARENTS.map((p) => {
            const code = family[p.key];
            const m = code ? matchOf(code, family.child!) : null;
            if (!m) return null;
            return (
              <Card key={p.key} style={{ gap: 10 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <Text style={{ fontSize: 26 }}>
                    {p.emoji}💞{kid?.emoji}
                  </Text>
                  <View style={{ flex: 1 }}>
                    <Text style={type.caption}>
                      {p.label} {code!.replace(/-/g, '?')} · {child.name} {family.child}
                    </Text>
                    <Text style={type.title}>{m.title}</Text>
                  </View>
                  <Text style={{ fontFamily: DISPLAY, fontSize: 30, color: colors.primaryInk }}>{m.score}</Text>
                </View>
                {m.lines.map((l) => (
                  <View key={l.axis} style={{ flexDirection: 'row', gap: 8 }}>
                    <Text style={{ fontSize: 13, fontWeight: '800', color: l.same ? colors.primary : colors.cyan, width: 52 }}>{l.same ? '닮은 점' : '채울 점'}</Text>
                    <Text style={[type.body, { flex: 1, fontSize: 14, lineHeight: 20 }]}>{l.text}</Text>
                  </View>
                ))}
              </Card>
            );
          })}
          {!PARENTS.some((p) => knownAxes(family[p.key])) ? <Muted>엄마·아빠 성향을 고르면 궁합이 나와요.</Muted> : null}
        </>
      ) : null}

      {/* 상황별 육아법 */}
      <SectionTitle>상황별 육아법</SectionTitle>
      <Row>
        {SITUATIONS.map((s) => (
          <Chip key={s.key} label={`${s.emoji} ${s.label}`} selected={s.key === situation} onPress={() => setSituation(s.key)} />
        ))}
      </Row>
      <Card style={{ gap: 10, marginTop: 12 }}>
        <Text style={type.title}>
          {sit.emoji} {sit.label}
        </Text>
        {family.child ? (
          <View style={{ gap: 4 }}>
            <Text style={[type.caption, { fontWeight: '800', color: colors.primaryInk }]}>
              {kid?.emoji} {family.child} {child.name}에게는
            </Text>
            <Text style={type.body}>{situationTip(sit, family.child)}</Text>
          </View>
        ) : (
          <Muted>{child.name}의 성향을 알아보면 아이에게 맞는 방법을 골라 드려요.</Muted>
        )}
        <View style={{ gap: 4 }}>
          <Text style={[type.caption, { fontWeight: '800' }]}>모든 아이에게</Text>
          <Text style={type.body}>{sit.common}</Text>
        </View>
        {family.child
          ? PARENTS.map((p) => {
              const note = parentNote(sit, family[p.key], family.child!);
              return note ? (
                <View key={p.key} style={{ gap: 4 }}>
                  <Text style={[type.caption, { fontWeight: '800', color: colors.cyan }]}>
                    {p.emoji} {p.label}에게 한마디
                  </Text>
                  <Text style={type.body}>{note}</Text>
                </View>
              ) : null;
            })
          : null}
      </Card>

      <Muted style={{ marginTop: 18 }}>
        재미로 보는 결과예요. 과학적인 검사가 아니고, 아이의 성향은 자라면서 얼마든지 바뀌어요. 결과는 이 폰에만 저장돼요.
      </Muted>
    </Screen>
  );
}
