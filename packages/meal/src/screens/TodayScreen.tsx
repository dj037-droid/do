import { router } from 'expo-router';
import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { Card, colors, Icon, Muted, Notice, Screen, SectionTitle, TextButton, Title, type } from '@woorizip/ui';
import { ageText, dateLabel, eatsMeals, recommend, toDateKey } from '../logic';
import { useMeal } from '../store';
import type { MealTime } from '../types';
import { RecipeCard } from './RecipeCard';

export function TodayScreen() {
  const { members, isSample } = useMeal();
  const today = toDateKey(new Date());
  const [offset, setOffset] = useState<Record<MealTime, number>>({ breakfast: 0, dinner: 0 });
  const babies = members.filter((m) => !eatsMeals(m));

  const section = (meal: MealTime, label: string, icon: 'sunny' | 'moon') => {
    const list = recommend(members, meal, `${today}${meal}${offset[meal]}`);
    return (
      <View>
        <SectionTitle
          icon={icon}
          action={{
            label: '다른 메뉴',
            icon: 'refresh',
            onPress: () => setOffset((o) => ({ ...o, [meal]: o[meal] + 1 })),
          }}
        >
          {label}
        </SectionTitle>
        {list.length ? (
          list.map((r) => <RecipeCard key={`${r.id}`} recipe={r} />)
        ) : (
          <Muted>가족 조건(알레르기 등)에 맞는 메뉴가 없어요. 레시피가 더 추가될 예정이에요.</Muted>
        )}
      </View>
    );
  };

  return (
    <Screen>
      <Title sub={dateLabel(today)}>오늘 뭐 먹지?</Title>

      <Card style={{ paddingVertical: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View
            style={{
              width: 36,
              height: 36,
              borderRadius: 18,
              backgroundColor: colors.greenSoft,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Icon name="people" size={18} color={colors.green} />
          </View>
          <View style={{ flex: 1 }}>
            {/* 사람별로 끊어서, 한 사람의 이름·나이가 줄 중간에서 갈라지지 않게 합니다. */}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 6 }}>
              {members.map((m, i) => (
                <Text key={m.id} style={[type.label, { flexShrink: 0 }]}>
                  {m.ageMonths === undefined ? m.name : `${m.name} ${ageText(m)}`}
                  {i < members.length - 1 ? ' ·' : ''}
                </Text>
              ))}
            </View>
            <Muted>{isSample ? '샘플 가족이에요. 우리 집에 맞게 바꿔 보세요.' : '우리 가족에 맞춘 추천이에요.'}</Muted>
          </View>
          <TextButton label="편집" onPress={() => router.navigate('/family' as never)} />
        </View>
      </Card>

      {babies.length ? (
        <Notice tone="green" icon="information-circle">
          {babies.map((b) => b.name).join(', ')}은(는) 아직 6개월 전이라 식단에서 뺐어요. 이유식은 보통 6개월 무렵 시작해요.
        </Notice>
      ) : null}

      {section('breakfast', '아침', 'sunny')}
      {section('dinner', '저녁', 'moon')}
    </Screen>
  );
}
