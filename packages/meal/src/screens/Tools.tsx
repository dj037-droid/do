import { router } from 'expo-router';
import React from 'react';
import { Linking, Pressable, Text, View } from 'react-native';
import { Card, colors, Icon, Muted, Screen, SectionTitle, Title, type } from '@woorizip/ui';
import { AFFILIATE_NOTICE } from '../shop';
import { KITS, TOOLS, toolsFor, toolUrl, type Tool } from '../tools';
import type { Recipe } from '../types';

/** 경제적 이해관계 표시 (공정위 추천·보증 심사지침, 쿠팡 파트너스 약관). 도구 목록 맨 앞에 늘 보여 줍니다. */
export function AdNotice() {
  return (
    <View
      accessibilityRole="summary"
      style={{ borderWidth: 1.5, borderColor: colors.red, backgroundColor: colors.redSoft, borderRadius: 12, padding: 12, gap: 4, marginBottom: 8 }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View style={{ backgroundColor: colors.red, borderRadius: 6, paddingHorizontal: 7, paddingVertical: 2 }}>
          <Text style={{ color: '#fff', fontSize: 12, fontWeight: '900' }}>광고</Text>
        </View>
        <Text style={{ fontSize: 12, fontWeight: '800', color: colors.red }}>쿠팡 파트너스</Text>
      </View>
      <Text style={{ fontSize: 14, lineHeight: 20, fontWeight: '800', color: colors.ink }}>{AFFILIATE_NOTICE}</Text>
    </View>
  );
}

export function ToolRow({ tool, first }: { tool: Tool; first?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingVertical: 6, borderTopWidth: first ? 0 : 1, borderTopColor: colors.line }}>
      <Text style={{ fontSize: 22, width: 30, textAlign: 'center' }}>{tool.emoji}</Text>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ fontSize: 15, fontWeight: '700', color: colors.ink }}>{tool.name}</Text>
        <Muted numberOfLines={2}>{tool.why}</Muted>
      </View>
      {/* 링크 바로 옆에도 '광고'를 표시합니다 */}
      <Pressable
        onPress={() => Linking.openURL(toolUrl(tool))}
        accessibilityRole="link"
        accessibilityLabel={`광고 링크: ${tool.name} 쿠팡에서 보기`}
        hitSlop={4}
        style={({ pressed }) => ({
          minWidth: 56,
          minHeight: 44,
          borderRadius: 12,
          alignItems: 'center',
          justifyContent: 'center',
          paddingHorizontal: 8,
          backgroundColor: pressed ? colors.line : colors.surface,
        })}
      >
        <Text style={{ fontSize: 12, fontWeight: '800', color: colors.ink }}>🛒 쿠팡</Text>
        <Text style={{ fontSize: 10, fontWeight: '800', color: colors.red }}>광고</Text>
      </Pressable>
    </View>
  );
}

/** 레시피 화면: 이 요리에 쓰면 편한 도구 */
export function RecipeTools({ recipe }: { recipe: Recipe }) {
  const tools = toolsFor(recipe);
  return (
    <View style={{ marginBottom: 16 }}>
      <SectionTitle>이 요리에 쓰면 편한 도구</SectionTitle>
      <AdNotice />
      <Card>
        {tools.map((t, i) => (
          <ToolRow key={t.name} tool={t} first={i === 0} />
        ))}
      </Card>
      <KitLink />
    </View>
  );
}

/** 「이유식·아이 식사 준비물」 페이지로 가는 줄 */
export function KitLink() {
  return (
    <Pressable
      onPress={() => router.push('/kit')}
      accessibilityRole="link"
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        minHeight: 48,
        marginTop: 10,
        paddingHorizontal: 14,
        borderRadius: 14,
        backgroundColor: pressed ? colors.line : colors.surface,
      })}
    >
      <Text style={{ fontSize: 18 }}>👶</Text>
      <Text style={[type.label, { flex: 1 }]}>이유식·아이 식사 준비물 모아 보기</Text>
      <Icon name="chevron-forward" size={18} color={colors.muted} />
    </Pressable>
  );
}

/** 이유식·아이 식사 준비물: 시기별로 정말 쓰는 것만 */
export function KitScreen() {
  return (
    <Screen>
      <Title sub="시기별로 정말 쓰는 것만 골랐어요">이유식·아이 식사 준비물</Title>
      <AdNotice />
      {KITS.map((kit) => (
        <View key={kit.id}>
          <SectionTitle>
            {kit.title} · {kit.when}
          </SectionTitle>
          <Card>
            {kit.tools.map((id, i) => (
              <ToolRow key={id} tool={TOOLS[id]} first={i === 0} />
            ))}
          </Card>
        </View>
      ))}
      <Muted style={{ marginTop: 16 }}>
        [🛒 쿠팡 · 광고] 버튼을 누를 때만 쿠팡으로 이동해요. 구매 가격은 똑같아요. 아기 용품은 연령 표시와 KC 인증을 꼭 확인해 주세요.
      </Muted>
    </Screen>
  );
}
