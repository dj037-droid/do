import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text as RNText,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Icon as BaseIcon, PressableScale, useReducedMotion, type IconName } from '@woorizip/ui';

export { PressableScale, useReducedMotion, type IconName };

/**
 * 우리아이 하루 테마: 부모가 매일 보는 "조용한 일정표".
 * - 밝은 회색 바탕 + 흰 카드, 거의 검정 글자, 차분한 초록 하나만 강조색으로 씁니다.
 * - 글꼴은 Pretendard 한 가족(보통·중간 굵기·굵게)만 씁니다.
 * - 글자색은 모두 바탕 대비 4.5:1 이상입니다.
 * - 예전 화면 코드가 그대로 돌도록 lime·pink·gold 같은 옛 이름도 새 색으로 이어 둡니다.
 */
export const colors = {
  bg: '#F3F4F6',
  glowTop: '#F3F4F6',
  card: '#FFFFFF',
  surface: '#F1F3F5',
  line: '#E5E7EB',
  primary: '#12805C',
  primarySoft: '#E6F4EE',
  primaryInk: '#0B5C42',
  lime: '#12805C',
  pink: '#12805C',
  cyan: '#2F6FB2',
  gold: '#FFF1CC',
  mint: '#12805C',
  ink: '#17191C',
  text: '#17191C',
  muted: '#5B616B',
  faint: '#6E747E',
  warn: '#C8283C',
  warnSoft: '#FDECEE',
  placeholder: '#9EA4AC',
};

/** 글꼴 이름 (앱이 처음 켜질 때 불러옵니다) */
export const FONT = {
  regular: 'Pretendard-Regular',
  semibold: 'Pretendard-SemiBold',
  bold: 'Pretendard-Bold',
} as const;

/** 제목 글꼴 = Pretendard 굵게 */
export const DISPLAY = FONT.bold as string;

const familyFor = (w: TextStyle['fontWeight']) => {
  const n = w === 'bold' ? 700 : w == null || w === 'normal' ? 400 : Number(w);
  return n >= 700 ? FONT.bold : n >= 500 ? FONT.semibold : FONT.regular;
};

/**
 * 글자. fontWeight를 Pretendard의 굵기별 글꼴로 바꿔 줍니다
 * (안드로이드는 굵기만으로 글꼴을 고르지 못해서).
 */
export function Text({ style, ...rest }: React.ComponentProps<typeof RNText>) {
  const flat = (StyleSheet.flatten(style) ?? {}) as TextStyle;
  const fam = flat.fontFamily ?? familyFor(flat.fontWeight);
  return <RNText {...rest} style={[style, { fontFamily: fam, fontWeight: 'normal' }]} />;
}

const NUM: TextStyle = { fontVariant: ['tabular-nums'] };

export const type = StyleSheet.create({
  display: { fontFamily: FONT.bold, fontSize: 26, lineHeight: 34, letterSpacing: -0.6, color: colors.text },
  title: { fontFamily: FONT.bold, fontSize: 18, lineHeight: 26, letterSpacing: -0.3, color: colors.text },
  numeral: { fontFamily: FONT.bold, fontSize: 32, lineHeight: 38, letterSpacing: -0.6, color: colors.text, ...NUM },
  body: { fontFamily: FONT.regular, fontSize: 15, lineHeight: 23, letterSpacing: -0.1, color: colors.text },
  label: { fontFamily: FONT.semibold, fontSize: 15, lineHeight: 21, letterSpacing: -0.1, color: colors.text },
  caption: { fontFamily: FONT.regular, fontSize: 13, lineHeight: 19, color: colors.muted },
  num: NUM,
});

const isWeb = Platform.OS === 'web';
const easeOut = Easing.bezier(0.23, 1, 0.32, 1);

export function Icon({ name, size = 18, color = colors.text }: { name: IconName; size?: number; color?: string }) {
  return <BaseIcon name={name} size={size} color={color} />;
}

