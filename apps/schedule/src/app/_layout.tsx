import { NanumMyeongjo_400Regular } from '@expo-google-fonts/nanum-myeongjo/400Regular';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AlarmOverlay, KidsProvider } from '@woorizip/schedule';
import { colors, WebGlobalStyle } from '@woorizip/ui';

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({ NanumMyeongjo_400Regular });
  if (!fontsLoaded && !fontError) return null;
  return (
    <KidsProvider>
      <StatusBar style="dark" />
      <WebGlobalStyle />
      <Stack
        screenOptions={{
          headerTintColor: colors.ink,
          headerStyle: { backgroundColor: colors.bg },
          headerTitleStyle: { color: colors.text },
          contentStyle: { backgroundColor: colors.bg },
          headerBackTitle: '뒤로',
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="item/[id]" options={{ title: '일정' }} />
      </Stack>
      <AlarmOverlay />
    </KidsProvider>
  );
}
