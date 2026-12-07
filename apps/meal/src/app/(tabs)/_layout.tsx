import { Tabs } from 'expo-router/tabs';
import { Text } from 'react-native';
import { colors } from '@woorizip/ui';

const icon = (emoji: string) => () => <Text style={{ fontSize: 20 }}>{emoji}</Text>;

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { backgroundColor: colors.card, borderTopColor: colors.line },
      }}
    >
      <Tabs.Screen name="index" options={{ title: '오늘', tabBarIcon: icon('🍚') }} />
      <Tabs.Screen name="week" options={{ title: '주간 식단', tabBarIcon: icon('📅') }} />
      <Tabs.Screen name="shopping" options={{ title: '장보기', tabBarIcon: icon('🛒') }} />
      <Tabs.Screen name="family" options={{ title: '우리 가족', tabBarIcon: icon('👨‍👩‍👧') }} />
    </Tabs>
  );
}
