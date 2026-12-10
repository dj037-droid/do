import React, { useMemo, useState } from 'react';
import { Linking, Pressable, Text, View } from 'react-native';
import { Button, Card, colors, Icon, Muted, Screen, SectionTitle, Title } from '@woorizip/ui';
import { CATEGORY_ORDER, shoppingList, totalAmount } from '../logic';
import { useMeal } from '../store';
import { FREE_DAYS, usePremium } from '../premium';
import { PremiumUpsell } from './PremiumScreen';
import { AFFILIATE_NOTICE, coupangUrl } from '../shop';

export function ShoppingScreen() {
  const { plan, checked, toggleChecked, clearChecked } = useMeal();
  const { isPremium } = usePremium();
  // 무료: 앞으로 FREE_DAYS일 식단의 재료만. 프리미엄: 일주일 전체.
  const items = useMemo(() => shoppingList(isPremium ? plan : plan.slice(0, FREE_DAYS)), [plan, isPremium]);
  const done = items.filter((i) => checked.includes(i.key)).length;
  // 소금·간장 같은 양념은 대부분 집에 있어서 기본으로 접어 둡니다.
  const [pantryOpen, setPantryOpen] = useState(false);

  return (
    <Screen>
      <Title sub={`${isPremium ? '이번 주' : `앞으로 ${FREE_DAYS}일`} 식단 기준 · ${done}/${items.length}개 담음`}>장보기 목록</Title>
      {!isPremium ? (
        <View style={{ marginBottom: 20 }}>
          <PremiumUpsell title="일주일 장보기를 한 번에" body="프리미엄은 7일 식단의 재료를 모두 모아 드려요." />
        </View>
      ) : null}
      {items.length === 0 ? (
        <Muted>
          이번 주 식단에 메뉴가 없어서 살 재료도 없어요. '우리 가족'에서 알레르기 설정을 확인하거나 주간 식단을 새로 만들어 보세요.
        </Muted>
      ) : null}
      {items.length ? (
        // [광고] 경제적 이해관계 표시 (공정위 추천·보증 심사지침, 쿠팡 파트너스 약관)
        // - 목록 맨 앞(첫 부분)에, 본문보다 큰 굵은 글씨·다른 색으로, '받을 수 있음' 같은 조건부 표현 없이 표시합니다.
        // - 지우거나 작게 만들지 마세요.
        <View
          accessibilityRole="summary"
          style={{ borderWidth: 1.5, borderColor: colors.red, backgroundColor: colors.redSoft, borderRadius: 14, padding: 14, gap: 6, marginBottom: 4 }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={{ backgroundColor: colors.red, borderRadius: 6, paddingHorizontal: 7, paddingVertical: 2 }}>
              <Text style={{ color: '#fff', fontSize: 13, fontWeight: '900' }}>광고</Text>
            </View>
            <Text style={{ fontSize: 13, fontWeight: '800', color: colors.red }}>쿠팡 파트너스</Text>
          </View>
          <Text style={{ fontSize: 16, lineHeight: 23, fontWeight: '800', color: colors.ink }}>{AFFILIATE_NOTICE}</Text>
          <Text style={{ fontSize: 13, lineHeight: 19, color: colors.muted }}>
            재료 옆 [🛒 쿠팡 · 광고] 버튼을 누를 때만 쿠팡으로 이동해요. 구매 가격은 똑같아요.
          </Text>
        </View>
      ) : null}
      {CATEGORY_ORDER.map((cat) => {
        const list = items.filter((i) => i.category === cat);
        if (!list.length) return null;
        const pantry = cat === '양념';
        const pantryLeft = list.filter((i) => !checked.includes(i.key)).length;
        return (
          <View key={cat}>
            <SectionTitle
              action={
                pantry
                  ? {
                      label: pantryOpen ? '접기' : `펼치기 · ${list.length}개`,
                      icon: pantryOpen ? 'chevron-up' : 'chevron-down',
                      onPress: () => setPantryOpen((o) => !o),
                    }
                  : undefined
              }
            >
              {cat}
            </SectionTitle>
            {pantry && !pantryOpen ? (
              <Muted style={{ marginTop: -6, marginBottom: 8 }}>
                대부분 집에 있는 양념이에요. 떨어진 것만 펼쳐서 확인하세요.{pantryLeft < list.length ? ` (${list.length - pantryLeft}개 확인함)` : ''}
              </Muted>
            ) : (
            <Card style={{ paddingVertical: 4 }}>
              {list.map((item) => {
                const on = checked.includes(item.key);
                return (
                  <Pressable
                    key={item.key}
                    onPress={() => toggleChecked(item.key)}
                    style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', minHeight: 56, paddingVertical: 8, gap: 12 }, pressed && { opacity: 0.6 }]}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: on }}
                    accessibilityLabel={`${item.name} ${totalAmount(item.uses.map((u) => u.amount))}`}
                  >
                    <View
                      style={{
                        width: 22,
                        height: 22,
                        borderRadius: 6,
                        borderWidth: 2,
                        borderColor: on ? colors.ink : colors.faint,
                        backgroundColor: on ? colors.ink : 'transparent',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {on ? <Icon name="checkmark" size={15} color="#fff" /> : null}
                    </View>
                    <View style={{ flex: 1, gap: 2 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
                        <Text
                          style={{
                            flexShrink: 0,
                            fontSize: 15,
                            fontWeight: '600',
                            color: on ? colors.muted : colors.text,
                            textDecorationLine: on ? 'line-through' : 'none',
                          }}
                        >
                          {item.name}
                        </Text>
                        <Text numberOfLines={1} style={{ flex: 1, textAlign: 'right', fontSize: 14, color: on ? colors.muted : colors.text }}>
                          {totalAmount(item.uses.map((u) => u.amount))}
                        </Text>
                      </View>
                      <Muted numberOfLines={1}>
                        {item.uses.length > 1 ? `${item.uses.length}번 · ` : ''}
                        {[...new Set(item.uses.map((u) => u.recipe))].join(', ')}
                      </Muted>
                    </View>
                    {/* 링크 바로 옆에도 '광고'를 표시합니다 */}
                    <Pressable
                      onPress={() => Linking.openURL(coupangUrl(item.name))}
                      accessibilityRole="link"
                      accessibilityLabel={`광고 링크: ${item.name} 쿠팡에서 찾기`}
                      hitSlop={4}
                      style={({ pressed }) => ({
                        minWidth: 56,
                        minHeight: 44,
                        borderRadius: 12,
                        alignItems: 'center',
                        justifyContent: 'center',
                        paddingHorizontal: 8,
                        backgroundColor: pressed ? colors.line : colors.surface,
                      })}
                    >
                      <Text style={{ fontSize: 12, fontWeight: '800', color: colors.ink }}>🛒 쿠팡</Text>
                      <Text style={{ fontSize: 10, fontWeight: '800', color: colors.red }}>광고</Text>
                    </Pressable>
                  </Pressable>
                );
              })}
            </Card>
            )}
          </View>
        );
      })}
      {done > 0 ? <Button label="체크 모두 해제" icon="close-circle-outline" variant="outline" onPress={clearChecked} style={{ marginTop: 8 }} /> : null}
    </Screen>
  );
}
