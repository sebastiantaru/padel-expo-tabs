// expo/padel-expo-tabs/src/components/ui/Button.tsx

// adapts to light/dark via useTheme()
// supports variant="primary|secondary|outline|danger|ghost"
// supports sizes sm|md|lg, loading, disabled, fullWidth
// optional leftIcon / rightIcon
// uses your Themed.Text for automatic text color when appropriate

import React from 'react';
import { Pressable, ActivityIndicator, ViewStyle, TextStyle, GestureResponderEvent } from 'react-native';
import { useTheme } from '@react-navigation/native';
import { Text, View as TView } from '@/components/Themed';

type ButtonSize = 'sm' | 'md' | 'lg';
type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost';

type Props = {
  title: string;
  onPress?: (e: GestureResponderEvent) => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  style?: ViewStyle;
  textStyle?: TextStyle;
  accessibilityLabel?: string;
  testID?: string;
};

export default function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  fullWidth = false,
  leftIcon,
  rightIcon,
  style,
  textStyle,
  accessibilityLabel,
  testID,
}: Props) {
  const { colors, dark } = useTheme();

  // sizes
  const paddings: Record<ButtonSize, { py: number; px: number; font: number; radius: number }> = {
    sm: { py: 8,  px: 12, font: 14, radius: 8 },
    md: { py: 12, px: 16, font: 16, radius: 10 },
    lg: { py: 14, px: 20, font: 18, radius: 12 },
  };
  const S = paddings[size];

  // base container
  const base: ViewStyle = {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: S.py,
    paddingHorizontal: S.px,
    borderRadius: S.radius,
    gap: 8,
    opacity: disabled ? 0.6 : 1,
    width: fullWidth ? '100%' : undefined,
  };

  // variants (theme-aware)
  let containerStyle: ViewStyle = {};
  let labelColor: string | undefined;

  switch (variant) {
    case 'primary':
      containerStyle = {
        ...base,
        backgroundColor: dark ? colors.card : colors.primary,
        borderWidth: 1,
        borderColor: colors.border,
      };
      labelColor = dark ? colors.text : '#fff';
      break;
    case 'secondary':
      containerStyle = {
        ...base,
        backgroundColor: colors.card,
        borderWidth: 1,
        borderColor: colors.border,
      };
      labelColor = colors.text;
      break;
    case 'outline':
      containerStyle = {
        ...base,
        backgroundColor: 'transparent',
        borderWidth: 1,
        borderColor: colors.border,
      };
      labelColor = colors.text;
      break;
    case 'danger':
      containerStyle = { ...base, backgroundColor: 'red' };
      labelColor = '#fff';
      break;
    case 'ghost':
      containerStyle = { ...base, backgroundColor: 'transparent' };
      labelColor = colors.text;
      break;
  }

  return (
    <Pressable
      onPress={disabled || loading ? undefined : onPress}
      style={[containerStyle, style]}
      android_ripple={{ color: dark ? '#333' : '#e5e5e5', borderless: false }}
      accessibilityRole="button"
      accessibilityState={{ disabled: disabled || loading }}
      accessibilityLabel={accessibilityLabel ?? title}
      testID={testID}
    >
      {loading ? (
        <ActivityIndicator size="small" color={labelColor} />
      ) : (
        <>
          {leftIcon}
          <Text style={[{ fontWeight: 'bold', fontSize: S.font, color: labelColor }, textStyle]}>
            {title}
          </Text>
          {rightIcon}
        </>
      )}
    </Pressable>
  );
}
