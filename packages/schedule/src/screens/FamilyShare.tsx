import React, { useState } from 'react';
import { TextInput, View } from 'react-native';
import { shareText } from '../share';
import { useKids } from '../store';
import { prettyCode } from '../sync';
import { Button, Card, Chip, colors, inputStyle, Muted, Row, type, Text } from '../ui';

export const MEMBER_PRESETS: { name: string; emoji: string }[] = [
  { name: '엄마', emoji: '👩' },
  { name: '아빠', emoji: '👨' },
  { name: '할머니', emoji: '👵' },
  { name: '할아버지', emoji: '👴' },
  { name: '돌봄 선생님', emoji: '🧑‍🏫' },
];

/** 내 이름 고르기 (엄마·아빠·할머니… 또는 직접) */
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
export const emojiOf = (name: string) => MEMBER_PRESETS.find((m) => m.name === name)?.emoji ?? '🙂';

/** 초대 코드로 참여하는 칸 (처음 시작 화면·관리 화면에서 함께 써요) */
export function JoinForm({ onJoined }: { onJoined?: () => void }) {
  const { joinFamily } = useKids();
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const clean = code.toUpperCase().replace(/[^A-Z0-9]/g, '');
  return (
    <View style={{ gap: 10 }}>
      <TextInput
        value={code}
        onChangeText={(t) => (setCode(t), setErr(null))}
        placeholder="초대 코드 8자리 (예: ABCD-EFGH)"
        placeholderTextColor={colors.placeholder}
        autoCapitalize="characters"
        autoCorrect={false}
        accessibilityLabel="초대 코드"
        style={[inputStyle, { fontSize: 20, letterSpacing: 2, fontWeight: '700' }]}
      />
      <Text style={type.caption}>나는 누구인가요?</Text>
      <WhoAmI name={name} setName={setName} />
      {err ? <Text style={{ color: colors.warn, fontWeight: '600' }}>{err}</Text> : null}
      <Button
        label={busy ? '연결하는 중…' : '가족과 연결하기'}
        disabled={busy || clean.length !== 8 || !name.trim()}
        onPress={async () => {
          setBusy(true);
          const e = await joinFamily(clean, { name: name.trim(), emoji: emojiOf(name.trim()) });
          setBusy(false);
          if (e) setErr(e);
          else onJoined?.();
        }}
      />
      <Muted style={{ fontSize: 13 }}>연결하면 이 휴대폰의 일정이 가족 일정으로 바뀌어요.</Muted>
    </View>
  );
}

function ago(at?: number) {
  if (!at) return '';
  const s = Math.round((Date.now() - at) / 1000);
  return s < 60 ? '방금' : `${Math.floor(s / 60)}분 전`;
}

