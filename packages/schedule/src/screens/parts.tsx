import { router } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Modal, Pressable, ScrollView, TextInput, View } from 'react-native';
import { Badge, Button, Chip, colors, Icon, inputStyle, Muted, Row, type, useReducedMotion, Text } from '../ui';
import { describe, parseSchedule } from '../parse';
import { useKids } from '../store';
import { daysLabel, dateLabel, fromDateKey, KIND_LABEL, timeLabel, WEEKDAY } from '../time';
import { dayKey, dutyFor, dutyRole, needsDuty, weeklyKey } from '../care';
import type { Entry, Item } from '../types';
import { say, useVoiceInput } from '../voice';
import { shareText } from '../share';

/** 타임라인 한 줄: 시간 · 내용 · 체크 */
export function EntryRow({
  entry,
  checked,
  onToggle,
  leading,
  dateKey,
}: {
  entry: Entry;
  checked?: boolean;
  onToggle?: () => void;
  /** 줄 맨 앞에 붙는 것 (끌기 손잡이) */
  leading?: React.ReactNode;
  /** 있으면 그날 배웅·마중 담당을 보여 주고 바꿀 수 있습니다 */
  dateKey?: string;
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
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, paddingVertical: 8 }}>
      {leading}
      <Text style={[{ fontSize: 15, fontWeight: '700', width: 46, letterSpacing: -0.2, color: isShuttle ? colors.faint : colors.ink }, type.num]}>{time}</Text>
      <Pressable
        style={({ pressed }) => [{ flex: 1, gap: 2 }, pressed && { opacity: 0.6 }]}
        onPress={() => router.push(`/item/${item.id}` as never)}
        accessibilityRole="link"
        accessibilityLabel={`${time} ${title} 자세히`}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          {isShuttle ? <Icon name="bus-outline" size={15} color={colors.muted} /> : null}
          <Text style={[type.label, isShuttle && { fontWeight: '500', color: colors.muted }]}>{title}</Text>
          {!isShuttle ? <Badge label={KIND_LABEL[item.kind]} tone={item.kind === 'study' ? 'green' : 'neutral'} /> : null}
        </View>
        {sub ? (
          <Muted numberOfLines={1}>
            {sub}
          </Muted>
        ) : null}
        {dateKey && needsDuty(entry) ? <DutyChip entry={entry} dateKey={dateKey} /> : null}
      </Pressable>
      {onToggle && role === 'main' ? (
        <Pressable
          onPress={onToggle}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: !!checked }}
          accessibilityLabel={`${item.title} 완료`}
          style={{
            width: 28,
            height: 28,
            borderRadius: 14,
            borderWidth: 1.5,
            borderColor: checked ? colors.primary : '#CFC7BA',
            backgroundColor: checked ? colors.primary : 'transparent',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {checked ? <Icon name="checkmark" size={17} color={colors.ink} /> : null}
        </Pressable>
      ) : (
        <View style={{ width: 28 }} />
      )}
    </View>
  );
}

/** 배웅·마중 담당 표시. 누르면 담당을 바꿉니다. */
function DutyChip({ entry, dateKey }: { entry: Entry; dateKey: string }) {
  const { duty, caregivers } = useKids();
  const [open, setOpen] = useState(false);
  const { who, oneDay } = dutyFor(duty, caregivers, entry, dateKey);
  const role = dutyRole(entry);
  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={who ? `${role} 담당 ${who.name}, 바꾸기` : `${role} 담당 정하기`}
        hitSlop={6}
        style={({ pressed }) => [
          {
            alignSelf: 'flex-start',
            flexDirection: 'row',
            alignItems: 'center',
            gap: 4,
            marginTop: 4,
            paddingHorizontal: 8,
            minHeight: 26,
            borderRadius: 6,
            backgroundColor: who ? colors.primarySoft : colors.card,
            borderWidth: who ? 0 : 1,
            borderColor: colors.line,
            borderStyle: 'dashed',
          },
          pressed && { opacity: 0.7 },
        ]}
      >
        <Text style={{ fontSize: 12, fontWeight: '600', color: who ? colors.primaryInk : colors.muted }}>
          {who ? `${who.name} ${role}` : `+ ${role} 담당`}
          {oneDay ? ' · 오늘만' : ''}
        </Text>
      </Pressable>
      <DutyPicker visible={open} entry={entry} dateKey={dateKey} onClose={() => setOpen(false)} />
    </>
  );
}

