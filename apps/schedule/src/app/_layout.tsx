import { BlackHanSans_400Regular } from '@expo-google-fonts/black-han-sans/400Regular';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { AlarmOverlay, KidsProvider, kidsColors as colors, KIDS_DISPLAY } from '@woorizip/schedule';

/** 웹: 글자 선택·포커스 테두리·입력칸 안내 글자를 밤하늘 테마 색으로 맞춥니다. */
function useWebTheme() {
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const el = document.createElement('style');
    el.textContent = `
      html, body { background: ${colors.bg}; }
      ::selection { background: ${colors.primary}; color: #fff; }
      * { caret-color: ${colors.primary}; -webkit-tap-highlight-color: transparent; }
      :focus { outline: none; }
      :focus-visible { outline: 2px solid ${colors.primary}; outline-offset: 2px; border-radius: 14px; }
    `;
    document.head.appendChild(el);
    return () => el.remove();
  }, []);
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({ BlackHanSans_400Regular });
  useWebTheme();
  if (!fontsLoaded && !fontError) return null;
  return (
    <KidsProvider>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerTintColor: colors.text,
          headerStyle: { backgroundColor: colors.bg },
          headerTitleStyle: { color: colors.text, fontFamily: KIDS_DISPLAY },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.bg },
          headerBackTitle: '뒤로',
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="item/[id]" options={{ title: '일정' }} />
        <Stack.Screen name="portfolio" options={{ headerShown: false, title: '학원 분석' }} />
        <Stack.Screen name="solo" options={{ headerShown: false, title: '혼자서도 척척' }} />
        <Stack.Screen name="family" options={{ headerShown: false, title: '우리 가족 성향' }} />
        <Stack.Screen name="welcome" options={{ headerShown: false, title: '시작하기', gestureEnabled: false }} />
      </Stack>
      <AlarmOverlay />
    </KidsProvider>
  );
}
