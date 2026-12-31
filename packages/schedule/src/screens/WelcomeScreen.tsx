import { AGES, ageLabel } from '../time';
import { FEATURES } from '../features';
import { JoinForm } from './FamilyShare';
import { LoginForm } from './Account';
import { familyReady } from '../sync';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Platform, Pressable, TextInput, View } from 'react-native';
import { Avatar, Button, Card, Chip, colors, Icon, IconButton, inputStyle, Muted, Row, Screen, type, Text, type IconName } from '../ui';
import { useKids } from '../store';
import { notificationPermission } from '../notify';

const AVATARS = ['🐰', '🐯', '🦊', '🐼', '🦄', '🐶', '🐱', '🦖'];

const POINTS: { icon: IconName; head: string; body: string }[] = [
  { icon: 'print-outline', head: '종이 체크리스트와 마음 메시지', body: '오늘 할 공부를 A4 한 장으로 뽑으면 아이가 연필로 체크해요' },
  { icon: 'school-outline', head: '나이 맞춤 학원 추천·관리', body: '만 1~15세 나이에 맞춰 학원 균형·교육비·동네 학원을 챙겨요' },
  FEATURES.familyShare
    ? { icon: 'phone-portrait-outline', head: '가족 기기 함께 쓰기', body: '아이가 패드에서 체크하면 내 휴대폰에도 바로 보여요' }
    : { icon: 'alarm-outline', head: '학원·셔틀 알람', body: '확인할 때까지 다시 울려서 셔틀을 놓치지 않아요' },
  { icon: 'calendar-outline', head: '하루·한 달 일정을 한눈에', body: '요일마다 다른 학원 일정도 달력으로 봐요' },
];

/** 받침이 있으면 a, 없으면 b */
function josa(word: string, a: string, b: string) {
  const c = word.charCodeAt(word.length - 1) - 0xac00;
  return word + (c >= 0 && c <= 11171 && c % 28 !== 0 ? a : b);
}

/**
 * 처음 시작 화면: 앱 소개 → 우리 아이 소개 → 일정을 어떻게 시작할지 고르기.
 * 샘플로 먼저 둘러볼 수도 있고, 나중에 오늘 화면에서 다시 들어올 수 있어요.
 */
