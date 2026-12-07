import { router } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, Text, TextInput, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Badge, Button, Chip, colors, Icon, inputStyle, Muted, Row, DISPLAY, type, useReducedMotion, Wash } from '../ui';
import { describe, parseSchedule } from '../parse';
import { useKids } from '../store';
import { daysLabel, dateLabel, KIND_LABEL, timeLabel } from '../time';
import type { Entry, Item } from '../types';
import { say, useVoiceInput } from '../voice';

/** 타임라인 한 줄: 시간(명조) · 내용 · 체크 */
export function EntryRow({
  entry,
  checked,
  onToggle,
  leading,
}: {
  entry: Entry;
  checked?: boolean;
  onToggle?: () => void;
  /** 줄 맨 앞에 붙는 것 (끌기 손잡이) */
  leading?: React.ReactNode;
}) {
  const { item, role, time } = entry;
  const s = item.shuttle;
  const title = role === 'pickup' ? `${item.title} 셔틀 승차` : role === 'drop' ? `${item.title} 셔틀 하차` : item.title;
  const sub =
    role === 'pickup'
      ? [s?.pickupPlace, s?.bus].filter(Boolean).join(' · ')
      : role === 'drop'
        ? [s?.dropPlace, s?.bus].filter(Boolean).join(' · ')
        : [item.end ? `~${item.end}` : '', item.place, item.memo].filter(Boolean).join(' · ');
  const isShuttle = role !== 'main';
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, paddingVertical: 6 }}>
      {leading}
      <Text style={{ fontFamily: DISPLAY, fontSize: 19, width: 58, color: isShuttle ? colors.faint : colors.ink }}>{time}</Text>
      <Pressable
        style={({ pressed }) => [{ flex: 1, gap: 2 }, pressed && { opacity: 0.6 }]}
        onPress={() => router.push(`/item/${item.id}` as never)}
        accessibilityRole="link"
        accessibilityLabel={`${time} ${title} 자세히`}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          {isShuttle ? <Icon name="bus-outline" size={15} color={colors.primary} /> : null}
          <Text style={[type.label, isShuttle && { fontWeight: '500', color: colors.muted }]}>{title}</Text>
          {!isShuttle ? <Badge label={KIND_LABEL[item.kind]} tone={item.kind === 'study' ? 'green' : 'neutral'} /> : null}
        </View>
        {sub ? (
          <Muted numberOfLines={1}>
            {sub}
          </Muted>
        ) : null}
      </Pressable>
      {onToggle && role === 'main' ? (
        <Pressable
          onPress={onToggle}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: !!checked }}
          accessibilityLabel={`${item.title} 완료`}
          style={{
            width: 36,
            height: 36,
            borderRadius: 18,
            borderWidth: 2,
            borderColor: checked ? colors.lime : colors.faint,
            backgroundColor: checked ? colors.lime : 'transparent',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {checked ? <Icon name="checkmark" size={20} color="#fff" /> : null}
        </Pressable>
      ) : (
        <View style={{ width: 36 }} />
      )}
    </View>
  );
}

const EXAMPLES = [
  '월수금 3시 태권도, 셔틀은 2시 40분 정문에서 타',
  '평일 아침 7시 40분 한글 쓰기 15분',
  '화목 오후 3시 반부터 4시 반까지 미술학원',
  '내일 오후 2시 소아과 30분 전에 알려줘',
];

const REMIND_OPTIONS = [0, 10, 30, 60];

/** 마이크 버튼. 듣는 동안 라임 고리가 숨 쉬듯 커졌다 작아집니다 (동작 줄이기면 멈춤). */
function MicButton({ listening, onPress }: { listening: boolean; onPress: () => void }) {
  const reduced = useReducedMotion();
  const pulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!listening || reduced) {
      pulse.stopAnimation();
      pulse.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.timing(pulse, { toValue: 1, duration: 1200, easing: Easing.out(Easing.quad), useNativeDriver: false }),
    );
    loop.start();
    return () => loop.stop();
  }, [listening, reduced, pulse]);
  return (
    <View style={{ width: 112, height: 112, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View
        pointerEvents="none"
        style={{
          position: 'absolute',
          width: 112,
          height: 112,
          borderRadius: 56,
          backgroundColor: colors.pink,
          opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.7, 0] }),
          transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1.15] }) }],
        }}
      />
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={listening ? '듣기 멈추기' : '눌러서 말하기'}
        style={({ pressed }) => ({ transform: [{ scale: pressed ? 0.96 : 1 }] })}
      >
        <LinearGradient
          colors={listening ? [colors.pink, colors.primary] : [colors.cyan, colors.primary, colors.pink]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{ width: 88, height: 88, borderRadius: 44, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: 'rgba(255,255,255,0.55)' }}
        >
          <Icon name={listening ? 'stop' : 'mic'} size={36} color="#fff" />
        </LinearGradient>
      </Pressable>
    </View>
  );
}

/**
 * 말하기 → 확인 카드 → 저장. 마이크가 안 되는 곳에서도 글자로 똑같이 할 수 있습니다.
 */
