import { router } from 'expo-router';
import React, { useState } from 'react';
import { ActivityIndicator, Alert, Linking, Platform, Pressable, Text, View } from 'react-native';
import { Button, Card, colors, Icon, type IconName, Muted, Screen, TextButton, Title, type } from '@woorizip/ui';
import { PRIVACY_URL, TERMS_URL } from '../legal';
import { FREE_DAYS, type PremiumPlan, usePremium } from '../premium';

const BENEFITS: { icon: IconName; title: string; body: string }[] = [
  { icon: 'calendar', title: '7일 식단 한 번에', body: `무료는 ${FREE_DAYS}일까지. 일주일 아침·저녁 14끼를 영양 균형에 맞춰 짜 드려요.` },
  { icon: 'cart', title: '일주일 장보기 목록', body: '일주일 재료를 분류별로 모아 한 번에 장을 볼 수 있어요.' },
  { icon: 'leaf', title: '주간 영양 균형', body: '고기·생선·콩을 고르게, 채소와 과일이 부족하지 않게 챙겨요.' },
];

const say = (title: string, body: string) => (Platform.OS === 'web' ? window.alert(`${title}\n${body}`) : Alert.alert(title, body));

export function PremiumScreen() {
  const { ready, mode, isPremium, plans, purchase, restore, setTestPremium } = usePremium();
  const [picked, setPicked] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const plan = plans.find((p) => p.id === picked) ?? plans[0];

  const close = () => (router.canGoBack() ? router.back() : router.replace('/' as never));

  const buy = async (p: PremiumPlan) => {
    setBusy(true);
    try {
      if (await purchase(p)) {
        say('프리미엄이 시작됐어요', '일주일 식단과 장보기 목록을 모두 볼 수 있어요.');
        close();
      }
    } catch {
      say('결제를 마치지 못했어요', '잠시 뒤 다시 시도해 주세요. 돈이 빠져나갔다면 "구매 복원"을 눌러 주세요.');
    } finally {
      setBusy(false);
    }
  };

  const doRestore = async () => {
    setBusy(true);
    try {
      if (await restore()) say('구매를 복원했어요', '프리미엄을 다시 쓸 수 있어요.');
      else say('복원할 구매가 없어요', '같은 스토어 계정으로 로그인했는지 확인해 주세요.');
    } catch {
      say('복원하지 못했어요', '인터넷 연결을 확인하고 다시 시도해 주세요.');
    } finally {
      setBusy(false);
    }
  };

  if (isPremium) {
    return (
      <Screen>
        <Title sub="일주일 식단과 장보기 목록을 모두 쓰고 있어요.">프리미엄 사용 중</Title>
        <Muted>구독 관리와 해지는 {Platform.OS === 'ios' ? 'iPhone 설정 → Apple ID → 구독' : 'Play 스토어 → 프로필 → 결제 및 정기 결제'}에서 할 수 있어요.</Muted>
        {mode === 'test' && __DEV__ ? (
          <Button label="테스트: 프리미엄 끄기" variant="outline" onPress={() => setTestPremium(false)} style={{ marginTop: 24 }} />
        ) : null}
        <Button label="닫기" onPress={close} style={{ marginTop: 12 }} />
      </Screen>
    );
  }

  return (
    <Screen>
      <Title sub="매일 '뭐 해 먹지' 고민을 일주일 단위로 끝내요.">우리집 식탁 프리미엄</Title>

      <View style={{ gap: 18, marginBottom: 28 }}>
        {BENEFITS.map((b) => (
          <View key={b.title} style={{ flexDirection: 'row', gap: 14 }}>
            <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.redSoft, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name={b.icon} size={20} color={colors.red} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={type.label}>{b.title}</Text>
              <Text style={[type.body, { color: colors.muted }]}>{b.body}</Text>
            </View>
          </View>
        ))}
      </View>

      {!ready ? (
        <ActivityIndicator color={colors.red} />
      ) : plans.length === 0 ? (
        <Muted>지금은 구독 상품을 불러오지 못했어요. 인터넷 연결을 확인해 주세요.</Muted>
      ) : (
        <View style={{ gap: 10 }}>
          {plans.map((p) => {
            const on = p.id === plan?.id;
            return (
              <Pressable key={p.id} onPress={() => setPicked(p.id)} accessibilityRole="radio" accessibilityState={{ checked: on }}>
                <Card style={{ borderWidth: 2, borderColor: on ? colors.red : colors.line, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <Icon name={on ? 'radio-button-on' : 'radio-button-off'} size={22} color={on ? colors.red : colors.faint} />
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={type.label}>
                      {p.title} {p.period === 'annual' ? <Text style={{ color: colors.red }}> · 가장 많이 선택</Text> : null}
                    </Text>
                    {p.intro ? <Muted>{p.intro} 후 결제</Muted> : null}
                  </View>
                  <Text style={type.label}>{p.price}</Text>
                </Card>
              </Pressable>
            );
          })}
        </View>
      )}

      {plan ? (
        <Button
          label={busy ? '처리 중…' : plan.intro?.includes('무료') ? '무료 체험 시작하기' : '구독하기'}
          onPress={() => buy(plan)}
          disabled={busy}
          style={{ marginTop: 20 }}
        />
      ) : null}

      {/* 스토어 심사에서 요구하는 자동 갱신 안내 */}
      {plan ? (
        <Muted style={{ marginTop: 14, lineHeight: 19 }}>
          {plan.intro ? `${plan.intro}이 끝나면 ` : ''}
          {plan.title}마다 {plan.price}이 자동으로 결제돼요. 다음 결제일 24시간 전까지 해지하지 않으면 자동 갱신돼요. 해지는{' '}
          {Platform.OS === 'ios' ? 'iPhone 설정 → Apple ID → 구독' : 'Play 스토어 → 결제 및 정기 결제'}에서 언제든 할 수 있어요.
        </Muted>
      ) : null}

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 4, marginTop: 16 }}>
        <TextButton label="구매 복원" onPress={doRestore} />
        <TextButton label="이용약관" onPress={() => Linking.openURL(TERMS_URL)} />
        <TextButton label="개인정보처리방침" onPress={() => Linking.openURL(PRIVACY_URL)} />
      </View>

      {mode === 'test' ? (
        <Muted style={{ marginTop: 16, textAlign: 'center' }}>
          테스트 모드예요 (결제 키 없음). 버튼을 누르면 실제 결제 없이 프리미엄이 켜져요.
        </Muted>
      ) : null}
      <Button label="나중에 할게요" variant="outline" onPress={close} style={{ marginTop: 16 }} />
    </Screen>
  );
}

/** 무료 사용자에게 보여 주는 프리미엄 안내 카드 */
export function PremiumUpsell({ title, body }: { title: string; body: string }) {
  return (
    <Pressable onPress={() => router.push('/premium' as never)} accessibilityRole="button" accessibilityLabel={`${title}. 프리미엄 알아보기`}>
      <Card style={{ backgroundColor: colors.redSoft, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Icon name="lock-closed" size={22} color={colors.red} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={type.label}>{title}</Text>
          <Text style={[type.caption, { color: colors.text }]}>{body}</Text>
        </View>
        <Icon name="chevron-forward" size={20} color={colors.red} />
      </Card>
    </Pressable>
  );
}
