import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import {
  Badge,
  Card,
  colors,
  DateStrip,
  FadeSwap,
  Icon,
  Muted,
  Notice,
  Photo,
  Screen,
  SectionTitle,
  TextButton,
  type,
} from '@woorizip/ui';
import { recipeVisual } from '../images';
import { ALLERGEN_LABEL, recipeById, RECIPES } from '../recipes';
import { ageText, dateLabel, dayParts, eatsMeals, familyScore, recommendSafe, toDateKey } from '../logic';
import { useMeal } from '../store';
import type { MealTime, Member, Recipe } from '../types';
import { FamilyBand } from './FamilyBand';
import { MiniRecipeCard, RecipeMeta } from './RecipeCard';

const MEAL_LABEL: Record<MealTime, string> = { breakfast: '아침', dinner: '저녁' };

function allergySummary(m: Member) {
  const names = m.allergies.map((a) => ALLERGEN_LABEL[a]);
  return names.length > 2 ? `${names.slice(0, 2).join('·')} 외 ${names.length - 2}개` : names.join('·');
}

/** 화면 가장자리까지 이어지는 가로 스크롤 (카드가 잘려 보여 넘길 수 있음을 알려 줍니다). */
function Shelf({ children }: { children: React.ReactNode }) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{ marginHorizontal: -20 }}
      contentContainerStyle={{ paddingHorizontal: 20, gap: 12 }}
    >
      {children}
    </ScrollView>
  );
}