/** 화면 틀. 평평한 회색 바탕, 아래는 탭 막대만큼 비워 둡니다. */
export function Screen({
  children,
  footer,
  scrollEnabled = true,
  stickyHeaderIndices,
  noTabs = false,
}: {
  children: React.ReactNode;
  footer?: React.ReactNode;
  scrollEnabled?: boolean;
  /** 스크롤해도 위에 붙어 있을 자식 순서 (예: 요일 줄) */
  stickyHeaderIndices?: number[];
  /** 아래 탭 막대가 없는 화면: 아래 버튼을 바닥에 붙이고 그만큼 내용 아래를 비웁니다 */
  noTabs?: boolean;
}) {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
      <ScrollView contentContainerStyle={[styles.content, footer ? { paddingBottom: noTabs ? 170 : 110 } : null]} showsVerticalScrollIndicator={false} scrollEnabled={scrollEnabled} stickyHeaderIndices={stickyHeaderIndices}>
        {children}
      </ScrollView>
      {footer ? (
        <View pointerEvents="box-none" style={[styles.footer, noTabs && { bottom: 0, paddingBottom: 24, paddingTop: 12, backgroundColor: colors.bg }]}>
          <View style={styles.footerInner}>{footer}</View>
        </View>
      ) : null}
    </SafeAreaView>
  );
}

export function Title({ children, sub }: { children: React.ReactNode; sub?: string }) {
  return (
    <View style={{ marginTop: 12, marginBottom: 20 }}>
      <Text style={type.display} accessibilityRole="header">
        {children}
      </Text>
      {sub ? <Text style={[type.body, { color: colors.muted, marginTop: 4 }]}>{sub}</Text> : null}
    </View>
  );
}

export function SectionTitle({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 28, marginBottom: 10, minHeight: 28 }}>
      <Text style={[type.title, { flexShrink: 1 }]} accessibilityRole="header">
        {children}
      </Text>
      {right}
    </View>
  );
}

export function Card({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

const PANELS = {
  violet: colors.ink,
  blue: colors.primary,
  night: colors.primarySoft,
} as const;

/** 눈에 띄어야 하는 판 하나 (다음 일정, 요약). 진한 단색 면 위에 흰 글자를 올립니다. */
export function Glow({
  children,
  style,
  tone = 'violet',
}: {
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  tone?: keyof typeof PANELS;
}) {
  return <View style={[{ borderRadius: 20, padding: 20, backgroundColor: PANELS[tone] }, style]}>{children}</View>;
}
/** 예전 이름 호환 */
export const Wash = Glow;

/** 완료 표시 (예전 보석 자리). 초록 원 안의 체크. */
export function Gem({ size = 120, dim = false }: { size?: number; dim?: boolean; spin?: boolean }) {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: dim ? colors.surface : colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}
    >
      <Icon name="checkmark" size={size * 0.46} color={dim ? colors.faint : colors.primary} />
    </View>
  );
}

/** 동그란 아바타 */
export function Avatar({ emoji, size = 76, online = false }: { emoji: string; size?: number; online?: boolean }) {
  return (
    <View style={{ width: size, height: size }}>
      <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' }}>
        <RNText style={{ fontSize: size * 0.48, lineHeight: size * 0.6 }}>{emoji}</RNText>
      </View>
      {online ? (
        <View style={{ position: 'absolute', right: 1, bottom: 1, width: size * 0.22, height: size * 0.22, borderRadius: size, backgroundColor: colors.primary, borderWidth: 2, borderColor: colors.card }} />
      ) : null}
    </View>
  );
}

/** 작은 숫자 알약 */
export function Pill({ children, tone = 'dark' }: { children: React.ReactNode; tone?: 'dark' | 'light' | 'gold' }) {
  const [bg, fg] = { dark: [colors.surface, colors.text], light: ['rgba(255,255,255,0.16)', '#fff'], gold: [colors.primarySoft, colors.primaryInk] }[tone];
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: bg, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 }}>
      <Text style={[{ color: fg, fontSize: 13, fontWeight: '600' }, NUM]}>{children}</Text>
    </View>
  );
}

export function Badge({ label, tone = 'neutral' }: { label: string; tone?: 'neutral' | 'green' | 'brand' | 'warn' }) {
  const [fg, bg] = {
    neutral: [colors.muted, colors.surface],
    green: [colors.primaryInk, colors.primarySoft],
    brand: ['#fff', colors.ink],
    warn: [colors.warn, colors.warnSoft],
  }[tone];
  return (
    <View style={{ borderRadius: 6, paddingHorizontal: 7, paddingVertical: 3, backgroundColor: bg }}>
      <Text style={{ color: fg, fontSize: 12, lineHeight: 16, fontWeight: '600' }}>{label}</Text>
    </View>
  );
}

