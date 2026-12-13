import { useState } from 'react';
import { TextInput, View } from 'react-native';
import { useKids } from '../store';
import { Button, Card, colors, inputStyle, Muted, Row, type, Text } from '../ui';
import { emojiOf, WhoAmI } from './FamilyShare';
import { shareText } from '../share';

/** 복구 코드를 한 번 보여 줘요. 비밀번호를 잊었을 때 이 코드로 되찾아요 */
function RecoveryCodeBox({ code, onDone }: { code: string; onDone: () => void }) {
  const [msg, setMsg] = useState('');
  return (
    <View style={{ gap: 10, padding: 14, borderRadius: 16, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line }}>
      <Text style={type.label}>복구 코드를 꼭 저장해 주세요</Text>
      <Text selectable style={{ fontSize: 26, fontWeight: '800', letterSpacing: 2, color: colors.ink, textAlign: 'center', paddingVertical: 6 }} accessibilityLabel={`복구 코드 ${code.split('').join(' ')}`}>
        {code}
      </Text>
      <Text style={type.body}>비밀번호를 잊었을 때 이 코드로 새 비밀번호를 정할 수 있어요. 화면을 캡처하거나 종이에 적어 두세요. 이 화면을 닫으면 다시 볼 수 없어요.</Text>
      <Row>
        <Button
          label="나에게 보내기"
          variant="outline"
          icon="chatbubble"
          onPress={async () => {
            const r = await shareText(`[우리아이 하루] 계정 복구 코드: ${code}\n비밀번호를 잊었을 때 필요해요. 다른 사람에게 보여 주지 마세요.`);
            setMsg(r === 'copied' ? '복사했어요. 카톡 \'나와의 채팅\'에 붙여 넣어 두세요.' : '');
          }}
          style={{ flex: 1 }}
        />
        <Button label="저장했어요" onPress={onDone} style={{ flex: 1 }} />
      </Row>
      {msg ? <Muted>{msg}</Muted> : null}
    </View>
  );
}

/** 비밀번호를 잊었을 때: 이메일 + 복구 코드 + 새 비밀번호 */
function RecoverForm({ onDone, onCancel }: { onDone?: () => void; onCancel: () => void }) {
  const { recover } = useKids();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [newCode, setNewCode] = useState<string | null>(null);
  if (newCode) return <RecoveryCodeBox code={newCode} onDone={() => onDone?.()} />;
  return (
    <View style={{ gap: 10 }}>
      <Text style={type.label}>비밀번호 다시 정하기</Text>
      <Muted>계정을 만들 때 받은 복구 코드(12자리)가 필요해요.</Muted>
      <TextInput value={email} onChangeText={(v) => (setEmail(v), setErr(null))} placeholder="이메일" placeholderTextColor={colors.placeholder} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" accessibilityLabel="이메일" style={inputStyle} />
      <TextInput value={code} onChangeText={(v) => (setCode(v.toUpperCase()), setErr(null))} placeholder="복구 코드 (예: ABCD-EFGH-JKLM)" placeholderTextColor={colors.placeholder} autoCapitalize="characters" autoCorrect={false} accessibilityLabel="복구 코드" style={inputStyle} />
      <TextInput value={password} onChangeText={(v) => (setPassword(v), setErr(null))} placeholder="새 비밀번호 (8자 이상)" placeholderTextColor={colors.placeholder} secureTextEntry autoCapitalize="none" textContentType="newPassword" autoComplete="new-password" accessibilityLabel="새 비밀번호" style={inputStyle} />
      {err ? <Text style={{ color: colors.warn, fontWeight: '600' }}>{err}</Text> : null}
      <Button
        label={busy ? '바꾸는 중…' : '새 비밀번호로 로그인'}
        disabled={busy || !email.trim() || code.replace(/[^A-Z0-9]/g, '').length !== 12 || password.length < 8}
        onPress={async () => {
          setBusy(true);
          const r = await recover(email, code, password);
          setBusy(false);
          if (r.error) setErr(r.error);
          else if (r.code) setNewCode(r.code);
          else onDone?.();
        }}
      />
      <Muted style={{ fontSize: 13 }}>복구 코드는 한 번 쓰면 새 코드로 바뀌어요. 새 코드를 다시 저장해 주세요.</Muted>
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
  const { logIn } = useKids();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [forgot, setForgot] = useState(false);
  if (forgot) return <RecoverForm onDone={onDone} onCancel={() => setForgot(false)} />;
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
      <Button label="비밀번호를 잊었어요" variant="outline" onPress={() => setForgot(true)} />
      <Muted style={{ fontSize: 13 }}>로그인하면 예전 휴대폰은 자동으로 연결이 끊겨요. 이 휴대폰의 일정은 계정에 저장된 일정으로 바뀌어요.</Muted>
    </View>
  );
}

/** 관리 화면의 '계정 · 백업' */
export function AccountCard() {
  const { account, link, familyReady, isSample, signUp, logOut, removeAccount, makeRecoveryCode } = useKids();
  const [mode, setMode] = useState<'idle' | 'signup' | 'login' | 'delete' | 'code'>('idle');
  const [shownCode, setShownCode] = useState<string | null>(null);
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
        {shownCode ? (
          <RecoveryCodeBox code={shownCode} onDone={() => setShownCode(null)} />
        ) : mode === 'code' ? (
          <View style={{ gap: 10 }}>
            <Text style={type.caption}>복구 코드를 새로 만들려면 비밀번호를 넣어 주세요. 예전 코드는 더 못 써요.</Text>
            <TextInput value={password} onChangeText={setPassword} placeholder="비밀번호" placeholderTextColor={colors.placeholder} secureTextEntry accessibilityLabel="비밀번호" style={inputStyle} />
            {err ? <Text style={{ color: colors.warn, fontWeight: '600' }}>{err}</Text> : null}
            <Row>
              <Button
                label={busy ? '만드는 중…' : '새 복구 코드 만들기'}
                disabled={busy || !password}
                onPress={async () => {
                  setBusy(true);
                  const r = await makeRecoveryCode(password);
                  setBusy(false);
                  if (r.error) setErr(r.error);
                  else {
                    reset();
                    setShownCode(r.code ?? null);
                  }
                }}
                style={{ flex: 1 }}
              />
              <Button label="취소" variant="outline" onPress={reset} style={{ flex: 1 }} />
            </Row>
          </View>
        ) : mode === 'delete' ? (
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
        {!shownCode && mode === 'idle' ? <Button label="복구 코드 새로 만들기" variant="outline" icon="key-outline" onPress={() => setMode('code')} /> : null}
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
              const r = await signUp(email, password, { name: name.trim(), emoji: emojiOf(name.trim()) });
              setBusy(false);
              if (r.error) setErr(r.error);
              else {
                reset();
                setShownCode(r.code ?? null);
              }
            }}
          />
          <Muted style={{ fontSize: 13 }}>비밀번호는 암호화해서 저장해요. 가입하면 비밀번호를 잊었을 때 쓰는 복구 코드를 보여 드려요.</Muted>
        </View>
      )}
      {mode !== 'idle' ? <Button label="취소" variant="outline" onPress={reset} /> : null}
    </Card>
  );
}
