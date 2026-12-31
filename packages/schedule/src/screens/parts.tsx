import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Linking, Modal, Pressable, ScrollView, TextInput, View } from 'react-native';
import { Badge, Button, Card, Chip, colors, Icon, inputStyle, Muted, Row, type, Text } from '../ui';
import { parseSchedule } from '../parse';
import { useKids } from '../store';
import { KIND_LABEL, timeLabel, whenLabel } from '../time';
import type { Entry, Item } from '../types';
import { shareText, type ScheduleOpts } from '../share';

/** 타임라인 한 줄: 시간 · 내용 · 체크 */
/** 공책 스타일: 파란 볼펜 색 (체크·강조 한 곳에만) */
export const PEN = '#2F5D8C';
/** 공책 줄 색 */
export const RULE = '#E7E3DB';

export function EntryRow({
  entry,
  checked,
  onToggle,
  leading,
  day,
  onOpen,
  rides,
}: {
  entry: Entry;
  /** 오늘 탭: 셔틀 승차·하차를 따로 줄로 두지 않고 이 일정 줄 안에 한 줄로 (시간 · 곳) */
  rides?: Entry[];
  /** 줄을 눌렀을 때 (없으면 일정 고치기 화면으로) */
  onOpen?: () => void;
  /** 이 줄이 어느 날의 것인지 ('이 날만 지우기'에 써요) */
  day?: string;
  checked?: boolean;
  onToggle?: () => void;
  /** 줄 맨 앞에 붙는 것 */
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
  // 연락처를 누르면 바로 전화 (학원은 학원 번호, 셔틀 줄은 기사님 번호)
  const phone = (isShuttle ? s?.phone : item.phone)?.replace(/[^0-9+]/g, '');
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, paddingVertical: 8 }}>
      {leading}
      <Text style={[{ fontSize: 15, fontWeight: '700', width: 46, letterSpacing: -0.2, color: isShuttle ? colors.faint : colors.ink }, type.num]}>{time}</Text>
      <Pressable
        style={({ pressed }) => [{ flex: 1, gap: 2 }, pressed && { opacity: 0.6 }]}
        onPress={onOpen ?? (() => router.push((day ? `/item/${item.id}?on=${day}` : `/item/${item.id}`) as never))}
        accessibilityRole="link"
        accessibilityLabel={`${time} ${title} 자세히`}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          {isShuttle ? <Icon name="bus-outline" size={15} color={colors.muted} /> : null}
          <Text style={[type.label, isShuttle && { fontWeight: '500', color: colors.muted }, checked && role === 'main' && { textDecorationLine: 'line-through', color: colors.faint }]}>{title}</Text>
          {!isShuttle ? <Text style={{ fontSize: 12, color: colors.faint }}>{KIND_LABEL[item.kind]}</Text> : null}
        </View>
        {sub ? (
          <Muted numberOfLines={1}>
            {sub}
          </Muted>
        ) : null}
        {rides?.length ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
            <Icon name="bus-outline" size={14} color={colors.primary} />
            <Text numberOfLines={1} style={{ flex: 1, fontSize: 13.5, color: colors.text }}>
              셔틀 {rides.map((r) => `${r.role === 'pickup' ? '승차' : '하차'} ${r.time}`).join(' · ')}
            </Text>
          </View>
        ) : null}
        {role === 'main' && item.kind !== 'study' && item.bring?.length ? (
          <Muted numberOfLines={1}>챙길 것: {item.bring.join(', ')}</Muted>
        ) : null}
      </Pressable>
      {phone ? (
        <Pressable
          onPress={() => Linking.openURL(`tel:${phone}`)}
          accessibilityRole="button"
          accessibilityLabel={`${title} 전화 걸기`}
          hitSlop={6}
          style={({ pressed }) => ({ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? colors.primarySoft : colors.surface })}
        >
          <Icon name="call" size={17} color={colors.primary} />
        </Pressable>
      ) : null}
      {onToggle && role === 'main' ? (
        <Pressable
          onPress={onToggle}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: !!checked }}
          accessibilityLabel={`${item.title} 완료`}
          hitSlop={8}
          style={{
            width: 26,
            height: 26,
            borderRadius: 5,
            borderWidth: 1.8,
            borderColor: colors.ink,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {/* 공책에 파란 펜으로 그은 ✓ */}
          {checked ? <View style={{ position: 'absolute', left: 2, top: -8 }}><Icon name="checkmark-sharp" size={28} color={PEN} /></View> : null}
        </Pressable>
      ) : (
        <View style={{ width: 28 }} />
      )}
    </View>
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
            <Muted>카톡 채팅방에 보내 주세요.</Muted>
          )}
          <Button label="닫기" variant="outline" onPress={onClose} />
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const REMIND_OPTIONS = [0, 10, 30, 60];

