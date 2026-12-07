import React, { useMemo } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Button, Card, colors, Muted, Screen, SectionTitle, Title } from '@woorizip/ui';
import { CATEGORY_ORDER, shoppingList } from '../logic';
import { useMeal } from '../store';

export function ShoppingScreen() {
  const { plan, checked, toggleChecked, clearChecked } = useMeal();
  const items = useMemo(() => shoppingList(plan), [plan]);
  const done = items.filter((i) => checked.includes(i.key)).length;

  return (
    <Screen>
      <Title sub={`이번 주 식단 기준 · ${done}/${items.length}개 담음`}>장보기 목록</Title>
      {items.length === 0 ? (
        <Muted>
          이번 주 식단에 메뉴가 없어서 살 재료도 없어요. '우리 가족'에서 알레르기 설정을 확인하거나 주간 식단을 새로 만들어 보세요.
        </Muted>
      ) : null}
      {CATEGORY_ORDER.map((cat) => {
        const list = items.filter((i) => i.category === cat);
        if (!list.length) return null;
        return (
          <View key={cat}>
            <SectionTitle>{cat}</SectionTitle>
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
                  >
                    <View
                      style={{
                        width: 22,
                        height: 22,
                        borderRadius: 6,
                        borderWidth: 2,
                        borderColor: on ? colors.green : '#CDBFB2',
                        backgroundColor: on ? colors.green : 'transparent',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {on ? <Text style={{ color: '#fff', fontSize: 13, fontWeight: '800' }}>✓</Text> : null}
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text
                        style={{
                          fontSize: 15,
                          color: on ? colors.muted : colors.text,
                          textDecorationLine: on ? 'line-through' : 'none',
                        }}
                      >
                        {item.name}
                      </Text>
                      <Muted numberOfLines={1}>
                        {item.uses.length}번 사용 · {item.uses.map((u) => `${u.recipe} ${u.amount}`).join(', ')}
                      </Muted>
                    </View>
                  </Pressable>
                );
              })}
            </Card>
          </View>
        );
      })}
      {done > 0 ? <Button label="체크 모두 해제" icon="close-circle-outline" variant="outline" onPress={clearChecked} style={{ marginTop: 8 }} /> : null}
    </Screen>
  );
}
