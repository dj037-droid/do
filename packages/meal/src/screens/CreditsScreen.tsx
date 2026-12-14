import React from 'react';
import { Linking, Pressable, Text, View } from 'react-native';
import { Card, colors, Divider, Muted, Screen, Title, type } from '@woorizip/ui';
import { PHOTO_CREDITS } from '../photos';
import { recipeById } from '../recipes';

/** 사진 출처: CC 라이선스 사진의 작가·라이선스·원본 주소 */
export function CreditsScreen() {
  const list = Object.entries(PHOTO_CREDITS)
    .map(([id, c]) => ({ id, c, title: recipeById(id)?.title ?? id }))
    .sort((a, b) => a.title.localeCompare(b.title, 'ko'));
  return (
    <Screen>
      <Title sub="메뉴 사진은 위키미디어 공용(Wikimedia Commons)의 자유 이용 사진이에요. 화면에 맞게 잘라내고 색을 조금 보정했어요. 누르면 원본을 볼 수 있어요.">
        사진 출처
      </Title>
      <Card style={{ paddingVertical: 4 }}>
        {list.map(({ id, c, title }, i) => (
          <View key={id}>
            {i > 0 ? <Divider /> : null}
            <Pressable
              onPress={() => Linking.openURL(c.url)}
              accessibilityRole="link"
              style={({ pressed }) => [{ paddingVertical: 10, gap: 2 }, pressed && { opacity: 0.6 }]}
            >
              <Text style={type.label}>{title}</Text>
              <Muted numberOfLines={2}>
                {c.artist} · {c.license}
                {c.cropped ? ' · 잘라내고 색 보정' : ''}
              </Muted>
              <Text
                onPress={() => Linking.openURL(c.licenseUrl)}
                accessibilityRole="link"
                style={{ fontSize: 12, color: colors.primary, fontWeight: '700' }}
              >
                라이선스 보기
              </Text>
              <Text style={{ fontSize: 12, color: colors.muted }} numberOfLines={1}>
                {c.title}
              </Text>
            </Pressable>
          </View>
        ))}
      </Card>
      <Muted style={{ marginTop: 12 }}>
        CC BY·CC BY-SA 라이선스 사진은 작가 표기 조건으로 쓰고 있어요. CC BY-SA 사진을 수정한 이미지는 같은 CC BY-SA 라이선스로 제공됩니다. CC0 사진은 출처 표기 의무가 없지만 함께 적었어요.
      </Muted>
    </Screen>
  );
}
