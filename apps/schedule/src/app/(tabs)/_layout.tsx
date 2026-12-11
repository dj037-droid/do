import { Redirect } from 'expo-router';
import { Tabs } from 'expo-router/tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FEATURES, kidsColors as colors, KIDS_FONT, KidsIcon, useKids } from '@woorizip/schedule';

type IconName = React.ComponentProps<typeof KidsIcon>['name'];
const icon =
  (on: IconName, off: IconName) =>
  ({ focused, color }: { focused: boolean; color: unknown }) => <KidsIcon name={focused ? on : off} size={22} color={String(color)} />;

/** 아래에 붙은 평평한 탭 막대 */
export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const { ready, onboarded } = useKids();
  if (!ready) return null;
  if (!onboarded) return <Redirect href={'/welcome' as never} />;
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.bg },
        tabBarActiveTintColor: colors.ink,
        tabBarInactiveTintColor: colors.faint,
        tabBarStyle: {
          height: 58 + insets.bottom,
          paddingTop: 6,
          paddingBottom: Math.max(insets.bottom, 8),
          borderTopWidth: 1,
          borderTopColor: colors.line,
          backgroundColor: colors.card,
          elevation: 0,
          shadowOpacity: 0,
        },
        tabBarItemStyle: { maxWidth: 120 },
        tabBarLabelStyle: { fontSize: 11, fontFamily: KIDS_FONT.semibold, flexShrink: 0 },
      }}
    >
      <Tabs.Screen name="index" options={{ title: '오늘', tabBarIcon: icon('today', 'today-outline') }} />
      <Tabs.Screen name="week" options={{ title: '일주일', tabBarIcon: icon('calendar', 'calendar-outline') }} />
      <Tabs.Screen name="piggy" options={{ title: '저금통', href: FEATURES.piggy ? undefined : null, tabBarIcon: icon('wallet', 'wallet-outline') }} />
      <Tabs.Screen name="academy" options={{ title: '학원', tabBarIcon: icon('school', 'school-outline') }} />
      <Tabs.Screen name="stickers" options={{ title: '칭찬', href: FEATURES.rewards ? undefined : null, tabBarIcon: icon('diamond', 'diamond-outline') }} />
      <Tabs.Screen name="manage" options={{ title: '관리', tabBarIcon: icon('settings', 'settings-outline') }} />
    </Tabs>
  );
}
