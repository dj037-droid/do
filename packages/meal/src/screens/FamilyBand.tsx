import React from 'react';
import { Text, View } from 'react-native';
import { colors, Icon } from '@woorizip/ui';
import { ALLERGEN_LABEL } from '../recipes';
import { adaptations, eatsMeals, serveKind } from '../logic';
import { DISLIKE_LABEL, dislikedBy } from '../dislikes';
import type { Member, Recipe } from '../types';

/**
 * "한 냄비로 온 가족" 띠. 이 앱의 정체성(덜어내기)을 보여 주는 요소입니다.
 * 덜어내기, 재료 바꾸기, 따로 준비가 필요한 가족을 한곳에 모읍니다.
 */
export function FamilyBand({ recipe, members }: { recipe: Recipe; members: Member[] }) {
  const splitters = members.filter((m) => serveKind(recipe, m) === 'split');
  const separate = members.filter((m) => serveKind(recipe, m) === 'allergy');
  // 덜어내도 아직 이른 아기 (예: 9개월부터인 메뉴에 8개월 아기)
  const tooEarly = members.filter((m) => serveKind(recipe, m) === 'not-suitable');
  const adapts = members.flatMap((m) => adaptations(recipe, m).map((a) => ({ m, a })));
  const dislikes = dislikedBy(recipe, members.filter(eatsMeals));
  const allTogether = separate.length === 0 && tooEarly.length === 0 && dislikes.length === 0;

  const lines: { icon: 'leaf' | 'swap-horizontal' | 'alert-circle'; text: string; tone: string }[] = [];
  if (splitters.length && recipe.split) {
    lines.push({
      icon: 'leaf',
      text: `${splitters.map((m) => m.name).join(', ')} 몫은 ${recipe.split.afterStep + 1}단계 뒤 간하기 전에 덜어내요`,
      tone: colors.green,
    });
  }
  const seen = new Set<string>();
  for (const { a } of adapts) {
    if (seen.has(a.allergen)) continue;
    seen.add(a.allergen);
    lines.push({ icon: 'swap-horizontal', text: `${ALLERGEN_LABEL[a.allergen]} 알레르기: ${a.how}`, tone: colors.green });
  }
  if (tooEarly.length) {
    lines.push({
      icon: 'alert-circle',
      text: `${tooEarly.map((m) => m.name).join(', ')}에게는 아직 이른 메뉴예요${recipe.split?.babyFromMonths ? ` (생후 ${recipe.split.babyFromMonths}개월부터)` : ''}. 따로 준비해 주세요`,
      tone: colors.warn,
    });
  }
  for (const { member, keys } of dislikes) {
    lines.push({
      icon: 'alert-circle',
      text: `${member.name}은(는) ${keys.map((k) => DISLIKE_LABEL[k]).join('·')}을(를) 안 먹어요. 빼고 만들거나 따로 챙겨 주세요`,
      tone: colors.warn,
    });
  }
  if (separate.length) {
    lines.push({
      icon: 'alert-circle',
      text: `${separate.map((m) => m.name).join(', ')}은(는) 알레르기 재료가 있어 따로 준비해 주세요`,
      tone: colors.warn,
    });
  }

  return (
    <View
      style={{
        backgroundColor: allTogether ? colors.tile : colors.warnSoft,
        borderRadius: 18,
        padding: 14,
        gap: 6,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Icon name={allTogether ? 'people' : 'people-outline'} size={16} color={allTogether ? colors.green : colors.warn} />
        <Text style={{ fontSize: 14, fontWeight: '700', color: allTogether ? colors.ink : colors.warn }}>
          {allTogether ? '한 냄비로 온 가족' : '가족 일부는 따로'}
        </Text>
      </View>
      {lines.length === 0 ? (
        <Text style={{ fontSize: 14, lineHeight: 20, color: colors.muted }}>온 가족이 같은 음식을 그대로 먹어요</Text>
      ) : (
        lines.map((l, i) => (
          <View key={i} style={{ flexDirection: 'row', gap: 6 }}>
            <View style={{ paddingTop: 2 }}>
              <Icon name={l.icon} size={14} color={l.tone} />
            </View>
            <Text style={{ flex: 1, fontSize: 14, lineHeight: 20, color: l.tone === colors.green ? colors.text : l.tone }}>{l.text}</Text>
          </View>
        ))
      )}
    </View>
  );
}
