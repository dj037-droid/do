import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { shareText } from '../share';
import { useKids } from '../store';
import { MAX_DEVICES, prettyCode, type DeviceRole } from '../sync';
import { PEN } from './parts';
import { Button, Card, Chip, colors, inputStyle, Muted, Row, type, Text } from '../ui';

export const MEMBER_PRESETS: { name: string; emoji: string }[] = [
  { name: '엄마', emoji: '👩' },
  { name: '아빠', emoji: '👨' },
  { name: '할머니', emoji: '👵' },
  { name: '할아버지', emoji: '👴' },
  { name: '돌봄 선생님', emoji: '🧑‍🏫' },
];

/** 내 이름 고르기 (엄마·아빠·할머니… 또는 직접). 엄마·아빠가 없는 집도 있어서 직접 적을 수 있어요 */
export function WhoAmI({ name, setName }: { name: string; setName: (n: string) => void }) {
  return (
    <View style={{ gap: 8 }}>
      <Row>
        {MEMBER_PRESETS.map((m) => (
          <Chip key={m.name} label={`${m.emoji} ${m.name}`} selected={name === m.name} onPress={() => setName(m.name)} />
        ))}
      </Row>
      <TextInput value={name} onChangeText={setName} placeholder="직접 적기 (예: 이모)" placeholderTextColor={colors.placeholder} accessibilityLabel="내 이름" style={inputStyle} />
    </View>
  );
}
/** 마음 메시지를 적는 사람 고르기: 칩을 누르면 바로, 직접 적으면 '이 이름으로' */
export function WriterPicker({ value, onPick }: { value?: string; onPick: (name: string) => void }) {
  const preset = MEMBER_PRESETS.some((m) => m.name === value);
  const [own, setOwn] = useState(value && !preset ? value : '');
  return (
    <View style={{ gap: 8 }}>
      <Row>
        {MEMBER_PRESETS.map((m) => (
          <Chip key={m.name} label={`${m.emoji} ${m.name}`} selected={value === m.name} onPress={() => onPick(m.name)} />
        ))}
      </Row>
      <TextInput value={own} onChangeText={setOwn} placeholder="직접 적기 (예: 이모)" placeholderTextColor={colors.placeholder} accessibilityLabel="적는 사람 이름" style={inputStyle} />
      {own.trim() ? <Button label="이 이름으로 적기" variant="outline" onPress={() => onPick(own.trim())} /> : null}
    </View>
  );
}
export const emojiOf = (name: string) => MEMBER_PRESETS.find((m) => m.name === name)?.emoji ?? '🙂';

/** 기기 주인: 보호자·아이 */
export const DEVICE_ROLES: { role: DeviceRole; name: string; emoji: string }[] = [
  { role: 'parent', name: '보호자', emoji: '🧑' },
  { role: 'kid', name: '아이', emoji: '🧒' },
];
const roleOf = (r?: DeviceRole) => DEVICE_ROLES.find((x) => x.role === r);

