import { Tabs, type BottomTabBarProps } from 'expo-router/tabs';
import { PillTabBar, type IconName } from '@woorizip/ui';

const TABS: Record<string, { label: string; icon: IconName; iconOn: IconName }> = {
  index: { label: '오늘', icon: 'restaurant-outline', iconOn: 'restaurant' },
  week: { label: '주간 식단', icon: 'calendar-outline', iconOn: 'calendar' },
  shopping: { label: '장보기', icon: 'cart-outline', iconOn: 'cart' },
  family: { label: '우리 가족', icon: 'people-outline', iconOn: 'people' },
};

/** 떠 있는 알약 모양 탭 바 (아이콘 위주, 지금 탭만 이름 표시) */
function TabBar({ state, emitter, navigateToTab, insets }: BottomTabBarProps) {
  return (
    <PillTabBar
      bottomInset={insets.bottom}
      items={state.routes.map((route, index) => {
        const focused = state.index === index;
        const t = TABS[route.name] ?? { label: route.name, icon: 'ellipse-outline', iconOn: 'ellipse' };
        return {
          key: route.key,
          ...t,
          focused,
          onPress: () => {
            const e = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (!focused && !e.defaultPrevented) navigateToTab(route.key);
          },
          onLongPress: () => emitter.emit({ type: 'tabLongPress', target: route.key }),
        };
      })}
    />
  );
}

export default function TabsLayout() {
  return (
    <Tabs tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" options={{ title: '오늘' }} />
      <Tabs.Screen name="week" options={{ title: '주간 식단' }} />
      <Tabs.Screen name="shopping" options={{ title: '장보기' }} />
      <Tabs.Screen name="family" options={{ title: '우리 가족' }} />
    </Tabs>
  );
}
