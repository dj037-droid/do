import { router } from 'expo-router';
import React, { useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Chip, colors, Icon, IconButton, Photo, PressableScale, ThumbChip, type } from '@woorizip/ui';
import { recipeVisual } from '../images';
import { PROTEIN_LABEL } from '../nutrition';
import { searchRecipes, SEARCH_SUGGESTIONS, type SearchFilter, type SearchHit } from '../search';
import { useMeal } from '../store';
import type { MealTime, ProteinSource } from '../types';

const MEALS: [MealTime, string][] = [
  ['breakfast', '아침'],
  ['dinner', '저녁'],
];
const PROTEINS: ProteinSource[] = ['beef', 'pork', 'chicken', 'fish', 'seafood', 'tofu', 'egg', 'none'];
const proteinChip = (p: ProteinSource) => (p === 'none' ? '고기 없이' : PROTEIN_LABEL[p]);
const PROTEIN_EMOJI: Record<ProteinSource, string> = {
  beef: '🥩',
  pork: '🥓',
  chicken: '🍗',
  fish: '🐟',
  seafood: '🦐',
  tofu: '🧈',
  egg: '🥚',
  none: '🥦',
};

function ResultRow({ hit, fav }: { hit: SearchHit; fav: boolean }) {
  const { recipeHref } = useMeal();
  const r = hit.recipe;
  const meals = r.meals.map((m) => (m === 'breakfast' ? '아침' : '저녁')).join('·');
  return (
    <PressableScale
      onPress={() => router.push(recipeHref(r.id) as never)}
      accessibilityRole="link"
      accessibilityLabel={`${r.title} 레시피 보기`}
      scaleTo={0.985}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 10 }}
    >
      <View>
        <Photo {...recipeVisual(r.id)} tint={colors.tile} emojiSize={36} radius={18} style={{ width: 76, height: 76 }} />
        {fav ? (
          <View style={{ position: 'absolute', top: 4, right: 4, width: 22, height: 22, borderRadius: 11, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="heart" size={12} color={colors.red} />
          </View>
        ) : null}
      </View>
      <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
        <Text style={{ fontSize: 16, lineHeight: 21, fontWeight: '800', color: colors.ink }} numberOfLines={1}>
          {r.title}
        </Text>
        <Text style={type.caption} numberOfLines={1}>
          ⏱ {r.minutes}분 · {meals} · {proteinChip(r.protein)} · {r.nutrition.kcal}kcal
        </Text>
        {!hit.fits ? (
          <Text style={{ fontSize: 12, fontWeight: '700', color: colors.warn }} numberOfLines={1}>
            {hit.warn.length
              ? `⚠ ${hit.warn.join('·')} 알레르기 주의`
              : hit.dislike.length
                ? `안 먹는 음식: ${hit.dislike.join(', ')}`
                : '⚠ 우리 가족 나이에 안 맞아요'}
          </Text>
        ) : r.split ? (
          <Text style={{ fontSize: 12, fontWeight: '700', color: colors.green }} numberOfLines={1}>
            🥄 아기 몫 덜어내기
          </Text>
        ) : null}
      </View>
      <Icon name="chevron-forward" size={18} color={colors.muted} />
    </PressableScale>
  );
}

