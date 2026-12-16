/**
 * Hook theme theo VIBE (3 vibe quán nhậu, lưu AsyncStorage).
 * Giữ tương thích: trả về { colors, scheme } như cũ + thêm vibe.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

import { VIBE_TOKENS, type VibeId, type VibeTokens, type WatermarkLevel } from '@/theme/vibes';

const VIBE_KEY = 'homnaynhaugi_vibe';
const WM_KEY = 'homnaynhaugi_watermark';

let currentVibe: VibeId = 'beer-charcoal';
let currentWatermark: WatermarkLevel = 'medium';
let hydrated = false;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}

// Nạp vibe đã lưu (fire-and-forget)
const VALID_VIBES: VibeId[] = ['beer-charcoal', 'neon-street', 'golden-lager', 'stout-copper', 'fresh-lager'];
AsyncStorage.getItem(VIBE_KEY)
  .then((v) => {
    if (v && (VALID_VIBES as string[]).includes(v)) {
      currentVibe = v as VibeId;
      hydrated = true;
      emit();
    }
  })
  .catch(() => {});
AsyncStorage.getItem(WM_KEY)
  .then((w) => {
    if (w === 'light' || w === 'medium' || w === 'strong') {
      currentWatermark = w;
      emit();
    }
  })
  .catch(() => {});

export function setVibe(v: VibeId) {
  currentVibe = v;
  AsyncStorage.setItem(VIBE_KEY, v).catch(() => {});
  emit();
}

export function setWatermarkLevel(w: WatermarkLevel) {
  currentWatermark = w;
  AsyncStorage.setItem(WM_KEY, w).catch(() => {});
  emit();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot() {
  return currentVibe + '|' + currentWatermark + (hydrated ? '|h' : '');
}

export function useVibeState() {
  useSyncExternalStore(subscribe, getSnapshot);
  return { vibe: currentVibe, watermark: currentWatermark };
}

export function useTheme(): { colors: VibeTokens; scheme: 'dark' | 'light'; vibe: VibeId; isDark: boolean; watermark: WatermarkLevel } {
  const { vibe, watermark } = useVibeState();
  const tokens = VIBE_TOKENS[vibe];
  return { colors: tokens, scheme: tokens.isDark ? 'dark' : 'light', vibe, isDark: tokens.isDark, watermark };
}

export type AppColors = VibeTokens;
