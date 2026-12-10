import React, { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Button, Card, colors, Icon, Muted, Screen, SectionTitle, Title } from '@woorizip/ui';
import { CATEGORY_ORDER, shoppingList, totalAmount } from '../logic';
import { useMeal } from '../store';
import { FREE_DAYS, usePremium } from '../premium';
import { PremiumUpsell } from './PremiumScreen';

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
                        borderColor: on ? colors.sun : colors.faint,
                        backgroundColor: on ? colors.sun : 'transparent',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {on ? <Icon name="checkmark" size={15} color={colors.ink} /> : null}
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
