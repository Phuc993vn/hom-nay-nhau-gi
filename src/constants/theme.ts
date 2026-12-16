/**
 * Bảng màu "Hôm nay nhậu gì" — tông cam ấm, đỏ gạch, vàng nhạt,
 * phù hợp chủ đề ẩm thực tụ tập bạn bè Việt Nam. Hỗ trợ sáng & tối.
 */

import { Platform } from 'react-native';

export const Colors = {
  light: {
    // Thương hiệu
    primary: '#EA580C', // cam ấm
    primaryDark: '#C2410C', // đỏ gạch
    primarySoft: '#FFEDD5', // nền cam nhạt
    accent: '#F59E0B', // vàng
    accentSoft: '#FEF3C7', // vàng nhạt

    // Nền & chữ
    background: '#FBF8F3', // trắng ấm
    card: '#FFFFFF',
    border: '#EDE7DE',
    text: '#1C1917',
    textSecondary: '#78716C',
    textMuted: '#A8A29E',

    // Trạng thái
    success: '#15803D',
    successSoft: '#DCFCE7',
    danger: '#DC2626',
    dangerSoft: '#FEE2E2',
    info: '#2563EB',
    infoSoft: '#DBEAFE',
    warning: '#B45309',
    warningSoft: '#FEF3C7',

    // Giữ tương thích với template cũ
    backgroundElement: '#F3EEE7',
    backgroundSelected: '#E7DFD3',
  },
  dark: {
    primary: '#FB923C',
    primaryDark: '#FDBA74',
    primarySoft: '#431407',
    accent: '#FBBF24',
    accentSoft: '#451A03',

    background: '#151210',
    card: '#221E1A',
    border: '#38322B',
    text: '#F5F0EA',
    textSecondary: '#B8AFA5',
    textMuted: '#8A8178',

    success: '#4ADE80',
    successSoft: '#14361F',
    danger: '#F87171',
    dangerSoft: '#3F1515',
    info: '#60A5FA',
    infoSoft: '#152A4A',
    warning: '#FBBF24',
    warningSoft: '#3B2708',

    backgroundElement: '#2A251F',
    backgroundSelected: '#3A332A',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const MaxContentWidth = 640;
