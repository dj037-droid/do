import { router, Stack } from 'expo-router';
import React from 'react';
import { Linking, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Button,
  Card,
  Chip,
  colors,
  Divider,
  FloatingButton,
  HeartButton,
  Icon,
  type IconName,
  Muted,
  Photo,
  Screen,
  SectionTitle,
  type,
} from '@woorizip/ui';
import { recipeVisual } from '../images';
import { PHOTO_CREDITS } from '../photos';
import { ALLERGEN_LABEL, recipeById } from '../recipes';
import { adaptations, ageText, serveKind, type ServeKind } from '../logic';
import { useMeal } from '../store';
import type { IngredientCategory } from '../types';
import { RecipeMeta } from './RecipeCard';
import { FamilyBand } from './FamilyBand';
import { NutritionCard } from './Nutrition';
import { portionText } from '../nutrition';

const KIND_LABEL: Record<ServeKind, { text: string; tone: 'primary' | 'green' | 'warn' }> = {
  direct: { text: '그대로 OK', tone: 'primary' },
  split: { text: '덜어내기', tone: 'green' },
  allergy: { text: '알레르기 주의', tone: 'warn' },
  'not-suitable': { text: '맞지 않음', tone: 'warn' },
};

const CATEGORY_ICON: Record<IngredientCategory, IconName> = {
  채소: 'leaf-outline',
  '육류·생선': 'fish-outline',
  '달걀·유제품': 'egg-outline',
  '곡류·면': 'nutrition-outline',
  양념: 'flask-outline',
  과일: 'nutrition-outline',
  기타: 'ellipsis-horizontal',
};

