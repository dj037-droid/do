import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Icon as BaseIcon, PressableScale, useReducedMotion, type IconName } from '@woorizip/ui';

export { PressableScale, useReducedMotion, type IconName };

/**
 * 우리아이 하루 전용 테마: "밤하늘 게임" 톤.
 * - 깊은 남보라 바탕 위에 보라 버튼, 반짝이는 보석·별로 칭찬 순간을 크게 보여 줍니다.
 * - 글자는 흰색/연보라만 씁니다 (모두 바탕 대비 4.5:1 이상).
 * - 예전 화면 코드가 그대로 돌도록 lime(선택·완료 바탕), ink(글자), card(면) 이름을 유지합니다.
 */
export const colors = {
  bg: '#F4F1FF',
  glowTop: '#DDD5FF',
  card: '#FFFFFF',
  surface: '#EFEBFF',
  line: '#E0DAFB',
  primary: '#6D5BFF',
  primarySoft: '#2E2870',
  lime: '#6D5BFF',
  pink: '#FF4FD8',
  cyan: '#3FE0FF',
  gold: '#FFC93C',
  mint: '#3DFFB5',
  ink: '#1E1650',
  text: '#1E1650',
  muted: '#575089',
  faint: '#6E67A3',
  warn: '#C2263B',
};

/** 굵고 각진 제목 글꼴 (검은고딕). 웹은 불러오기 전에도 굵은 고딕으로 보이게 이어 둡니다. */
export const DISPLAY = Platform.select({
  web: "BlackHanSans_400Regular, 'Black Han Sans', system-ui, sans-serif",
  default: 'BlackHanSans_400Regular',
}) as string;

export const type = StyleSheet.create({
  display: { fontFamily: DISPLAY, fontSize: 34, lineHeight: 42, color: colors.text },
  title: { fontFamily: DISPLAY, fontSize: 21, lineHeight: 28, color: colors.text },
  numeral: { fontFamily: DISPLAY, fontSize: 40, lineHeight: 46, color: colors.text },
  body: { fontSize: 15, lineHeight: 22, color: colors.text },
  label: { fontSize: 15, lineHeight: 20, fontWeight: '700', color: colors.text },
  caption: { fontSize: 13, lineHeight: 18, color: colors.muted },
});

const isWeb = Platform.OS === 'web';
const easeOut = Easing.bezier(0.23, 1, 0.32, 1);

export function Icon({ name, size = 18, color = colors.text }: { name: IconName; size?: number; color?: string }) {
  return <BaseIcon name={name} size={size} color={color} />;
}

/** 은은한 빛 (네이티브는 그림자, 웹은 box-shadow) */
const glow = (color: string, r = 24, o = 0.55): ViewStyle =>
  (isWeb
    ? { boxShadow: `0 0 ${r}px ${color}${Math.round(o * 255).toString(16).padStart(2, '0')}` }
    : { shadowColor: color, shadowOpacity: o, shadowRadius: r / 2, shadowOffset: { width: 0, height: 0 }, elevation: 6 }) as ViewStyle;

/** 화면 틀. 위쪽에 보랏빛 오로라가 번지고, 아래는 떠 있는 탭 막대만큼 비워 둡니다. */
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
      <LinearGradient
        pointerEvents="none"
        colors={[colors.glowTop, colors.bg]}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 360 }}
      />
      <ScrollView contentContainerStyle={[styles.content, noTabs && footer ? { paddingBottom: 170 } : null]} showsVerticalScrollIndicator={false} scrollEnabled={scrollEnabled} stickyHeaderIndices={stickyHeaderIndices}>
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
    <View style={{ marginTop: 8, marginBottom: 22 }}>
      <Text style={type.display} accessibilityRole="header">
        {children}
      </Text>
      {sub ? <Text style={[type.body, { color: colors.muted, marginTop: 6 }]}>{sub}</Text> : null}
    </View>
  );
}

export function SectionTitle({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 30, marginBottom: 12 }}>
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

const GLOWS = {
  violet: ['#7B4DFF', '#C04BEA'],
  blue: ['#3B5BFF', '#27B4F5'],
  night: ['#E6E0FF', '#F8DDF6'],
} as const;

