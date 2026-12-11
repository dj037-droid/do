import { AGES, ageLabel } from '../time';
import { JoinForm } from './FamilyShare';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Platform, Pressable, TextInput, View } from 'react-native';
import { Avatar, Button, Card, Chip, colors, Icon, IconButton, inputStyle, Muted, Row, Screen, type, Text, type IconName } from '../ui';
import { useKids } from '../store';
import { notificationPermission } from '../notify';
import type { Caregiver } from '../types';

const AVATARS = ['🐰', '🐯', '🦊', '🐼', '🦄', '🐶', '🐱', '🦖'];

/** 처음 고를 수 있는 돌보는 사람. id는 샘플 일정의 담당과 맞춰 둡니다 */
const PEOPLE: Caregiver[] = [
  { id: 'c-mom', name: '엄마', emoji: '👩' },
  { id: 'c-dad', name: '아빠', emoji: '👨' },
  { id: 'c-grandma', name: '할머니', emoji: '👵' },
  { id: 'c-grandpa', name: '할아버지', emoji: '👴' },
  { id: 'c-nanny', name: '이모님', emoji: '🧑‍🍼' },
  { id: 'c-helper', name: '도우미님', emoji: '👩‍🦱' },
];

const POINTS: { icon: IconName; head: string; body: string }[] = [
  { icon: 'calendar-outline', head: '학원·셔틀 일정을 한 화면에', body: '요일마다 다른 일정도 한눈에 봐요' },
  { icon: 'print-outline', head: '아이에게는 종이 체크리스트로', body: '일주일 치를 미리 뽑아 주면 연필로 체크해요' },
  { icon: 'people-outline', head: '등하원은 가족과 함께', body: '초대 코드로 엄마·아빠·할머니가 같이 봐요' },
  { icon: 'school-outline', head: '교육 목표에 맞춘 학원 분석', body: '나이와 목표에 맞게 부족한 영역을 짚어 줘요' },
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
  const [people, setPeople] = useState<string[]>(['c-mom', 'c-dad']);
  const trimmed = name.trim();

  const finish = async () => {
    startOwn({ child: { name: trimmed, ageYears: age, avatar }, keepSample, caregivers: PEOPLE.filter((p) => people.includes(p.id)) });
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
        <Button label="가족에게 초대 코드를 받았어요" variant="outline" icon="people-outline" onPress={() => setStep(9)} />
      </View>
    ) : step === 9 ? null : step === 1 && addMode ? (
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
          {addMode || step === 9 ? <View /> : <Steps at={step} />}
          <View style={{ width: 44 }} />
        </View>
      ) : null}

      {step === 0 ? (
        <>
          <View style={{ marginTop: 28 }}>
            <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="time-outline" size={26} color={colors.ink} />
            </View>
            <Text style={[type.display, { fontSize: 30, lineHeight: 40, marginTop: 20 }]} accessibilityRole="header">
              우리아이 하루
            </Text>
            <Text style={[type.body, { color: colors.muted, marginTop: 6, fontSize: 16, lineHeight: 24 }]}>
              아이 일정과 등하원을 챙기는{'\n'}양육자를 위한 일정표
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
          <Muted style={{ marginTop: 20 }}>회원가입 없이 시작해요. 가족 초대를 쓰기 전까지 모든 정보는 이 휴대폰에만 저장돼요.</Muted>
        </>
      ) : null}

      {step === 9 ? (
        <>
          <Text style={[type.display, { marginTop: 12 }]} accessibilityRole="header">
            가족과 연결하기
          </Text>
          <Muted style={{ marginTop: 6, marginBottom: 20 }}>엄마·아빠가 보낸 8자리 초대 코드를 넣으면, 같은 일정과 등하원 알림을 함께 받아요.</Muted>
          <JoinForm onJoined={() => router.replace('/' as never)} />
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
            {addMode ? '아이마다 일정·학원 분석이 따로 있어요. 함께 돌보는 사람은 같이 써요.' : '나이에 맞춰 학원 포트폴리오를 분석해 드려요. 아이가 더 있으면 시작한 뒤 ‘관리 → 아이 추가’에서 넣을 수 있어요.'}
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
              emoji="✏️"
              head="예시 일정을 고쳐 쓸게요"
              body="어린이집·유치원, 태권도·미술·피아노 셔틀 예시가 들어 있어요. 학원 이름과 시간만 바꾸면 돼요."
            />
            <Option
              selected={!keepSample}
              onPress={() => setKeepSample(false)}
              emoji="🌱"
              head="빈 일정에서 시작할게요"
              body="다니는 곳을 하나씩 넣어요. 말로 불러 넣을 수도 있어요."
            />
          </View>

          <Text style={[type.title, { marginTop: 28 }]}>함께 돌보는 사람</Text>
          <Muted style={{ marginTop: 4, marginBottom: 12 }}>셔틀 배웅·마중을 나눠 맡을 분을 골라 주세요. 연락처는 나중에 넣어도 돼요.</Muted>
          <Row>
            {PEOPLE.map((p) => (
              <Chip
                key={p.id}
                label={`${p.emoji} ${p.name}`}
                selected={people.includes(p.id)}
                onPress={() => setPeople((cur) => (cur.includes(p.id) ? cur.filter((x) => x !== p.id) : [...cur, p.id]))}
              />
            ))}
          </Row>
          {Platform.OS !== 'web' ? (
            <Card style={{ marginTop: 22, flexDirection: 'row', gap: 12, alignItems: 'center' }}>
              <Text style={{ fontSize: 24 }}>🔔</Text>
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

function Option({ selected, onPress, emoji, head, body }: { selected: boolean; onPress: () => void; emoji: string; head: string; body: string }) {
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
      <Text style={{ fontSize: 26 }}>{emoji}</Text>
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