/** 글로 적기 → 확인 카드 → 저장 */
export function QuickAddPanel({ onSaved }: { onSaved?: (item: Item) => void }) {
  const { saveItem } = useKids();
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

  const build = (): Item | null =>
    result ? { ...result.draft, title: title.trim() || result.draft.title, remindMins: remind, id: `${Date.now().toString(36)}` } : null;

  const save = () => {
    const item = build();
    if (!item) return;
    saveItem(item);
    onSaved?.(item);
    setResult(null);
    setText('');
  };

  /** 요일·시간이 틀렸을 때: 저장하고 바로 자세히 고치는 화면으로 */
  const editDetail = () => {
    const item = build();
    if (!item) return;
    saveItem(item);
    setResult(null);
    setText('');
    router.push(`/item/${item.id}`);
  };

  const d = result?.draft;
  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 0 }}>
        <TextInput
          value={text}
          onChangeText={setText}
          onSubmitEditing={() => understand(text)}
          placeholder="예: 월수금 3시 태권도"
          placeholderTextColor={colors.placeholder}
          accessibilityLabel="일정 한 줄로 입력"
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
            backgroundColor: pressed ? '#3A3C42' : colors.ink,
            alignItems: 'center',
            justifyContent: 'center',
          })}
        >
          <Icon name="arrow-forward" size={20} color="#fff" />
        </Pressable>
      </View>

      {d ? (
        <View style={{ marginTop: 14, gap: 10, backgroundColor: colors.card, borderRadius: 18, padding: 18, borderWidth: 1.5, borderColor: colors.ink }}>
          <Text style={[type.caption, { color: colors.primaryInk, fontWeight: '600' }]}>이렇게 이해했어요 · {KIND_LABEL[d.kind]}</Text>
          <TextInput
            value={title}
            onChangeText={setTitle}
            accessibilityLabel="일정 이름"
            style={[type.display, { paddingVertical: 2 }]}
          />
          <Pressable
            onPress={editDetail}
            accessibilityRole="button"
            accessibilityLabel="요일·시간 직접 고치기"
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: pressed ? colors.line : colors.surface, borderRadius: 12, paddingVertical: 10, paddingHorizontal: 12 })}
          >
            <Text style={[type.label, { flex: 1 }]}>
              {whenLabel(d)} · {timeLabel(d.start)}
              {d.end ? ` ~ ${timeLabel(d.end)}` : ''}
            </Text>
            <Text style={[type.caption, { color: colors.primary, fontWeight: '700' }]}>직접 고치기</Text>
            <Icon name="chevron-forward" size={16} color={colors.primary} />
          </Pressable>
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
          <Muted>요일·시간이 다르면 위 칸을 눌러 직접 고쳐요. 저장한 뒤에도 일정을 누르면 고칠 수 있어요.</Muted>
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
                ...(on ? { boxShadow: '0 4px 14px rgba(30, 35, 60, 0.10)' } : null),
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

const SHARE_OPTS_KEY = 'woori.shareOpts';
type ShareDays = 1 | -1 | 7;

/**
 * 이모님·가족에게 일정 보내기: 오늘·내일·이번 주를 고르고, 셔틀·전화번호·메모는 고를 때만 넣어요.
 * 고른 것은 이 휴대폰에 기억해 다음에도 그대로예요.
 */
export function ScheduleShareCard({ hasShuttle, onMake }: { hasShuttle: boolean; onMake: (days: number, o: ScheduleOpts) => void }) {
  const [days, setDays] = useState<ShareDays>(1);
  const [o, setO] = useState<ScheduleOpts>({ shuttle: false, phone: false, memo: false });
  useEffect(() => {
    AsyncStorage.getItem(SHARE_OPTS_KEY)
      .then((v) => v && setO((cur) => ({ ...cur, ...JSON.parse(v) })))
      .catch(() => {});
  }, []);
  const flip = (k: keyof ScheduleOpts) => {
    const next = { ...o, [k]: !o[k] };
    setO(next);
    AsyncStorage.setItem(SHARE_OPTS_KEY, JSON.stringify(next)).catch(() => {});
  };
  const box = (k: keyof ScheduleOpts, label: string) => (
    <Pressable
      key={k}
      onPress={() => flip(k)}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: o[k] }}
      accessibilityLabel={label}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 }}
    >
      <View style={{ width: 24, height: 24, borderRadius: 7, borderWidth: o[k] ? 0 : 2, borderColor: colors.line, backgroundColor: o[k] ? colors.ink : colors.card, alignItems: 'center', justifyContent: 'center' }}>
        {o[k] ? <Icon name="checkmark" size={16} color="#fff" /> : null}
      </View>
      <Text style={type.body}>{label}</Text>
    </Pressable>
  );
  return (
    <Card style={{ gap: 10 }}>
      <Muted>가족·돌봄 선생님께 카톡으로 보내요. 앱이 없어도 읽을 수 있어요.</Muted>
      <Row>
        <Chip label="오늘" selected={days === 1} onPress={() => setDays(1)} />
        <Chip label="내일" selected={days === -1} onPress={() => setDays(-1)} />
        <Chip label="이번 주" selected={days === 7} onPress={() => setDays(7)} />
      </Row>
      <View>
        {hasShuttle ? box('shuttle', '셔틀 시간 넣기') : null}
        {box('phone', '전화번호 넣기')}
        {box('memo', '메모 넣기')}
      </View>
      <Button label="미리 보고 보내기" icon="share-outline" onPress={() => onMake(days, { ...o, shuttle: hasShuttle && o.shuttle })} />
    </Card>
  );
}
