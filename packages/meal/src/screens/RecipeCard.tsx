import { router } from 'expo-router';
import React from 'react';
import { Text, View } from 'react-native';
import { Badge, colors, Icon, Photo, PressableScale, TextButton, type } from '@woorizip/ui';
import { recipeVisual } from '../images';
import { serveKind } from '../logic';
import { useMeal } from '../store';
import type { Recipe } from '../types';

export const visibleTags = (r: Recipe) => r.tags.filter((t) => !t.endsWith('분'));

/** 시간 · 덜어내기 · 대표 태그를 알약으로 보여 줍니다. */
export function RecipeMeta({ recipe, max = 2 }: { recipe: Recipe; max?: number }) {
  const { members } = useMeal();
  const split = members.some((m) => serveKind(recipe, m) === 'split');
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
      <Badge icon="time-outline" label={`${recipe.minutes}분`} />
      {split ? <Badge icon="leaf" label="덜어내기" tone="green" /> : null}
      {visibleTags(recipe)
        .slice(0, max)
        .map((t) => (
          <Badge key={t} label={t} />
        ))}
    </View>
  );
}

/**
 * 가로로 넘기는 작은 사진 카드. onPick이 있으면 "이걸로" 버튼을 붙입니다.
 */
export function MiniRecipeCard({ recipe, onPick }: { recipe: Recipe; onPick?: () => void }) {
  const { recipeHref, favorites } = useMeal();
  const fav = favorites.includes(recipe.id);
  return (
    <View style={{ width: 156 }}>
      <PressableScale
        onPress={() => router.push(recipeHref(recipe.id) as never)}
        accessibilityRole="link"
        accessibilityLabel={`${recipe.title} 레시피 보기`}
        scaleTo={0.97}
      >
        <View>
          <Photo {...recipeVisual(recipe.id)} emojiSize={52} radius={12} style={{ width: 156, height: 112 }} />
          <View style={{ position: 'absolute', top: 8, right: 8, width: 28, height: 28, backgroundColor: '#fff', borderRadius: 14, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name={fav ? 'heart' : 'heart-outline'} size={15} color={fav ? colors.red : colors.ink} />
          </View>
        </View>
        <Text style={{ fontSize: 15, lineHeight: 20, fontWeight: '800', color: colors.ink, marginTop: 8 }} numberOfLines={1}>
          {recipe.title}
        </Text>
        <Text style={[type.caption, { marginTop: 2 }]} numberOfLines={1}>
          ⏱ {recipe.minutes}분
        </Text>
        {recipe.split ? (
          <Text style={{ fontSize: 12, fontWeight: '700', color: colors.green, marginTop: 2 }} numberOfLines={1}>
            🥄 아기 몫 덜어내기
          </Text>
        ) : null}
      </PressableScale>
      {onPick ? (
        <View style={{ alignItems: 'flex-start', marginLeft: -4 }}>
          <TextButton label="이걸로 바꾸기" icon="swap-horizontal" onPress={onPick} />
        </View>
      ) : null}
    </View>
  );
}
