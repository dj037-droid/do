import { Stack } from 'expo-router';
import React from 'react';
import { Text, View } from 'react-native';
import { Button, Card, Chip, colors, Muted, Notice, Row, Screen, SectionTitle } from '@woorizip/ui';
import { ALLERGEN_LABEL, recipeById } from '../recipes';
import { ageText, serveKind, type ServeKind } from '../logic';
import { useMeal } from '../store';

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
      <Stack.Screen options={{ title: recipe.title }} />
      <View style={{ alignItems: 'center', marginBottom: 16 }}>
        <Text style={{ fontSize: 64 }}>{recipe.emoji}</Text>
        <Text style={{ fontSize: 22, fontWeight: '800', color: colors.text, marginTop: 4 }}>{recipe.title}</Text>
        <Muted style={{ marginTop: 4 }}>
          ⏱ {recipe.minutes}분 · {recipe.tags.filter((t) => !t.endsWith('분')).join(' · ')}
        </Muted>
      </View>

      {allergic.length ? (
        <Notice>⚠️ {allergic.map((m) => m.name).join(', ')}의 알레르기 재료가 들어 있어요.</Notice>
      ) : null}

      <SectionTitle>우리 가족은?</SectionTitle>
      <Card>
        {members.map((m) => {
          const k = KIND_LABEL[serveKind(recipe, m)];
          return (
            <Row key={m.id} style={{ justifyContent: 'space-between', paddingVertical: 4 }}>
              <Text style={{ color: colors.text, fontSize: 15 }}>
                {m.name} <Muted>({ageText(m)})</Muted>
              </Text>
              <Chip label={k.text} tone={k.tone} />
            </Row>
          );
        })}
      </Card>

      {recipe.allergens.length ? (
        <>
          <SectionTitle>알레르기 유발 재료</SectionTitle>
          <Row>
            {recipe.allergens.map((a) => (
              <Chip key={a} label={ALLERGEN_LABEL[a]} tone="warn" />
            ))}
          </Row>
        </>
      ) : null}

      <SectionTitle>재료 (4인 기준)</SectionTitle>
      <Card>
        {recipe.ingredients.map((ing) => (
          <Row key={ing.name} style={{ justifyContent: 'space-between', paddingVertical: 5 }}>
            <Text style={{ color: colors.text, fontSize: 15 }}>{ing.name}</Text>
            <Muted>{ing.amount}</Muted>
          </Row>
        ))}
      </Card>

      <SectionTitle>만드는 법</SectionTitle>
      {recipe.steps.map((step, i) => (
        <React.Fragment key={i}>
          <Card style={{ flexDirection: 'row', gap: 12 }}>
            <Text style={{ color: colors.primary, fontWeight: '800', fontSize: 16 }}>{i + 1}</Text>
            <Text style={{ flex: 1, color: colors.text, fontSize: 15, lineHeight: 22 }}>{step}</Text>
          </Card>
          {split && split.afterStep === i ? (
            <Notice tone="green">
              👶 여기서 덜어내기{split.babyFromMonths ? ` (생후 ${split.babyFromMonths}개월 이후)` : ''}
              {'\n'}
              {split.note}
            </Notice>
          ) : null}
        </React.Fragment>
      ))}

      <Button
        label={fav ? '❤️ 즐겨찾기 해제' : '🤍 즐겨찾기'}
        variant={fav ? 'outline' : 'solid'}
        onPress={() => toggleFavorite(recipe.id)}
        style={{ marginTop: 8 }}
      />
      <Muted style={{ marginTop: 16, lineHeight: 18 }}>
        이 레시피는 일반적인 가정식 정보이며 의료·영양 상담을 대신하지 않아요. 아기에게 새로운 재료를 줄 때는 소량부터 시작하고, 알레르기나 질환이 있다면 소아과 전문의와 상담하세요.
      </Muted>
    </Screen>
  );
}
