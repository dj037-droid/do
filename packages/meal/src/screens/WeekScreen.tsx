import { router } from 'expo-router';
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Button, Card, colors, Muted, Screen, Title } from '@woorizip/ui';
import { dateLabel } from '../logic';
import { recipeById } from '../recipes';
import { useMeal } from '../store';
import type { MealTime } from '../types';

export function WeekScreen() {
  const { plan, regeneratePlan, swapMeal, recipeHref } = useMeal();

  const row = (date: string, meal: MealTime, id: string) => {
    const r = recipeById(id);
    return (
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 6 }}>
        <Text numberOfLines={1} style={{ width: 64, color: colors.muted, fontSize: 13 }}>{meal === 'breakfast' ? '☀️ 아침' : '🌙 저녁'}</Text>
        <Pressable style={{ flex: 1 }} onPress={() => r && router.push(recipeHref(r.id) as never)}>
          <Text style={{ fontSize: 15, color: colors.text }}>{r ? `${r.emoji} ${r.title}` : '메뉴 없음'}</Text>
        </Pressable>
        <Pressable onPress={() => swapMeal(date, meal)} hitSlop={8} accessibilityLabel="메뉴 바꾸기">
          <Text style={{ fontSize: 16 }}>🔄</Text>
        </Pressable>
      </View>
    );
  };

  return (
    <Screen>
      <Title sub="메뉴를 누르면 레시피, 🔄를 누르면 다른 메뉴로 바뀌어요">이번 주 식단 📅</Title>
      {plan.map((day, i) => (
        <Card key={day.date}>
          <Text style={{ fontWeight: '700', color: i === 0 ? colors.primary : colors.text, marginBottom: 4 }}>
            {i === 0 ? '오늘 · ' : ''}
            {dateLabel(day.date)}
          </Text>
          {row(day.date, 'breakfast', day.breakfast)}
          {row(day.date, 'dinner', day.dinner)}
        </Card>
      ))}
      <Button label="식단 새로 만들기" variant="outline" onPress={regeneratePlan} />
      <Muted style={{ marginTop: 8, textAlign: 'center' }}>식단을 바꾸면 장보기 목록도 함께 바뀌어요.</Muted>
    </Screen>
  );
}