/** 담당 고르기: 매주 같은 요일로, 또는 그날만 */
export function DutyPicker({ visible, entry, dateKey, onClose }: { visible: boolean; entry: Entry; dateKey: string; onClose: () => void }) {
  const { duty, caregivers, setDuty } = useKids();
  const [scope, setScope] = useState<'week' | 'day'>('week');
  const wd = WEEKDAY[fromDateKey(dateKey).getDay()];
  const key = scope === 'week' ? weeklyKey(entry, dateKey) : dayKey(entry, dateKey);
  const current = duty[key];
  const role = dutyRole(entry);
  const place = entry.role === 'drop' ? entry.item.shuttle?.dropPlace : entry.role === 'pickup' ? entry.item.shuttle?.pickupPlace : entry.item.place;
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable onPress={onClose} accessibilityLabel="닫기" style={{ flex: 1, backgroundColor: 'rgba(17,19,22,0.45)', justifyContent: 'flex-end' }}>
        <Pressable onPress={() => {}} style={{ backgroundColor: colors.card, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, paddingBottom: 32, gap: 12, width: '100%', maxWidth: 520, alignSelf: 'center' }}>
          <Text style={type.title}>
            {entry.time} {entry.item.title} {role}
          </Text>
          {place ? <Muted>{place}</Muted> : null}
          <Row>
            <Chip label={`매주 ${wd}요일`} selected={scope === 'week'} onPress={() => setScope('week')} />
            <Chip label={`${dateLabel(dateKey)}만`} selected={scope === 'day'} onPress={() => setScope('day')} />
          </Row>
          <View style={{ gap: 8 }}>
            {caregivers.map((c) => {
              const on = current === c.id;
              return (
                <Pressable
                  key={c.id}
                  onPress={() => (setDuty(key, on ? undefined : c.id), onClose())}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: on }}
                  accessibilityLabel={`${c.name}에게 맡기기`}
                  style={({ pressed }) => [
                    { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52, paddingHorizontal: 14, borderRadius: 12, borderWidth: on ? 1.5 : 1, borderColor: on ? colors.primary : colors.line },
                    pressed && { backgroundColor: colors.surface },
                  ]}
                >
                  <Text style={{ fontSize: 20 }}>{c.emoji}</Text>
                  <Text style={[type.label, { flex: 1 }]}>{c.name}</Text>
                  {on ? <Icon name="checkmark-circle" size={22} color={colors.primary} /> : null}
                </Pressable>
              );
            })}
          </View>
          {current ? <Button label="담당 비우기" variant="outline" onPress={() => (setDuty(key, undefined), onClose())} /> : null}
          {!caregivers.length ? <Muted>‘관리 → 함께 돌보는 사람’에서 가족·이모님을 먼저 넣어 주세요.</Muted> : null}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

