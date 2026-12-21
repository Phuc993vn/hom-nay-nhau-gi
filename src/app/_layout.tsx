import { useState } from 'react';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { IntroSplash } from '@/components/IntroSplash';
import { useTheme } from '@/hooks/use-theme';
import { AppStoreProvider } from '@/store/AppStore';

export default function RootLayout() {
  const [introDone, setIntroDone] = useState(false);
  // Nav theme theo VIBE đang chọn — đổi vibe là toàn bộ app (kể cả header các trang con) đổi màu
  const { colors, isDark } = useTheme();
  const Base = isDark ? DarkTheme : DefaultTheme;
  const navTheme = {
    ...Base,
    colors: {
      ...Base.colors,
      primary: colors.primary,
      background: colors.background,
      card: colors.card,
      text: colors.text,
      border: colors.border,
      notification: colors.primary,
    },
  };

  return (
    <AppStoreProvider>
      <ThemeProvider value={navTheme}>
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: colors.card },
            headerTintColor: colors.primary,
            headerTitleStyle: { fontWeight: '700' },
            headerBackTitle: 'Quay lại',
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="suggestions" options={{ title: 'Gợi ý hôm nay' }} />
          <Stack.Screen name="outing/new" options={{ title: 'Tạo buổi nhậu' }} />
          <Stack.Screen name="outing/[id]" options={{ title: 'Buổi nhậu' }} />
          <Stack.Screen name="bill/[id]" options={{ title: 'Chia bill' }} />
          <Stack.Screen name="recipe/[id]" options={{ title: 'Công thức' }} />
          <Stack.Screen name="stats" options={{ title: 'Lịch sử nhậu' }} />
          <Stack.Screen name="venues" options={{ title: 'Quán nhậu của tôi' }} />
        </Stack>
        <StatusBar style={isDark ? 'light' : 'dark'} />
        {/* Màn hình chào mừng khi mở app — chạm để bỏ qua */}
        {!introDone && <IntroSplash onDone={() => setIntroDone(true)} />}
      </ThemeProvider>
    </AppStoreProvider>
  );
}
