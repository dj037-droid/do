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
import type { Heat, IngredientCategory } from '../types';
import { RecipeMeta } from './RecipeCard';
import { FamilyBand } from './FamilyBand';
import { NutritionCard } from './Nutrition';
import { portionText } from '../nutrition';
import { RecipeTools } from './Tools';

const KIND_LABEL: Record<ServeKind, { text: string; tone: 'primary' | 'green' | 'warn' }> = {
  direct: { text: '그대로 OK', tone: 'primary' },
  split: { text: '덜어내기', tone: 'green' },
  allergy: { text: '알레르기 주의', tone: 'warn' },
  'not-suitable': { text: '맞지 않음', tone: 'warn' },
};

const CATEGORY_ICON: Record<IngredientCategory, IconName> = {
  채소: 'leaf-outline',
  '육류·생선': 'restaurant-outline',
  '달걀·유제품': 'egg-outline',
  '곡류·면': 'nutrition-outline',
  양념: 'flask-outline',
  과일: 'nutrition-outline',
  기타: 'ellipsis-horizontal',
};

const LEVEL = { 1: '쉬움', 2: '보통', 3: '정성' } as const;

/** 단계 위의 작은 표시: 불 세기(🔥) 또는 시간(⏱) */
function StepChip({ heat, time }: { heat?: Heat; time?: string }) {
  const hot = heat === '센불' || heat?.startsWith('센불');
  const tone = time
    ? { bg: colors.surface, fg: colors.ink }
    : heat === '손질' || heat === '불 끄고'
      ? { bg: colors.surface, fg: colors.muted }
      : hot
        ? { bg: colors.redSoft, fg: colors.red }
        : { bg: '#FFF1E0', fg: '#A04A00' };
  const icon = time ? '⏱' : heat === '손질' ? '🔪' : heat === '불 끄고' ? '' : heat === '전자레인지' || heat === '에어프라이어' || heat === '오븐' ? '♨️' : '🔥';
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: tone.bg, borderRadius: 999, paddingHorizontal: 9, paddingVertical: 3 }}>
      {icon ? <Text style={{ fontSize: 11 }}>{icon}</Text> : null}
      <Text style={{ fontSize: 12, fontWeight: '800', color: tone.fg }}>{time ?? heat}</Text>
    </View>
  );
}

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
            {/* 한눈에: 시간 · 양 · 난이도 */}
            <View style={{ flexDirection: 'row', marginTop: 14, borderWidth: 1, borderColor: colors.line, borderRadius: 14, paddingVertical: 12 }}>
              {[
                { k: '조리 시간', v: `${recipe.minutes}분` },
                { k: '양', v: '4인분' },
                { k: '난이도', v: LEVEL[recipe.level ?? 1] },
              ].map((x, i) => (
                <View key={x.k} style={{ flex: 1, alignItems: 'center', gap: 2, borderLeftWidth: i ? 1 : 0, borderLeftColor: colors.line }}>
                  <Text style={{ fontSize: 17, fontWeight: '800', color: colors.ink }}>{x.v}</Text>
                  <Text style={type.caption}>{x.k}</Text>
                </View>
              ))}
            </View>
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
            {(['main', 'sauce'] as const).map((part) => {
              const list = recipe.ingredients.filter((ing) => (ing.category === '양념') === (part === 'sauce'));
              if (!list.length) return null;
              return (
                <View key={part} style={{ marginBottom: 14 }}>
                  <Text style={[type.label, { fontSize: 14, color: colors.muted, marginBottom: 4 }]}>{part === 'main' ? '주재료' : '양념'}</Text>
                  {list.map((ing, i) => (
                    <View
                      key={ing.name}
                      accessible
                      accessibilityLabel={`${ing.name} ${ing.amount}`}
                      style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44, borderTopWidth: i ? 1 : 0, borderTopColor: colors.line }}
                    >
                      <Icon name={CATEGORY_ICON[ing.category]} size={16} color={colors.red} />
                      <Text style={[type.body, { flex: 1 }]}>{ing.name}</Text>
                      <Text style={{ fontSize: 15, fontWeight: '700', color: colors.ink }}>{ing.amount}</Text>
                    </View>
                  ))}
                </View>
              );
            })}
            <Muted style={{ marginBottom: 6 }}>계량: 1큰술 = 밥숟가락 가득(15ml) · 1작은술 = 찻숟가락(5ml) · 1컵 = 종이컵 가득(200ml)</Muted>
            {recipe.allergens.length ? (
              <Muted style={{ marginBottom: 4 }}>알레르기 유발 재료: {recipe.allergens.map((a) => ALLERGEN_LABEL[a]).join(', ')}</Muted>
            ) : null}

            <SectionTitle>만드는 법</SectionTitle>
            {recipe.steps.map((step, i) => {
              const last = i === recipe.steps.length - 1;
              const branch = split && split.afterStep === i;
              const info = recipe.stepInfo?.[i];
              return (
                <React.Fragment key={i}>
                  <View style={{ flexDirection: 'row', gap: 12 }}>
                    <View style={{ width: 28, alignItems: 'center' }}>
                      <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' }}>
                        <Text style={{ fontSize: 14, fontWeight: '800', color: '#fff' }}>{i + 1}</Text>
                      </View>
                      {!last ? <View style={{ width: 1, flex: 1, backgroundColor: colors.line, marginTop: 4 }} /> : null}
                    </View>
                    <View style={{ flex: 1, paddingTop: 4, paddingBottom: 22, gap: 6 }}>
                      {info?.heat || info?.time ? (
                        <View style={{ flexDirection: 'row', gap: 6 }}>
                          {info.heat ? <StepChip heat={info.heat} /> : null}
                          {info.time ? <StepChip time={info.time} /> : null}
                        </View>
                      ) : null}
                      <Text style={type.body}>{step}</Text>
                    </View>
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

            {recipe.tips?.length ? (
              <View style={{ backgroundColor: colors.yellow, borderRadius: 14, padding: 16, gap: 8, marginBottom: 10 }}>
                <Text style={type.label}>💡 맛있게 만드는 요령</Text>
                {recipe.tips.map((t) => (
                  <View key={t} style={{ flexDirection: 'row', gap: 8 }}>
                    <Text style={[type.body, { color: colors.muted }]}>•</Text>
                    <Text style={[type.body, { flex: 1 }]}>{t}</Text>
                  </View>
                ))}
              </View>
            ) : null}
            {recipe.keep ? (
              <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start', backgroundColor: colors.surface, borderRadius: 14, padding: 16, marginBottom: 16 }}>
                <Text style={{ fontSize: 18 }}>🧊</Text>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={type.label}>보관</Text>
                  <Text style={type.body}>{recipe.keep}</Text>
                </View>
              </View>
            ) : null}

            <RecipeTools recipe={recipe} />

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