/** 보라→분홍 / 파랑→하늘 그라데이션 판. 칭찬·소원·다음 셔틀처럼 눈에 띄어야 하는 곳에만 씁니다. */
export function Glow({
  children,
  style,
  tone = 'violet',
}: {
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  tone?: keyof typeof GLOWS;
}) {
  return (
    <LinearGradient colors={GLOWS[tone]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[{ borderRadius: 20, padding: 18 }, style]}>
      {children}
    </LinearGradient>
  );
}
/** 예전 이름 호환 */
export const Wash = Glow;

/**
 * 반짝이는 보석. 칭찬 스티커를 모을 때 주인공이 되는 그림입니다.
 * 기울인 둥근 사각형 + 하늘·보라·분홍 그라데이션 + 가운데 흰 별빛.
 */
export function Gem({ size = 120, dim = false, spin = false }: { size?: number; dim?: boolean; spin?: boolean }) {
  const reduced = useReducedMotion();
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!spin || reduced) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(t, { toValue: 1, duration: 1600, easing: Easing.inOut(Easing.quad), useNativeDriver: !isWeb }),
        Animated.timing(t, { toValue: 0, duration: 1600, easing: Easing.inOut(Easing.quad), useNativeDriver: !isWeb }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [spin, reduced, t]);
  const s = size * 0.72;
  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        width: size,
        height: size,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: dim ? 0.35 : 1,
        transform: [{ translateY: t.interpolate({ inputRange: [0, 1], outputRange: [0, -size * 0.05] }) }],
      }}
    >
      <View style={[{ width: s, height: s, borderRadius: s * 0.28, transform: [{ rotate: '45deg' }] }, !dim && glow(colors.pink, size * 0.5, 0.6)]}>
        <LinearGradient
          colors={[colors.cyan, colors.primary, colors.pink]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{ flex: 1, borderRadius: s * 0.28, borderWidth: Math.max(2, size * 0.03), borderColor: 'rgba(255,255,255,0.55)' }}
        />
      </View>
      <Text style={{ position: 'absolute', fontSize: size * 0.42, lineHeight: size * 0.5, color: '#fff' }}>✦</Text>
    </Animated.View>
  );
}

/** 동그란 아바타 + 그라데이션 테두리 + 상태 점 */
export function Avatar({ emoji, size = 76, online = true }: { emoji: string; size?: number; online?: boolean }) {
  return (
    <View style={{ width: size, height: size }}>
      <LinearGradient colors={[colors.cyan, colors.primary, colors.pink]} style={{ width: size, height: size, borderRadius: size / 2, padding: 3 }}>
        <View style={{ flex: 1, borderRadius: size / 2, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontSize: size * 0.5, lineHeight: size * 0.62 }}>{emoji}</Text>
        </View>
      </LinearGradient>
      {online ? (
        <View
          style={{
            position: 'absolute',
            right: 2,
            bottom: 2,
            width: size * 0.24,
            height: size * 0.24,
            borderRadius: size,
            backgroundColor: colors.mint,
            borderWidth: 3,
            borderColor: colors.bg,
          }}
        />
      ) : null}
    </View>
  );
}

/** 알약 모양 숫자 표시 (⭐ 3/5 같은 잔액) */
export function Pill({ children, tone = 'dark' }: { children: React.ReactNode; tone?: 'dark' | 'light' | 'gold' }) {
  const [bg, fg] = { dark: [colors.surface, colors.text], light: ['rgba(255,255,255,0.18)', '#fff'], gold: [colors.gold, '#2A1A00'] }[tone];
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: bg, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 }}>
      <Text style={{ color: fg, fontSize: 13, fontWeight: '800' }}>{children}</Text>
    </View>
  );
}

export function Badge({ label, tone = 'neutral' }: { label: string; tone?: 'neutral' | 'green' | 'brand' | 'warn' }) {
  const [fg, bg] = {
    neutral: [colors.muted, colors.surface],
    green: ['#0B2E22', colors.mint],
    brand: ['#fff', colors.primary],
    warn: ['#3A0B0B', colors.warn],
  }[tone];
  return (
    <View style={{ borderRadius: 999, paddingHorizontal: 9, paddingVertical: 3, backgroundColor: bg }}>
      <Text style={{ color: fg, fontSize: 12, fontWeight: '800' }}>{label}</Text>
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
        selected ? { backgroundColor: colors.primary, borderColor: '#9C8FFF' } : { backgroundColor: colors.surface, borderColor: colors.line },
        pressed && { opacity: 0.75 },
      ]}
    >
      <Text style={{ fontSize: 14, fontWeight: '700', color: selected ? '#fff' : colors.muted }}>{label}</Text>
    </Pressable>
  );
}

