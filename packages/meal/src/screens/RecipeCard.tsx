import { router } from 'expo-router';
import React from 'react';
import { Text, View } from 'react-native';
import { Card, Chip, colors, Muted, Row } from '@woorizip/ui';
import { ALLERGEN_LABEL } from '../recipes';
import { serveKind } from '../logic';
import { useMeal } from '../store';
import type { Recipe } from '../types';

export function RecipeCard({ recipe, compact }: { recipe: Recipe; compact?: boolean }) {
  const { members, recipeHref, favorites } = useMeal();
  const hasSplit = members.some((m) => serveKind(recipe, m) === 'split');
  const fav = favorites.includes(recipe.id);

  return (
    <Card onPress={() => router.push(recipeHref(recipe.id) as never)} style={compact && { padding: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Text style={{ fontSize: compact ? 28 : 36 }}>{recipe.emoji}</Text>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 16, fontWeight: '700', color: colors.text }}>
            {recipe.title} {fav ? '❤️' : ''}
          </Text>
          <Muted style={{ marginTop: 2 }}>
            ⏱ {recipe.minutes}분 · {recipe.tags.filter((t) => !t.endsWith('분')).slice(0, 2).join(' · ')}
          </Muted>
        </View>
      </View>
      {!compact && (hasSplit || recipe.allergens.length > 0) ? (
        <Row style={{ marginTop: 10 }}>
          {hasSplit ? <Chip label="👶 아기 몫 덜어내기" tone="green" /> : null}
          {recipe.allergens.slice(0, 3).map((a) => (
            <Chip key={a} label={ALLERGEN_LABEL[a]} tone="warn" />
          ))}
        </Row>
      ) : null}
    </Card>
  );
}
