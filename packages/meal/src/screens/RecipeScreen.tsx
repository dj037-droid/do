import { Stack } from 'expo-router';
import React from 'react';
import { Text, View } from 'react-native';
import { Button, Card, Chip, colors, Divider, Muted, Notice, Screen, SectionTitle, Thumb, type } from '@woorizip/ui';
import { ALLERGEN_LABEL, recipeById } from '../recipes';
import { ageText, serveKind, type ServeKind } from '../logic';
import { useMeal } from '../store';
import { visibleTags } from './RecipeCard';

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
      <View style={{ alignItems: 'center', marginTop: 8, marginBottom: 8 }}>
        <Thumb emoji={recipe.emoji} size={88} />
        <Text style={[type.display, { marginTop: 14, textAlign: 'center' }]}>{recipe.title}</Text>
        <Muted style={{ marginTop: 6 }}>
          {recipe.minutes}분 · {visibleTags(recipe).join(' · ')}
        </Muted>
      </View>

      {allergic.length ? (
        <Notice icon="warning" title="알레르기 주의">
          {allergic.map((m) => m.name).join(', ')}의 알레르기 재료가 들어 있어요.
        </Notice>
      ) : null}

      <SectionTitle icon="people-outline">우리 가족은?</SectionTitle>
      <Card style={{ paddingVertical: 6 }}>
        {members.map((m, i) => {
          const k = KIND_LABEL[serveKind(recipe, m)];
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
      {recipe.steps.map((step, i) => (
        <React.Fragment key={i}>
          <View style={{ flexDirection: 'row', gap: 14, marginBottom: 16 }}>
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
            <Text style={[type.body, { flex: 1, paddingTop: 3 }]}>{step}</Text>
          </View>
          {split && split.afterStep === i ? (
            <Notice
              tone="green"
              icon="leaf"
              title={`여기서 아기 몫 덜어내기${split.babyFromMonths ? ` · 생후 ${split.babyFromMonths}개월부터` : ''}`}
            >
              {split.note}
            </Notice>
          ) : null}
        </React.Fragment>
      ))}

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
