import Ionicons from '@expo/vector-icons/Ionicons';
import React, { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type ImageSourcePropType,
  type ImageStyle,
  type PressableProps,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';

/**
 * 색상: 화이트 + 노랑. 흰 바탕 + 먹색 글자 + 노란 포인트.
 * - 노란 면(sun)은 하트와 선택된 탭에만 (나머지는 흰색·회색·먹색), 진한 앰버(red/primary)는 강조 글자에만 주요 버튼·강조 글자에만 씁니다 (흰 바탕 대비 5.7:1).
 * - 선택된 칩·날짜는 먹색 알약 + 흰 글자.
 * - green/greenSoft는 '덜어내기' 같은 좋은 소식에 쓰는 진한 노랑입니다 (이름은 호환용).
 * 본문 글자는 모두 WCAG AA(4.5:1) 이상입니다.
 * (lime 이름은 예전 코드 호환용: 이제 '선택됨' 바탕 = 먹색)
 */
export const colors = {
  /** 포인트 글자·아이콘용 진한 노랑(앰버). 흰 바탕 대비 5.7:1. (이름은 호환용) */
  red: '#866000',
  /** 노란 포인트 면: 버튼·하트·선택된 탭 (그 위 글자는 먹색) */
  sun: '#FFC83D',
  redSoft: '#F4F4F2',
  lime: '#1E1E1C',
  limeSoft: '#F4F4F2',
  limeInk: '#7A5800',
  brand: '#866000',
  ink: '#1E1E1C',
  primary: '#866000',
  primarySoft: '#F4F4F2',
  yellow: '#F4F4F2',
  accent: '#866000',
  bg: '#FFFFFF',
  surface: '#F4F4F2',
  card: '#FFFFFF',
  text: '#1E1E1C',
  muted: '#5F5F5B',
  faint: '#6A6A66',
  line: '#ECECE8',
  green: '#7A5800',
  greenSoft: '#F4F4F2',
  warn: '#B3261E',
  warnSoft: '#FDECEA',
  /** 강조 카드(가로 선반): 연한 노랑 바탕 + 흰 타일 + 먹색 글자 */
  night: '#F4F4F2',
  nightSoft: '#FFFFFF',
  nightMuted: '#5F5F5B',
  /** 사진 타일 바탕 (아주 연한 회색) */
  tile: '#F4F4F2',
};

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 28 };
export const radius = { sm: 10, md: 14, lg: 22, xl: 28 };

/**
 * 제목 글꼴: 시스템 고딕을 아주 굵게 (SF Pro / Apple SD Gothic Neo / Roboto).
 * 예전 이름(SERIF)은 호환용으로 남겨 둡니다. 굵기는 HEAVY와 함께 씁니다.
 */
export const SERIF = Platform.select({
  web: "system-ui, -apple-system, 'Apple SD Gothic Neo', 'Malgun Gothic', 'Noto Sans KR', sans-serif",
  ios: 'System',
  default: 'sans-serif',
}) as string;
export const HEAVY = '800' as const;

export const type = StyleSheet.create({
  /** 화면 제목 */
  display: { fontFamily: SERIF, fontSize: 28, lineHeight: 34, fontWeight: '700', letterSpacing: -0.8, color: colors.text },
  /** 구역 제목·메뉴 이름 */
  title: { fontFamily: SERIF, fontSize: 20, lineHeight: 26, fontWeight: '700', letterSpacing: -0.5, color: colors.text },
  /** 큰 숫자 */
  numeral: { fontFamily: SERIF, fontSize: 15, lineHeight: 20, fontWeight: '700', color: colors.muted },
  body: { fontSize: 15, lineHeight: 22, color: colors.text },
  label: { fontSize: 15, lineHeight: 20, fontWeight: '700', color: colors.text },
  caption: { fontSize: 13, lineHeight: 18, color: colors.muted },
});

export type IconName = React.ComponentProps<typeof Ionicons>['name'];
export function Icon({ name, size = 18, color = colors.text }: { name: IconName; size?: number; color?: string }) {
  return <Ionicons name={name} size={size} color={color} />;
}

const isWeb = Platform.OS === 'web';