export function VoicePanel({ onSaved }: { onSaved?: (item: Item) => void }) {
  const { saveItem, settings, child } = useKids();
  const [text, setText] = useState('');
  const [result, setResult] = useState<ReturnType<typeof parseSchedule>>(null);
  const [title, setTitle] = useState('');
  const [remind, setRemind] = useState(10);

  const understand = (t: string) => {
    setText(t);
    const r = parseSchedule(t, new Date(), 10);
    setResult(r);
    if (r) {
      setTitle(r.draft.title);
      setRemind(r.draft.remindMins);
    }
  };
  const voice = useVoiceInput(understand);

  const save = () => {
    if (!result) return;
    const item: Item = { ...result.draft, title: title.trim() || result.draft.title, remindMins: remind, id: `${Date.now().toString(36)}` };
    saveItem(item);
    say(`${describe(item)}, 저장했어요.`, settings.speak);
    onSaved?.(item);
    setResult(null);
    setText('');
  };

  const d = result?.draft;
  return (
    <View>
      <View style={{ alignItems: 'center', gap: 8, paddingVertical: 8 }}>
        <MicButton listening={voice.listening} onPress={voice.listening ? voice.stop : voice.start} />
        <Text style={{ fontFamily: DISPLAY, fontSize: 19, lineHeight: 26, color: colors.ink, textAlign: 'center', minHeight: 26 }}>
          {voice.listening ? voice.partial || '듣고 있어요…' : `${child.name} 일정을 말해 보세요`}
        </Text>
        {voice.error ? <Text style={{ color: colors.warn, fontSize: 13, textAlign: 'center' }}>{voice.error}</Text> : null}
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 }}>
        <TextInput
          value={text}
          onChangeText={setText}
          onSubmitEditing={() => understand(text)}
          placeholder="글자로 적어도 돼요 (예: 수요일 4시 피아노)"
          placeholderTextColor={colors.muted}
          accessibilityLabel="일정 글자로 입력"
          returnKeyType="done"
          style={[inputStyle, { flex: 1, borderRadius: 999, paddingHorizontal: 18 }]}
        />
        <Pressable
          onPress={() => understand(text)}
          accessibilityRole="button"
          accessibilityLabel="이해하기"
          style={({ pressed }) => ({
            width: 48,
            height: 48,
            borderRadius: 24,
            backgroundColor: pressed ? '#5646E0' : colors.primary,
            alignItems: 'center',
            justifyContent: 'center',
          })}
        >
          <Icon name="arrow-forward" size={20} color="#fff" />
        </Pressable>
      </View>

      {!result ? (
        <View style={{ marginTop: 12, gap: 6 }}>
          <Muted>이렇게 말해 보세요</Muted>
          {EXAMPLES.map((e) => (
            <Pressable
              key={e}
              onPress={() => understand(e)}
              accessibilityRole="button"
              style={({ pressed }) => [
                { paddingVertical: 10, paddingHorizontal: 14, borderRadius: 14, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line },
                pressed && { backgroundColor: colors.surface },
              ]}
            >
              <Text style={{ fontSize: 14, color: colors.text }}>💬 {e}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}

      {d ? (
        <Wash style={{ marginTop: 14, gap: 10 }}>
          <Text style={[type.caption, { color: '#fff' }]}>이렇게 이해했어요 · {KIND_LABEL[d.kind]}</Text>
          <TextInput
            value={title}
            onChangeText={setTitle}
            accessibilityLabel="일정 이름"
            style={{ fontFamily: DISPLAY, fontSize: 30, lineHeight: 36, color: '#fff', paddingVertical: 2 }}
          />
          <Text style={[type.label, { color: "#fff" }]}>
            {d.days.length ? `매주 ${daysLabel(d.days)}` : d.date ? dateLabel(d.date) : ''} · {timeLabel(d.start)}
            {d.end ? ` ~ ${timeLabel(d.end)}` : ''}
          </Text>
          {d.place ? <Text style={[type.body, { color: "#fff" }]}>장소 · {d.place}</Text> : null}
          {d.shuttle && (d.shuttle.pickupTime || d.shuttle.dropTime || d.shuttle.bus) ? (
            <View style={{ gap: 2 }}>
              {d.shuttle.pickupTime ? <Text style={[type.body, { color: "#fff" }]}>🚌 승차 {d.shuttle.pickupTime} {d.shuttle.pickupPlace ?? ''}</Text> : null}
              {d.shuttle.dropTime ? <Text style={[type.body, { color: "#fff" }]}>🚌 하차 {d.shuttle.dropTime} {d.shuttle.dropPlace ?? ''}</Text> : null}
              {d.shuttle.bus ? <Text style={[type.body, { color: "#fff" }]}>차량 · {d.shuttle.bus}</Text> : null}
            </View>
          ) : null}
          <Text style={[type.caption, { marginTop: 4, color: '#fff' }]}>알림</Text>
          <Row>
            {REMIND_OPTIONS.map((m) => (
              <Chip key={m} label={m === 0 ? '정각' : m === 60 ? '1시간 전' : `${m}분 전`} selected={remind === m} onPress={() => setRemind(m)} />
            ))}
          </Row>
          {result!.notes.map((n) => (
            <Text key={n} style={{ fontSize: 13, color: '#fff' }}>
              · {n}
            </Text>
          ))}
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
            <Button label="저장" icon="checkmark" variant="light" onPress={save} style={{ flex: 1 }} />
            <Button label="다시" variant="ghost" onPress={() => setResult(null)} style={{ flex: 1 }} />
          </View>
          <Muted style={{ color: '#fff' }}>저장한 뒤에도 일정을 눌러 자세히 고칠 수 있어요.</Muted>
        </Wash>
      ) : null}
    </View>
  );
}
