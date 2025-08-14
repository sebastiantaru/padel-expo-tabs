import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Appearance } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

type ThemeMode = 'light' | 'dark' | 'system';
type Ctx = {
  mode: ThemeMode;               // user-selected: light | dark | system
  resolved: 'light' | 'dark';    // what the app should currently render
  toggleTheme: () => void;       // cycles: light -> dark -> system -> light
  setMode: (m: ThemeMode) => void;
};

const ThemeContext = createContext<Ctx | undefined>(undefined);
const STORAGE_KEY = 'app.theme.mode';

export function AppThemeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = useState<ThemeMode>('system');
  const [system, setSystem] = useState<'light' | 'dark'>(Appearance.getColorScheme() ?? 'light');

  // Load saved preference & listen to system changes
  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then(v => {
      if (v === 'light' || v === 'dark' || v === 'system') setMode(v);
    });
    const sub = Appearance.addChangeListener(({ colorScheme }) => {
      setSystem((colorScheme ?? 'light') as 'light' | 'dark');
    });
    return () => sub.remove();
  }, []);

  const resolved = mode === 'system' ? system : mode;

  const toggleTheme = useCallback(() => {
    setMode(prev => {
      const next = prev === 'light' ? 'dark' : prev === 'dark' ? 'system' : 'light';
      AsyncStorage.setItem(STORAGE_KEY, next);
      return next as ThemeMode;
    });
  }, []);

  const setModePersist = useCallback((m: ThemeMode) => {
    setMode(m);
    AsyncStorage.setItem(STORAGE_KEY, m);
  }, []);

  const value = useMemo(
    () => ({ mode, resolved, toggleTheme, setMode: setModePersist }),
    [mode, resolved, toggleTheme, setModePersist]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useAppTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useAppTheme must be used within AppThemeProvider');
  return ctx;
}
