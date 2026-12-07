import React, { useState } from 'react';
import { Pressable, Text } from 'react-native';
import { Chip, colors, Muted, Notice, Row, Screen, SectionTitle, Title } from '@woorizip/ui';
import { ageText, dateLabel, eatsMeals, recommend, toDateKey } from '../logic';
import { useMeal } from '../store';
import type { MealTime } from '../types';
import { RecipeCard } from './RecipeCard';

export function TodayScreen() {
  const { members, isSample } = useMeal();
  const today = toDateKey(new Date());
  const [offset, setOffset] = useState<Record<MealTime, number>>({ breakfast: 0, dinner: 0 });
  const babies = members.filter((m) => !eatsMeals(m));

  const section = (meal: MealTime, label: string) => {
    const list = recommend(members, meal, `${today}${meal}${offset[meal]}`);
    return (
      <>
        <Row style={{ justifyContent: 'space-between', marginTop: 16, marginBottom: 8 }}>
          <SectionTitle>{label}</SectionTitle>
          <Pressable onPress={() => setOffset((o) => ({ ...o, [meal]: o[meal] + 1 }))}>
            <Text style={{ color: colors.primary, fontWeight: '700' }}>🔄 다른 메뉴</Text>
          </Pressable>
        </Row>
        {list.length ? (
          list.map((r) => <RecipeCard key={r.id} recipe={r} />)
        ) : (
          <Muted>가족 조건(알레르기 등)에 맞는 메뉴가 없어요. 레시피가 더 추가될 예정이에요.</Muted>
        )}
      </>
    );
  };

  return (
    <Screen>
      <Title sub={dateLabel(today)}>오늘 뭐 먹지? 🍚</Title>
      <Row>
        {members.map((m) => (
          <Chip key={m.id} label={`${m.name} · ${ageText(m)}`} />
        ))}
      </Row>
      {isSample ? (
        <Muted style={{ marginTop: 8 }}>지금은 샘플 가족이에요. '우리 가족' 탭에서 우리 집에 맞게 바꿔 주세요.</Muted>
      ) : null}
      {babies.length ? (
        <Notice tone="green">
          {babies.map((b) => b.name).join(', ')}은(는) 아직 6개월 전이라 식단에서 제외했어요. 이유식은 6개월 무렵 시작하는 것이 일반적이에요.
        </Notice>
      ) : null}
      {section('breakfast', '☀️ 아침')}
      {section('dinner', '🌙 저녁')}
    </Screen>
  );
}