/**
 * 버튼.
 * - solid: 보라 바탕 + 흰 글자 (주요 동작)
 * - outline: 짙은 면 + 테두리 (보조 동작)
 * - light: 흰 바탕 + 보라 글자 (그라데이션 판 위에서 쓰는 버튼)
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
  const fg = disabled ? colors.faint : variant === 'light' ? '#4B39E0' : variant === 'outline' ? colors.text : '#fff';
  const bg =
    disabled ? colors.surface : variant === 'solid' ? colors.primary : variant === 'light' ? '#fff' : variant === 'ghost' ? 'rgba(255,255,255,0.14)' : colors.card;
  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      style={[styles.button, { backgroundColor: bg }, variant === 'outline' && { borderWidth: 1, borderColor: colors.line }, variant === 'ghost' && { borderWidth: 1, borderColor: 'rgba(255,255,255,0.5)' }, style]}
    >
      {icon ? <Icon name={icon} size={18} color={fg} /> : null}
      <Text style={{ fontSize: 16, fontWeight: '800', color: fg }}>{label}</Text>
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
  minHeight: 48,
  borderWidth: 1,
  borderColor: colors.line,
  borderRadius: 14,
  paddingHorizontal: 14,
  fontSize: 16,
  color: colors.text,
  backgroundColor: colors.surface,
} as const;

/** 가로 날짜 줄: 고른 날은 보라 알약, 오늘은 점 */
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
              { width: 44, minHeight: 70, borderRadius: 16, alignItems: 'center', justifyContent: 'center', gap: 3 },
              on && [{ backgroundColor: colors.primary }, glow(colors.primary, 18, 0.6)],
              pressed && !on && { backgroundColor: colors.surface },
              hoverKey === d.key && { borderWidth: 2, borderColor: colors.pink, borderStyle: 'dashed', backgroundColor: on ? colors.primary : '#FFE9FA' },
            ]}
          >
            <Text style={{ fontSize: 12, fontWeight: '700', color: on ? '#fff' : colors.muted }}>{d.weekday}</Text>
            <Text style={{ fontFamily: DISPLAY, fontSize: 21, lineHeight: 26, color: on ? '#fff' : colors.text }}>{d.day}</Text>
            <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: d.isToday ? (on ? '#fff' : colors.pink) : 'transparent' }} />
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
          <Text style={{ color: colors.gold, fontSize: 14, fontWeight: '800' }}>{actionLabel}</Text>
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
      <LinearGradient colors={['#8A6BFF', '#6A4DF2', '#4B2FCF']} style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center', padding: 28 }]}>
        <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="닫기" style={{ position: 'absolute', top: 48, right: 20, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="close" size={28} color="#fff" />
        </Pressable>
        <Animated.View style={{ opacity: v, transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] }) }] }}>
          <Gem size={190} spin />
        </Animated.View>
        <Text accessibilityLiveRegion="assertive" style={{ fontFamily: DISPLAY, fontSize: 30, lineHeight: 38, color: '#fff', textAlign: 'center', marginTop: 36 }}>
          {title}
        </Text>
        {body ? <Text style={[type.body, { color: '#fff', textAlign: 'center', marginTop: 10, maxWidth: 320 }]}>{body}</Text> : null}
        <View style={{ marginTop: 40, width: '100%', maxWidth: 420 }}>
          <Button label={actionLabel} variant="light" onPress={onClose} />
        </View>
      </LinearGradient>
    </Modal>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, paddingBottom: 120, maxWidth: 640, width: '100%', alignSelf: 'center' },
  card: {
    backgroundColor: colors.card,
    borderRadius: 18,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.line,
    shadowColor: '#4B39E0',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
  },
  chip: { paddingHorizontal: 14, minHeight: 38, borderRadius: 999, borderWidth: 1, justifyContent: 'center' },
  button: { minHeight: 52, borderRadius: 14, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8, paddingHorizontal: 18 },
  footer: { position: 'absolute', left: 0, right: 0, bottom: 96 },
  footerInner: { maxWidth: 640, width: '100%', alignSelf: 'center', paddingHorizontal: 16 },
  snackbar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.text,
    borderRadius: 16,
    paddingLeft: 16,
    paddingRight: 8,
    minHeight: 54,
  },
});