/** 그날 확정된 한 끼: 큰 사진 카드. */
function MealHero({ recipe, meal }: { recipe: Recipe; meal: MealTime }) {
  const { members, recipeHref, favorites } = useMeal();
  return (
    <Card
      onPress={() => router.push(recipeHref(recipe.id) as never)}
      accessibilityLabel={`${MEAL_LABEL[meal]} ${recipe.title} 레시피 보기`}
      style={{ padding: 0, overflow: 'hidden' }}
    >
      <View>
        <Photo {...recipeVisual(recipe.id)} emojiSize={84} radius={0} style={{ width: '100%', aspectRatio: 2 }} />
        <View style={{ position: 'absolute', top: 12, left: 12, flexDirection: 'row', gap: 6 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.brand, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 }}>
            <Icon name={meal === 'breakfast' ? 'sunny' : 'moon'} size={13} color={colors.ink} />
            <Text style={{ color: colors.ink, fontSize: 13, fontWeight: '800' }}>{MEAL_LABEL[meal]}</Text>
          </View>
        </View>
        {favorites.includes(recipe.id) ? (
          <View style={{ position: 'absolute', top: 12, right: 12, backgroundColor: 'rgba(255,255,255,0.94)', borderRadius: 14, padding: 6 }}>
            <Icon name="heart" size={16} color={colors.primary} />
          </View>
        ) : null}
      </View>
      <View style={{ padding: 16, gap: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Text style={[type.title, { flex: 1, fontSize: 20, lineHeight: 26 }]} numberOfLines={1}>
            {recipe.title}
          </Text>
          <Icon name="chevron-forward" size={18} color={colors.muted} />
        </View>
        <RecipeMeta recipe={recipe} />
        <FamilyBand recipe={recipe} members={members} />
      </View>
    </Card>
  );
}

function MealSection({ meal, date }: { meal: MealTime; date: string }) {
  const { members, plan, favorites, setMeal } = useMeal();
  const day = plan.find((d) => d.date === date);
  const current = day ? recipeById(day[meal]) : undefined;

  // 대안: 우리 가족에게 맞는 즐겨찾기 먼저, 그다음 추천. 지금 메뉴는 제외.
  const { alternatives, separate } = useMemo(() => {
    const { list, separate } = recommendSafe(members, meal, `${date}${meal}alt`, 99);
    const favFits = RECIPES.filter(
      (r) => favorites.includes(r.id) && r.meals.includes(meal) && familyScore(r, members, separate.length > 0) !== null,
    );
    const seen = new Set<string>([current?.id ?? '']);
    const alternatives = [...favFits, ...list].filter((r) => (seen.has(r.id) ? false : (seen.add(r.id), true)));
    return { alternatives: alternatives.slice(0, 6), separate };
  }, [members, meal, date, favorites, current?.id]);

  return (
    <View style={{ marginTop: 8 }}>
      {current ? (
        <FadeSwap swapKey={current.id}>
          <MealHero recipe={current} meal={meal} />
        </FadeSwap>
      ) : (
        <Notice icon="alert-circle" title={`${MEAL_LABEL[meal]}에 맞는 메뉴가 아직 없어요`}>
          {separate.length
            ? `${separate.map((m) => `${m.name}(${allergySummary(m)})`).join(', ')}의 알레르기를 모두 피하는 메뉴가 없어요.`
            : '가족 구성에 맞는 레시피가 아직 부족해요. 레시피는 계속 추가돼요.'}
        </Notice>
      )}

      {alternatives.length ? (
        <View style={{ marginBottom: 8 }}>
          <Text style={[type.label, { color: colors.muted, marginTop: 4, marginBottom: 10 }]}>
            {MEAL_LABEL[meal]} 다른 메뉴
          </Text>
          <Shelf>
            {alternatives.map((r) => (
              <MiniRecipeCard key={r.id} recipe={r} onPick={() => setMeal(date, meal, r.id)} />
            ))}
          </Shelf>
        </View>
      ) : null}
    </View>
  );
}

export function TodayScreen() {
  const { members, plan, isSample, favorites, seenSplitIntro, dismissSplitIntro } = useMeal();
  const today = toDateKey(new Date());
  const [selected, setSelected] = useState(today);
  const date = plan.some((d) => d.date === selected) ? selected : (plan[0]?.date ?? today);
  const babies = members.filter((m) => !eatsMeals(m));
  // 이유식~유아기 가족이 있으면 덜어내기를 처음 한 번 설명합니다.
  const littleOnes = members.filter((m) => eatsMeals(m) && m.ageMonths !== undefined && m.ageMonths < 36);
  const favRecipes = RECIPES.filter((r) => favorites.includes(r.id));
  const { month } = dayParts(date);

  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 4 }}>
        <View style={{ flex: 1 }}>
          <Muted>{dateLabel(today)}</Muted>
          <Text style={[type.display, { marginTop: 2 }]} accessibilityRole="header">
            오늘 뭐 먹지?
          </Text>
        </View>
        <Pressable
          onPress={() => router.navigate('/family' as never)}
          accessibilityRole="button"
          accessibilityLabel="우리 가족 편집"
          style={({ pressed }) => ({
            width: 48,
            height: 48,
            borderRadius: 24,
            backgroundColor: pressed ? colors.primarySoft : colors.surface,
            alignItems: 'center',
            justifyContent: 'center',
          })}
        >
          <Icon name="people" size={22} color={colors.primary} />
        </Pressable>
      </View>

      {/* 우리 가족 한 줄 요약 */}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 14 }}>
        {members.map((m) => (
          <Badge key={m.id} label={m.ageMonths === undefined ? m.name : `${m.name} ${ageText(m)}`} tone="brand" />
        ))}
      </View>
      {isSample ? <Muted style={{ marginTop: 6 }}>샘플 가족이에요. 오른쪽 위 버튼에서 우리 집에 맞게 바꿔 보세요.</Muted> : null}

      {/* 이번 주 날짜 줄 */}
      <View style={{ marginTop: 20, backgroundColor: colors.surface, borderRadius: 24, padding: 10 }}>
        <Text style={[type.label, { marginLeft: 6, marginBottom: 6 }]}>{month}월 · 이번 주</Text>
        <DateStrip
          days={plan.map((d) => ({ key: d.date, ...dayParts(d.date), isToday: d.date === today }))}
          selected={date}
          onSelect={setSelected}
        />
      </View>

      {babies.length ? (
        <View style={{ marginTop: 12 }}>
          <Notice tone="green" icon="information-circle">
            {babies.map((b) => b.name).join(', ')}은(는) 아직 6개월 전이라 식단에서 뺐어요. 이유식은 보통 6개월 무렵 시작해요.
          </Notice>
        </View>
      ) : null}

      {littleOnes.length && !seenSplitIntro ? (
        <View style={{ marginTop: 12 }}>
          <Notice
            tone="green"
            icon="leaf"
            title="덜어내기란?"
            action={<TextButton label="알겠어요" icon="checkmark" onPress={dismissSplitIntro} />}
          >
            간을 하기 전에 {littleOnes.map((m) => m.name).join(', ')} 몫을 먼저 덜어 두는 방법이에요. 한 번 요리로 아기 밥과 어른 밥을 같이 준비해요. 레시피의 초록색 단계에서 알려 드려요.
          </Notice>
        </View>
      ) : null}

      <SectionTitle>{date === today ? '오늘의 식단' : `${dateLabel(date)} 식단`}</SectionTitle>
      <MealSection meal="breakfast" date={date} />
      <MealSection meal="dinner" date={date} />

      <SectionTitle icon="heart">즐겨찾기</SectionTitle>
      {favRecipes.length ? (
        <Shelf>
          {favRecipes.map((r) => (
            <MiniRecipeCard key={r.id} recipe={r} />
          ))}
        </Shelf>
      ) : (
        <Muted>레시피에서 하트를 누르면 여기에 모여요. 자주 만드는 메뉴를 저장해 두면 메뉴를 바꿀 때 먼저 보여 드려요.</Muted>
      )}
    </Screen>
  );
}
