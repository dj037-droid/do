import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { MealProvider } from '@woorizip/meal';
import { colors } from '@woorizip/ui';

export default function RootLayout() {
  return (
    <MealProvider>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerTintColor: colors.primary,
          headerStyle: { backgroundColor: colors.bg },
          headerTitleStyle: { color: colors.text },
          contentStyle: { backgroundColor: colors.bg },
          headerBackTitle: '뒤로',
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="recipe/[id]" options={{ title: '레시피' }} />
      </Stack>
    </MealProvider>
  );
}
