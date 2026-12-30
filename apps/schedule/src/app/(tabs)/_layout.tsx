import { Redirect } from 'expo-router';
import { Tabs } from 'expo-router/tabs';
import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FEATURES, kidsColors as colors, KIDS_FONT, KidsIcon, useKids } from '@woorizip/schedule';

type IconName = React.ComponentProps<typeof KidsIcon>['name'];
const icon =
  (on: IconName, off: IconName) =>
  ({ focused, color }: { focused: boolean; color: unknown }) => <KidsIcon name={focused ? on : off} size={21} color={String(color)} />;

/** 바닥에 붙은 평평한 탭 막대. 아이콘 아래에 짧은 영어 이름(Day·Week…)을 붙여 어른도 한눈에 알아봐요 */
export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  // 넓은 화면에서도 막대가 너무 길어지지 않게 최대 480으로 가운데 둡니다.
  const side = Math.max(16, (width - 480) / 2);
  const { ready, onboarded } = useKids();
  if (!ready) return null;
  if (!onboarded) return <Redirect href={'/welcome' as never} />;
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.bg },
        tabBarActiveTintColor: colors.primary,
        tabBarShowLabel: true,
        tabBarInactiveTintColor: colors.faint,
        // 공책 스타일: 떠 있는 둥근 막대 대신 바닥에 붙은 평평한 막대 + 위쪽 가는 줄
        tabBarStyle: {
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height: 60 + insets.bottom,
          paddingTop: 6,
          paddingBottom: Math.max(insets.bottom, 8),
          paddingHorizontal: side - 16,
          borderTopWidth: 1,
          borderTopColor: colors.line,
          backgroundColor: colors.bg,
          elevation: 0,
        },
        tabBarLabelStyle: { fontSize: 12, fontFamily: KIDS_FONT.semibold, letterSpacing: 0.2, flexShrink: 0, marginTop: 2 },
        tabBarIconStyle: { marginBottom: 0 },
      }}
    >
      <Tabs.Screen name="index" options={{ title: '오늘', tabBarLabel: '오늘', tabBarAccessibilityLabel: '오늘', tabBarIcon: icon('today', 'today-outline') }} />
      <Tabs.Screen name="week" options={{ title: '달력', tabBarLabel: '달력', tabBarAccessibilityLabel: '달력', tabBarIcon: icon('calendar', 'calendar-outline') }} />
      <Tabs.Screen name="piggy" options={{ title: '저금통', tabBarLabel: '저금통', tabBarAccessibilityLabel: '저금통', href: FEATURES.piggy ? undefined : null, tabBarIcon: icon('wallet', 'wallet-outline') }} />
      <Tabs.Screen name="academy" options={{ title: '학원', tabBarLabel: '학원', tabBarAccessibilityLabel: '학원', tabBarIcon: icon('school', 'school-outline') }} />
      <Tabs.Screen name="stickers" options={{ title: '칭찬', tabBarLabel: '칭찬', tabBarAccessibilityLabel: '칭찬', href: FEATURES.rewards ? undefined : null, tabBarIcon: icon('diamond', 'diamond-outline') }} />
      <Tabs.Screen name="manage" options={{ title: '설정', tabBarLabel: '설정', tabBarAccessibilityLabel: '설정', tabBarIcon: icon('settings', 'settings-outline') }} />
    </Tabs>
  );
}