export function Chip({ label, selected, onPress }: { label: string; selected?: boolean; onPress?: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'checkbox' : undefined}
      accessibilityState={onPress ? { checked: !!selected } : undefined}
      style={({ pressed }) => [
        styles.chip,
        selected ? { backgroundColor: colors.ink, borderColor: colors.ink } : { backgroundColor: colors.card, borderColor: colors.line },
        pressed && { opacity: 0.7 },
      ]}
    >
      <Text style={{ fontSize: 14, fontWeight: '600', color: selected ? '#fff' : colors.text }}>{label}</Text>
    </Pressable>
  );
}

/**
 * 버튼.
 * - solid: 초록 바탕 + 흰 글자 (주요 동작)
 * - outline: 흰 바탕 + 테두리 (보조 동작)
 * - light: 흰 바탕 + 진한 글자 (진한 판 위에서 쓰는 버튼)
 * - ghost: 진한 판 위의 반투명 버튼
 */
export function Button({
  label,
  onPress,
  variant = 'solid',
  icon,
  style,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  variant?: 'solid' | 'outline' | 'light' | 'ghost';
  icon?: IconName;
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
}) {
  const fg = disabled ? colors.faint : variant === 'light' || variant === 'outline' ? colors.text : '#fff';
  const bg = disabled ? colors.surface : variant === 'solid' ? colors.primary : variant === 'ghost' ? 'rgba(255,255,255,0.14)' : colors.card;
  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      style={[styles.button, { backgroundColor: bg }, variant === 'outline' && { borderWidth: 1, borderColor: colors.line }, variant === 'ghost' && { borderWidth: 1, borderColor: 'rgba(255,255,255,0.35)' }, style]}
    >
      {icon ? <Icon name={icon} size={18} color={fg} /> : null}
      <Text style={{ fontSize: 16, fontWeight: '600', color: fg, letterSpacing: -0.2 }}>{label}</Text>
    </PressableScale>
  );
}

export function IconButton({ name, onPress, label, color = colors.muted }: { name: IconName; onPress: () => void; label: string; color?: string }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' }, pressed && { backgroundColor: colors.surface }]}
    >
      <Icon name={name} size={20} color={color} />
    </Pressable>
  );
}

export function Row({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 }, style]}>{children}</View>;
}

export function Muted({ children, style, numberOfLines }: { children: React.ReactNode; style?: StyleProp<TextStyle>; numberOfLines?: number }) {
  return (
    <Text style={[type.caption, style]} numberOfLines={numberOfLines}>
      {children}
    </Text>
  );
}

export function Divider() {
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: colors.line, marginVertical: 2 }} />;
}

/** 입력칸 공통 모양 */
export const inputStyle = {
  minHeight: 50,
  borderWidth: 1,
  borderColor: colors.line,
  borderRadius: 12,
  paddingHorizontal: 14,
  fontSize: 16,
  fontFamily: FONT.regular,
  color: colors.text,
  backgroundColor: colors.card,
} as const;

/** 가로 날짜 줄: 고른 날은 검정 칸, 오늘은 초록 점 */
export function DateStrip({
  days,
  selected,
  onSelect,
  registerCell,
  hoverKey,
}: {
  days: { key: string; weekday: string; day: string; isToday?: boolean }[];
  selected: string;
  onSelect: (key: string) => void;
  /** 끌어다 놓기: 각 날짜 칸의 위치를 알려 줍니다 */
  registerCell?: (key: string, view: unknown) => void;
  /** 끌고 있는 일정이 올라가 있는 날짜 (테두리로 표시) */
  hoverKey?: string;
}) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }} accessibilityRole="tablist">
      {days.map((d) => {
        const on = d.key === selected;
        return (
          <Pressable
            key={d.key}
            ref={(v) => registerCell?.(d.key, v)}
            onPress={() => onSelect(d.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            accessibilityLabel={`${d.day}일 ${d.weekday}요일${d.isToday ? ', 오늘' : ''}`}
            style={({ pressed }) => [
              { width: 44, minHeight: 64, borderRadius: 14, alignItems: 'center', justifyContent: 'center', gap: 2 },
              on && { backgroundColor: colors.ink },
              pressed && !on && { backgroundColor: colors.surface },
              hoverKey === d.key && { borderWidth: 2, borderColor: colors.primary, borderStyle: 'dashed', backgroundColor: on ? colors.ink : colors.primarySoft },
            ]}
          >
            <Text style={{ fontSize: 12, fontWeight: '600', color: on ? 'rgba(255,255,255,0.75)' : colors.muted }}>{d.weekday}</Text>
            <Text style={[{ fontSize: 18, lineHeight: 24, fontWeight: '700', color: on ? '#fff' : colors.text }, NUM]}>{d.day}</Text>
            <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: d.isToday ? (on ? '#fff' : colors.primary) : 'transparent' }} />
          </Pressable>
        );
      })}
    </View>
  );
}

