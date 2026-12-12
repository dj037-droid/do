import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { MealProvider, useReminderNavigation } from '@woorizip/meal';
import { colors, WebGlobalStyle } from '@woorizip/ui';

function ReminderLinks() {
  useReminderNavigation();
  return null;
}

export default function RootLayout() {
  return (
    <MealProvider>
      <ReminderLinks />
      <StatusBar style="dark" />
      <WebGlobalStyle />
      <Stack
        screenOptions={{
          headerTintColor: colors.ink,
          headerShadowVisible: false,
          headerStyle: { backgroundColor: colors.bg },
          headerTitleStyle: { color: colors.text },
          contentStyle: { backgroundColor: colors.bg },
          headerBackTitle: '뒤로',
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="recipe/[id]" options={{ title: '레시피' }} />
        <Stack.Screen name="search" options={{ headerShown: false, title: '메뉴 찾기' }} />
        <Stack.Screen name="credits" options={{ title: '사진 출처' }} />
        <Stack.Screen name="kit" options={{ title: '아이 식사 준비물' }} />
      </Stack>
    </MealProvider>
  );
}
