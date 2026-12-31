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
 * 우리아이 하루 테마: 하얀 바탕에 파스텔 빛이 은은하게 번지는 미니멀 톤.
 * - 흰 바탕, 얇은 선, 작은 회색 섹션 이름. 버튼은 검정 알약, 작은 강조만 파란색.
 * - 색은 파스텔 그라데이션(오로라·아바타·다음 셔틀 카드)에서만 씁니다.
 * - 글꼴은 Pretendard 하나.
 * - 글자색은 모두 바탕 대비 4.5:1 이상입니다.
 * - 예전 화면 코드가 그대로 돌도록 lime·pink·gold 같은 옛 이름도 새 색으로 이어 둡니다.
 */
export const colors = {
  // 공책 스타일 (D): 밝은 종이 + 먹색 글씨 + 파란 볼펜 하나
  bg: '#FBFAF7',
  glowTop: '#FBFAF7',
  card: '#FFFFFF',
  surface: '#F2F0EB',
  line: '#E7E3DB',
  primary: '#2F5D8C',
  primarySoft: '#E9EEF4',
  primaryInk: '#2F5D8C',
  lime: '#2F5D8C',
  pink: '#2F5D8C',
  cyan: '#2F5D8C',
  gold: '#E9EEF4',
  mint: '#2F5D8C',
  ink: '#22252B',
  text: '#22252B',
  muted: '#65686F',
  faint: '#83868D',
  warn: '#C4473F',
  warnSoft: '#FDECEC',
  placeholder: '#A6A9AF',
};

/** 아이가 고르는 펜 색 (아이 화면 체크·밑줄·게이지). 성별로 정하지 않고 아이가 골라요 */
export const PENS = [
  { key: 'blue', name: '파랑', ink: '#2F5D8C', soft: '#E9EEF4' },
  { key: 'pink', name: '분홍', ink: '#C2577A', soft: '#F7E7ED' },
  { key: 'green', name: '초록', ink: '#3F7D5A', soft: '#E4F0E8' },
  { key: 'purple', name: '보라', ink: '#6B5AA6', soft: '#ECE8F6' },
  { key: 'orange', name: '주황', ink: '#C0662A', soft: '#F8EADF' },
] as const;
export const penOf = (key?: string) => PENS.find((p) => p.key === key) ?? PENS[0];

/** 중요한 날 달력의 빨간 점 */
export const SPECIAL_DOT = '#D8453A';

/** 글꼴 이름 (앱이 처음 켜질 때 불러옵니다) */
export const FONT = {
  regular: 'Pretendard-Regular',
  semibold: 'Pretendard-SemiBold',
  bold: 'Pretendard-Bold',
} as const;

/** 제목 글꼴 = Pretendard 중간 굵기 */
export const DISPLAY = FONT.semibold as string;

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
  display: { fontFamily: FONT.semibold, fontSize: 26, lineHeight: 34, letterSpacing: -0.7, color: colors.text },
  title: { fontFamily: FONT.semibold, fontSize: 17, lineHeight: 24, letterSpacing: -0.3, color: colors.text },
  numeral: { fontFamily: FONT.bold, fontSize: 32, lineHeight: 38, letterSpacing: -0.6, color: colors.text, ...NUM },
  body: { fontFamily: FONT.regular, fontSize: 16, lineHeight: 25, letterSpacing: -0.1, color: colors.text },
  label: { fontFamily: FONT.semibold, fontSize: 15.5, lineHeight: 22, letterSpacing: -0.1, color: colors.text },
  caption: { fontFamily: FONT.regular, fontSize: 13.5, lineHeight: 20, color: colors.muted },
  section: { fontFamily: FONT.semibold, fontSize: 12.5, lineHeight: 17, letterSpacing: 0.6, color: colors.muted },
  num: NUM,
});