/** Emil Kowalski의 강한 ease-out 곡선. 시작이 빨라 즉시 반응하는 느낌을 줍니다. */
export const EASE_OUT = 'cubic-bezier(0.23, 1, 0.32, 1)';
const easeOut = Easing.bezier(0.23, 1, 0.32, 1);

/** 기기의 "동작 줄이기" 설정. 켜져 있으면 크기·위치 움직임을 생략합니다. */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduced).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => sub?.remove?.();
  }, []);
  return reduced;
}

/**
 * 누르는 순간 살짝 줄어드는 Pressable.
 * - 누를 때 120ms, 뗄 때 200ms (시스템 반응은 빠르게, 복귀는 부드럽게)
 * - 튕김 없음: 할 일을 끝내는 앱 화면은 또렷해야 합니다.
 * - 웹은 CSS transition(컴포지터에서 실행), 네이티브는 native driver.
 * - 큰 면적일수록 더 미세하게: 버튼 0.97, 카드 0.985.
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
  const reduced = useReducedMotion();
  const scale = useRef(new Animated.Value(1)).current;

  if (isWeb) {
    return (
      <Pressable {...rest}>
        {({ pressed }) => (
          <View
            style={[
              style,
              {
                transform: [{ scale: pressed && !reduced ? scaleTo : 1 }],
                opacity: pressed && reduced ? 0.85 : 1,
                // @ts-expect-error react-native-web 전용 CSS 전환 속성
                transitionProperty: 'transform, opacity',
                transitionDuration: pressed ? '120ms' : '200ms',
                transitionTimingFunction: EASE_OUT,
              },
            ]}
          >
            {children}
          </View>
        )}
      </Pressable>
    );
  }

  const to = (v: number, duration: number) =>
    Animated.timing(scale, { toValue: v, duration, easing: easeOut, useNativeDriver: true }).start();

  return (
    <Pressable
      {...rest}
      onPressIn={(e) => {
        if (!reduced) to(scaleTo, 120);
        rest.onPressIn?.(e);
      }}
      onPressOut={(e) => {
        if (!reduced) to(1, 200);
        rest.onPressOut?.(e);
      }}
    >
      <Animated.View style={[style, { transform: [{ scale }] }]}>{children}</Animated.View>
    </Pressable>
  );
}

/**
 * 내용이 바뀔 때(swapKey 변경) 150ms 동안 살짝 흐려졌다 돌아오는 전환.
 * 메뉴 교체처럼 "바뀌었다"는 상태를 알려야 할 때만 씁니다.
 */
export function FadeSwap({ swapKey, children }: { swapKey: string; children: React.ReactNode }) {
  const opacity = useRef(new Animated.Value(1)).current;
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    opacity.setValue(0.25);
    Animated.timing(opacity, { toValue: 1, duration: 150, easing: easeOut, useNativeDriver: !isWeb }).start();
  }, [swapKey, opacity]);
  return <Animated.View style={{ opacity, flex: 1 }}>{children}</Animated.View>;
}

/**
 * 웹에서 브라우저가 기본으로 그리는 부분(포커스 테두리, 글자 선택, 커서)을 앱 색으로 맞춥니다.
 */
export function WebGlobalStyle() {
  useEffect(() => {
    if (!isWeb || typeof document === 'undefined') return;
    const id = 'woorizip-global';
    if (document.getElementById(id)) return;
    const el = document.createElement('style');
    el.id = id;
    el.textContent = `
      ::selection { background: ${'#E8E8E4'}; color: ${'#191919'}; }
      * { caret-color: ${'#111111'}; -webkit-tap-highlight-color: transparent; }
      :focus { outline: none; }
      :focus-visible { outline: 2px solid ${'#111111'}; outline-offset: 2px; border-radius: 12px; }
      input::placeholder { color: ${'#77776F'}; }
    `;
    document.head.appendChild(el);
  }, []);
  return null;
}

/**
 * 화면 틀. footer는 스크롤과 상관없이 아래에 고정됩니다 (저장 버튼, 되돌리기 알림).
 */
