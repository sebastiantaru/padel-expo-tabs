// src/app/_layout.tsx

import FontAwesome from '@expo/vector-icons/FontAwesome';
import { ThemeProvider } from '@react-navigation/native';
import { useFonts } from 'expo-font';
import { Slot } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import 'react-native-reanimated';

import { SessionProvider } from '@/ctx';
import { AppThemeProvider, useAppTheme } from '@/ctx/ThemeContext';
import { buildTheme } from '@/theme';

export { ErrorBoundary } from 'expo-router';
export const unstable_settings = { initialRouteName: '(tabs)' };

SplashScreen.preventAutoHideAsync();

function NavThemeBridge({ children }: { children: React.ReactNode }) {
  const { resolved } = useAppTheme(); // 'light' | 'dark'
  const navTheme = buildTheme(resolved); // typed as Theme now
  return <ThemeProvider value={navTheme}>{children}</ThemeProvider>;
}

export default function RootLayout() {
  const [loaded, error] = useFonts({
    SpaceMono: require('@/../assets/fonts/SpaceMono-Regular.ttf'),
    ...FontAwesome.font,
  });

  useEffect(() => { if (error) throw error; }, [error]);
  useEffect(() => { if (loaded) SplashScreen.hideAsync(); }, [loaded]);
  if (!loaded) return null;

  return (
    <SessionProvider>
      <AppThemeProvider>
        <NavThemeBridge>
          <Slot />
        </NavThemeBridge>
      </AppThemeProvider>
    </SessionProvider>
  );
}

// import FontAwesome from '@expo/vector-icons/FontAwesome';
// import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
// import { useFonts } from 'expo-font';
// import { Slot } from 'expo-router';
// import * as SplashScreen from 'expo-splash-screen';
// import { useEffect } from 'react';
// import 'react-native-reanimated';

// import { SessionProvider } from '@/ctx';
// import { AppThemeProvider, useAppTheme } from '@/ctx/ThemeContext';

// export { ErrorBoundary } from 'expo-router';

// export const unstable_settings = { initialRouteName: '(tabs)' };

// SplashScreen.preventAutoHideAsync();

// function NavThemeBridge({ children }: { children: React.ReactNode }) {
//   // Consume our theme and pass the right object to React Navigation
//   const { resolved } = useAppTheme();
//   const navTheme = resolved === 'dark' ? DarkTheme : DefaultTheme;
//   return <ThemeProvider value={navTheme}>{children}</ThemeProvider>;
// }

// export default function RootLayout() {
//   const [loaded, error] = useFonts({
//     SpaceMono: require('@/../assets/fonts/SpaceMono-Regular.ttf'),
//     ...FontAwesome.font,
//   });

//   useEffect(() => { if (error) throw error; }, [error]);
//   useEffect(() => { if (loaded) SplashScreen.hideAsync(); }, [loaded]);

//   if (!loaded) return null;

//   return (
//     <SessionProvider>
//       <AppThemeProvider>
//         <NavThemeBridge>
//           <Slot />
//         </NavThemeBridge>
//       </AppThemeProvider>
//     </SessionProvider>
//   );
// }