export function WelcomeScreen({ startStep = 0, addMode = false }: { startStep?: number; addMode?: boolean }) {
  const { child, startOwn, browseSample, isSample, addKid } = useKids();
  const [step, setStep] = useState(addMode ? 1 : startStep);
  const fresh = isSample || addMode;
  const [name, setName] = useState(fresh ? '' : child.name);
  const [age, setAge] = useState(fresh ? 5 : child.ageYears);
  const [avatar, setAvatar] = useState(addMode ? '🐯' : child.avatar ?? '🐰');
  const [keepSample, setKeepSample] = useState(true);
  const trimmed = name.trim();

  const finish = async () => {
    startOwn({ child: { name: trimmed, ageYears: age, avatar }, keepSample });
    if (Platform.OS !== 'web') await notificationPermission(true).catch(() => 'denied');
    router.replace('/' as never);
  };
  /** 다자녀: 아이를 한 명 더 넣고 오늘 화면으로 */
  const add = () => {
    addKid({ name: trimmed, ageYears: age, avatar });
    router.replace('/' as never);
  };
  const browse = () => {
    browseSample();
    router.replace('/' as never);
  };

  const footer =
    step === 0 ? (
      <View style={{ gap: 10 }}>
        <Button label="우리 아이로 시작하기" onPress={() => setStep(1)} />
        <Button label="샘플 먼저 둘러보기" variant="outline" onPress={browse} />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {FEATURES.familyShare ? <Button label="초대 코드가 있어요" variant="ghost" onPress={() => setStep(9)} style={{ flex: 1 }} /> : null}
          {familyReady() ? <Button label="계정으로 로그인" variant="ghost" onPress={() => setStep(8)} style={{ flex: 1 }} /> : null}
        </View>
      </View>
    ) : step === 9 || step === 8 ? null : step === 1 && addMode ? (
      <Button label={trimmed ? `${trimmed} 추가하기` : '이름을 적어 주세요'} icon="add" disabled={!trimmed} onPress={add} />
    ) : step === 1 ? (
      <Button label={trimmed ? '다음' : '이름을 적어 주세요'} disabled={!trimmed} onPress={() => setStep(2)} />
    ) : (
      <Button label={Platform.OS === 'web' ? '시작하기' : '알림 켜고 시작하기'} icon="sparkles" onPress={finish} />
    );

  return (
    <Screen footer={footer} noTabs>
      {step > 0 ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginLeft: -10 }}>
          <IconButton
            name="chevron-back"
            label="이전"
            onPress={() => (addMode ? (router.canGoBack() ? router.back() : router.replace('/' as never)) : setStep(step - 1))}
            color={colors.text}
          />
          {addMode || step >= 8 ? <View /> : <Steps at={step} />}
          <View style={{ width: 44 }} />
        </View>
      ) : null}

      {step === 0 ? (
        <>
          <View style={{ marginTop: 28 }}>
            <View style={{ width: 52, height: 52, borderRadius: 16, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="time-outline" size={26} color="#fff" />
            </View>
            <Text style={[type.display, { fontSize: 30, lineHeight: 40, marginTop: 20 }]} accessibilityRole="header">
              우리아이 하루
            </Text>
            <Text style={[type.body, { color: colors.muted, marginTop: 6, fontSize: 16, lineHeight: 24 }]}>
              종이 한 장으로 아이 하루를 챙기고{'\n'}나이에 맞는 학원까지 관리해요
            </Text>
          </View>
          <View style={{ marginTop: 28, gap: 18 }}>
            {POINTS.map((p) => (
              <View key={p.head} style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                <View style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' }}>
                  <Icon name={p.icon} size={20} color={colors.text} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={type.label}>{p.head}</Text>
                  <Muted>{p.body}</Muted>
                </View>
              </View>
            ))}
          </View>
          <Muted style={{ marginTop: 20 }}>회원가입 없이 바로 시작해요. 계정은 나중에 ‘설정 → 계정 · 백업’에서 만들 수 있어요.</Muted>
        </>
      ) : null}

      {step === 8 ? (
        <>
          <Text style={[type.display, { marginTop: 12 }]} accessibilityRole="header">
            계정으로 로그인
          </Text>
          <Muted style={{ marginTop: 6, marginBottom: 20 }}>휴대폰을 바꿨거나 잃어버렸다면, 만들어 둔 이메일 계정으로 로그인하세요. 일정이 그대로 돌아와요.</Muted>
          <LoginForm onDone={() => router.replace('/' as never)} />
        </>
      ) : null}

      {step === 9 ? (
        <>
          <Text style={[type.display, { marginTop: 12 }]} accessibilityRole="header">
            이 기기 연결하기
          </Text>
          <Muted style={{ marginTop: 6, marginBottom: 20 }}>보호자 휴대폰의 설정 → 기기 함께 쓰기에 나오는 8자리 코드를 넣어 주세요.</Muted>
          <JoinForm onJoined={(r) => router.replace((r === 'kid' ? '/kid' : '/') as never)} />
        </>
      ) : null}

      {step === 1 ? (
        <>
          <Text style={[type.display, { marginTop: 12 }]} accessibilityRole="header">
            {addMode ? '아이를 한 명 더\n소개해 주세요' : '우리 아이를\n소개해 주세요'}
          </Text>
          <View style={{ alignItems: 'center', marginVertical: 22 }}>
            <Avatar emoji={avatar} size={96} online={false} />
          </View>
          <Text style={[type.label, { marginBottom: 8 }]}>이름</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="예: 하린"
            placeholderTextColor={colors.placeholder}
            accessibilityLabel="아이 이름"
            autoFocus={Platform.OS !== 'web'}
            maxLength={12}
            returnKeyType="next"
            onSubmitEditing={() => trimmed && setStep(2)}
            style={[inputStyle, { fontSize: 18, fontWeight: '700' }]}
          />
          <Text style={[type.label, { marginTop: 20, marginBottom: 8 }]}>나이</Text>
          <Row>
            {AGES.map((y) => (
              <Chip key={y} label={ageLabel(y)} selected={age === y} onPress={() => setAge(y)} />
            ))}
          </Row>
          <Text style={[type.label, { marginTop: 20, marginBottom: 8 }]}>프로필 그림</Text>
          <Row>
            {AVATARS.map((e) => (
              <Pressable
                key={e}
                onPress={() => setAvatar(e)}
                accessibilityRole="radio"
                accessibilityState={{ selected: avatar === e }}
                accessibilityLabel={`프로필 그림 ${e}`}
                style={{ width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.card, borderWidth: 2, borderColor: avatar === e ? colors.primary : colors.line }}
              >
                <Text style={{ fontSize: 28 }}>{e}</Text>
              </Pressable>
            ))}
          </Row>
          <Muted style={{ marginTop: 14 }}>
            {addMode ? '아이마다 일정·학원 분석이 따로 있어요. 가족 공유는 함께 써요.' : '나이에 맞춰 학원을 추천하고 관리해 드려요. 아이가 더 있으면 시작한 뒤 ‘관리 → 아이 추가’에서 넣을 수 있어요.'}
          </Muted>
        </>
      ) : null}

      {step === 2 ? (
        <>
          <Text style={[type.display, { marginTop: 12 }]} accessibilityRole="header">
            {josa(trimmed, '이', '')} 일정,{'\n'}어떻게 시작할까요?
          </Text>
          <View style={{ gap: 10, marginTop: 18 }}>
            <Option
              selected={keepSample}
              onPress={() => setKeepSample(true)}
              icon="create-outline"
              head="예시 일정을 고쳐 쓸게요"
              body="어린이집·유치원, 태권도·미술·피아노 셔틀 예시가 들어 있어요. 학원 이름과 시간만 바꾸면 돼요."
            />
            <Option
              selected={!keepSample}
              onPress={() => setKeepSample(false)}
              icon="add-circle-outline"
              head="빈 일정에서 시작할게요"
              body="다니는 곳을 하나씩 넣어요. ‘수요일 4시 피아노’처럼 한 줄로 적어도 돼요."
            />
          </View>

          {Platform.OS !== 'web' ? (
            <Card style={{ marginTop: 22, flexDirection: 'row', gap: 12, alignItems: 'center' }}>
              <Icon name="notifications-outline" size={22} color={colors.primaryInk} />
              <Muted style={{ flex: 1 }}>셔틀 타기 10분 전에 알려 드려요. 다음 화면에서 알림을 허용해 주세요.</Muted>
            </Card>
          ) : null}
        </>
      ) : null}
    </Screen>
  );
}