export function Screen({
  children,
  scroll = true,
  footer,
}: {
  children: React.ReactNode;
  scroll?: boolean;
  footer?: React.ReactNode;
}) {
  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      {scroll ? (
        <ScrollView contentContainerStyle={styles.screenContent} showsVerticalScrollIndicator={false}>
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.screenContent, { flex: 1 }]}>{children}</View>
      )}
      {footer ? (
        <View style={styles.footer}>
          <View style={styles.footerInner}>{footer}</View>
        </View>
      ) : null}
    </SafeAreaView>
  );
}

/**
 * 되돌릴 수 있는 작업 뒤에 잠깐 뜨는 알림. 확인 창 대신 "일단 하고, 되돌릴 수 있게" 합니다.
 * - 나타날 때 200ms ease-out으로 8px 올라오며 선명해집니다 (동작 줄이기면 즉시 표시).
 * - duration이 지나면 onTimeout으로 스스로 사라집니다.
 */
export function Snackbar({
  message,
  actionLabel,
  onAction,
  onTimeout,
  duration = 6000,
}: {
  message: string;
  actionLabel: string;
  onAction: () => void;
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
      style={[
        styles.snackbar,
        { opacity: enter, transform: [{ translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }] },
      ]}
    >
      <Text style={{ flex: 1, color: '#fff', fontSize: 14, lineHeight: 20 }}>{message}</Text>
      <Pressable
        onPress={onAction}
        accessibilityRole="button"
        style={({ pressed }) => [{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 8 }, pressed && { opacity: 0.6 }]}
      >
        <Text style={{ color: '#FFC83D', fontSize: 14, fontWeight: '800' }}>{actionLabel}</Text>
      </Pressable>
    </Animated.View>
  );
}

export function Title({ children, sub }: { children: React.ReactNode; sub?: string }) {
  return (
    <View style={{ marginTop: space.sm, marginBottom: space.xl }}>
      <Text style={type.display} accessibilityRole="header">
        {children}
      </Text>
      {sub ? <Text style={[type.body, { color: colors.muted, marginTop: 8 }]}>{sub}</Text> : null}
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
    // 굵은 제목 + 오른쪽 회색 동그라미 화살표 (더 보기). icon은 호환용으로만 받습니다.
    <View style={styles.sectionRow}>
      <Text style={[type.title, { flexShrink: 1 }]} accessibilityRole="header">
        {children}
      </Text>
      {action ? (
        action.icon ? (
          <TextButton {...action} />
        ) : (
          <Pressable
            onPress={action.onPress}
            accessibilityRole="button"
            accessibilityLabel={action.label}
            style={({ pressed }) => [styles.arrowButton, pressed && { backgroundColor: '#E8E8E4' }]}
          >
            <Icon name="arrow-forward" size={18} color={colors.ink} />
          </Pressable>
        )
      ) : null}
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
      <Text style={styles.textButtonLabel}>{label}</Text>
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
        scaleTo={0.985}
        style={[styles.card, style]}
      >
        {children}
      </PressableScale>
    );
  }
  return <View style={[styles.card, style]}>{children}</View>;
}

/**
 * 음식 사진 자리. 사진이 없으면 따뜻한 색 바탕에 음식 이모지를 보여 줍니다. 불러오는 동안 따뜻한 크림색 자리를 먼저 잡아 두어 화면이 흔들리지 않습니다.
 * 크기는 style(width/height 또는 aspectRatio)로 정합니다.
 */
