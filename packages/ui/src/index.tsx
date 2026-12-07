import React from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export const colors = {
  primary: '#FF7A45',
  primarySoft: '#FFE9DE',
  bg: '#FFF8F2',
  card: '#FFFFFF',
  text: '#2B2118',
  muted: '#8A7A6D',
  line: '#F0E4D8',
  green: '#2F9E6B',
  greenSoft: '#E3F5EC',
  warn: '#C2410C',
  warnSoft: '#FFF1E6',
};

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 };

export function Screen({
  children,
  scroll = true,
}: {
  children: React.ReactNode;
  scroll?: boolean;
}) {
  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      {scroll ? (
        <ScrollView contentContainerStyle={styles.screenContent}>{children}</ScrollView>
      ) : (
        <View style={[styles.screenContent, { flex: 1 }]}>{children}</View>
      )}
    </SafeAreaView>
  );
}

export function Title({ children, sub }: { children: React.ReactNode; sub?: string }) {
  return (
    <View style={{ marginBottom: space.lg }}>
      <Text style={styles.title}>{children}</Text>
      {sub ? <Text style={styles.sub}>{sub}</Text> : null}
    </View>
  );
}

export function SectionTitle({ children }: { children: React.ReactNode }) {
  return <Text style={styles.section}>{children}</Text>;
}

export function Card({
  children,
  style,
  onPress,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
}) {
  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [styles.card, pressed && { opacity: 0.85 }, style]}
      >
        {children}
      </Pressable>
    );
  }
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Chip({
  label,
  selected,
  onPress,
  tone = 'primary',
}: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  tone?: 'primary' | 'green' | 'warn';
}) {
  const palette = {
    primary: [colors.primary, colors.primarySoft],
    green: [colors.green, colors.greenSoft],
    warn: [colors.warn, colors.warnSoft],
  }[tone];
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={[
        styles.chip,
        selected
          ? { backgroundColor: palette[0], borderColor: palette[0] }
          : { backgroundColor: onPress ? colors.card : palette[1], borderColor: onPress ? colors.line : palette[1] },
      ]}
    >
      <Text style={[styles.chipText, { color: selected ? '#fff' : onPress ? colors.text : palette[0] }]}>
        {label}
      </Text>
    </Pressable>
  );
}

export function Button({
  label,
  onPress,
  variant = 'solid',
  style,
}: {
  label: string;
  onPress: () => void;
  variant?: 'solid' | 'outline';
  style?: StyleProp<ViewStyle>;
}) {
  const solid = variant === 'solid';
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        solid ? { backgroundColor: colors.primary } : { borderWidth: 1, borderColor: colors.primary },
        pressed && { opacity: 0.8 },
        style,
      ]}
    >
      <Text style={[styles.buttonText, { color: solid ? '#fff' : colors.primary }]}>{label}</Text>
    </Pressable>
  );
}

export function Row({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: space.sm }, style]}>{children}</View>;
}

export function Muted({
  children,
  style,
  numberOfLines,
}: {
  children: React.ReactNode;
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
}) {
  return (
    <Text style={[styles.muted, style]} numberOfLines={numberOfLines}>
      {children}
    </Text>
  );
}

export function Notice({ children, tone = 'warn' }: { children: React.ReactNode; tone?: 'warn' | 'green' }) {
  const bg = tone === 'warn' ? colors.warnSoft : colors.greenSoft;
  const fg = tone === 'warn' ? colors.warn : colors.green;
  return (
    <View style={[styles.notice, { backgroundColor: bg }]}>
      <Text style={{ color: fg, fontSize: 13, lineHeight: 19 }}>{children}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  screenContent: { padding: space.lg, paddingBottom: 40, maxWidth: 720, width: '100%', alignSelf: 'center' },
  title: { fontSize: 24, fontWeight: '800', color: colors.text },
  sub: { fontSize: 14, color: colors.muted, marginTop: 4 },
  section: { fontSize: 17, fontWeight: '700', color: colors.text, marginTop: space.lg, marginBottom: space.sm },
  card: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: space.lg,
    marginBottom: space.md,
    borderWidth: 1,
    borderColor: colors.line,
  },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, borderWidth: 1 },
  chipText: { fontSize: 13, fontWeight: '600' },
  button: { paddingVertical: 14, borderRadius: 12, alignItems: 'center' },
  buttonText: { fontSize: 15, fontWeight: '700' },
  muted: { fontSize: 13, color: colors.muted },
  notice: { borderRadius: 12, padding: space.md, marginBottom: space.md },
});