/** 누구의 기기인가요? (큰 버튼 2개) */
function RolePicker({ value, onPick }: { value?: DeviceRole; onPick: (r: DeviceRole) => void }) {
  return (
    <View style={{ flexDirection: 'row', gap: 10 }}>
      {DEVICE_ROLES.map((r) => {
        const on = value === r.role;
        return (
          <Pressable
            key={r.role}
            onPress={() => onPick(r.role)}
            accessibilityRole="radio"
            accessibilityState={{ selected: on }}
            accessibilityLabel={`${r.name} 기기`}
            style={({ pressed }) => ({ flex: 1, alignItems: 'center', gap: 4, paddingVertical: 14, borderRadius: 10, borderWidth: on ? 2 : 1.5, borderColor: on ? PEN : colors.line, backgroundColor: on ? '#EEF2F7' : pressed ? '#F1EFEA' : colors.card })}
          >
            <Text style={{ fontSize: 28, lineHeight: 34 }}>{r.emoji}</Text>
            <Text style={{ fontSize: 15, fontWeight: '800', color: on ? PEN : colors.ink }}>{r.name}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** 초대 코드로 이 기기를 연결하는 칸 (처음 시작 화면·설정에서 함께 써요) */
export function JoinForm({ onJoined }: { onJoined?: (role: DeviceRole) => void }) {
  const { joinFamily } = useKids();
  const [code, setCode] = useState('');
  const [role, setRole] = useState<DeviceRole | undefined>();
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const clean = code.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const ready = role === 'kid' || (role === 'parent' && !!name.trim());
  return (
    <View style={{ gap: 12 }}>
      <Text style={type.label}>1. 초대 코드</Text>
      <TextInput
        value={code}
        onChangeText={(t) => (setCode(t), setErr(null))}
        placeholder="ABCD-EFGH"
        placeholderTextColor={colors.placeholder}
        autoCapitalize="characters"
        autoCorrect={false}
        accessibilityLabel="초대 코드"
        style={[inputStyle, { fontSize: 22, letterSpacing: 3, fontWeight: '700', textAlign: 'center' }]}
      />
      <Text style={type.label}>2. 누구의 기기인가요?</Text>
      <RolePicker value={role} onPick={setRole} />
      {role === 'kid' ? <Muted style={{ fontSize: 13 }}>아이 기기는 열면 바로 아이 화면이 나와요.</Muted> : null}
      {role === 'parent' ? (
        <View style={{ gap: 8 }}>
          <Text style={type.caption}>아이에게 뭐라고 불리나요? 마음 메시지에 이 이름이 붙어요.</Text>
          <WhoAmI name={name} setName={setName} />
        </View>
      ) : null}
      {err ? <Text style={{ color: colors.warn, fontWeight: '600' }}>{err}</Text> : null}
      <Button
        label={busy ? '연결하는 중…' : clean.length !== 8 ? '코드 8자리를 넣어 주세요' : !role ? '누구의 기기인지 골라 주세요' : !ready ? '이름을 골라 주세요' : '연결하기'}
        disabled={busy || clean.length !== 8 || !ready}
        onPress={async () => {
          if (!role || !ready) return;
          setBusy(true);
          const r = roleOf(role)!;
          const who = role === 'kid' ? { name: r.name, emoji: r.emoji } : { name: name.trim(), emoji: emojiOf(name.trim()) };
          const e = await joinFamily(clean, { ...who, role });
          setBusy(false);
          if (e) setErr(e);
          else onJoined?.(role);
        }}
      />
      <Muted style={{ fontSize: 13 }}>연결하면 이 기기의 일정이 초대한 휴대폰의 일정으로 바뀌어요.</Muted>
    </View>
  );
}

function ago(at?: number) {
  if (!at) return '';
  const s = Math.round((Date.now() - at) / 1000);
  return s < 60 ? '방금' : `${Math.floor(s / 60)}분 전`;
}

/** 설정의 '기기 함께 쓰기': 보호자·아이 기기 3대까지 */
export function FamilyShareCard() {
  const { link, sync, familyReady, isSample, createFamily, leaveFamily, removeDevice, syncNow, child, deviceRole } = useKids();
  const [mode, setMode] = useState<'idle' | 'create' | 'join'>('idle');
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<string | null>(null);
  const [shared, setShared] = useState<string | null>(null);

  if (!familyReady) {
    return (
      <Card style={{ gap: 6 }}>
        <Text style={type.label}>기기 함께 쓰기 · 준비 중</Text>
        <Muted>보호자·아이 기기에서 같은 일정을 함께 보는 기능이에요. 서버를 연결하면 켜져요.</Muted>
      </Card>
    );
  }

  if (link) {
    const me = link.members.find((m) => m.id === link.memberId);
    const myRole = deviceRole ?? me?.role;
    const full = link.members.length >= MAX_DEVICES;
    const invite = `[우리아이 하루] ${child.name}네 일정을 이 기기에서도 함께 봐요.\n앱을 열고 '초대 코드가 있어요'를 눌러 아래 코드를 넣어 주세요.\n\n초대 코드: ${prettyCode(link.code)}`;
    return (
      <Card style={{ gap: 14 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={type.label}>
            연결된 기기 {link.members.length} / {MAX_DEVICES}대
          </Text>
          <Text style={[type.caption, { color: sync.state === 'error' ? colors.warn : colors.muted }]} onPress={syncNow}>
            {sync.state === 'syncing' ? '맞추는 중…' : sync.state === 'error' ? '연결 안 됨 · 다시' : `${ago(sync.at)} 맞춤`}
          </Text>
        </View>
        <View>
          {link.members.map((m) => {
            const r = roleOf(m.role);
            const mine = m.id === link.memberId;
            const asking = confirm === m.id;
            return (
              <View key={m.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52, borderBottomWidth: 1, borderBottomColor: colors.line }}>
                <Text style={{ fontSize: 24, lineHeight: 30 }}>{m.emoji ?? r?.emoji ?? '🙂'}</Text>
                <Text style={{ flex: 1, fontSize: 16, fontWeight: '700', color: colors.ink }}>
                  {m.name} 기기{mine ? <Text style={{ fontSize: 14, fontWeight: '700', color: PEN }}>  · 이 기기</Text> : null}
                </Text>
                {!mine && myRole !== 'kid' ? (
                  <Pressable
                    onPress={async () => {
                      if (!asking) return setConfirm(m.id);
                      setConfirm(null);
                      setErr(await removeDevice(m.id));
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={`${m.name} 기기 빼기`}
                    hitSlop={6}
                    style={({ pressed }) => ({ paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, borderWidth: 1.5, borderColor: asking ? colors.warn : colors.line, opacity: pressed ? 0.6 : 1 })}
                  >
                    <Text style={{ fontSize: 13, fontWeight: '800', color: asking ? colors.warn : colors.muted }}>{asking ? '정말 빼기' : '빼기'}</Text>
                  </Pressable>
                ) : null}
              </View>
            );
          })}
        </View>
        {full ? (
          <Muted>3대가 모두 연결됐어요. 다른 기기를 연결하려면 하나를 빼 주세요.</Muted>
        ) : myRole === 'kid' ? null : (
          <View style={{ gap: 10 }}>
            <Text style={type.label}>기기 하나 더 연결하기</Text>
            <Muted style={{ fontSize: 14 }}>다른 기기에서 앱을 열고 ‘초대 코드가 있어요’를 누른 뒤 이 코드를 넣어 주세요.</Muted>
            <Text selectable style={{ fontSize: 34, fontWeight: '800', letterSpacing: 4, color: colors.ink, textAlign: 'center', fontVariant: ['tabular-nums'] }}>
              {prettyCode(link.code)}
            </Text>
            <Button
              label="카톡으로 코드 보내기"
              icon="share-outline"
              variant="outline"
              onPress={async () => setShared((await shareText(invite)) === 'copied' ? '코드를 복사했어요. 카톡에 붙여 넣어 주세요.' : null)}
            />
            {shared ? <Muted>{shared}</Muted> : null}
            <Muted style={{ fontSize: 13 }}>코드는 한 번 쓰면 새 코드로 바뀌어요.</Muted>
          </View>
        )}
        {sync.state === 'error' && sync.message ? <Muted style={{ color: colors.warn }}>{sync.message}</Muted> : null}
        {err ? <Text style={{ color: colors.warn }}>{err}</Text> : null}
        <Pressable
          onPress={async () => (confirm === 'leave' ? (await leaveFamily(), setConfirm(null)) : setConfirm('leave'))}
          accessibilityRole="button"
          hitSlop={6}
          style={{ alignSelf: 'flex-start' }}
        >
          <Text style={{ fontSize: 14, fontWeight: '700', color: confirm === 'leave' ? colors.warn : colors.muted, textDecorationLine: 'underline' }}>
            {confirm === 'leave' ? '한 번 더 누르면 이 기기 연결을 끊어요' : '이 기기 연결 끊기'}
          </Text>
        </Pressable>
        <Muted style={{ fontSize: 13 }}>연결을 끊어도 이 기기의 일정은 그대로 남아요.</Muted>
      </Card>
    );
  }

  return (
    <Card style={{ gap: 12 }}>
      <Text style={type.label}>가족 기기 함께 쓰기</Text>
      <Muted>기기 3대까지 같은 일정·체크·마음 메시지를 함께 봐요. 아이가 패드에서 체크하면 내 휴대폰에도 바로 보여요.</Muted>
      {mode === 'idle' ? (
        <Row>
          <Button label="기기 추가하기" icon="add" onPress={() => setMode('create')} style={{ flex: 1 }} />
          <Button label="초대 코드가 있어요" variant="outline" onPress={() => setMode('join')} style={{ flex: 1 }} />
        </Row>
      ) : mode === 'join' ? (
        <JoinForm onJoined={(r) => (setMode('idle'), r === 'kid' ? router.replace('/kid' as never) : undefined)} />
      ) : isSample ? (
        <Muted>지금은 샘플 일정이에요. 먼저 오늘 화면에서 ‘우리 아이로 시작하기’를 눌러 주세요.</Muted>
      ) : (
        <View style={{ gap: 12 }}>
          <Text style={type.label}>아이에게 뭐라고 불리나요?</Text>
          <Muted style={{ fontSize: 13 }}>마음 메시지와 기기 목록에 이 이름이 붙어요.</Muted>
          <WhoAmI name={name} setName={setName} />
          {err ? <Text style={{ color: colors.warn, fontWeight: '600' }}>{err}</Text> : null}
          <Button
            label={busy ? '만드는 중…' : name.trim() ? '초대 코드 만들기' : '이름을 골라 주세요'}
            disabled={busy || !name.trim()}
            onPress={async () => {
              if (!name.trim()) return;
              setBusy(true);
              setErr(await createFamily({ name: name.trim(), emoji: emojiOf(name.trim()), role: 'parent' }));
              setBusy(false);
            }}
          />
          <Muted style={{ fontSize: 13 }}>일정은 기기끼리 맞추려고 서버에 저장돼요. 연결을 끊거나 계정을 지우면 함께 지워져요.</Muted>
        </View>
      )}
      {mode !== 'idle' ? <Button label="취소" variant="outline" onPress={() => (setMode('idle'), setErr(null))} /> : null}
    </Card>
  );
}