/** 보내기 전에 내용을 보여 주고, 카톡·문자로 보내거나 복사합니다. 안 되면 글자를 길게 눌러 직접 복사할 수 있어요. */
export function SharePreview({ text, title, onClose }: { text: string | null; title: string; onClose: () => void }) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle');
  useEffect(() => setState('idle'), [text]);
  return (
    <Modal visible={!!text} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable onPress={onClose} accessibilityLabel="닫기" style={{ flex: 1, backgroundColor: 'rgba(17,19,22,0.45)', justifyContent: 'flex-end' }}>
        <Pressable onPress={() => {}} style={{ backgroundColor: colors.card, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, paddingBottom: 32, gap: 12, width: '100%', maxWidth: 520, alignSelf: 'center', maxHeight: '86%' }}>
          <Text style={type.title}>{title}</Text>
          <ScrollView style={{ backgroundColor: colors.surface, borderRadius: 14, flexShrink: 1, maxHeight: 380 }} contentContainerStyle={{ padding: 14 }}>
            <Text selectable style={{ fontSize: 14, lineHeight: 21, color: colors.text }}>
              {text}
            </Text>
          </ScrollView>
          <Button
            label="카톡·문자로 보내기"
            icon="share-outline"
            onPress={async () => {
              const r = await shareText(text ?? '');
              if (r === 'shared') onClose();
              else setState(r);
            }}
          />
          {state !== 'idle' ? (
            <Muted>{state === 'copied' ? '복사했어요. 카톡 단톡방에 붙여 넣어 주세요.' : '여기서는 바로 보낼 수 없어요. 위 글자를 길게 눌러 복사해 주세요.'}</Muted>
          ) : (
            <Muted>가족 단톡방이나 이모님·도우미님께 보내 주세요.</Muted>
          )}
          <Button label="닫기" variant="outline" onPress={onClose} />
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const EXAMPLES = [
  '월수금 3시 태권도, 셔틀은 2시 40분 정문에서 타',
  '평일 아침 7시 40분 한글 쓰기 15분',
  '화목 오후 3시 반부터 4시 반까지 미술학원',
  '내일 오후 2시 소아과 30분 전에 알려줘',
];

const REMIND_OPTIONS = [0, 10, 30, 60];

/** 마이크 버튼. 듣는 동안 초록 고리가 숨 쉬듯 퍼집니다 (동작 줄이기면 멈춤). */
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
    <View style={{ width: 88, height: 88, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View
        pointerEvents="none"
        style={{
          position: 'absolute',
          width: 88,
          height: 88,
          borderRadius: 44,
          backgroundColor: colors.primary,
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
        <View style={{ width: 68, height: 68, borderRadius: 34, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary, boxShadow: '0 6px 18px rgba(245, 165, 36, 0.35)' }}>
          <Icon name={listening ? 'stop' : 'mic'} size={28} color={colors.ink} />
        </View>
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
        <Text style={[type.label, { textAlign: 'center', minHeight: 21 }]}>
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
          placeholderTextColor={colors.placeholder}
          accessibilityLabel="일정 글자로 입력"
          returnKeyType="done"
          style={[inputStyle, { flex: 1, minWidth: 0 }]}
        />
        <Pressable
          onPress={() => understand(text)}
          accessibilityRole="button"
          accessibilityLabel="이해하기"
          style={({ pressed }) => ({
            width: 50,
            height: 50,
            borderRadius: 25,
            backgroundColor: pressed ? '#E89A1C' : colors.primary,
            alignItems: 'center',
            justifyContent: 'center',
          })}
        >
          <Icon name="arrow-forward" size={20} color={colors.ink} />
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
                { paddingVertical: 12, paddingHorizontal: 16, borderRadius: 16, backgroundColor: colors.card },
                pressed && { backgroundColor: colors.surface },
              ]}
            >
              <Text style={{ fontSize: 14, lineHeight: 20, color: colors.text }}>“{e}”</Text>
            </Pressable>
          ))}
        </View>
      ) : null}

      {d ? (
        <View style={{ marginTop: 14, gap: 10, backgroundColor: colors.card, borderRadius: 22, padding: 18, borderWidth: 1.5, borderColor: colors.primary }}>
          <Text style={[type.caption, { color: colors.primaryInk, fontWeight: '600' }]}>이렇게 이해했어요 · {KIND_LABEL[d.kind]}</Text>
          <TextInput
            value={title}
            onChangeText={setTitle}
            accessibilityLabel="일정 이름"
            style={[type.display, { paddingVertical: 2 }]}
          />
          <Text style={type.label}>
            {d.days.length ? `매주 ${daysLabel(d.days)}` : d.date ? dateLabel(d.date) : ''} · {timeLabel(d.start)}
            {d.end ? ` ~ ${timeLabel(d.end)}` : ''}
          </Text>
          {d.place ? <Text style={type.body}>장소 · {d.place}</Text> : null}
          {d.shuttle && (d.shuttle.pickupTime || d.shuttle.dropTime || d.shuttle.bus) ? (
            <View style={{ gap: 2 }}>
              {d.shuttle.pickupTime ? <Text style={type.body}>승차 {d.shuttle.pickupTime} {d.shuttle.pickupPlace ?? ''}</Text> : null}
              {d.shuttle.dropTime ? <Text style={type.body}>하차 {d.shuttle.dropTime} {d.shuttle.dropPlace ?? ''}</Text> : null}
              {d.shuttle.bus ? <Text style={type.body}>차량 · {d.shuttle.bus}</Text> : null}
            </View>
          ) : null}
          <Text style={[type.caption, { marginTop: 4 }]}>알림</Text>
          <Row>
            {REMIND_OPTIONS.map((m) => (
              <Chip key={m} label={m === 0 ? '정각' : m === 60 ? '1시간 전' : `${m}분 전`} selected={remind === m} onPress={() => setRemind(m)} />
            ))}
          </Row>
          {result!.notes.map((n) => (
            <Text key={n} style={{ fontSize: 13, color: colors.muted }}>
              · {n}
            </Text>
          ))}
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
            <Button label="저장" icon="checkmark" onPress={save} style={{ flex: 1 }} />
            <Button label="다시" variant="outline" onPress={() => setResult(null)} style={{ flex: 1 }} />
          </View>
          <Muted>저장한 뒤에도 일정을 눌러 자세히 고칠 수 있어요.</Muted>
        </View>
      ) : null}
    </View>
  );
}

