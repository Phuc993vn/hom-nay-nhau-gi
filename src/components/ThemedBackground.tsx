/**
 * Nền ambient đa lớp theo VIBE (theo prototype mới):
 *  1. Gradient màu quán nhậu
 *  2. Hoạ tiết emoji món nhậu mờ (mức đậm nhạt điều chỉnh được)
 *  3. Bọt bia sủi tăm bay lên (Animated loop)
 * Nằm dưới cùng, không chặn thao tác.
 */

import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useMemo, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/hooks/use-theme';
import { VIBE_BG_GRADIENT } from '@/theme/vibes';

const EMOJI_SETS = {
  home: ['🍻', '🍺', '🍢', '🥢', '🔥', '🥜', '🍗', '🌶️'],
  cook: ['🍳', '🥬', '🧄', '🍋', '🥩', '🍤', '🧅', '🥘'],
  bill: ['💸', '🧾', '🍺', '💰', '✨', '🪙', '💳', '🤝'],
  places: ['🗺️', '📍', '🛵', '🏮', '🍜', '🦐', '🌙', '🥢'],
  profile: ['❤️', '⭐', '🛒', '✅', '🍻', '🕐', '🎯', '👤']
} as const;

export type ScreenVariant = keyof typeof EMOJI_SETS;

interface Cell {
  emoji: string;
  left: number;
  top: number;
  size: number;
  rotate: number;
}

const BUBBLES = [
  { left: 12, size: 6, delay: 0, dur: 7000 },
  { left: 28, size: 4, delay: 1500, dur: 9000 },
  { left: 46, size: 7, delay: 3000, dur: 8000 },
  { left: 68, size: 5, delay: 800, dur: 10000 },
  { left: 84, size: 6, delay: 2200, dur: 7500 },
  { left: 92, size: 4, delay: 4000, dur: 9500 }
];

function Bubble({ left, size, delay, dur }: { left: number; size: number; delay: number; dur: number }) {
  const [anim] = useState(() => new Animated.Value(0));
  const { colors } = useTheme();

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(anim, { toValue: 1, duration: dur, easing: Easing.linear, useNativeDriver: true })
      ]),
      { iterations: -1, resetBeforeIteration: false }
    );
    loop.start();
    return () => loop.stop();
  }, [anim, delay, dur]);

  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        bottom: -16,
        left: `${left}%`,
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: colors.bubbleColor,
        shadowColor: colors.bubbleGlow,
        shadowOpacity: 0.9,
        shadowRadius: 8,
        transform: [
          {
            translateY: anim.interpolate({
              inputRange: [0, 1],
              outputRange: [0, -900]
            })
          },
          {
            translateX: anim.interpolate({
              inputRange: [0, 0.5, 1],
              outputRange: [0, 8, -4]
            })
          }
        ],
        opacity: anim.interpolate({
          inputRange: [0, 0.75, 1],
          outputRange: [0.9, 0.7, 0]
        })
      }}
    />
  );
}

export function ThemedBackground({ variant }: { variant: ScreenVariant }) {
  const { vibe, watermark } = useTheme();

  const wmOpacity = watermark === 'strong' ? 0.16 : watermark === 'medium' ? 0.1 : 0.06;

  const cells = useMemo<Cell[]>(() => {
    const set = EMOJI_SETS[variant];
    const result: Cell[] = [];
    const cols = 5;
    const rowHeight = 110;
    const rows = 10;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const i = r * cols + c;
        result.push({
          emoji: set[i % set.length],
          left: c * 88 + (((i * 53) % 44) - 22),
          top: r * rowHeight + (((i * 29) % 34) - 17),
          size: 20 + ((i * 17) % 14),
          rotate: (i * 41) % 30 - 15
        });
      }
    }
    return result;
  }, [variant]);

  const bg = VIBE_BG_GRADIENT[vibe];

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <LinearGradient colors={bg} style={StyleSheet.absoluteFill} />
      <View style={StyleSheet.absoluteFill}>
        {cells.map((cell, i) => (
          <Text
            key={i}
            style={{
              position: 'absolute',
              left: cell.left,
              top: cell.top,
              fontSize: cell.size,
              opacity: wmOpacity,
              transform: [{ rotate: `${cell.rotate}deg` }]
            }}
          >
            {cell.emoji}
          </Text>
        ))}
      </View>
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        {BUBBLES.map((b, i) => (
          <Bubble key={i} {...b} />
        ))}
      </View>
    </View>
  );
}
