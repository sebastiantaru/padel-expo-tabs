// src/theme/index.ts
import { DarkTheme, DefaultTheme, Theme } from '@react-navigation/native';
import Colors from '@/constants/Colors';

type Extra = {
  surface: string;
  tint: string;
  tabIconDefault: string;
  tabIconSelected: string;
};

// We return the (augmented) Theme so it fits ThemeProvider perfectly.
export function buildTheme(mode: 'light' | 'dark'): Theme {
  const base = mode === 'dark' ? DarkTheme : DefaultTheme;
  const custom = Colors[mode];

  const theme: Theme = {
    ...base, // preserves .dark, .fonts, etc.
    colors: {
      ...base.colors,
      // align base tokens with your palette
      primary: custom.tint,
      text: custom.text,
      background: custom.background,
      card: custom.surface,

      // keep base others
      border: base.colors.border,
      notification: base.colors.notification,

      // add your extra tokens (these are allowed via our d.ts augmentation)
      // @ts-expect-error - augmented in src/types/react-navigation.d.ts
      surface: custom.surface,
      // @ts-expect-error
      tint: custom.tint,
      // @ts-expect-error
      tabIconDefault: custom.tabIconDefault,
      // @ts-expect-error
      tabIconSelected: custom.tabIconSelected,
    },
  };

  return theme;
}