export function RecipeScreen({ id }: { id: string }) {
  const recipe = recipeById(id);
  const { members, favorites, toggleFavorite } = useMeal();
  const insets = useSafeAreaInsets();

  if (!recipe) {
    return (
      <Screen>
        <Muted>레시피를 찾을 수 없어요.</Muted>
      </Screen>
    );
  }
  const fav = favorites.includes(recipe.id);
  const split = recipe.split;
  const allergic = members.filter((m) => serveKind(recipe, m) === 'allergy');
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/' as never));

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Stack.Screen options={{ title: recipe.title, headerShown: false }} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 48 }}>
        {/* 연한 회색 둥근 타일 위의 큰 사진 + 오른쪽 아래 하트 */}
        <View style={{ paddingTop: insets.top + 8, paddingHorizontal: 12, maxWidth: 664, width: '100%', alignSelf: 'center' }}>
          <View>
            <Photo {...recipeVisual(recipe.id)} tint={colors.tile} emojiSize={120} radius={28} label={recipe.title} style={{ width: '100%', height: 300 }} />
            {PHOTO_CREDITS[recipe.id] ? (
              <Text
                onPress={() => Linking.openURL(PHOTO_CREDITS[recipe.id].url)}
                accessibilityRole="link"
                style={{ position: 'absolute', bottom: 14, left: 14, maxWidth: '70%', fontSize: 10, color: '#fff', backgroundColor: 'rgba(0,0,0,0.45)', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 }}
                numberOfLines={1}
              >
                사진: {PHOTO_CREDITS[recipe.id].artist} · {PHOTO_CREDITS[recipe.id].license}
              </Text>
            ) : null}
            <View style={{ position: 'absolute', right: 14, bottom: 14 }}>
              <HeartButton on={fav} size={48} label="즐겨찾기" onPress={() => toggleFavorite(recipe.id)} />
            </View>
          </View>
        </View>
        <View>
          <View style={{ padding: 20, paddingTop: 18, maxWidth: 640, width: '100%', alignSelf: 'center' }}>
            <Text accessibilityRole="header" style={[type.display, { fontSize: 26, lineHeight: 32 }]}>
              {recipe.title}
            </Text>
            <Text style={[type.caption, { marginTop: 4, fontSize: 14 }]}>
              ⏱ {recipe.minutes}분 · 4인 기준{recipe.split ? ' · 아기 몫 덜어내기' : ''}
            </Text>
            <View style={{ marginTop: 12 }}>
              <RecipeMeta recipe={recipe} max={3} />
            </View>

            <View style={{ marginTop: 16 }}>
              <FamilyBand recipe={recipe} members={members} />
            </View>
            {allergic.length ? (
              <Muted style={{ marginTop: 8 }}>
                {allergic.map((m) => m.name).join(', ')}이(가) 피해야 하는 재료가 들어 있어요. 아래 표에서 확인하세요.
              </Muted>
            ) : null}

            <SectionTitle>우리 가족은?</SectionTitle>
            <Card style={{ paddingVertical: 6 }}>
              {members.map((m, i) => {
                const kind = serveKind(recipe, m);
                const swaps = adaptations(recipe, m);
                const k =
                  (kind === 'direct' || kind === 'split') && swaps.length
                    ? { text: `${swaps.map((x) => ALLERGEN_LABEL[x.allergen]).join('·')} 빼고`, tone: 'green' as const }
                    : KIND_LABEL[kind];
                return (
                  <React.Fragment key={m.id}>
                    {i > 0 ? <Divider /> : null}
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 48 }}>
                      <Text style={type.body}>
                        {m.name} <Muted>{ageText(m)}</Muted>
                      </Text>
                      <Chip label={k.text} tone={k.tone} />
                    </View>
                  </React.Fragment>
                );
              })}
            </Card>

            <SectionTitle>영양 정보</SectionTitle>
            <NutritionCard recipe={recipe} />
            {members.some((m) => portionText(m)) ? (
              <Muted style={{ marginTop: 8 }}>
                아이 1인분:{' '}
                {members
                  .filter((m) => portionText(m))
                  .map((m) => `${m.name} ${portionText(m)}`)
                  .join(' · ')}
              </Muted>
            ) : null}

            <SectionTitle>재료 · 4인 기준</SectionTitle>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
              {recipe.ingredients.map((ing) => (
                <View
                  key={ing.name}
                  accessible
                  accessibilityLabel={`${ing.name} ${ing.amount}`}
                  style={{ width: '31%', flexGrow: 1, backgroundColor: colors.surface, borderRadius: 16, padding: 12, gap: 6 }}
                >
                  <Icon name={CATEGORY_ICON[ing.category]} size={18} color={colors.red} />
                  <Text style={[type.label, { fontSize: 14 }]} numberOfLines={2}>
                    {ing.name}
                  </Text>
                  <Text style={type.caption}>{ing.amount}</Text>
                </View>
              ))}
            </View>
            {recipe.allergens.length ? (
              <Muted style={{ marginBottom: 4 }}>알레르기 유발 재료: {recipe.allergens.map((a) => ALLERGEN_LABEL[a]).join(', ')}</Muted>
            ) : null}

            <SectionTitle>만드는 법</SectionTitle>
            {recipe.steps.map((step, i) => {
              const last = i === recipe.steps.length - 1;
              const branch = split && split.afterStep === i;
              return (
                <React.Fragment key={i}>
                  <View style={{ flexDirection: 'row', gap: 12 }}>
                    <View style={{ width: 28, alignItems: 'center' }}>
                      <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' }}>
                        <Text style={{ fontSize: 14, fontWeight: '800', color: '#fff' }}>{i + 1}</Text>
                      </View>
                      {!last ? <View style={{ width: 1, flex: 1, backgroundColor: colors.line, marginTop: 4 }} /> : null}
                    </View>
                    <Text style={[type.body, { flex: 1, paddingTop: 6, paddingBottom: 22 }]}>{step}</Text>
                  </View>
                  {branch && split ? (
                    // 덜어내기: 조리 흐름에서 갈라져 나오는 분기. 이 앱의 대표 장면입니다.
                    <View style={{ flexDirection: 'row' }}>
                      <View style={{ width: 28, alignItems: 'center' }}>
                        <View style={{ width: 1, flex: 1, backgroundColor: colors.line }} />
                      </View>
                      <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', paddingBottom: 20 }}>
                        <View style={{ width: 14, height: 2, backgroundColor: colors.green }} />
                        <View style={{ flex: 1, flexDirection: 'row', gap: 10, backgroundColor: colors.greenSoft, borderRadius: 16, padding: 12 }}>
                          <View
                            style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: colors.green, alignItems: 'center', justifyContent: 'center' }}
                          >
                            <Icon name="leaf" size={15} color="#fff" />
                          </View>
                          <View style={{ flex: 1, gap: 2 }}>
                            <Text style={{ color: colors.green, fontWeight: '800', fontSize: 15 }}>여기서 아기 몫 덜어내기</Text>
                            {split.babyFromMonths ? (
                              <Text style={{ color: colors.green, fontSize: 13, fontWeight: '600' }}>
                                생후 {split.babyFromMonths}개월부터 · 간하기 전
                              </Text>
                            ) : null}
                            <Text style={{ color: colors.green, fontSize: 14, lineHeight: 20, marginTop: 4 }}>{split.note}</Text>
                          </View>
                        </View>
                      </View>
                    </View>
                  ) : null}
                </React.Fragment>
              );
            })}

            <Button
              label={fav ? '즐겨찾기에 저장됨' : '즐겨찾기에 저장'}
              icon={fav ? 'heart' : 'heart-outline'}
              variant={fav ? 'outline' : 'solid'}
              onPress={() => toggleFavorite(recipe.id)}
              style={{ marginTop: 8 }}
            />
            <Muted style={{ marginTop: 20 }}>
              일반적인 가정식 정보이며 의료·영양 상담을 대신하지 않아요. 아기에게 새 재료를 줄 때는 소량부터 시작하고, 알레르기나 질환이 있다면 소아청소년과 전문의와 상담하세요.
            </Muted>
          </View>
        </View>
      </ScrollView>

      {/* 사진 위에 떠 있는 버튼 */}
      <View
        pointerEvents="box-none"
        style={{ position: 'absolute', top: insets.top + 22, left: 26, flexDirection: 'row' }}
      >
        <FloatingButton name="chevron-back" label="뒤로" onPress={goBack} />
      </View>
    </View>
  );
}
