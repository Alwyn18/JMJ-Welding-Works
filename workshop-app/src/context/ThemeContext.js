import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { Platform } from 'react-native';

const APPEARANCE_KEY = 'jmj_workshop_appearance_mode';

const LIGHT_PALETTE = {
  mode: 'light',
  bg: '#F3F2EE',
  bgWarm: '#E9E6DF',
  surface: '#FFFFFF',
  surfaceGlass: 'rgba(255, 255, 255, 0.78)',
  surfaceTint: '#EFECE6',
  cardBorder: 'rgba(255, 255, 255, 0.88)',
  text: '#141619',
  textMuted: '#636872',
  textSubtle: '#8E94A0',
  dockBg: 'rgba(255, 255, 255, 0.78)',
  dockBorder: 'rgba(255, 255, 255, 0.94)',
  dockActivePill: 'rgba(20, 22, 26, 0.09)',
  dockActiveContent: '#141619',
  dockInactiveIcon: 'rgba(20, 22, 26, 0.68)',
};

const DARK_PALETTE = {
  mode: 'dark',
  bg: '#121317',
  bgWarm: '#191B21',
  surface: '#1C1F26',
  surfaceGlass: 'rgba(28, 31, 38, 0.84)',
  surfaceTint: 'rgba(255, 255, 255, 0.08)',
  cardBorder: 'rgba(255, 255, 255, 0.14)',
  text: '#F5F7FA',
  textMuted: '#A1A8B3',
  textSubtle: '#7E8694',
  dockBg: 'rgba(24, 26, 32, 0.82)',
  dockBorder: 'rgba(255, 255, 255, 0.20)',
  dockActivePill: 'rgba(255, 255, 255, 0.16)',
  dockActiveContent: '#FFFFFF',
  dockInactiveIcon: 'rgba(255, 255, 255, 0.68)',
};

const ThemeContext = createContext({
  mode: 'light',
  isDark: false,
  palette: LIGHT_PALETTE,
  setAppearance: async () => {},
  toggleAppearance: async () => {},
});

export function ThemeProvider({ children }) {
  const [mode, setMode] = useState('light');

  useEffect(() => {
    AsyncStorage.getItem(APPEARANCE_KEY)
      .then((saved) => {
        if (saved === 'dark' || saved === 'light') setMode(saved);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      document.documentElement.dataset.theme = mode;
      document.body.style.backgroundColor = mode === 'dark' ? DARK_PALETTE.bg : LIGHT_PALETTE.bg;
    }
  }, [mode]);

  const setAppearance = async (next) => {
    const clean = next === 'dark' ? 'dark' : 'light';
    setMode(clean);
    try {
      await AsyncStorage.setItem(APPEARANCE_KEY, clean);
    } catch {
      // ignore storage errors
    }
  };

  const toggleAppearance = async () => {
    await setAppearance(mode === 'dark' ? 'light' : 'dark');
  };

  const value = useMemo(
    () => ({
      mode,
      isDark: mode === 'dark',
      palette: mode === 'dark' ? DARK_PALETTE : LIGHT_PALETTE,
      setAppearance,
      toggleAppearance,
    }),
    [mode]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useAppTheme() {
  return useContext(ThemeContext);
}
