import { useTheme as useThemeBase } from '@react-navigation/native';
import type { NavTheme } from '@/theme';

export function useNavTheme() {
  return useThemeBase() as unknown as NavTheme;
}
