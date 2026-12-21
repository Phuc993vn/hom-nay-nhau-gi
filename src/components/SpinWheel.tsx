/**
 * SpinWheel — vòng quay "Ai trả bill hôm nay?" 🎯
 * Tên cả nhóm xếp quanh vòng tròn, quay ngẫu nhiên dừng ở 1 người,
 * có thể chia sẻ kết quả vui ra group.
 */

import { Ionicons } from '@expo/vector-icons';
import React, { useCallback, useRef, useState } from 'react';
import { Animated, Easing, Modal, Pressable, StyleSheet, View } from 'react-native';

import { Button, Th } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { shareText } from '@/lib/share';

const SIZE = 280;
const RADIUS = SIZE / 2 - 34;
const SPIN_MS = 3000;

const SEGMENT_COLORS = ['#F59E0B', '#EF4444', '#10B981', '#3B82F6', '#8B5CF6', '#EC4899', '#14B8A6', '#F97316'];

export function SpinWheel({ names, onClose }: { names: string[]; onClose: () => void }) {
  const { colors } = useTheme();
  const [rotation] = useState(() => new Animated.Value(0));
  const [spinning, setSpinning] = useState(false);
  const [winner, setWinner] = useState<string | null>(null);
  const targetRef = useRef(0);

  const n = Math.max(2, names.length);
  const segAngle = 360 / n;

  const spin = useCallback(() => {
    if (spinning || names.length < 2) return;
    setSpinning(true);
    setWinner(null);
    const winnerIndex = Math.floor(Math.random() * n);
    // Dừng sao cho tên thắng ở ngay đỉnh (0°): cần xoay thêm (360 - angle của tên) + N vòng
    const target = 360 * 6 + (360 - winnerIndex * segAngle);
    targetRef.current += target;
    Animated.timing(rotation, {
      toValue: targetRef.current,
      duration: SPIN_MS,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start(() => {
      setSpinning(false);
      setWinner(names[winnerIndex]);
    });
  }, [names, n, segAngle, rotation, spinning]);

  const shareWinner = useCallback(async () => {
    if (!winner) return;
    const msg = `🎯 Vòng quay đã quyết định: hôm nay **${winner.toUpperCase()}** trả bill! Cả nhóm ăn sạch uống cạn đi 🍻🎉\n— quay bằng app "Hôm nay nhậu gì"`;
    await shareText('Ai trả bill hôm nay?', msg);
  }, [winner]);

  const interp = rotation.interpolate({
    inputRange: [0, 360],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <Modal transparent visible animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={[styles.sheet, { backgroundColor: colors.card }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: Spacing.md }}>
            <Th size="h3" weight="bold">
              🎯 Ai trả bill hôm nay?
            </Th>
            <View style={{ flex: 1 }} />
            <Pressable onPress={onClose} hitSlop={12}>
              <Ionicons name="close" size={24} color={colors.textMuted} />
            </Pressable>
          </View>

        <Th size="caption" color="secondary" style={{ marginBottom: Spacing.md }}>
          {names.length < 2 ? 'Cần ít nhất 2 người trong bill để quay.' : 'Bấm QUAY để định đoạt ai là "nạn nhân" 💸'}
        </Th>

        {/* Vòng quay */}
        <View style={[styles.wheelWrap, { borderColor: colors.border }]}>
          {/* Kim chỉ */}
          <View style={[styles.pointer, { backgroundColor: colors.danger }]} />
          <Animated.View style={[styles.wheel, { transform: [{ rotate: interp }] }]}>
            {names.map((name, i) => {
              const angle = i * segAngle;
              const color = SEGMENT_COLORS[i % SEGMENT_COLORS.length];
              return (
                <View
                  key={`${name}-${i}`}
                  style={{
                    position: 'absolute',
                    left: SIZE / 2,
                    top: SIZE / 2,
                    transform: [{ rotate: `${angle}deg` }, { translateY: -RADIUS }, { rotate: `${-angle}deg` }, { translateX: -40 }],
                  }}
                >
                  <View style={{ alignItems: 'center', width: 80 }}>
                    <View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: color, marginBottom: 4 }} />
                    <Th size="caption" weight="bold">
                      {name}
                    </Th>
                  </View>
                </View>
              );
            })}
            <View style={[styles.center, { backgroundColor: colors.primarySoft }]}>
              <Th size="body" weight="bold" color="secondary">
                🍻
              </Th>
            </View>
          </Animated.View>
        </View>

          {/* Kết quả */}
          {winner ? (
            <View style={{ alignItems: 'center', marginTop: Spacing.lg }}>
              <Th size="h2" weight="bold" style={{ color: colors.warning }}>
                🎉 {winner.toUpperCase()}
              </Th>
              <Th size="caption" color="secondary" style={{ marginTop: 4 }}>
                đã được chọn trả bill hôm nay!
              </Th>
              <Button title="Chia sẻ kết quả vui" icon="share-social-outline" onPress={() => void shareWinner()} style={{ marginTop: Spacing.md }} />
            </View>
          ) : (
            <Button title={spinning ? 'Đang quay...' : '🎡 QUAY NGAY'} onPress={spin} disabled={spinning || names.length < 2} style={{ marginTop: Spacing.lg }} />
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(8,8,16,0.72)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheet: {
    width: '92%',
    maxWidth: 380,
    borderRadius: 22,
    padding: Spacing.lg,
    alignItems: 'stretch',
  },
  wheelWrap: {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    borderWidth: 3,
    alignSelf: 'center',
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  wheel: { width: SIZE, height: SIZE },
  pointer: {
    position: 'absolute',
    top: 6,
    left: SIZE / 2 - 7,
    width: 14,
    height: 22,
    borderBottomRightRadius: 8,
    borderBottomLeftRadius: 8,
    zIndex: 5,
  },
  center: {
    position: 'absolute',
    left: SIZE / 2 - 26,
    top: SIZE / 2 - 26,
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
