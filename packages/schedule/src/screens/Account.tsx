import { useState } from 'react';
import { TextInput, View } from 'react-native';
import { useKids } from '../store';
import { Button, Card, colors, inputStyle, Muted, Row, type, Text } from '../ui';
import { emojiOf, WhoAmI } from './FamilyShare';

const SUPPORT_MAIL = 'woorizipofficial@gmail.com';

/** 비밀번호를 잊었을 때: ① 이메일로 인증번호 받기 → ② 인증번호 + 새 비밀번호 → 바로 로그인 */
function ForgotForm({ startEmail, onDone, onCancel }: { startEmail: string; onDone?: () => void; onCancel: () => void }) {
  const { sendResetCode, resetWithCode, lastEmail } = useKids();
  const [email, setEmail] = useState(startEmail);
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [help, setHelp] = useState(false);
  const send = async () => {
    setBusy(true);
    setErr(null);
    const e = await sendResetCode(email);
    setBusy(false);
    if (e) return setErr(e);
    setStep('code');
    setNote(`${email.trim()} 로 인증번호를 보냈어요. 메일이 안 보이면 스팸함도 확인해 주세요. (가입된 이메일일 때만 메일이 가요)`);
  };
  if (step === 'code') {
    return (
      <View style={{ gap: 10 }}>
        <Text style={type.label}>메일로 받은 인증번호를 넣어 주세요</Text>
        {note ? <Muted>{note}</Muted> : null}
        <TextInput value={code} onChangeText={(v) => (setCode(v.replace(/\D/g, '').slice(0, 6)), setErr(null))} placeholder="인증번호 6자리" placeholderTextColor={colors.placeholder} keyboardType="number-pad" textContentType="oneTimeCode" autoComplete="one-time-code" maxLength={6} accessibilityLabel="인증번호 6자리" style={[inputStyle, { fontSize: 22, letterSpacing: 6, textAlign: 'center' }]} />
        <TextInput value={password} onChangeText={(v) => (setPassword(v), setErr(null))} placeholder="새 비밀번호 (8자 이상)" placeholderTextColor={colors.placeholder} secureTextEntry autoCapitalize="none" textContentType="newPassword" autoComplete="new-password" accessibilityLabel="새 비밀번호" style={inputStyle} />
        {err ? <Text style={{ color: colors.warn, fontWeight: '600' }}>{err}</Text> : null}
        <Button
          label={busy ? '바꾸는 중…' : '새 비밀번호로 로그인'}
          disabled={busy || code.length !== 6 || password.length < 8}
          onPress={async () => {
            setBusy(true);
            const e = await resetWithCode(email, code, password);
            setBusy(false);
            if (e) setErr(e);
            else onDone?.();
          }}
        />
        <Row>
          <Button label="인증번호 다시 받기" variant="outline" disabled={busy} onPress={send} style={{ flex: 1 }} />
          <Button label="이메일 바꾸기" variant="outline" onPress={() => (setStep('email'), setCode(''), setErr(null))} style={{ flex: 1 }} />
        </Row>
      </View>
    );
  }
  return (
    <View style={{ gap: 10 }}>
      <Text style={type.label}>비밀번호 찾기</Text>
      <Muted>가입한 이메일을 넣으면 6자리 인증번호를 메일로 보내 드려요.</Muted>
      <TextInput value={email} onChangeText={(v) => (setEmail(v), setErr(null))} placeholder="가입한 이메일" placeholderTextColor={colors.placeholder} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" textContentType="username" autoComplete="email" accessibilityLabel="가입한 이메일" style={inputStyle} />
      {err ? <Text style={{ color: colors.warn, fontWeight: '600' }}>{err}</Text> : null}
      <Button label={busy ? '보내는 중…' : '인증번호 받기'} disabled={busy || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())} onPress={send} />
      <Button label="가입한 이메일이 기억나지 않아요" variant="outline" onPress={() => setHelp(!help)} />
      {help ? (
        <View style={{ gap: 8, padding: 14, borderRadius: 14, backgroundColor: colors.surface }}>
          {lastEmail ? (
            <>
              <Text style={type.caption}>이 휴대폰에서 마지막으로 쓴 계정</Text>
              <Button label={lastEmail} variant="outline" icon="mail-outline" onPress={() => (setEmail(lastEmail), setHelp(false), setErr(null))} />
            </>
          ) : null}
          <Muted>· 자주 쓰는 이메일을 하나씩 넣고 '인증번호 받기'를 눌러 보세요. 가입된 이메일이면 그 메일로 번호가 가요.</Muted>
          <Muted>· 그래도 모르겠으면 {SUPPORT_MAIL} 로 아이 이름과 가입했던 때를 알려 주세요. 확인해서 도와드릴게요.</Muted>
        </View>
      ) : null}
      <Button label="로그인으로 돌아가기" variant="outline" onPress={onCancel} />
    </View>
  );
}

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
  const { logIn, lastEmail } = useKids();
  const [email, setEmail] = useState(lastEmail ?? '');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [forgot, setForgot] = useState(false);
  if (forgot) return <ForgotForm startEmail={email} onDone={onDone} onCancel={() => setForgot(false)} />;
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
      <Button label="비밀번호를 잊었어요 · 이메일을 모르겠어요" variant="outline" onPress={() => setForgot(true)} />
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
            <Text style={type.caption}>계정을 지우려면 비밀번호를 넣어 주세요. 서버에 백업된 일정도 함께 지워지고, 이 휴대폰의 일정은 그대로 남아요.</Text>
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
          <Muted style={{ fontSize: 13 }}>비밀번호는 암호화해서 저장해요. 비밀번호를 잊으면 이 이메일로 인증번호를 받아 다시 정할 수 있어요. 꼭 자주 보는 이메일로 만들어 주세요.</Muted>
        </View>
      )}
      {mode !== 'idle' ? <Button label="취소" variant="outline" onPress={reset} /> : null}
    </Card>
  );
}
