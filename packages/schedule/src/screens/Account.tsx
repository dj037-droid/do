import { useState } from 'react';
import { TextInput, View } from 'react-native';
import { useKids } from '../store';
import { Button, Card, colors, inputStyle, Muted, Row, type, Text } from '../ui';
import { emojiOf, WhoAmI } from './FamilyShare';

function Fields({ email, setEmail, password, setPassword, newPw }: { email: string; setEmail: (v: string) => void; password: string; setPassword: (v: string) => void; newPw?: boolean }) {
  return (
    <>
      <TextInput
        value={email}
        onChangeText={setEmail}
        placeholder="이메일"
        placeholderTextColor={colors.placeholder}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="email-address"
        textContentType="username"
        autoComplete="email"
        accessibilityLabel="이메일"
        style={inputStyle}
      />
      <TextInput
        value={password}
        onChangeText={setPassword}
        placeholder={newPw ? '비밀번호 (8자 이상)' : '비밀번호'}
        placeholderTextColor={colors.placeholder}
        secureTextEntry
        autoCapitalize="none"
        textContentType={newPw ? 'newPassword' : 'password'}
        autoComplete={newPw ? 'new-password' : 'current-password'}
        accessibilityLabel="비밀번호"
        style={inputStyle}
      />
    </>
  );
}

/** 새 휴대폰에서 계정으로 로그인 (처음 시작 화면·관리 화면) */
export function LoginForm({ onDone }: { onDone?: () => void }) {
  const { logIn } = useKids();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  return (
    <View style={{ gap: 10 }}>
      <Fields email={email} setEmail={(v) => (setEmail(v), setErr(null))} password={password} setPassword={(v) => (setPassword(v), setErr(null))} />
      {err ? <Text style={{ color: colors.warn, fontWeight: '600' }}>{err}</Text> : null}
      <Button
        label={busy ? '로그인하는 중…' : '로그인'}
        disabled={busy || !email.trim() || !password}
        onPress={async () => {
          setBusy(true);
          const e = await logIn(email, password);
          setBusy(false);
          if (e) setErr(e);
          else onDone?.();
        }}
      />
      <Muted style={{ fontSize: 13 }}>로그인하면 예전 휴대폰은 자동으로 연결이 끊겨요. 이 휴대폰의 일정은 계정에 저장된 일정으로 바뀌어요.</Muted>
    </View>
  );
}

/** 관리 화면의 '계정 · 백업' */
export function AccountCard() {
  const { account, link, familyReady, isSample, signUp, logOut, removeAccount } = useKids();
  const [mode, setMode] = useState<'idle' | 'signup' | 'login' | 'delete'>('idle');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [confirmOut, setConfirmOut] = useState(false);
  const reset = () => (setMode('idle'), setPassword(''), setErr(null));

  if (!familyReady) {
    return (
      <Card style={{ gap: 6 }}>
        <Text style={type.label}>계정 · 백업 · 준비 중</Text>
        <Muted>휴대폰을 잃어버려도 새 휴대폰에서 로그인하면 일정이 그대로 돌아오는 기능이에요. 서버를 연결하면 켜져요.</Muted>
      </Card>
    );
  }

  if (account) {
    return (
      <Card style={{ gap: 12 }}>
        <View style={{ gap: 2 }}>
          <Text style={type.caption}>로그인한 계정</Text>
          <Text style={type.label}>{account.email}</Text>
        </View>
        <Muted>일정은 자동으로 서버에 저장돼요. 휴대폰을 바꾸거나 잃어버리면 새 휴대폰에서 이 이메일로 로그인하세요.</Muted>
        {mode === 'delete' ? (
          <View style={{ gap: 10 }}>
            <Text style={type.caption}>계정을 지우려면 비밀번호를 넣어 주세요. 가족 일정은 지워지지 않아요.</Text>
            <TextInput value={password} onChangeText={setPassword} placeholder="비밀번호" placeholderTextColor={colors.placeholder} secureTextEntry accessibilityLabel="비밀번호" style={inputStyle} />
            {err ? <Text style={{ color: colors.warn, fontWeight: '600' }}>{err}</Text> : null}
            <Row>
              <Button
                label={busy ? '지우는 중…' : '계정 지우기'}
                disabled={busy || !password}
                onPress={async () => {
                  setBusy(true);
                  const e = await removeAccount(password);
                  setBusy(false);
                  if (e) setErr(e);
                  else reset();
                }}
                style={{ flex: 1 }}
              />
              <Button label="취소" variant="outline" onPress={reset} style={{ flex: 1 }} />
            </Row>
          </View>
        ) : (
          <Row>
            <Button
              label={confirmOut ? '한 번 더 누르면 로그아웃' : '로그아웃'}
              variant="outline"
              onPress={() => (confirmOut ? (logOut(), setConfirmOut(false)) : setConfirmOut(true))}
              style={{ flex: 1 }}
            />
            <Button label="계정 지우기" variant="outline" onPress={() => setMode('delete')} style={{ flex: 1 }} />
          </Row>
        )}
      </Card>
    );
  }

  return (
    <Card style={{ gap: 12 }}>
      <Text style={type.label}>휴대폰을 잃어버려도 안전하게</Text>
      <Muted>이메일로 계정을 만들어 두면, 새 휴대폰에서 로그인만 하면 아이 일정이 그대로 돌아와요.</Muted>
      {mode === 'idle' ? (
        <Row>
          <Button label="계정 만들기" icon="person-circle-outline" onPress={() => setMode('signup')} style={{ flex: 1 }} />
          <Button label="로그인" variant="outline" onPress={() => setMode('login')} style={{ flex: 1 }} />
        </Row>
      ) : mode === 'login' ? (
        <LoginForm onDone={reset} />
      ) : isSample ? (
        <Muted>지금은 샘플 일정이에요. 먼저 오늘 화면에서 ‘우리 아이로 시작하기’를 눌러 주세요.</Muted>
      ) : (
        <View style={{ gap: 10 }}>
          <Fields email={email} setEmail={(v) => (setEmail(v), setErr(null))} password={password} setPassword={(v) => (setPassword(v), setErr(null))} newPw />
          {!link ? (
            <>
              <Text style={type.caption}>나는 누구인가요?</Text>
              <WhoAmI name={name} setName={setName} />
            </>
          ) : null}
          {err ? <Text style={{ color: colors.warn, fontWeight: '600' }}>{err}</Text> : null}
          <Button
            label={busy ? '만드는 중…' : '계정 만들기'}
            disabled={busy || !email.trim() || password.length < 8 || (!link && !name.trim())}
            onPress={async () => {
              setBusy(true);
              const e = await signUp(email, password, { name: name.trim(), emoji: emojiOf(name.trim()) });
              setBusy(false);
              if (e) setErr(e);
              else reset();
            }}
          />
          <Muted style={{ fontSize: 13 }}>비밀번호는 암호화해서 저장해요. 지금은 비밀번호 찾기가 없으니 꼭 기억해 주세요.</Muted>
        </View>
      )}
      {mode !== 'idle' ? <Button label="취소" variant="outline" onPress={reset} /> : null}
    </Card>
  );
}