export function Photo({
  source,
  emoji,
  tint = colors.primarySoft,
  emojiSize = 56,
  style,
  radius: r = radius.md,
  label,
  badge,
}: {
  source?: ImageSourcePropType;
  /** 사진이 없을 때 가운데 보여 줄 음식 이모지 */
  emoji?: string;
  /** 사진이 없을 때 오른쪽 아래 작은 동그라미에 보여 줄 주재료 이모지 */
  badge?: string;
  tint?: string;
  emojiSize?: number;
  style?: StyleProp<ImageStyle>;
  radius?: number;
  label?: string;
}) {
  return (
    <View
      style={[
        { borderRadius: r, overflow: 'hidden', backgroundColor: tint, alignItems: 'center', justifyContent: 'center' },
        style as StyleProp<ViewStyle>,
      ]}
    >
      {!source && emoji ? (
        <Text style={{ fontSize: emojiSize, lineHeight: emojiSize * 1.2 }} accessibilityLabel={label}>
          {emoji}
        </Text>
      ) : null}
      {!source && emoji && badge ? (
        <View
          importantForAccessibility="no-hide-descendants"
          accessibilityElementsHidden
          style={{
            position: 'absolute',
            left: '50%',
            top: '50%',
            marginLeft: emojiSize * 0.18,
            marginTop: emojiSize * 0.08,
            width: emojiSize * 0.56,
            height: emojiSize * 0.56,
            borderRadius: emojiSize * 0.28,
            backgroundColor: '#FFFFFF',
            alignItems: 'center',
            justifyContent: 'center',
            shadowColor: '#000',
            shadowOpacity: 0.12,
            shadowRadius: 4,
            shadowOffset: { width: 0, height: 1 },
            elevation: 2,
          }}
        >
          <Text style={{ fontSize: emojiSize * 0.34, lineHeight: emojiSize * 0.42 }}>{badge}</Text>
        </View>
      ) : null}
      {source ? (
        <Image
          source={source}
          resizeMode="cover"
          accessibilityLabel={label}
          accessibilityIgnoresInvertColors
          style={{ width: '100%', height: '100%' }}
        />
      ) : null}
    </View>
  );
}

/** 작은 알약 모양 표시 (예: 10분, 덜어내기). 누를 수 없습니다. */
export function Badge({
  label,
  icon,
  tone = 'neutral',
}: {
  label: string;
  icon?: IconName;
  tone?: 'neutral' | 'green' | 'brand' | 'warn';
}) {
  const [fg, bg] = {
    neutral: [colors.muted, colors.tile],
    green: [colors.limeInk, colors.limeSoft],
    brand: [colors.ink, colors.surface],
    warn: [colors.warn, colors.warnSoft],
  }[tone];
  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      {icon ? <Icon name={icon} size={13} color={fg} /> : null}
      <Text style={{ color: fg, fontSize: 12, fontWeight: '700' }}>{label}</Text>
    </View>
  );
}

/** 사진 위에 띄우는 흰 동그라미 버튼 (뒤로, 하트). */
export function FloatingButton({ name, label, onPress, color = colors.text }: { name: IconName; label: string; onPress: () => void; color?: string }) {
  return (
    <PressableScale onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={styles.floating}>
      <Icon name={name} size={20} color={color} />
    </PressableScale>
  );
}

/**
 * 가로 날짜 줄. 선택한 날은 밝은 주황 동그라미, 오늘은 점으로 표시합니다.
 */