/**
 * 다자녀 집: 화면 위에서 아이를 고르는 줄. 아이가 한 명이면 보이지 않습니다.
 * 고른 아이의 일정·완료·성향이 화면 전체에 보여요.
 */
/** 아이 이름표. showAdd면 아이가 한 명이어도 보이고, 끝에 '아이 추가'가 붙어요 */
export function KidSwitcher({ style, showAdd = false }: { style?: object; showAdd?: boolean }) {
  const { kids, activeId, switchKid } = useKids();
  if (kids.length < 2 && !showAdd) return null;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={[{ marginBottom: 12, flexGrow: 0 }, style]} contentContainerStyle={{ gap: 8 }}>
      {kids.map((k) => {
        const on = k.id === activeId;
        return (
          <Pressable
            key={k.id}
            onPress={() => switchKid(k.id)}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            accessibilityLabel={`${k.child.name} 보기`}
            style={({ pressed }) => [
              {
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                minHeight: 36,
                paddingHorizontal: 14,
                borderRadius: 999,
                backgroundColor: on ? colors.card : 'transparent',
                ...(on ? { boxShadow: '0 4px 14px rgba(110, 80, 30, 0.10)' } : null),
              },
              pressed && { opacity: 0.8 },
            ]}
          >
            <Text style={{ fontSize: 15 }}>{k.child.avatar ?? '🧒'}</Text>
            <Text style={{ fontSize: 14, fontWeight: on ? '700' : '500', color: on ? colors.text : colors.muted }}>{k.child.name}</Text>
          </Pressable>
        );
      })}
      {showAdd ? (
        <Pressable
          onPress={() => router.push('/welcome?step=1&add=1' as never)}
          accessibilityRole="button"
          accessibilityLabel="아이 추가"
          style={({ pressed }) => [
            { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 36, paddingHorizontal: 12, borderRadius: 999 },
            pressed && { opacity: 0.7 },
          ]}
        >
          <Icon name="add" size={16} color={colors.muted} />
          <Text style={{ fontSize: 14, fontWeight: '600', color: colors.muted }}>아이 추가</Text>
        </Pressable>
      ) : null}
    </ScrollView>
  );
}