const isWeb = Platform.OS === 'web';
/** 부드러운 따뜻한 그림자 */
export const soft = { boxShadow: '0 6px 24px rgba(30, 35, 60, 0.08)' } as ViewStyle;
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
  scrollRef,
}: {
  /** 화면 안 특정 위치로 스크롤할 때 (예: 달력 날짜를 누르면 아래 일정 목록으로) */
  scrollRef?: React.Ref<React.ComponentRef<typeof ScrollView>>;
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
      <Aurora />
      <ScrollView ref={scrollRef} contentContainerStyle={[styles.content, noTabs && footer ? { paddingBottom: 170 } : null]} showsVerticalScrollIndicator={false} scrollEnabled={scrollEnabled} stickyHeaderIndices={stickyHeaderIndices}>
        {children}
      </ScrollView>
      {footer ? (
        <View pointerEvents="box-none" style={[styles.footer, noTabs && { bottom: 0, paddingBottom: 24, paddingTop: 12, backgroundColor: colors.bg }]}>
          <View pointerEvents="box-none" style={styles.footerInner}>{footer}</View>
        </View>
      ) : null}
    </SafeAreaView>
  );
}

/** 화면 위쪽에 아주 옅게 번지는 빛 (눈이 편하게 채도를 낮춤) */
function Aurora() {
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 380 }}>
      {/* 공책 스타일: 무지개빛 대신 평평한 종이 */}
    </View>
  );
}

/** 접고 펼치는 한 줄: 글자 + 위아래 화살표 (앱 전체에서 같은 모양) */
export function Disclosure({
  open,
  onPress,
  label,
  openLabel = '접기',
  align = 'center',
  icon,
  style,
}: {
  open: boolean;
  onPress: () => void;
  label: string;
  openLabel?: string;
  align?: 'center' | 'left';
  icon?: IconName;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ expanded: open }}
      hitSlop={6}
      style={({ pressed }) => [
        { flexDirection: 'row', alignItems: 'center', justifyContent: align === 'center' ? 'center' : 'flex-start', gap: 5, minHeight: 40 },
        pressed && { opacity: 0.55 },
        style,
      ]}
    >
      {icon ? <Icon name={icon} size={15} color={colors.muted} /> : null}
      <Text style={[type.caption, { color: colors.muted, fontWeight: '600', flexShrink: 1 }]}>{open ? openLabel : label}</Text>
      <Icon name={open ? 'chevron-up' : 'chevron-down'} size={14} color={colors.muted} />
    </Pressable>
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
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 30, marginBottom: 12, minHeight: 26, paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: colors.ink }}>
      <Text style={{ fontSize: 15, lineHeight: 22, fontWeight: '800', color: colors.ink, flexShrink: 1 }} accessibilityRole="header">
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
  violet: ['#DDF4EC', '#E6E4FB', '#FCE6D8'],
  blue: ['#E6F0FD', '#EDE9FC'],
  night: [colors.primarySoft, colors.primarySoft],
} as const;

/** 눈에 띄어야 하는 판 하나 (다음 일정, 요약). 파스텔 그라데이션 위에 진한 글자를 올립니다. */
export function Glow({
  children,
  style,
  tone = 'violet',
}: {
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  tone?: keyof typeof PANELS;
}) {
  return (
    // 공책 스타일: 그라데이션 판 대신 굵은 윗줄 + 가는 아랫줄
    <View style={[{ paddingVertical: 14, borderTopWidth: 2, borderTopColor: colors.ink, borderBottomWidth: 1, borderBottomColor: colors.line }, style]}>
      {children}
    </View>
  );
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
      <Icon name="checkmark" size={size * 0.46} color={dim ? colors.faint : colors.primaryInk} />
    </View>
  );
}