export function DateStrip({
  days,
  selected,
  onSelect,
}: {
  days: { key: string; weekday: string; day: string; isToday?: boolean }[];
  selected: string;
  onSelect: (key: string) => void;
}) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }} accessibilityRole="tablist">
      {days.map((d) => {
        const on = d.key === selected;
        return (
          <Pressable
            key={d.key}
            onPress={() => onSelect(d.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            accessibilityLabel={`${d.day}일 ${d.weekday}요일${d.isToday ? ', 오늘' : ''}`}
            style={({ pressed }) => [styles.dateCell, on && { backgroundColor: colors.ink }, pressed && !on && { backgroundColor: colors.surface }]}
          >
            <Text style={{ fontSize: 12, fontWeight: '600', color: on ? '#FFFFFF' : colors.muted }}>{d.weekday}</Text>
            <Text style={{ fontFamily: SERIF, fontWeight: '800', fontSize: 19, lineHeight: 24, color: on ? '#FFFFFF' : colors.ink }}>{d.day}</Text>
            <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: d.isToday ? colors.red : 'transparent' }} />
          </Pressable>
        );
      })}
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
    primary: [colors.ink, colors.surface],
    green: [colors.limeInk, colors.limeSoft],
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
          ? tone === 'primary'
            ? { backgroundColor: colors.ink, borderColor: colors.ink }
            : { backgroundColor: fg, borderColor: fg }
          : interactive
            ? { backgroundColor: colors.surface, borderColor: colors.surface }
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
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  variant?: 'solid' | 'outline';
  icon?: IconName;
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
}) {
  const solid = variant === 'solid';
  // 비활성: 배경을 옅게 바꾸되 글자 대비(4.5:1)는 유지합니다.
  const fg = disabled ? colors.muted : solid ? '#FFFFFF' : colors.ink;
  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      style={[
        styles.button,
        disabled
          ? { backgroundColor: '#E8E8E4' }
          : solid
            ? { backgroundColor: colors.ink }
            : { backgroundColor: colors.surface },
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
  action,
}: {
  children: React.ReactNode;
  tone?: 'warn' | 'green';
  icon?: IconName;
  title?: string;
  action?: React.ReactNode;
}) {
  const bg = tone === 'warn' ? colors.warnSoft : colors.limeSoft;
  const fg = tone === 'warn' ? colors.warn : colors.limeInk;
  return (
    <View style={[styles.notice, { backgroundColor: bg }]}>
      {icon ? <Icon name={icon} size={18} color={fg} /> : null}
      <View style={{ flex: 1 }}>
        {title ? <Text style={{ color: fg, fontWeight: '700', fontSize: 14, marginBottom: 2 }}>{title}</Text> : null}
        <Text style={{ color: fg, fontSize: 14, lineHeight: 20 }}>{children}</Text>
        {action ? <View style={{ flexDirection: 'row', marginTop: 4, marginLeft: -4 }}>{action}</View> : null}
      </View>
    </View>
  );
}

/**
 * 회색에서 라임으로 번지는 바탕 (레퍼런스의 형광 그라데이션).
 * 아래쪽이 라임이므로 그 위 글자는 먹색만 씁니다.
 */
export function Wash({ children, style }: { children?: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <LinearGradient colors={['#FFFFFF', '#F4F4F2']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={style}>
      {children}
    </LinearGradient>
  );
}

/**
 * 하트 버튼: 사진 타일 오른쪽 아래에 붙는 진한 브랜드색 동그라미.
 * 저장하면 하트가 꽉 찹니다. onPress가 없으면 표시만 합니다.
 */
export function HeartButton({
  on,
  onPress,
  size = 36,
  label = '즐겨찾기',
}: {
  on: boolean;
  onPress?: () => void;
  size?: number;
  label?: string;
}) {
  const body = (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: colors.sun, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name={on ? 'heart' : 'heart-outline'} size={Math.round(size * 0.5)} color={colors.ink} />
    </View>
  );
  if (!onPress) return <View accessibilityElementsHidden>{body}</View>;
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      accessibilityLabel={on ? `${label} 해제` : `${label}에 추가`}
      hitSlop={6}
      scaleTo={0.9}
    >
      {body}
    </PressableScale>
  );
}

/**
 * 어두운 둥근 카드. 안에 가로 스크롤 선반을 넣어 "지금 볼 것"을 한눈에 모읍니다.
 * 글자는 흰색·옅은 회색만 씁니다.
 */
export function NightCard({
  title,
  sub,
  action,
  children,
  style,
}: {
  title: string;
  sub?: string;
  action?: { label: string; onPress: () => void };
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[{ backgroundColor: colors.night, borderRadius: radius.xl, paddingVertical: 20, overflow: 'hidden' }, style]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, marginBottom: 14, gap: 8 }}>
        <View style={{ flex: 1 }}>
          <Text style={type.title} accessibilityRole="header">
            {title}
          </Text>
          {sub ? <Text style={{ fontSize: 13, lineHeight: 18, color: colors.nightMuted, marginTop: 2 }}>{sub}</Text> : null}
        </View>
        {action ? (
          <Pressable
            onPress={action.onPress}
            accessibilityRole="button"
            accessibilityLabel={action.label}
            style={({ pressed }) => [styles.arrowButton, { backgroundColor: pressed ? '#ECECE8' : colors.nightSoft }]}
          >
            <Icon name="arrow-forward" size={18} color={colors.ink} />
          </Pressable>
        ) : null}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, gap: 12 }}>
        {children}
      </ScrollView>
    </View>
  );
}

