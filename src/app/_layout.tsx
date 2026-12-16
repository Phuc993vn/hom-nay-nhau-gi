import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme } from 'react-native';

import { AppStoreProvider } from '@/store/AppStore';

const LightNav = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: '#EA580C',
    background: '#FBF8F3',
    card: '#FBF8F3',
    text: '#1C1917',
    border: '#EDE7DE',
    notification: '#EA580C',
  },
};

const DarkNav = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    primary: '#FB923C',
    background: '#151210',
    card: '#1D1915',
    border: '#38322B',
    notification: '#FB923C',
  },
};

export default function RootLayout() {
  const scheme = useColorScheme();
  const navTheme = scheme === 'dark' ? DarkNav : LightNav;
  const headerBg = scheme === 'dark' ? '#1D1915' : '#EA580C';

  return (
    <AppStoreProvider>
      <ThemeProvider value={navTheme}>
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: headerBg },
            headerTintColor: scheme === 'dark' ? '#FB923C' : '#FFFFFF',
            headerTitleStyle: { fontWeight: '700' },
            headerBackTitle: 'Quay lại',
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="outing/new" options={{ title: 'Tạo buổi nhậu' }} />
          <Stack.Screen name="outing/[id]" options={{ title: 'Buổi nhậu' }} />
          <Stack.Screen name="bill/[id]" options={{ title: 'Chia bill' }} />
          <Stack.Screen name="recipe/[id]" options={{ title: 'Công thức' }} />
        </Stack>
        <StatusBar style={scheme === 'dark' ? 'light' : 'light'} />
      </ThemeProvider>
    </AppStoreProvider>
  );
}
