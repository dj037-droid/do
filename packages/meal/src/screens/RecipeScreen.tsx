import { Stack } from 'expo-router';
import React from 'react';
import { Text, View } from 'react-native';
import { Button, Card, Chip, colors, Divider, Icon, Muted, Screen, SectionTitle, Thumb, type } from '@woorizip/ui';
import { ALLERGEN_LABEL, recipeById } from '../recipes';
import { adaptations, ageText, serveKind, type ServeKind } from '../logic';
import { useMeal } from '../store';
import { visibleTags } from './RecipeCard';
import { FamilyBand } from './FamilyBand';

const KIND_LABEL: Record<ServeKind, { text: string; tone: 'primary' | 'green' | 'warn' }> = {
  direct: { text: '그대로 OK', tone: 'primary' },
  split: { text: '덜어내기', tone: 'green' },
  allergy: { text: '알레르기 주의', tone: 'warn' },
  'not-suitable': { text: '맞지 않음', tone: 'warn' },
};

export function RecipeScreen({ id }: { id: string }) {
  const recipe = recipeById(id);
  const { members, favorites, toggleFavorite } = useMeal();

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

  return (
    <Screen>
      {/* 본문에 큰 제목이 있으니 상단 바는 비워 둡니다. title은 웹 탭 이름용. */}
      <Stack.Screen options={{ title: recipe.title, headerTitle: '' }} />
      <View style={{ alignItems: 'center', marginTop: 8, marginBottom: 8 }}>
        <Thumb emoji={recipe.emoji} size={88} />
        <Text style={[type.display, { marginTop: 14, textAlign: 'center' }]}>{recipe.title}</Text>
        <Muted style={{ marginTop: 6 }}>
          {recipe.minutes}분 · {visibleTags(recipe).join(' · ')}
        </Muted>
      </View>

      <View style={{ marginTop: 12 }}>
        <FamilyBand recipe={recipe} members={members} />
      </View>
      {allergic.length ? (
        <Muted style={{ marginTop: 8 }}>
          {allergic.map((m) => m.name).join(', ')}이(가) 피해야 하는 재료가 들어 있어요. 아래 표에서 확인하세요.
        </Muted>
      ) : null}

      <SectionTitle icon="people-outline">우리 가족은?</SectionTitle>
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

      <SectionTitle icon="basket-outline">재료 · 4인 기준</SectionTitle>
      <Card style={{ paddingVertical: 6 }}>
        {recipe.ingredients.map((ing, i) => (
          <React.Fragment key={ing.name}>
            {i > 0 ? <Divider /> : null}
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 }}>
              <Text style={type.body}>{ing.name}</Text>
              <Text style={[type.body, { color: colors.muted }]}>{ing.amount}</Text>
            </View>
          </React.Fragment>
        ))}
      </Card>
      {recipe.allergens.length ? (
        <Muted style={{ marginTop: -4, marginBottom: 4 }}>
          알레르기 유발 재료: {recipe.allergens.map((a) => ALLERGEN_LABEL[a]).join(', ')}
        </Muted>
      ) : null}

      <SectionTitle icon="flame-outline">만드는 법</SectionTitle>
      {recipe.steps.map((step, i) => {
        const last = i === recipe.steps.length - 1;
        const branch = split && split.afterStep === i;
        return (
          <React.Fragment key={i}>
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <View style={{ width: 28, alignItems: 'center' }}>
                <View
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 14,
                    backgroundColor: colors.primary,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Text style={{ color: '#fff', fontWeight: '800', fontSize: 14 }}>{i + 1}</Text>
                </View>
                {!last ? <View style={{ width: 2, flex: 1, backgroundColor: colors.line, marginTop: 4 }} /> : null}
              </View>
              <Text style={[type.body, { flex: 1, paddingTop: 3, paddingBottom: 20 }]}>{step}</Text>
            </View>
            {branch && split ? (
              // 덜어내기: 조리 흐름에서 갈라져 나오는 분기. 이 앱의 대표 장면입니다.
              <View style={{ flexDirection: 'row', gap: 0 }}>
                <View style={{ width: 28, alignItems: 'center' }}>
                  <View style={{ width: 2, flex: 1, backgroundColor: colors.line }} />
                </View>
                <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', paddingBottom: 20 }}>
                  <View style={{ width: 14, height: 2, backgroundColor: colors.green }} />
                  <View
                    style={{
                      flex: 1,
                      flexDirection: 'row',
                      gap: 10,
                      backgroundColor: colors.greenSoft,
                      borderRadius: 14,
                      padding: 12,
                    }}
                  >
                    <View
                      style={{
                        width: 28,
                        height: 28,
                        borderRadius: 14,
                        backgroundColor: colors.green,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Icon name="leaf" size={15} color="#fff" />
                    </View>
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={{ color: colors.green, fontWeight: '800', fontSize: 15 }}>
                        여기서 아기 몫 덜어내기
                      </Text>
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
    </Screen>
  );
}
