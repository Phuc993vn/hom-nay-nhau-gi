/**
 * Hook theme theo VIBE (5 vibe quán nhậu, lưu AsyncStorage).
 * LƯU Ý QUAN TRỌNG (React Compiler): KHÔNG ĐƯỢC đọc biến module mutable
 * trực tiếp trong render (vd `return { vibe: currentVibe }`) — compiler sẽ
 * memoize giá trị cũ và component không bao giờ thấy vibe mới.
 * → Luôn đọc qua SNAPSHOT chuỗi của useSyncExternalStore (luôn reactive).
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

import { VIBE_TOKENS, type VibeId, type VibeTokens, type WatermarkLevel } from '@/theme/vibes';

const VIBE_KEY = 'homnaynhaugi_vibe';
const WM_KEY = 'homnaynhaugi_watermark';

const VALID_VIBES: VibeId[] = ['beer-charcoal', 'neon-street', 'golden-lager', 'stout-copper', 'fresh-lager'];

let currentVibe: VibeId = 'beer-charcoal';
let currentWatermark: WatermarkLevel = 'medium';
let hydrated = false;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Snapshot dạng chuỗi primitive — useSyncExternalStore so sánh bằng Object.is */
function getSnapshot(): string {
  return currentVibe + '|' + currentWatermark + (hydrated ? '|h' : '');
}

// Nạp vibe đã lưu (fire-and-forget)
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

export function useVibeState(): { vibe: VibeId; watermark: WatermarkLevel } {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot);
  const [vibe, watermark] = snapshot.split('|');
  return { vibe: vibe as VibeId, watermark: watermark as WatermarkLevel };
}

export function useTheme(): {
  colors: VibeTokens;
  scheme: 'dark' | 'light';
  vibe: VibeId;
  isDark: boolean;
  watermark: WatermarkLevel;
} {
  const { vibe, watermark } = useVibeState();
  const tokens = VIBE_TOKENS[vibe] ?? VIBE_TOKENS['beer-charcoal'];
  return {
    colors: tokens,
    scheme: tokens.isDark ? 'dark' : 'light',
    vibe,
    isDark: tokens.isDark,
    watermark,
  };
}

export type AppColors = VibeTokens;
