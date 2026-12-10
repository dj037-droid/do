import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Badge, Button, Card, colors, Divider, FadeSwap, IconButton, Muted, Photo, Screen, Snackbar, Title, type } from '@woorizip/ui';
import { recipeVisual } from '../images';
import { dateLabel } from '../logic';
import { recipeById } from '../recipes';
import { dayBalance, weekBalance } from '../nutrition';
import { DayBalanceBox, WeekBalanceCard } from './Nutrition';
import { useMeal } from '../store';
import { FREE_DAYS, usePremium } from '../premium';
import { PremiumUpsell } from './PremiumScreen';
import type { DayPlan, MealTime } from '../types';

export function WeekScreen() {
  const { plan, checked, regeneratePlan, restorePlan, swapMeal, recipeHref } = useMeal();
  const { isPremium } = usePremium();
  const days = isPremium ? plan : plan.slice(0, FREE_DAYS);
  const locked = plan.slice(days.length);
  // 식단 새로 만들기는 한 번에 14끼와 장보기 체크를 바꿉니다. 확인 창 대신 되돌리기를 둡니다.
  const [undo, setUndo] = useState<{ plan: DayPlan[]; checked: string[] } | null>(null);

  const row = (date: string, meal: MealTime, id: string) => {
    const r = recipeById(id);
    const label = meal === 'breakfast' ? '아침' : '저녁';
    return (
      <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 64, gap: 4 }}>
        <FadeSwap swapKey={id}>
          <Pressable
            style={({ pressed }) => [{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 }, pressed && { opacity: 0.6 }]}
            onPress={() => r && router.push(recipeHref(r.id) as never)}
            accessibilityRole="link"
            accessibilityLabel={r ? `${label} ${r.title} 레시피 보기` : `${label} 맞는 메뉴 없음`}
            disabled={!r}
          >
            <Photo {...(r ? recipeVisual(r.id) : {})} tint={colors.tile} emojiSize={28} style={{ width: 52, height: 52 }} radius={16} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={[type.caption, { fontWeight: '700' }]}>{label}</Text>
              <Text style={[type.label, !r && { color: colors.muted, fontWeight: '500' }]} numberOfLines={1}>
                {r ? r.title : '맞는 메뉴 없음 · 우리 가족 설정 확인'}
              </Text>
            </View>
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
      <Title sub="영양 균형에 맞춰 짰어요 · 메뉴를 누르면 레시피를 볼 수 있어요">이번 주 식단</Title>
      <WeekBalanceCard week={weekBalance(plan)} />
      {days.map((day, i) => (
        <Card key={day.date} style={{ paddingVertical: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 2, marginTop: 4 }}>
            <Text style={[type.title, { fontSize: 16 }]}>{dateLabel(day.date)}</Text>
            {i === 0 ? <Badge label="오늘" tone="brand" /> : null}
          </View>
          {row(day.date, 'breakfast', day.breakfast)}
          <Divider />
          {row(day.date, 'dinner', day.dinner)}
          <View style={{ marginTop: 8 }}>
            <DayBalanceBox balance={dayBalance([recipeById(day.breakfast), recipeById(day.dinner)])} />
          </View>
        </Card>
      ))}
      {locked.length ? (
        <PremiumUpsell title={`나머지 ${locked.length}일 식단 보기`} body={`${dateLabel(locked[0].date)}부터 ${dateLabel(locked[locked.length - 1].date)}까지 식단이 준비돼 있어요. 7일 무료 체험으로 열어 보세요.`} />
      ) : null}
      <Button label="식단 새로 만들기" icon="refresh" variant="outline" onPress={() => {
          setUndo({ plan, checked });
          regeneratePlan();
        }}
        style={{ marginTop: 8 }} />
      <Muted style={{ marginTop: 10, textAlign: 'center' }}>식단을 바꾸면 장보기 목록도 함께 바뀌어요.</Muted>
    </Screen>
  );
}
