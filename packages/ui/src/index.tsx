import Ionicons from '@expo/vector-icons/Ionicons';
import React, { useRef } from 'react';
import {
  Animated,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type PressableProps,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

/**
 * 색상: 모든 글자 색은 배경 대비 4.5:1 이상(WCAG AA)을 맞췄습니다.
 * accent(밝은 주황)는 장식용 면적에만 쓰고 글자·버튼에는 primary를 씁니다.
 */
export const colors = {
  primary: '#C24A15',
  primarySoft: '#FFF0E8',
  accent: '#FF7A45',
  bg: '#FFF8F2',
  card: '#FFFFFF',
  text: '#2B2118',
  muted: '#6E5F53',
  line: '#EFE3D7',
  green: '#1F7A52',
  greenSoft: '#E5F4EC',
  warn: '#B23A1E',
  warnSoft: '#FDECE7',
};

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 };
export const radius = { sm: 10, md: 14, lg: 20 };

export const type = StyleSheet.create({
  display: { fontSize: 28, lineHeight: 34, fontWeight: '800', letterSpacing: -0.6, color: colors.text },
  title: { fontSize: 19, lineHeight: 25, fontWeight: '700', letterSpacing: -0.3, color: colors.text },
  body: { fontSize: 15, lineHeight: 22, color: colors.text },
  label: { fontSize: 15, lineHeight: 20, fontWeight: '600', color: colors.text },
  caption: { fontSize: 13, lineHeight: 18, color: colors.muted },
});

export type IconName = React.ComponentProps<typeof Ionicons>['name'];
export function Icon({ name, size = 18, color = colors.text }: { name: IconName; size?: number; color?: string }) {
  return <Ionicons name={name} size={size} color={color} />;
}

const useNative = Platform.OS !== 'web';

/**
 * 누르는 순간 살짝 줄어들었다가 스프링으로 돌아오는 Pressable.
 * 손가락 아래에서 "눌렸다"는 감각을 주되, 0.97 정도로 절제합니다.
 */
export function PressableScale({
  children,
  style,
  scaleTo = 0.97,
  ...rest
}: Omit<PressableProps, 'style' | 'children'> & {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  scaleTo?: number;
}) {
  const scale = useRef(new Animated.Value(1)).current;
  const to = (v: number, fast: boolean) =>
    Animated.spring(scale, {
      toValue: v,
      useNativeDriver: useNative,
      speed: fast ? 50 : 30,
      bounciness: fast ? 0 : 4,
    }).start();

  return (
    <Pressable
      {...rest}
      onPressIn={(e) => {
        to(scaleTo, true);
        rest.onPressIn?.(e);
      }}
      onPressOut={(e) => {
        to(1, false);
        rest.onPressOut?.(e);
      }}
    >
      <Animated.View style={[style, { transform: [{ scale }] }]}>{children}</Animated.View>
    </Pressable>
  );
}

export function Screen({ children, scroll = true }: { children: React.ReactNode; scroll?: boolean }) {
  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      {scroll ? (
        <ScrollView contentContainerStyle={styles.screenContent} showsVerticalScrollIndicator={false}>
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.screenContent, { flex: 1 }]}>{children}</View>
      )}
    </SafeAreaView>
  );
}

export function Title({ children, sub }: { children: React.ReactNode; sub?: string }) {
  return (
    <View style={{ marginTop: space.sm, marginBottom: space.xl }}>
      {sub ? <Text style={[type.caption, { fontWeight: '600', marginBottom: 6 }]}>{sub}</Text> : null}
      <Text style={type.display} accessibilityRole="header">
        {children}
      </Text>
    </View>
  );
}

export function SectionTitle({
  children,
  icon,
  action,
}: {
  children: React.ReactNode;
  icon?: IconName;
  action?: { label: string; icon?: IconName; onPress: () => void };
}) {
  return (
    <View style={styles.sectionRow}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        {icon ? <Icon name={icon} size={18} color={colors.primary} /> : null}
        <Text style={type.title} accessibilityRole="header">
          {children}
        </Text>
      </View>
      {action ? <TextButton {...action} /> : null}
    </View>
  );
}

/** 글자만 있는 버튼. 터치 영역은 최소 44pt를 보장합니다. */
export function TextButton({ label, icon, onPress }: { label: string; icon?: IconName; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.textButton, pressed && { opacity: 0.6 }]}
    >
      {icon ? <Icon name={icon} size={16} color={colors.primary} /> : null}
      <Text style={{ color: colors.primary, fontWeight: '700', fontSize: 14 }}>{label}</Text>
    </Pressable>
  );
}

