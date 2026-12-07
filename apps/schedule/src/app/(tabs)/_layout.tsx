import { Platform } from 'react-native';
import { Tabs } from 'expo-router/tabs';
import { colors, Icon, type IconName } from '@woorizip/ui';

const icon =
  (on: IconName, off: IconName) =>
  ({ focused, color }: { focused: boolean; color: unknown }) => <Icon name={focused ? on : off} size={22} color={String(color)} />;

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.ink,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: {
          backgroundColor: colors.bg,
          borderTopColor: colors.ink,
          // 웹에는 하단 안전 영역이 없어 라벨이 화면 끝에 붙으므로 여백을 줍니다.
          ...(Platform.OS === 'web' ? { height: 58, paddingBottom: 6 } : null),
        },
        // 라벨이 아이콘에 밀려 줄어들면(웹) 글자 아래가 잘리므로 줄어들지 않게 고정합니다.
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600', flexShrink: 0 },
      }}
    >
      <Tabs.Screen name="index" options={{ title: '오늘', tabBarIcon: icon('today', 'today-outline') }} />
      <Tabs.Screen name="week" options={{ title: '일주일', tabBarIcon: icon('calendar', 'calendar-outline') }} />
      <Tabs.Screen name="stickers" options={{ title: '칭찬', tabBarIcon: icon('star', 'star-outline') }} />
      <Tabs.Screen name="manage" options={{ title: '관리', tabBarIcon: icon('settings', 'settings-outline') }} />
    </Tabs>
  );
}
