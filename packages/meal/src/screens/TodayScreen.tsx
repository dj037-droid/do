import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import {
  Card,
  colors,
  Divider,
  FadeSwap,
  Icon,
  Muted,
  Notice,
  Screen,
  SectionTitle,
  TextButton,
  Thumb,
  Title,
  type,
} from '@woorizip/ui';
import { ALLERGEN_LABEL, recipeById, RECIPES } from '../recipes';
import { ageText, dateLabel, eatsMeals, familyScore, recommendSafe, toDateKey } from '../logic';
import { useMeal } from '../store';
import type { MealTime, Member, Recipe } from '../types';
import { FamilyBand } from './FamilyBand';
import { visibleTags } from './RecipeCard';

const MEAL_LABEL: Record<MealTime, string> = { breakfast: '아침', dinner: '저녁' };

function allergySummary(m: Member) {
  const names = m.allergies.map((a) => ALLERGEN_LABEL[a]);
  return names.length > 2 ? `${names.slice(0, 2).join('·')} 외 ${names.length - 2}개` : names.join('·');
}

/** 오늘 확정된 한 끼. 주간 식단과 같은 데이터를 봅니다. */
function MealHero({ recipe }: { recipe: Recipe }) {
  const { members, recipeHref, favorites } = useMeal();
  return (
    <Card
      onPress={() => router.push(recipeHref(recipe.id) as never)}
      accessibilityLabel={`${recipe.title} 레시피 보기`}
      style={{ padding: 14, gap: 14 }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <Thumb emoji={recipe.emoji} size={64} />
        <View style={{ flex: 1, gap: 4 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Text style={type.title} numberOfLines={1}>
              {recipe.title}
            </Text>
            {favorites.includes(recipe.id) ? <Icon name="heart" size={15} color={colors.primary} /> : null}
          </View>
          <Muted>
            {recipe.minutes}분 · {visibleTags(recipe).slice(0, 2).join(' · ')}
          </Muted>
        </View>
        <Icon name="chevron-forward" size={18} color="#B9A999" />
      </View>
      <FamilyBand recipe={recipe} members={members} />
    </Card>
  );
}

function AltRow({ recipe, fav, onPick }: { recipe: Recipe; fav: boolean; onPick: () => void }) {
  const { recipeHref } = useMeal();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 56, gap: 12 }}>
      <Pressable
        onPress={() => router.push(recipeHref(recipe.id) as never)}
        style={({ pressed }) => [{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 }, pressed && { opacity: 0.6 }]}
        accessibilityRole="link"
        accessibilityLabel={`${recipe.title} 레시피 보기`}
      >
        <Thumb emoji={recipe.emoji} size={40} />
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Text style={type.label} numberOfLines={1}>
              {recipe.title}
            </Text>
            {fav ? <Icon name="heart" size={13} color={colors.primary} /> : null}
          </View>
          <Muted>
            {recipe.minutes}분{recipe.split ? ' · 덜어내기' : ''}
          </Muted>
        </View>
      </Pressable>
      <TextButton label="이걸로" icon="swap-horizontal" onPress={onPick} />
    </View>
  );
}

