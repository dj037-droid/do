import { router } from 'expo-router';
import React from 'react';
import { Text, View } from 'react-native';
import { Badge, colors, HeartButton, Photo, PressableScale, TextButton, type } from '@woorizip/ui';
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
 * 연한 회색 타일 위의 음식 사진 + 오른쪽 아래 브랜드색 하트.
 * 하트를 누르면 바로 즐겨찾기에 넣고 뺍니다.
 */
export function RecipeTile({
  recipe,
  width,
  height,
  label,
  dark = false,
}: {
  recipe: Recipe;
  width: number;
  height: number;
  /** 왼쪽 위 작은 알약 (예: 아침) */
  label?: string;
  dark?: boolean;
}) {
  const { favorites, toggleFavorite } = useMeal();
  const fav = favorites.includes(recipe.id);
  const v = recipeVisual(recipe.id);
  return (
    <View style={{ width, height, borderRadius: 22, backgroundColor: dark ? colors.nightSoft : colors.tile, overflow: 'hidden' }}>
      <Photo {...v} tint={dark ? colors.nightSoft : colors.tile} emojiSize={Math.round(height * 0.42)} radius={22} label={recipe.title} style={{ width, height }} />
      {label ? (
        <View style={{ position: 'absolute', top: 10, left: 10, backgroundColor: '#FFFFFF', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 }}>
          <Text style={{ color: colors.ink, fontSize: 12, fontWeight: '800' }}>{label}</Text>
        </View>
      ) : null}
      <View style={{ position: 'absolute', right: 10, bottom: 10 }}>
        <HeartButton on={fav} size={Math.min(36, Math.round(width * 0.22))} label={`${recipe.title} 즐겨찾기`} onPress={() => toggleFavorite(recipe.id)} />
      </View>
    </View>
  );
}

/**
 * 가로로 넘기는 메뉴 카드: 사진 타일 + 굵은 이름 + 한 줄 정보.
 * onPick이 있으면 "이걸로 바꾸기" 버튼을 붙입니다. dark는 어두운 카드 안에서 씁니다.
 */
export function MiniRecipeCard({
  recipe,
  onPick,
  dark = false,
  size = 152,
  label,
}: {
  recipe: Recipe;
  onPick?: () => void;
  dark?: boolean;
  size?: number;
  label?: string;
}) {
  const { recipeHref } = useMeal();
  return (
    <View style={{ width: size }}>
      <PressableScale
        onPress={() => router.push(recipeHref(recipe.id) as never)}
        accessibilityRole="link"
        accessibilityLabel={`${label ? `${label} ` : ''}${recipe.title} 레시피 보기`}
        scaleTo={0.97}
      >
        <RecipeTile recipe={recipe} width={size} height={size} dark={dark} label={label} />
        <Text style={{ fontSize: 15, lineHeight: 20, fontWeight: '800', color: dark ? '#FFFFFF' : colors.ink, marginTop: 10 }} numberOfLines={1}>
          {recipe.title}
        </Text>
        <Text style={[type.caption, { marginTop: 2 }, dark && { color: colors.nightMuted }]} numberOfLines={1}>
          {recipe.minutes}분 · {recipe.nutrition.kcal}kcal{recipe.split ? ' · 🥄 덜어내기' : ''}
        </Text>
      </PressableScale>
      {onPick ? (
        <View style={{ alignItems: 'flex-start', marginLeft: -4 }}>
          <TextButton label="이걸로 바꾸기" icon="swap-horizontal" onPress={onPick} />
        </View>
      ) : null}
    </View>
  );
}
