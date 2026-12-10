import { Redirect } from 'expo-router';
import { Tabs } from 'expo-router/tabs';
import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FEATURES, kidsColors as colors, KidsIcon, useKids } from '@woorizip/schedule';

type IconName = React.ComponentProps<typeof KidsIcon>['name'];
const icon =
  (on: IconName, off: IconName) =>
  ({ focused, color }: { focused: boolean; color: unknown }) => <KidsIcon name={focused ? on : off} size={22} color={String(color)} />;

/** 화면 위에 떠 있는 둥근 탭 막대 */
export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { ready, onboarded } = useKids();
  if (!ready) return null;
  if (!onboarded) return <Redirect href={'/welcome' as never} />;
  // 넓은 화면에서도 막대가 너무 길어지지 않게 최대 480으로 가운데 둡니다.
  const side = Math.max(20, (width - 480) / 2);
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.bg },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.faint,
        tabBarStyle: {
          position: 'absolute',
          left: side,
          right: side,
          bottom: Math.max(insets.bottom, 14),
          height: 66,
          paddingTop: 8,
          paddingBottom: 8,
          borderRadius: 24,
          borderTopWidth: 0,
          borderWidth: 1,
          borderColor: colors.line,
          backgroundColor: 'rgba(255,255,255,0.97)',
          elevation: 8,
          shadowColor: '#4B39E0',
          shadowOpacity: 0.12,
          shadowRadius: 16,
          shadowOffset: { width: 0, height: 6 },
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '700', flexShrink: 0 },
      }}
    >
      <Tabs.Screen name="index" options={{ title: '오늘', tabBarIcon: icon('planet', 'planet-outline') }} />
      <Tabs.Screen name="week" options={{ title: '일주일', tabBarIcon: icon('calendar', 'calendar-outline') }} />
      <Tabs.Screen name="piggy" options={{ title: '저금통', href: FEATURES.piggy ? undefined : null, tabBarIcon: icon('wallet', 'wallet-outline') }} />
      <Tabs.Screen name="academy" options={{ title: '학원', tabBarIcon: icon('school', 'school-outline') }} />
      <Tabs.Screen name="stickers" options={{ title: '칭찬', href: FEATURES.rewards ? undefined : null, tabBarIcon: icon('diamond', 'diamond-outline') }} />
      <Tabs.Screen name="manage" options={{ title: '관리', tabBarIcon: icon('settings', 'settings-outline') }} />
    </Tabs>
  );
}