export function IconButton({
  name,
  onPress,
  label,
  color = colors.muted,
}: {
  name: IconName;
  onPress: () => void;
  label: string;
  color?: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.iconButton, pressed && { backgroundColor: colors.primarySoft }]}
    >
      <Icon name={name} size={20} color={color} />
    </Pressable>
  );
}

export function Card({
  children,
  style,
  onPress,
  accessibilityLabel,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  accessibilityLabel?: string;
}) {
  if (onPress) {
    return (
      <PressableScale
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        style={[styles.card, style]}
      >
        {children}
      </PressableScale>
    );
  }
  return <View style={[styles.card, style]}>{children}</View>;
}

/** 음식 이모지를 부드러운 색 타일 위에 올려 아이콘처럼 보이게 합니다. */
export function Thumb({ emoji, size = 52 }: { emoji: string; size?: number }) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.3,
        backgroundColor: colors.primarySoft,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text style={{ fontSize: size * 0.52 }}>{emoji}</Text>
    </View>
  );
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
  const [fg, bg] = {
    primary: [colors.primary, colors.primarySoft],
    green: [colors.green, colors.greenSoft],
    warn: [colors.warn, colors.warnSoft],
  }[tone];
  const interactive = !!onPress;
  return (
    <Pressable
      onPress={onPress}
      disabled={!interactive}
      accessibilityRole={interactive ? 'checkbox' : undefined}
      accessibilityState={interactive ? { checked: !!selected } : undefined}
      style={({ pressed }) => [
        styles.chip,
        interactive && { minHeight: 36 },
        selected
          ? { backgroundColor: fg, borderColor: fg }
          : interactive
            ? { backgroundColor: colors.card, borderColor: colors.line }
            : { backgroundColor: bg, borderColor: bg },
        pressed && { opacity: 0.75 },
      ]}
    >
      <Text style={[styles.chipText, { color: selected ? '#fff' : interactive ? colors.text : fg }]}>{label}</Text>
    </Pressable>
  );
}

export function Button({
  label,
  onPress,
  variant = 'solid',
  icon,
  style,
}: {
  label: string;
  onPress: () => void;
  variant?: 'solid' | 'outline';
  icon?: IconName;
  style?: StyleProp<ViewStyle>;
}) {
  const solid = variant === 'solid';
  const fg = solid ? '#fff' : colors.primary;
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      style={[
        styles.button,
        solid ? { backgroundColor: colors.primary } : { borderWidth: 1.5, borderColor: colors.line, backgroundColor: colors.card },
        style,
      ]}
    >
      {icon ? <Icon name={icon} size={18} color={fg} /> : null}
      <Text style={[styles.buttonText, { color: fg }]}>{label}</Text>
    </PressableScale>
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
    <Text style={[type.caption, style]} numberOfLines={numberOfLines}>
      {children}
    </Text>
  );
}

export function Notice({
  children,
  tone = 'warn',
  icon,
  title,
}: {
  children: React.ReactNode;
  tone?: 'warn' | 'green';
  icon?: IconName;
  title?: string;
}) {
  const bg = tone === 'warn' ? colors.warnSoft : colors.greenSoft;
  const fg = tone === 'warn' ? colors.warn : colors.green;
  return (
    <View style={[styles.notice, { backgroundColor: bg }]}>
      {icon ? <Icon name={icon} size={18} color={fg} /> : null}
      <View style={{ flex: 1 }}>
        {title ? <Text style={{ color: fg, fontWeight: '700', fontSize: 14, marginBottom: 2 }}>{title}</Text> : null}
        <Text style={{ color: fg, fontSize: 14, lineHeight: 20 }}>{children}</Text>
      </View>
    </View>
  );
}

export function Divider() {
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: colors.line, marginVertical: 2 }} />;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  screenContent: { padding: 20, paddingBottom: 48, maxWidth: 640, width: '100%', alignSelf: 'center' },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: space.xl,
    marginBottom: space.md,
  },
  textButton: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 44, paddingHorizontal: 4 },
  iconButton: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: space.lg,
    marginBottom: space.md,
    shadowColor: '#5A3A1E',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 1,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    justifyContent: 'center',
  },
  chipText: { fontSize: 13, fontWeight: '600' },
  button: {
    minHeight: 52,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  buttonText: { fontSize: 16, fontWeight: '700' },
  notice: { flexDirection: 'row', gap: 10, borderRadius: radius.md, padding: 14, marginBottom: space.md },
});
