import { router } from 'expo-router';
import React from 'react';
import { Text, View } from 'react-native';
import { Card, colors, Icon, Muted, Thumb, type } from '@woorizip/ui';
import { ALLERGEN_LABEL } from '../recipes';
import { serveKind } from '../logic';
import { useMeal } from '../store';
import type { Recipe } from '../types';

export const visibleTags = (r: Recipe) => r.tags.filter((t) => !t.endsWith('분'));

export function RecipeCard({ recipe }: { recipe: Recipe }) {
  const { members, recipeHref, favorites } = useMeal();
  const hasSplit = members.some((m) => serveKind(recipe, m) === 'split');
  const fav = favorites.includes(recipe.id);
  const allergens = recipe.allergens.map((a) => ALLERGEN_LABEL[a]).join(' · ');

  return (
    <Card
      onPress={() => router.push(recipeHref(recipe.id) as never)}
      accessibilityLabel={`${recipe.title}, ${recipe.minutes}분`}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <Thumb emoji={recipe.emoji} />
        <View style={{ flex: 1, gap: 3 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Text style={type.label} numberOfLines={1}>
              {recipe.title}
            </Text>
            {fav ? <Icon name="heart" size={14} color={colors.primary} /> : null}
          </View>
          <Muted>
            {recipe.minutes}분 · {visibleTags(recipe).slice(0, 2).join(' · ')}
          </Muted>
          {hasSplit ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 }}>
              <Icon name="leaf" size={13} color={colors.green} />
              <Text style={{ fontSize: 13, color: colors.green, fontWeight: '600' }}>아기 몫 덜어내기 가능</Text>
            </View>
          ) : null}
          {allergens ? <Muted numberOfLines={1}>알레르기 {allergens}</Muted> : null}
        </View>
        <Icon name="chevron-forward" size={18} color={colors.line} />
      </View>
    </Card>
  );
}
