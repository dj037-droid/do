import { NanumMyeongjo_400Regular } from '@expo-google-fonts/nanum-myeongjo/400Regular';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { MealProvider } from '@woorizip/meal';
import { colors, WebGlobalStyle } from '@woorizip/ui';

export default function RootLayout() {
  // 제목용 명조체. 불러오기 전에는 화면을 그리지 않아 글꼴이 바뀌며 흔들리는 일이 없습니다.
  const [fontsLoaded, fontError] = useFonts({ NanumMyeongjo_400Regular });
  if (!fontsLoaded && !fontError) return null;
  return (
    <MealProvider>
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
        <Stack.Screen name="recipe/[id]" options={{ title: '레시피' }} />
      </Stack>
    </MealProvider>
  );
}
