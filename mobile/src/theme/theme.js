import { Platform } from 'react-native';

export const COLORS = {
  // Warm sculptural alabaster + deep obsidian editorial contrast (Apple visionOS + reference DNA)
  bg: '#F3F2EE',
  bgWarm: '#E9E6DF',
  surface: '#FFFFFF',
  surfaceGlass: 'rgba(255, 255, 255, 0.72)',
  surfaceGlassDark: 'rgba(26, 29, 34, 0.78)',
  surfaceGlassMenu: 'rgba(34, 38, 46, 0.86)',
  surfaceGlassActive: 'rgba(255, 255, 255, 0.20)',
  surfaceTint: '#EFECE6',
  obsidian: '#16181B',
  obsidianCard: '#1B1D20',
  obsidianWave: '#2B2F36',

  border: 'rgba(20, 22, 25, 0.08)',
  borderGlass: 'rgba(255, 255, 255, 0.88)',
  borderGlassDark: 'rgba(255, 255, 255, 0.22)',

  // Forged Bronze & Amber Glow
  bronze: '#C97A32',
  amber: '#E8832A',
  gold: '#DFB06E',
  bronzeMuted: 'rgba(201, 122, 50, 0.14)',

  // Typography
  text: '#141619',
  textOnDark: '#F8F9FA',
  textMuted: '#636872',
  textMutedOnDark: 'rgba(248, 249, 250, 0.70)',
  textSubtle: '#8E94A0',

  // Semantic
  success: '#22C55E',
  successBg: 'rgba(34, 197, 94, 0.14)',
  warning: '#F59E0B',
  warningBg: 'rgba(245, 158, 11, 0.15)',
  danger: '#EF4444',
  dangerBg: 'rgba(239, 68, 68, 0.14)',
  info: '#3B82F6',
  infoBg: 'rgba(59, 130, 246, 0.13)',
};

export const SPACING = {
  xs: 6,
  sm: 10,
  md: 16,
  lg: 24,
  xl: 32,
};

export const RADIUS = {
  sm: 12,
  md: 18,
  lg: 24,
  xl: 32,
  pill: 999,
};

export const SHADOWS = {
  card: Platform.select({
    web: {
      boxShadow: '0 12px 34px rgba(16, 18, 22, 0.08)',
    },
    default: {
      shadowColor: '#101216',
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: 0.09,
      shadowRadius: 20,
      elevation: 5,
    },
  }),
  floating: Platform.select({
    web: {
      boxShadow: '0 22px 50px rgba(10, 12, 16, 0.24)',
    },
    default: {
      shadowColor: '#0A0C10',
      shadowOffset: { width: 0, height: 14 },
      shadowOpacity: 0.22,
      shadowRadius: 28,
      elevation: 12,
    },
  }),
};

export const GLASS_STYLE = Platform.select({
  web: {
    backdropFilter: 'blur(26px) saturate(160%)',
    WebkitBackdropFilter: 'blur(26px) saturate(160%)',
  },
  default: {},
});

export const GLASS_HEAVY_STYLE = Platform.select({
  web: {
    backdropFilter: 'blur(38px) saturate(185%)',
    WebkitBackdropFilter: 'blur(38px) saturate(185%)',
  },
  default: {},
});
