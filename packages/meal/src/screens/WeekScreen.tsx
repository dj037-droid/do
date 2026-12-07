import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Button, Card, colors, Divider, FadeSwap, Icon, IconButton, Muted, Screen, Snackbar, Title, type } from '@woorizip/ui';
import { dateLabel } from '../logic';
import { recipeById } from '../recipes';
import { useMeal } from '../store';
import type { DayPlan, MealTime } from '../types';

export function WeekScreen() {
  const { plan, checked, regeneratePlan, restorePlan, swapMeal, recipeHref } = useMeal();
  // 식단 새로 만들기는 한 번에 14끼와 장보기 체크를 바꿉니다. 확인 창 대신 되돌리기를 둡니다.
  const [undo, setUndo] = useState<{ plan: DayPlan[]; checked: string[] } | null>(null);

  const row = (date: string, meal: MealTime, id: string) => {
    const r = recipeById(id);
    const label = meal === 'breakfast' ? '아침' : '저녁';
    return (
      <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 48 }}>
        <View style={{ width: 56, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Icon name={meal === 'breakfast' ? 'sunny-outline' : 'moon-outline'} size={14} color={colors.muted} />
          <Muted>{label}</Muted>
        </View>
        <FadeSwap swapKey={id}>
          <Pressable
            style={({ pressed }) => [{ flex: 1, paddingVertical: 10 }, pressed && { opacity: 0.6 }]}
            onPress={() => r && router.push(recipeHref(r.id) as never)}
            accessibilityRole="link"
            disabled={!r}
          >
            <Text style={[type.body, !r && { color: colors.muted }]} numberOfLines={1}>
              {r ? `${r.emoji}  ${r.title}` : '맞는 메뉴 없음 · 우리 가족 설정 확인'}
            </Text>
          </Pressable>
        </FadeSwap>
        <IconButton name="swap-horizontal" label={`${label} 메뉴 바꾸기`} onPress={() => swapMeal(date, meal)} />
      </View>
    );
  };

  return (
    <Screen
      footer={
        undo ? (
          <Snackbar
            message="식단을 새로 만들었어요"
            actionLabel="되돌리기"
            onAction={() => {
              restorePlan(undo.plan, undo.checked);
              setUndo(null);
            }}
            onTimeout={() => setUndo(null)}
          />
        ) : null
      }
    >
      <Title sub="메뉴를 누르면 레시피를 볼 수 있어요">이번 주 식단</Title>
      {plan.map((day, i) => (
        <Card key={day.date} style={{ paddingVertical: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 2, marginTop: 4 }}>
            <Text style={[type.label, { color: i === 0 ? colors.primary : colors.text }]}>{dateLabel(day.date)}</Text>
            {i === 0 ? (
              <View style={{ backgroundColor: colors.primarySoft, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 }}>
                <Text style={{ color: colors.primary, fontSize: 12, fontWeight: '700' }}>오늘</Text>
              </View>
            ) : null}
          </View>
          {row(day.date, 'breakfast', day.breakfast)}
          <Divider />
          {row(day.date, 'dinner', day.dinner)}
        </Card>
      ))}
      <Button label="식단 새로 만들기" icon="refresh" variant="outline" onPress={() => {
          setUndo({ plan, checked });
          regeneratePlan();
        }}
        style={{ marginTop: 8 }} />
      <Muted style={{ marginTop: 10, textAlign: 'center' }}>식단을 바꾸면 장보기 목록도 함께 바뀌어요.</Muted>
    </Screen>
  );
}