/** 관리 화면의 '가족과 함께 보기' */
export function FamilyShareCard() {
  const { link, sync, familyReady, isSample, createFamily, leaveFamily, resetInviteCode, syncNow, child } = useKids();
  const [mode, setMode] = useState<'idle' | 'create' | 'join'>('idle');
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [shared, setShared] = useState<string | null>(null);

  if (!familyReady) {
    return (
      <Card style={{ gap: 6 }}>
        <Text style={type.label}>가족과 함께 보기 · 준비 중</Text>
        <Muted>엄마·아빠·할머니가 초대 코드로 같은 일정을 함께 보는 기능이에요. 가족 공유 서버를 연결하면 켜져요. 지금은 아래 ‘이번 주 맡은 일 보내기’로 카톡 공유를 할 수 있어요.</Muted>
      </Card>
    );
  }

  if (link) {
    const invite = `[우리아이 하루] ${child.name}네 가족 일정에 초대해요.\n앱을 열고 ‘초대 코드가 있어요’를 눌러 아래 코드를 넣어 주세요.\n\n초대 코드: ${prettyCode(link.code)}`;
    return (
      <Card style={{ gap: 12 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={type.label}>가족 초대 코드</Text>
          <Text style={[type.caption, { color: sync.state === 'error' ? colors.warn : colors.muted }]} onPress={syncNow}>
            {sync.state === 'syncing' ? '맞추는 중…' : sync.state === 'error' ? '연결 안 됨 · 다시' : `${ago(sync.at)} 맞춤`}
          </Text>
        </View>
        <Text selectable style={{ fontSize: 34, fontWeight: '800', letterSpacing: 4, color: colors.text, fontVariant: ['tabular-nums'] }}>
          {prettyCode(link.code)}
        </Text>
        <Button
          label="카톡으로 초대 보내기"
          icon="share-outline"
          onPress={async () => setShared((await shareText(invite)) === 'copied' ? '초대 문구를 복사했어요. 카톡에 붙여 넣어 주세요.' : null)}
        />
        {shared ? <Muted>{shared}</Muted> : null}
        <View style={{ gap: 6 }}>
          <Text style={type.caption}>함께하는 사람 {link.members.length}명</Text>
          <Row>
            {link.members.map((m) => (
              <Chip key={m.id} label={`${m.emoji ?? '🙂'} ${m.name}${m.id === link.memberId ? ' (나)' : ''}`} />
            ))}
          </Row>
        </View>
        {sync.state === 'error' && sync.message ? <Muted style={{ color: colors.warn }}>{sync.message}</Muted> : null}
        <Row>
          <Button label="코드 새로 만들기" variant="outline" onPress={async () => setErr(await resetInviteCode())} style={{ flex: 1 }} />
          <Button
            label={confirmLeave ? '한 번 더 누르면 나가요' : '가족에서 나가기'}
            variant="outline"
            onPress={async () => (confirmLeave ? (await leaveFamily(), setConfirmLeave(false)) : setConfirmLeave(true))}
            style={{ flex: 1 }}
          />
        </Row>
        <Muted style={{ fontSize: 13 }}>코드를 새로 만들면 예전 코드로는 더 들어올 수 없어요. 나가도 이 휴대폰의 일정은 남아요.</Muted>
        {err ? <Text style={{ color: colors.warn }}>{err}</Text> : null}
      </Card>
    );
  }

  return (
    <Card style={{ gap: 12 }}>
      <Text style={type.label}>가족과 함께 보기</Text>
      <Muted>엄마·아빠·할머니·돌봄 선생님이 같은 일정과 마중 담당을 함께 보고, 누가 고쳐도 모두에게 바로 반영돼요. 등하원 알림도 모두의 휴대폰에서 울려요.</Muted>
      {mode === 'idle' ? (
        <Row>
          <Button label="가족 초대하기" icon="person-add-outline" onPress={() => setMode('create')} style={{ flex: 1 }} />
          <Button label="초대 코드가 있어요" variant="outline" onPress={() => setMode('join')} style={{ flex: 1 }} />
        </Row>
      ) : mode === 'join' ? (
        <JoinForm onJoined={() => setMode('idle')} />
      ) : isSample ? (
        <Muted>지금은 샘플 일정이에요. 먼저 오늘 화면에서 ‘우리 아이로 시작하기’를 눌러 주세요.</Muted>
      ) : (
        <View style={{ gap: 10 }}>
          <Text style={type.caption}>나는 누구인가요?</Text>
          <WhoAmI name={name} setName={setName} />
          {err ? <Text style={{ color: colors.warn, fontWeight: '600' }}>{err}</Text> : null}
          <Button
            label={busy ? '만드는 중…' : '초대 코드 만들기'}
            disabled={busy || !name.trim()}
            onPress={async () => {
              setBusy(true);
              setErr(await createFamily({ name: name.trim(), emoji: emojiOf(name.trim()) }));
              setBusy(false);
            }}
          />
        </View>
      )}
      {mode !== 'idle' ? <Button label="취소" variant="outline" onPress={() => setMode('idle')} /> : null}
    </Card>
  );
}
