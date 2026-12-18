/**
 * Nút xoá xác nhận 2 lần bấm ngay trong app (KHÔNG dùng hộp thoại hệ thống).
 * Bấm lần 1: nút chuyển đỏ "Bấm lần nữa để XOÁ HẴN" (tự gỡ sau 4 giây).
 * Bấm lần 2 trong 4 giây: gọi onConfirm().
 */

import React, { useEffect, useRef, useState } from 'react';
import { Pressable, Text } from 'react-native';

import { useTheme } from '@/hooks/use-theme';

export function DeleteConfirmButton({
  label,
  confirmLabel = 'Bấm lần nữa để XOÁ HẴN',
  onConfirm,
  style,
}: {
  label: string;
  confirmLabel?: string;
  onConfirm: () => void;
  style?: { marginTop?: number };
}) {
  const { colors } = useTheme();
  const [armed, setArmed] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  const press = () => {
    if (armed) {
      if (timer.current) clearTimeout(timer.current);
      setArmed(false);
      onConfirm();
      return;
    }
    setArmed(true);
    timer.current = setTimeout(() => setArmed(false), 4000);
  };

  return (
    <Pressable
      onPress={press}
      style={({ pressed }) => [
        {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          minHeight: 48,
          borderRadius: 12,
          borderWidth: 1.5,
          borderColor: armed ? '#DC2626' : colors.danger,
          backgroundColor: armed ? '#DC2626' : colors.card,
          paddingHorizontal: 14,
          opacity: pressed ? 0.8 : 1,
        },
        style,
      ]}
    >
      <Text style={{ fontSize: 20 }}>{armed ? '⚠️' : '🗑️'}</Text>
      <Text
        style={{
          color: armed ? '#FFFFFF' : colors.danger,
          fontWeight: '800',
          fontSize: 15,
        }}
      >
        {armed ? confirmLabel : label}
      </Text>
    </Pressable>
  );
}

/** Nút hành động xác nhận 2 lần bấm chung (màu tuỳ chọn) — dùng cho các thao tác cần cẩn thận */
export function ConfirmButton({
  label,
  confirmLabel,
  onConfirm,
  tone = 'success',
  icon,
  style,
}: {
  label: string;
  confirmLabel: string;
  onConfirm: () => void;
  tone?: 'success' | 'primary';
  icon?: string;
  style?: { marginTop?: number };
}) {
  const { colors } = useTheme();
  const [armed, setArmed] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  const bg = tone === 'success' ? colors.success : colors.primary;
  const press = () => {
    if (armed) {
      if (timer.current) clearTimeout(timer.current);
      setArmed(false);
      onConfirm();
      return;
    }
    setArmed(true);
    timer.current = setTimeout(() => setArmed(false), 4000);
  };

  return (
    <Pressable
      onPress={press}
      style={({ pressed }) => [
        {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          minHeight: 48,
          borderRadius: 12,
          borderWidth: 1.5,
          borderColor: armed ? bg : colors.border,
          backgroundColor: armed ? bg : colors.card,
          paddingHorizontal: 14,
          opacity: pressed ? 0.8 : 1,
        },
        style,
      ]}
    >
      <Text style={{ fontSize: 18 }}>{icon ?? (armed ? '👉' : '✅')}</Text>
      <Text style={{ color: armed ? '#FFFFFF' : colors.text, fontWeight: '800', fontSize: 15 }}>
        {armed ? confirmLabel : label}
      </Text>
    </Pressable>
  );
}