export function SearchScreen() {
  const { members, favorites } = useMeal();
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);
  const [filter, setFilter] = useState<SearchFilter>({ familyOnly: true });
  const input = useRef<{ focus: () => void } | null>(null);

  const hits = useMemo(() => searchRecipes(query, filter, members), [query, filter, members]);
  // 가족 필터 때문에 숨겨진 메뉴 수
  const hidden = useMemo(
    () => (filter.familyOnly ? searchRecipes(query, { ...filter, familyOnly: false }, members).length - hits.length : 0),
    [query, filter, members, hits.length],
  );
  const toggle = <K extends keyof SearchFilter>(key: K, value: SearchFilter[K]) =>
    setFilter((f) => ({ ...f, [key]: f[key] === value ? undefined : value }));
  const filtered = !!(filter.meal || filter.protein || filter.quick);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
      {/* 검색창 */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, paddingTop: 6, paddingBottom: 10, maxWidth: 720, width: '100%', alignSelf: 'center' }}>
        <IconButton
          name="arrow-back"
          label="뒤로"
          color={colors.ink}
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/' as never))}
        />
        <View
          style={{
            flex: 1,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            backgroundColor: focused ? colors.bg : colors.tile,
            borderWidth: 1.5,
            borderColor: focused ? colors.ink : colors.tile,
            borderRadius: 999,
            paddingHorizontal: 14,
            minHeight: 46,
          }}
        >
          <Icon name="search" size={18} color={colors.ink} />
          <TextInput
            ref={input as never}
            value={query}
            onChangeText={setQuery}
            autoFocus
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            placeholder="메뉴, 재료 검색 (예: 두부, ㄷㅂ)"
            placeholderTextColor={colors.faint}
            returnKeyType="search"
            accessibilityLabel="메뉴 검색"
            // 웹 기본 포커스 테두리 대신 검색창 전체 테두리로 보여 줍니다.
            style={[{ flex: 1, minWidth: 0, fontSize: 16, color: colors.ink, paddingVertical: 10 }, { outlineWidth: 0 } as never]}
          />
          {query ? (
            <Pressable
              onPress={() => {
                setQuery('');
                input.current?.focus();
              }}
              accessibilityRole="button"
              accessibilityLabel="검색어 지우기"
              hitSlop={10}
            >
              <Icon name="close-circle" size={20} color={colors.faint} />
            </Pressable>
          ) : null}
        </View>
      </View>

      {/* 조건: 가로로 넘기는 칩 */}
      <View style={{ maxWidth: 720, width: '100%', alignSelf: 'center' }}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingHorizontal: 20, gap: 8, paddingBottom: 12, alignItems: 'center' }}
        >
          <Chip label="✓ 우리 가족 OK" selected={!!filter.familyOnly} onPress={() => setFilter((f) => ({ ...f, familyOnly: !f.familyOnly }))} />
          <Chip label="20분 이하" selected={filter.quick === 20} onPress={() => toggle('quick', 20)} />
          {MEALS.map(([m, label]) => (
            <Chip key={m} label={label} selected={filter.meal === m} onPress={() => toggle('meal', m)} />
          ))}
          {PROTEINS.map((p) => (
            <ThumbChip key={p} emoji={PROTEIN_EMOJI[p]} label={proteinChip(p)} selected={filter.protein === p} onPress={() => toggle('protein', p)} />
          ))}
        </ScrollView>
      </View>
      <View style={{ height: 1, backgroundColor: colors.line }} />

      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 14, paddingBottom: 40, maxWidth: 720, width: '100%', alignSelf: 'center' }}
      >
        {!query ? (
          <View style={{ marginBottom: 14 }}>
            <Text style={[type.label, { marginBottom: 10 }]}>이런 걸 많이 찾아요</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {SEARCH_SUGGESTIONS.map((s) => (
                <Pressable
                  key={s}
                  onPress={() => setQuery(s)}
                  accessibilityRole="button"
                  style={({ pressed }) => ({
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 4,
                    borderWidth: 1,
                    borderColor: colors.line,
                    backgroundColor: pressed ? colors.surface : colors.bg,
                    borderRadius: 999,
                    paddingHorizontal: 12,
                    minHeight: 36,
                  })}
                >
                  <Icon name="search" size={13} color={colors.muted} />
                  <Text style={{ fontSize: 14, fontWeight: '700', color: colors.ink }}>{s}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        ) : null}

        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
          <Text style={type.title} accessibilityRole="header" accessibilityLiveRegion="polite">
            {query ? `‘${query.trim()}’ ` : filtered ? '' : '전체 '}메뉴 {hits.length}개
          </Text>
          {hidden > 0 ? (
            <Pressable onPress={() => setFilter((f) => ({ ...f, familyOnly: false }))} accessibilityRole="button" hitSlop={8}>
              <Text style={{ fontSize: 13, fontWeight: '700', color: colors.muted, textDecorationLine: 'underline' }}>
                가족에게 안 맞는 {hidden}개 더 보기
              </Text>
            </Pressable>
          ) : null}
        </View>

        {hits.length ? (
          <View style={{ marginTop: 4 }}>
            {hits.map((h, i) => (
              <View key={h.recipe.id} style={i ? { borderTopWidth: 1, borderTopColor: colors.line } : null}>
                <ResultRow hit={h} fav={favorites.includes(h.recipe.id)} />
              </View>
            ))}
          </View>
        ) : (
          <View style={{ alignItems: 'center', paddingVertical: 48, gap: 8 }}>
            <Text style={{ fontSize: 44 }} accessibilityElementsHidden>
              🍽️
            </Text>
            <Text style={type.label}>찾는 메뉴가 없어요</Text>
            <Text style={[type.caption, { textAlign: 'center' }]}>
              다른 재료 이름으로 찾아보거나{filtered ? ', 위의 조건을 풀어 보세요.' : ' 띄어쓰기를 줄여 보세요.'}
            </Text>
            {filtered ? (
              <Pressable
                onPress={() => setFilter((f) => ({ familyOnly: f.familyOnly }))}
                accessibilityRole="button"
                style={({ pressed }) => ({ marginTop: 8, backgroundColor: pressed ? '#333' : colors.ink, borderRadius: 999, paddingHorizontal: 16, minHeight: 40, justifyContent: 'center' })}
              >
                <Text style={{ color: '#fff', fontSize: 14, fontWeight: '800' }}>조건 모두 풀기</Text>
              </Pressable>
            ) : null}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
