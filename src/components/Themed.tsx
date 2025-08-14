// src/components/Themed.tsx

// src/components/Themed.tsx
import {
  Text as DefaultText,
  View as DefaultView,
  ScrollView as DefaultScrollView,
  ScrollViewProps as RNScrollViewProps,
} from 'react-native';
import { useTheme } from '@react-navigation/native';
import Colors from '@/constants/Colors';

type ThemeProps = { lightColor?: string; darkColor?: string };
export type TextProps = ThemeProps & DefaultText['props'];
export type ViewProps = ThemeProps & DefaultView['props'];
export type ThemedScrollViewProps = ThemeProps & RNScrollViewProps;

export function useThemeColor(
  props: { light?: string; dark?: string },
  colorName:
    | 'text'
    | 'background'
    | 'card'
    | 'border'
    | 'surface'
    | 'tint'
    | keyof typeof Colors.light
) {
  const { colors, dark } = useTheme();
  const themeKey = dark ? 'dark' : 'light';
  const fromProps = props[themeKey];
  if (fromProps) return fromProps;

  // Prefer Nav theme for known tokens (base + our extras)
  // @ts-expect-error: colors is augmented in src/types/react-navigation.d.ts
  if (colorName in colors) return (colors as any)[colorName];

  // Fallback to your palette for any leftover custom keys
  return Colors[themeKey][colorName as keyof typeof Colors.light];
}

export function Text(props: TextProps) {
  const { style, lightColor, darkColor, ...otherProps } = props;
  const color = useThemeColor({ light: lightColor, dark: darkColor }, 'text');
  return <DefaultText style={[{ color }, style]} {...otherProps} />;
}

export function View(props: ViewProps) {
  const { style, lightColor, darkColor, ...otherProps } = props;
  const backgroundColor = useThemeColor({ light: lightColor, dark: darkColor }, 'background');
  return <DefaultView style={[{ backgroundColor }, style]} {...otherProps} />;
}

export function ScrollView(props: ThemedScrollViewProps) {
  const { style, lightColor, darkColor, ...otherProps } = props;
  const backgroundColor = useThemeColor({ light: lightColor, dark: darkColor }, 'background');
  return <DefaultScrollView style={[{ backgroundColor }, style]} {...otherProps} />;
}

// import {
//   Text as DefaultText,
//   View as DefaultView,
//   ScrollView as DefaultScrollView,
//   ScrollViewProps as RNScrollViewProps,
// } from 'react-native';
// import { useTheme } from '@react-navigation/native'; // ✅ use nav theme
// import Colors from '@/constants/Colors';

// type ThemeProps = {
//   lightColor?: string;
//   darkColor?: string;
// };

// export type TextProps = ThemeProps & DefaultText['props'];
// export type ViewProps = ThemeProps & DefaultView['props'];
// export type ThemedScrollViewProps = ThemeProps & RNScrollViewProps;

// export function useThemeColor(
//   props: { light?: string; dark?: string },
//   colorName: 'text' | 'background' | 'card' | 'border' | keyof typeof Colors.light
// ) {
//   const { colors, dark } = useTheme();
//   const themeKey = dark ? 'dark' : 'light';
//   const colorFromProps = props[themeKey];

//   if (colorFromProps) return colorFromProps;

//   // Prefer React Navigation theme for core tokens
//   if (colorName === 'text') return colors.text;
//   if (colorName === 'background') return colors.background;
//   if (colorName === 'card') return colors.card;
//   if (colorName === 'border') return colors.border;

//   // Fallback to your Colors mapping for any custom tokens (e.g., tint, surface)
//   return Colors[themeKey][colorName as keyof typeof Colors.light];
// }

// export function Text(props: TextProps) {
//   const { style, lightColor, darkColor, ...otherProps } = props;
//   const color = useThemeColor({ light: lightColor, dark: darkColor }, 'text');
//   return <DefaultText style={[{ color }, style]} {...otherProps} />;
// }

// export function View(props: ViewProps) {
//   const { style, lightColor, darkColor, ...otherProps } = props;
//   const backgroundColor = useThemeColor({ light: lightColor, dark: darkColor }, 'background');
//   return <DefaultView style={[{ backgroundColor }, style]} {...otherProps} />;
// }

// export function ScrollView(props: ThemedScrollViewProps) {
//   const { style, lightColor, darkColor, ...otherProps } = props;
//   const backgroundColor = useThemeColor({ light: lightColor, dark: darkColor }, 'background');
//   return <DefaultScrollView style={[{ backgroundColor }, style]} {...otherProps} />;
// }
