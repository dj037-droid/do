import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import {
  colors,
  DateStrip,
  FadeSwap,
  Icon,
  Muted,
  NightCard,
  Notice,
  Screen,
  SectionTitle,
  ThumbChip,
  type,
  type IconName,
} from '@woorizip/ui';
import { ALLERGEN_LABEL, recipeById, RECIPES } from '../recipes';
import { ageText, dateLabel, dayParts, eatsMeals, familyScore, recommendSafe, toDateKey } from '../logic';
import { useMeal } from '../store';
import type { MealTime, Member, Recipe } from '../types';
import { FamilyBand } from './FamilyBand';
import { DayBalanceBox } from './Nutrition';
import { dayBalance } from '../nutrition';
import { MiniRecipeCard, RecipeMeta } from './RecipeCard';

/** 회색 동그라미 아이콘 버튼 (위쪽 줄) */
function RoundButton({ name, label, onPress }: { name: IconName; label: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 22, backgroundColor: pressed ? '#E8E7EA' : colors.tile, alignItems: 'center', justifyContent: 'center' })}
    >
      <Icon name={name} size={20} color={colors.ink} />
    </Pressable>
  );
}

const MEAL_LABEL: Record<MealTime, string> = { breakfast: '아침', dinner: '저녁' };

function allergySummary(m: Member) {
  const names = m.allergies.map((a) => ALLERGEN_LABEL[a]);
  return names.length > 2 ? `${names.slice(0, 2).join('·')} 외 ${names.length - 2}개` : names.join('·');
}

/** 화면 가장자리까지 이어지는 가로 스크롤 (카드가 잘려 보여 넘길 수 있음을 알려 줍니다). */
function Shelf({ children, style }: { children: React.ReactNode; style?: object }) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={[{ marginHorizontal: -20 }, style]}
      contentContainerStyle={{ paddingHorizontal: 20, gap: 10 }}
    >
      {children}
    </ScrollView>
  );
}

/** 연한 색 띠 위의 안내 + 검은 알약 버튼 (배달앱의 할인 배너 자리) */
function Promo({
  tone = 'warm',
  title,
  body,
  action,
  onPress,
  emoji,
}: {
  tone?: 'warm' | 'green';
  title: string;
  body: string;
  action: string;
  onPress: () => void;
  emoji: string;
}) {
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        backgroundColor: tone === 'green' ? colors.greenSoft : '#FFF1EC',
        borderRadius: 22,
        padding: 18,
        marginTop: 14,
      }}
    >
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={[type.label, { color: tone === 'green' ? colors.green : colors.ink }]}>{title}</Text>
        <Text style={{ fontSize: 13, lineHeight: 19, color: tone === 'green' ? colors.green : colors.muted }}>{body}</Text>
        <Pressable
          onPress={onPress}
          accessibilityRole="button"
          style={({ pressed }) => ({
            alignSelf: 'flex-start',
            marginTop: 6,
            backgroundColor: pressed ? '#333' : colors.ink,
            borderRadius: 999,
            paddingHorizontal: 14,
            minHeight: 36,
            justifyContent: 'center',
          })}
        >
          <Text style={{ color: '#fff', fontSize: 13, fontWeight: '800' }}>{action}</Text>
        </Pressable>
      </View>
      <Text style={{ fontSize: 52, lineHeight: 62 }} accessibilityElementsHidden>
        {emoji}
      </Text>
    </View>
  );
}

