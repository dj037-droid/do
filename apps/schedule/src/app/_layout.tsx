import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { AlarmOverlay, KidsProvider, kidsColors as colors, KIDS_FONT as FONT } from '@woorizip/schedule';

/** 웹: 글자 선택·포커스 테두리 색을 테마에 맞춥니다. */
function useWebTheme() {
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const el = document.createElement('style');
    el.textContent = `
      html, body { background: ${colors.bg}; -webkit-font-smoothing: antialiased; text-rendering: optimizeLegibility; }
      ::selection { background: ${colors.primarySoft}; color: ${colors.text}; }
      * { caret-color: ${colors.primary}; -webkit-tap-highlight-color: transparent; }
      :focus { outline: none; }
      :focus-visible { outline: 2px solid ${colors.primary}; outline-offset: 2px; border-radius: 12px; }
    `;
    document.head.appendChild(el);
    return () => el.remove();
  }, []);
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    [FONT.regular]: require('../../assets/fonts/Pretendard-Regular.ttf'),
    [FONT.semibold]: require('../../assets/fonts/Pretendard-SemiBold.ttf'),
    [FONT.bold]: require('../../assets/fonts/Pretendard-Bold.ttf'),
  });
  useWebTheme();
  if (!fontsLoaded && !fontError) return null;
  return (
    <KidsProvider>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerTintColor: colors.text,
          headerStyle: { backgroundColor: colors.bg },
          headerTitleStyle: { color: colors.text, fontFamily: FONT.semibold, fontSize: 17 },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.bg },
          headerBackTitle: '뒤로',
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="item/[id]" options={{ title: '일정' }} />
        <Stack.Screen name="portfolio" options={{ headerShown: false, title: '학원 분석' }} />
        <Stack.Screen name="study" options={{ headerShown: false, title: '공부 분석' }} />
        <Stack.Screen name="kid" options={{ headerShown: false, title: '아이 화면' }} />
        <Stack.Screen name="diary" options={{ headerShown: false, title: '우리의 교환일기' }} />
        <Stack.Screen name="family" options={{ headerShown: false, title: '우리 가족 성향' }} />
        <Stack.Screen name="welcome" options={{ headerShown: false, title: '시작하기', gestureEnabled: false }} />
      </Stack>
      <AlarmOverlay />
    </KidsProvider>
  );
}