/** 동그란 아바타 */
export function Avatar({ emoji, size = 76, online = false }: { emoji: string; size?: number; online?: boolean }) {
  return (
    <View style={{ width: size, height: size }}>
      <View style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line }}>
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
  const [bg, fg] = { dark: [colors.surface, colors.text], light: ['rgba(255,255,255,0.6)', colors.text], gold: [colors.primarySoft, colors.primaryInk] }[tone];
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      <Text style={[{ color: tone === 'gold' ? fg : colors.muted, fontSize: 13, fontWeight: '700' }, NUM]}>{children}</Text>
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
    // 공책 스타일: 색 상자 없이 작은 글씨 (경고·강조만 색)
    <View style={tone === 'brand' ? { borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2, backgroundColor: bg } : null}>
      <Text style={{ color: tone === 'brand' ? fg : tone === 'neutral' ? colors.faint : fg, fontSize: 12, lineHeight: 16, fontWeight: tone === 'neutral' ? '500' : '700' }}>{label}</Text>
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
      <Text style={{ fontSize: 14, fontWeight: selected ? '700' : '500', color: selected ? '#fff' : colors.text }}>{label}</Text>
    </Pressable>
  );
}

/**
 * 버튼.
 * - solid: 검정 알약 + 흰 글자 (주요 동작)
 * - outline: 흰 바탕 + 얇은 테두리 (보조 동작)
 * - light: 흰 바탕 + 검정 글자 (파스텔 판 위에서 쓰는 버튼)
 * - ghost: 파스텔 판 위의 반투명 버튼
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
  const fg = disabled ? colors.faint : variant === 'solid' ? '#fff' : colors.text;
  const bg = disabled ? colors.surface : variant === 'solid' ? colors.ink : variant === 'ghost' ? 'rgba(255,255,255,0.55)' : colors.card;
  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      style={[styles.button, { backgroundColor: bg }, (variant === 'outline' || variant === 'light') && { borderWidth: 1.5, borderColor: colors.ink, backgroundColor: 'transparent' }, style]}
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
  borderRadius: 10,
  paddingHorizontal: 16,
  fontSize: 16,
  fontFamily: FONT.regular,
  color: colors.text,
  backgroundColor: colors.card,
} as const;

/** 가로 날짜 줄: 고른 날은 떠 있는 흰 칸, 오늘은 호박색 점 */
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
              { width: 44, minHeight: 64, borderRadius: 8, alignItems: 'center', justifyContent: 'center', gap: 2 },
              on && { backgroundColor: colors.ink },
              pressed && !on && { backgroundColor: colors.surface },
              hoverKey === d.key && { borderWidth: 2, borderColor: colors.primary, borderStyle: 'dashed', backgroundColor: on ? colors.ink : colors.primarySoft },
            ]}
          >
            <Text style={{ fontSize: 12, fontWeight: '600', color: on ? 'rgba(255,255,255,0.7)' : colors.muted }}>{d.weekday}</Text>
            <Text style={[{ fontSize: 18, lineHeight: 24, fontWeight: '700', color: on ? '#fff' : colors.text }, NUM]}>{d.day}</Text>
            <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: d.isToday ? colors.primary : 'transparent' }} />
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
          <Text style={{ color: '#8FB4FF', fontSize: 14, fontWeight: '700' }}>{actionLabel}</Text>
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
  content: { padding: 20, paddingBottom: 120, maxWidth: 640, width: '100%', alignSelf: 'center' },
  card: {
    backgroundColor: colors.card,
    borderRadius: 10,
    padding: 18,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.line,
  },
  chip: { paddingHorizontal: 14, minHeight: 36, borderRadius: 8, borderWidth: 1, justifyContent: 'center' },
  button: { minHeight: 54, borderRadius: 10, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8, paddingHorizontal: 18 },
  footer: { position: 'absolute', left: 0, right: 0, bottom: 96 },
  footerInner: { maxWidth: 640, width: '100%', alignSelf: 'center', paddingHorizontal: 16 },
  snackbar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.ink,
    borderRadius: 10,
    paddingLeft: 16,
    paddingRight: 8,
    minHeight: 54,
  },
});