function Steps({ at }: { at: number }) {
  return (
    <View style={{ flexDirection: 'row', gap: 6 }} accessibilityLabel={`2단계 중 ${at}단계`}>
      {[1, 2].map((n) => (
        <View key={n} style={{ width: n === at ? 22 : 8, height: 8, borderRadius: 4, backgroundColor: n <= at ? colors.primary : colors.line }} />
      ))}
    </View>
  );
}

function Option({ selected, onPress, icon, head, body }: { selected: boolean; onPress: () => void; icon: IconName; head: string; body: string }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      style={({ pressed }) => [
        { flexDirection: 'row', gap: 12, padding: 16, borderRadius: 18, backgroundColor: colors.card, borderWidth: 2, borderColor: selected ? colors.primary : colors.line },
        pressed && { opacity: 0.85 },
      ]}
    >
      <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: selected ? colors.primarySoft : colors.surface, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} size={20} color={selected ? colors.primaryInk : colors.text} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={type.label}>{head}</Text>
        <Muted style={{ marginTop: 2 }}>{body}</Muted>
      </View>
      <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: selected ? colors.primary : colors.line, alignItems: 'center', justifyContent: 'center' }}>
        {selected ? <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: colors.primary }} /> : null}
      </View>
    </Pressable>
  );
}
