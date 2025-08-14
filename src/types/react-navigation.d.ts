// src/types/react-navigation.d.ts
import '@react-navigation/native';

declare module '@react-navigation/native' {
  export type ThemeColorsExtra = {
    surface: string;
    tint: string;
    tabIconDefault: string;
    tabIconSelected: string;
  };

  export interface Theme {
    colors: Theme['colors'] & ThemeColorsExtra;
  }
}

