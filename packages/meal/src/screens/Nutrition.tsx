import React from 'react';
import { Text, View } from 'react-native';
import { colors, type } from '@woorizip/ui';
import { DAY_TARGET, FOOD_LABEL, FOOD_ORDER, SIDE_SUGGESTION, type DayBalance, type WeekBalance, WEEK_GOAL } from '../nutrition';
import type { FoodGroup, Recipe } from '../types';

/** 다섯 식품군 알약. 채운 것은 초록, 모자란 것은 회색 */
export function FoodGroupPills({ have, target }: { have: Partial<Record<FoodGroup, number>>; target?: Record<FoodGroup, number> }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
      {FOOD_ORDER.map((g) => {
        const n = have[g] ?? 0;
        const full = target ? n >= (g === 'fruit' || g === 'dairy' ? 0.5 : target[g] - 0.5) : n > 0;
        return (
          <View
            key={g}
            accessibilityLabel={`${FOOD_LABEL[g].name} ${full ? '채움' : '부족'}`}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 4,
              borderRadius: 999,
              paddingHorizontal: 10,
              paddingVertical: 5,
              backgroundColor: full ? colors.greenSoft : colors.surface,
            }}
          >
            <Text style={{ fontSize: 13, opacity: full ? 1 : 0.45 }}>{FOOD_LABEL[g].emoji}</Text>
            <Text style={{ fontSize: 12, fontWeight: '700', color: full ? colors.green : colors.muted }}>{FOOD_LABEL[g].name}</Text>
          </View>
        );
      })}
    </View>
  );
}

/** 하루 균형 + 부족한 것 채우는 곁들임 */
export function DayBalanceBox({ balance }: { balance: DayBalance }) {
  const tips = balance.missing.map((g) => SIDE_SUGGESTION[g]);
  return (
    <View style={{ gap: 8 }}>
      <FoodGroupPills have={balance.groups} target={DAY_TARGET} />
      {tips.length ? (
        <Text style={{ fontSize: 13, lineHeight: 19, color: colors.muted }}>
          <Text style={{ fontWeight: '800', color: colors.ink }}>곁들이면 좋아요 </Text>
          {tips.join(' · ')}
        </Text>
      ) : (
        <Text style={{ fontSize: 13, fontWeight: '700', color: colors.green }}>✓ 두 끼로 다섯 식품군을 모두 채웠어요</Text>
      )}
    </View>
  );
}

/** 레시피 영양 카드 (어른 1인분 추정치) */
export function NutritionCard({ recipe }: { recipe: Recipe }) {
  const n = recipe.nutrition;
  const cell = (label: string, value: string, warn?: boolean) => (
    <View style={{ flex: 1, alignItems: 'center', gap: 2 }}>
      <Text style={{ fontSize: 17, fontWeight: '800', color: warn ? colors.warn : colors.ink }}>{value}</Text>
      <Text style={type.caption}>{label}</Text>
    </View>
  );
  return (
    <View style={{ borderWidth: 1, borderColor: colors.line, borderRadius: 14, padding: 16, gap: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6 }}>
        <Text style={{ fontSize: 30, fontWeight: '800', color: colors.ink, letterSpacing: -0.6 }}>{n.kcal}</Text>
        <Text style={[type.label, { marginBottom: 5 }]}>kcal</Text>
        <Text style={[type.caption, { marginBottom: 6, marginLeft: 'auto' }]}>어른 1인분{recipe.withRice ? ' · 밥 1공기 포함' : ''}</Text>
      </View>
      <View style={{ flexDirection: 'row' }}>
        {cell('단백질', `${n.protein}g`)}
        {cell('탄수화물', `${n.carbs}g`)}
        {cell('지방', `${n.fat}g`)}
        {cell('나트륨', `${n.sodium.toLocaleString('ko-KR')}mg`, n.sodium > 1000)}
      </View>
      <FoodGroupPills have={recipe.food} />
      {n.sodium > 1000 ? (
        <Text style={{ fontSize: 13, color: colors.warn }}>조금 짠 편이에요. 국물은 반만 담고, 같은 날 다른 끼니는 싱겁게 드세요.</Text>
      ) : null}
    </View>
  );
}

/** 한 주 영양 요약 */
export function WeekBalanceCard({ week }: { week: WeekBalance }) {
  const row = (emoji: string, label: string, value: string, ok: boolean, goal: string) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 34 }}>
      <Text style={{ fontSize: 18 }}>{emoji}</Text>
      <Text style={[type.label, { flex: 1 }]}>
        {label} <Text style={{ fontWeight: '800', color: ok ? colors.green : colors.warn }}>{value}</Text>
      </Text>
      <Text style={type.caption}>{goal}</Text>
      <Text style={{ fontSize: 15, fontWeight: '800', color: ok ? colors.green : colors.warn, width: 18, textAlign: 'center' }}>{ok ? '✓' : '!'}</Text>
    </View>
  );
  return (
    <View style={{ backgroundColor: colors.greenSoft, borderRadius: 14, padding: 16, gap: 2, marginBottom: 16 }}>
      <Text style={[type.title, { fontSize: 17, marginBottom: 6 }]}>이번 주 영양 균형</Text>
      {row('🐟', '생선·해산물', `${week.fish}번`, week.fish >= WEEK_GOAL.fish, `주 ${WEEK_GOAL.fish}번 이상`)}
      {row('🫘', '콩·두부', `${week.tofu}번`, week.tofu >= WEEK_GOAL.tofu, `주 ${WEEK_GOAL.tofu}번 이상`)}
      {row('🥩', '소·돼지고기', `${week.red}번`, week.red <= WEEK_GOAL.redMax, `주 ${WEEK_GOAL.redMax}번 이하`)}
      {row('🥦', '채소 넉넉한 날', `${week.vegDays}/${week.days}일`, week.vegDays >= week.days - 1, '매일')}
      <Text style={[type.caption, { marginTop: 8 }]}>아침·저녁 두 끼 기준이에요 (점심은 급식). 「한국인 영양소 섭취기준」 식품구성자전거를 바탕으로 한 추정치예요.</Text>
    </View>
  );
}