/** 되돌리기 알림 (200ms 동안 8px 올라오며 나타남) */
export function Snackbar({
  message,
  actionLabel,
  onAction,
  onTimeout,
  duration = 6000,
}: {
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  onTimeout: () => void;
  duration?: number;
}) {
  const reduced = useReducedMotion();
  const enter = useRef(new Animated.Value(0)).current;
  const timeoutRef = useRef(onTimeout);
  timeoutRef.current = onTimeout;
  useEffect(() => {
    enter.setValue(reduced ? 1 : 0);
    if (!reduced) Animated.timing(enter, { toValue: 1, duration: 200, easing: easeOut, useNativeDriver: !isWeb }).start();
    const t = setTimeout(() => timeoutRef.current(), duration);
    return () => clearTimeout(t);
  }, [message, duration, reduced, enter]);
  return (
    <Animated.View
      accessibilityLiveRegion="polite"
      style={[styles.snackbar, { opacity: enter, transform: [{ translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }] }]}
    >
      <Text style={{ flex: 1, color: '#fff', fontSize: 14, lineHeight: 20 }}>{message}</Text>
      {actionLabel && onAction ? (
        <Pressable onPress={onAction} accessibilityRole="button" style={({ pressed }) => [{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 8 }, pressed && { opacity: 0.6 }]}>
          <Text style={{ color: '#7EDDB5', fontSize: 14, fontWeight: '700' }}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </Animated.View>
  );
}

/**
 * 칭찬 축하 화면: 밤하늘 위에 보석이 떠오르고 큰 글씨로 축하합니다.
 * 보석은 260ms 동안 작게 시작해 커지며 나타납니다 (동작 줄이기면 바로 표시).
 */
export function Celebration({
  visible,
  title,
  body,
  actionLabel = '좋아요!',
  onClose,
}: {
  visible: boolean;
  title: string;
  body?: string;
  actionLabel?: string;
  onClose: () => void;
}) {
  const reduced = useReducedMotion();
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!visible) return;
    v.setValue(reduced ? 1 : 0);
    if (!reduced) Animated.timing(v, { toValue: 1, duration: 260, easing: easeOut, useNativeDriver: !isWeb }).start();
  }, [visible, reduced, v]);
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center', padding: 28 }]}>
        <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="닫기" style={{ position: 'absolute', top: 48, right: 20, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="close" size={26} color={colors.text} />
        </Pressable>
        <Animated.View style={{ opacity: v, transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] }) }] }}>
          <Gem size={120} />
        </Animated.View>
        <Text accessibilityLiveRegion="assertive" style={[type.display, { textAlign: 'center', marginTop: 28 }]}>
          {title}
        </Text>
        {body ? <Text style={[type.body, { color: colors.muted, textAlign: 'center', marginTop: 8, maxWidth: 320 }]}>{body}</Text> : null}
        <View style={{ marginTop: 40, width: '100%', maxWidth: 420 }}>
          <Button label={actionLabel} onPress={onClose} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, paddingBottom: 48, maxWidth: 640, width: '100%', alignSelf: 'center' },
  card: {
    backgroundColor: colors.card,
    borderRadius: 18,
    padding: 18,
    marginBottom: 10,
  },
  chip: { paddingHorizontal: 14, minHeight: 36, borderRadius: 999, borderWidth: 1, justifyContent: 'center' },
  button: { minHeight: 52, borderRadius: 14, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8, paddingHorizontal: 18 },
  footer: { position: 'absolute', left: 0, right: 0, bottom: 12 },
  footerInner: { maxWidth: 640, width: '100%', alignSelf: 'center', paddingHorizontal: 16 },
  snackbar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.ink,
    borderRadius: 14,
    paddingLeft: 16,
    paddingRight: 8,
    minHeight: 54,
  },
});