function MealSection({ meal, icon }: { meal: MealTime; icon: 'sunny' | 'moon' }) {
  const { members, plan, favorites, setMeal } = useMeal();
  const today = toDateKey(new Date());
  const day = plan.find((d) => d.date === today);
  const current = day ? recipeById(day[meal]) : undefined;
  const [page, setPage] = useState(0);

  // 대안: 우리 가족에게 맞는 즐겨찾기 먼저, 그다음 추천. 지금 메뉴는 제외.
  const { alternatives, separate } = useMemo(() => {
    const { list, separate } = recommendSafe(members, meal, `${today}${meal}alt`, 99);
    const favFits = RECIPES.filter(
      (r) => favorites.includes(r.id) && r.meals.includes(meal) && familyScore(r, members, separate.length > 0) !== null,
    );
    const seen = new Set<string>([current?.id ?? '']);
    const alternatives = [...favFits, ...list].filter((r) => (seen.has(r.id) ? false : (seen.add(r.id), true)));
    return { alternatives, separate };
  }, [members, meal, today, favorites, current?.id]);

  const pageSize = 2;
  const pages = Math.max(1, Math.ceil(alternatives.length / pageSize));
  const start = (page % pages) * pageSize;
  const shown = alternatives.slice(start, start + pageSize);

  return (
    <View>
      <SectionTitle icon={icon}>{MEAL_LABEL[meal]}</SectionTitle>

      {current ? (
        <FadeSwap swapKey={current.id}>
          <MealHero recipe={current} />
        </FadeSwap>
      ) : (
        <Notice icon="alert-circle" title={`오늘 ${MEAL_LABEL[meal]}에 맞는 메뉴가 아직 없어요`}>
          {separate.length
            ? `${separate.map((m) => `${m.name}(${allergySummary(m)})`).join(', ')}의 알레르기를 모두 피하는 메뉴가 없어요.`
            : '가족 구성에 맞는 레시피가 아직 부족해요. 레시피는 계속 추가돼요.'}
        </Notice>
      )}

      {alternatives.length ? (
        <View style={{ marginTop: 4 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Muted style={{ fontWeight: '600' }}>다른 메뉴로 바꾸기</Muted>
            {pages > 1 ? <TextButton label="더 보기" icon="refresh" onPress={() => setPage((p) => p + 1)} /> : null}
          </View>
          {shown.map((r, i) => (
            <React.Fragment key={r.id}>
              {i > 0 ? <Divider /> : null}
              <AltRow
                recipe={r}
                fav={favorites.includes(r.id)}
                onPick={() => {
                  setMeal(today, meal, r.id);
                  setPage(0);
                }}
              />
            </React.Fragment>
          ))}
        </View>
      ) : null}
    </View>
  );
}

export function TodayScreen() {
  const { members, isSample, favorites, recipeHref, seenSplitIntro, dismissSplitIntro } = useMeal();
  // 이유식~유아기 가족이 있으면 덜어내기를 처음 한 번 설명합니다.
  const littleOnes = members.filter((m) => eatsMeals(m) && m.ageMonths !== undefined && m.ageMonths < 36);
  const today = toDateKey(new Date());
  const babies = members.filter((m) => !eatsMeals(m));
  const favRecipes = RECIPES.filter((r) => favorites.includes(r.id));

  return (
    <Screen>
      <Title sub={`한 번 요리해서 온 가족이 함께 · ${dateLabel(today)}`}>오늘 뭐 먹지?</Title>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Icon name="people-outline" size={18} color={colors.muted} />
        <View style={{ flex: 1, flexDirection: 'row', flexWrap: 'wrap', columnGap: 6 }}>
          {members.map((m, i) => (
            <Text key={m.id} style={[type.label, { flexShrink: 0, fontWeight: '500' }]}>
              {m.ageMonths === undefined ? m.name : `${m.name} ${ageText(m)}`}
              {i < members.length - 1 ? ' ·' : ''}
            </Text>
          ))}
        </View>
        <TextButton label="편집" onPress={() => router.navigate('/family' as never)} />
      </View>
      {isSample ? <Muted style={{ marginTop: 2 }}>샘플 가족이에요. 우리 집에 맞게 바꿔 보세요.</Muted> : null}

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

      <MealSection meal="breakfast" icon="sunny" />
      <MealSection meal="dinner" icon="moon" />

      <SectionTitle icon="heart-outline">즐겨찾기</SectionTitle>
      {favRecipes.length ? (
        <Card style={{ paddingVertical: 4 }}>
          {favRecipes.map((r, i) => (
            <React.Fragment key={r.id}>
              {i > 0 ? <Divider /> : null}
              <Pressable
                onPress={() => router.push(recipeHref(r.id) as never)}
                accessibilityRole="link"
                style={({ pressed }) => [
                  { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52 },
                  pressed && { opacity: 0.6 },
                ]}
              >
                <Text style={{ fontSize: 20 }}>{r.emoji}</Text>
                <Text style={[type.body, { flex: 1 }]}>{r.title}</Text>
                <Muted>{r.minutes}분</Muted>
              </Pressable>
            </React.Fragment>
          ))}
        </Card>
      ) : (
        <Muted>레시피에서 하트를 누르면 여기에 모여요. 자주 만드는 메뉴를 저장해 두면 메뉴를 바꿀 때 먼저 보여 드려요.</Muted>
      )}
    </Screen>
  );
}
