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
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: {
          backgroundColor: colors.card,
          borderTopColor: colors.line,
          // 웹에는 하단 안전 영역이 없어 라벨이 화면 끝에 붙으므로 여백을 줍니다.
          ...(Platform.OS === 'web' ? { height: 58, paddingBottom: 6 } : null),
        },
        // 라벨이 아이콘에 밀려 줄어들면(웹) 글자 아래가 잘리므로 줄어들지 않게 고정합니다.
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600', flexShrink: 0 },
      }}
    >
      <Tabs.Screen name="index" options={{ title: '오늘', tabBarIcon: icon('restaurant', 'restaurant-outline') }} />
      <Tabs.Screen name="week" options={{ title: '주간 식단', tabBarIcon: icon('calendar', 'calendar-outline') }} />
      <Tabs.Screen name="shopping" options={{ title: '장보기', tabBarIcon: icon('cart', 'cart-outline') }} />
      <Tabs.Screen name="family" options={{ title: '우리 가족', tabBarIcon: icon('people', 'people-outline') }} />
    </Tabs>
  );
}