const memberEmoji = (m: Member) =>
  m.ageMonths === undefined ? '🧑' : m.ageMonths < 36 ? '👶' : m.ageMonths < 13 * 12 ? '🧒' : '🧑';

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
    <View style={{ marginTop: 24 }}>
      {current ? (
        <FadeSwap swapKey={current.id}>
          <View style={{ gap: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <View style={{ backgroundColor: colors.ink, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 }}>
                <Text style={{ color: '#fff', fontSize: 12, fontWeight: '800' }}>{MEAL_LABEL[meal]}</Text>
              </View>
              <Text style={[type.title, { flex: 1, fontSize: 18 }]} numberOfLines={1}>
                {current.title}
              </Text>
            </View>
            <RecipeMeta recipe={current} />
            <FamilyBand recipe={current} members={members} />
          </View>
        </FadeSwap>
      ) : (
        <Notice icon="alert-circle" title={`${MEAL_LABEL[meal]}에 맞는 메뉴가 아직 없어요`}>
          {separate.length
            ? `${separate.map((m) => `${m.name}(${allergySummary(m)})`).join(', ')}의 알레르기를 모두 피하는 메뉴가 없어요.`
            : '가족 구성에 맞는 레시피가 아직 부족해요. 레시피는 계속 추가돼요.'}
        </Notice>
      )}

      {alternatives.length ? (
        <View style={{ marginTop: 16 }}>
          <Text style={[type.label, { marginBottom: 10 }]}>다른 {MEAL_LABEL[meal]} 메뉴로 바꾸기</Text>
          <Shelf>
            {alternatives.map((r) => (
              <MiniRecipeCard key={r.id} recipe={r} size={140} onPick={() => setMeal(date, meal, r.id)} />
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
  const dayPlan = plan.find((d) => d.date === date);

  const hour = new Date().getHours();
  const hello = hour < 11 ? '좋은 아침이에요!' : hour < 17 ? '맛있는 하루 보내세요!' : '좋은 저녁이에요!';
  return (
    <Screen>
      {/* 윗줄: 우리 집 알약 + 동그라미 버튼 */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 2 }}>
        <Pressable
          onPress={() => router.navigate('/family' as never)}
          accessibilityRole="button"
          accessibilityLabel="우리 가족 편집"
          style={({ pressed }) => ({
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
            minHeight: 44,
            paddingHorizontal: 16,
            borderRadius: 999,
            backgroundColor: pressed ? '#E8E7EA' : colors.tile,
          })}
        >
          <Text style={{ fontSize: 16, fontWeight: '800', color: colors.ink }}>🏠 우리 집</Text>
          <Icon name="chevron-down" size={16} color={colors.ink} />
        </Pressable>
        <View style={{ flex: 1 }} />
        <RoundButton name="search" label="메뉴 검색" onPress={() => router.push('/search' as never)} />
        <RoundButton name="cart-outline" label="장보기" onPress={() => router.navigate('/shopping' as never)} />
      </View>

      <Text style={[type.display, { marginTop: 18 }]} accessibilityRole="header">
        {hello}
      </Text>
      <Text style={[type.numeral, { marginTop: 2 }]}>{dateLabel(today)} · 오늘 뭐 먹지?</Text>

      {/* 메뉴 검색: 회색 알약 (누르면 검색 화면) */}
      <Pressable
        onPress={() => router.push('/search' as never)}
        accessibilityRole="search"
        accessibilityLabel={`메뉴 검색, 전체 ${RECIPES.length}개`}
        style={({ pressed }) => ({
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          backgroundColor: pressed ? '#E8E7EA' : colors.tile,
          borderRadius: 999,
          paddingHorizontal: 18,
          minHeight: 52,
          marginTop: 16,
        })}
      >
        <Icon name="search" size={18} color={colors.ink} />
        <Text style={{ flex: 1, fontSize: 15, color: colors.faint }} numberOfLines={1}>
          메뉴 {RECIPES.length}개 중에서 찾기 · 두부, 연어…
        </Text>
      </Pressable>

      {/* 우리 가족: 작은 그림이 붙은 알약 칩 */}
      <Shelf style={{ marginTop: 14 }}>
        {members.map((m) => (
          <ThumbChip key={m.id} emoji={memberEmoji(m)} label={`${m.name}${m.ageMonths === undefined ? '' : ` ${ageText(m)}`}`} />
        ))}
        <ThumbChip emoji="✏️" label="가족 편집" onPress={() => router.navigate('/family' as never)} />
      </Shelf>

      {isSample ? (
        <Promo
          emoji="🏠"
          title="지금은 샘플 가족이에요"
          body="우리 집 식구와 나이, 알레르기를 넣으면 딱 맞는 식단을 짜 드려요."
          action="우리 가족으로 바꾸기"
          onPress={() => router.navigate('/family' as never)}
        />
      ) : null}

      {babies.length ? (
        <View style={{ marginTop: 12 }}>
          <Notice tone="green" icon="information-circle">
            {babies.map((b) => b.name).join(', ')}은(는) 아직 6개월 전이라 식단에서 뺐어요. 이유식은 보통 6개월 무렵 시작해요.
          </Notice>
        </View>
      ) : null}

      {littleOnes.length && !seenSplitIntro ? (
        <Promo
          tone="green"
          emoji="🥄"
          title="덜어내기란?"
          body={`간을 하기 전에 ${littleOnes.map((m) => m.name).join(', ')} 몫을 먼저 덜어 두는 방법이에요. 한 번 요리로 아기 밥과 어른 밥을 같이 준비해요.`}
          action="알겠어요"
          onPress={dismissSplitIntro}
        />
      ) : null}

      {/* 이번 주 날짜 줄 */}
      <SectionTitle action={{ label: '주간 식단 보기', onPress: () => router.navigate('/week' as never) }}>{month}월 · 이번 주</SectionTitle>
      <DateStrip
        days={plan.map((d) => ({ key: d.date, ...dayParts(d.date), isToday: d.date === today }))}
        selected={date}
        onSelect={setSelected}
      />

      {/* 어두운 카드 안의 가로 선반: 그날 아침·저녁 */}
      {dayPlan ? (
        <NightCard
          title={date === today ? '오늘의 식단' : `${dateLabel(date)} 식단`}
          sub="사진을 누르면 레시피, 하트는 즐겨찾기"
          action={{ label: '주간 식단 보기', onPress: () => router.navigate('/week' as never) }}
          style={{ marginTop: 20 }}
        >
          {(['breakfast', 'dinner'] as const).map((meal) => {
            const r = recipeById(dayPlan[meal]);
            return r ? (
              <FadeSwap key={meal} swapKey={r.id}>
                <MiniRecipeCard recipe={r} dark size={196} label={MEAL_LABEL[meal]} />
              </FadeSwap>
            ) : null;
          })}
          {favRecipes.slice(0, 4).map((r) => (
            <MiniRecipeCard key={`fav-${r.id}`} recipe={r} dark size={196} label="즐겨찾기" />
          ))}
        </NightCard>
      ) : null}

      <MealSection meal="breakfast" date={date} />
      <MealSection meal="dinner" date={date} />

      {plan.some((d) => d.date === date) ? (
        <View style={{ backgroundColor: colors.tile, borderRadius: 22, padding: 18, gap: 10, marginTop: 24 }}>
          <Text style={[type.label]}>{date === today ? '오늘' : dateLabel(date)} 영양 균형</Text>
          <DayBalanceBox
            balance={dayBalance([recipeById(plan.find((d) => d.date === date)!.breakfast), recipeById(plan.find((d) => d.date === date)!.dinner)])}
          />
        </View>
      ) : null}

      <SectionTitle>즐겨찾기</SectionTitle>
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