/** 작은 동그라미 그림(이모지·사진)이 붙은 알약 칩. 카테고리·가족 구성원에 씁니다. */
export function ThumbChip({
  label,
  emoji,
  source,
  selected,
  onPress,
}: {
  label: string;
  emoji?: string;
  source?: ImageSourcePropType;
  selected?: boolean;
  onPress?: () => void;
}) {
  const inner = ({ pressed }: { pressed: boolean }) => (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        backgroundColor: selected ? colors.ink : pressed ? '#E8E8E4' : colors.tile,
        borderRadius: 999,
        paddingLeft: 5,
        paddingRight: 14,
        minHeight: 40,
      }}
    >
      <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: selected ? '#4A4139' : '#FFFFFF', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
        {source ? (
          <Image source={source} style={{ width: 30, height: 30 }} resizeMode="cover" />
        ) : (
          <Text style={{ fontSize: 16, lineHeight: 20 }}>{emoji}</Text>
        )}
      </View>
      <Text style={{ fontSize: 14, fontWeight: '700', color: selected ? '#FFFFFF' : colors.ink }}>{label}</Text>
    </View>
  );
  if (!onPress) return inner({ pressed: false });
  return (
    <Pressable onPress={onPress} accessibilityRole="checkbox" accessibilityState={{ checked: !!selected }}>
      {inner}
    </Pressable>
  );
}

/**
 * 떠 있는 알약 모양 하단 탭. 아이콘 위주이고, 지금 탭만 이름을 함께 보여 줍니다.
 * 화면 바닥 공간을 차지하므로 아래 고정 버튼(footer)을 가리지 않습니다.
 */
export function PillTabBar({
  items,
  bottomInset = 0,
}: {
  items: { key: string; label: string; icon: IconName; iconOn: IconName; focused: boolean; onPress: () => void; onLongPress?: () => void }[];
  bottomInset?: number;
}) {
  return (
    <View style={{ backgroundColor: colors.bg, paddingTop: 6, paddingBottom: Math.max(bottomInset, 12), alignItems: 'center' }}>
      <View style={styles.pillBar} accessibilityRole="tablist">
        {items.map((it) => (
          <Pressable
            key={it.key}
            onPress={it.onPress}
            onLongPress={it.onLongPress}
            accessibilityRole="tab"
            accessibilityState={{ selected: it.focused }}
            accessibilityLabel={it.label}
            style={({ pressed }) => [
              styles.pillItem,
              it.focused && { backgroundColor: colors.sun, paddingHorizontal: 16 },
              pressed && !it.focused && { backgroundColor: colors.tile },
            ]}
          >
            <Icon name={it.focused ? it.iconOn : it.icon} size={22} color={colors.ink} />
            {it.focused ? <Text style={{ fontSize: 14, fontWeight: '800', color: colors.ink }}>{it.label}</Text> : null}
          </Pressable>
        ))}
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
  arrowButton: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.tile, alignItems: 'center', justifyContent: 'center' },
  textButton: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 44, paddingHorizontal: 4 },
  textButtonLabel: { color: colors.red, fontWeight: '800', fontSize: 14 },
  iconButton: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  // 흰 카드 + 옅은 테두리 (배달앱의 가게 카드처럼)
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: space.lg + 2,
    marginBottom: space.md,
    borderWidth: 1,
    borderColor: '#EDEDE9',
  },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 999, paddingHorizontal: 9, paddingVertical: 4 },
  floating: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.94)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  dateCell: { width: 44, minHeight: 68, borderRadius: 22, alignItems: 'center', justifyContent: 'center', gap: 3 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    justifyContent: 'center',
  },
  chipText: { fontSize: 14, fontWeight: '700' },
  button: {
    minHeight: 52,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  buttonText: { fontSize: 16, fontWeight: '700' },
  footer: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line, backgroundColor: colors.bg },
  footerInner: { maxWidth: 640, width: '100%', alignSelf: 'center', paddingHorizontal: 20, paddingTop: 10, paddingBottom: 12, gap: 10 },
  snackbar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.text,
    borderRadius: radius.md,
    paddingLeft: 16,
    paddingRight: 8,
    minHeight: 52,
    shadowColor: '#1E1E1C',
    shadowOpacity: 0.18,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  pillBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
    padding: 6,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
    borderWidth: Platform.OS === 'web' ? 1 : 0,
    borderColor: '#EDEDE9',
  },
  pillItem: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 48, minWidth: 52, paddingHorizontal: 14, borderRadius: 999, justifyContent: 'center' },
  notice: { flexDirection: 'row', gap: 10, borderRadius: radius.lg, padding: 16, marginBottom: space.md },
});
