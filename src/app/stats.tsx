/**
 * Lịch sử nhậu + bảng xếp hạng "hảo hán" + huy hiệu vui.
 * Dữ liệu tính trực tiếp từ các buổi nhậu/bill đã lưu trên máy.
 */

import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Badge, Card, EmptyState, Screen, SectionTitle, Th } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { formatVND } from '@/lib/format';
import { getRecipe } from '@/data/recipes';
import { computeBadges, computeNhauStats } from '@/lib/stats';
import { useTheme } from '@/hooks/use-theme';
import { useAppStore } from '@/store/AppStore';

export default function StatsScreen() {
  const { colors } = useTheme();
  const { state } = useAppStore();

  const stats = useMemo(
    () =>
      computeNhauStats({
        outings: state.outings,
        bills: state.bills,
        memberNameOf: (outingId, memberId) =>
          state.outings.find((o) => o.id === outingId)?.members.find((m) => m.id === memberId)?.name ?? 'Người đã rời',
      }),
    [state.outings, state.bills],
  );
  const badges = useMemo(() => computeBadges(stats, state.cookedRecipeIds.length), [stats, state.cookedRecipeIds]);

  const topDishes = useMemo(
    () =>
      state.cookedRecipeIds
        .map((id) => getRecipe(id))
        .filter((r) => Boolean(r))
        .slice(0, 3),
    [state.cookedRecipeIds],
  );

  if (state.outings.length === 0) {
    return (
      <Screen variant="bill">
        <EmptyState title="Chưa có lịch sử nhậu" subtitle="Tạo buổi nhậu đầu tiên ở tab Chia bill — thống kê vui sẽ hiện ở đây." />
      </Screen>
    );
  }

  const totalPerPerson = stats.totalOutings > 0 ? Math.round(stats.totalSpent / Math.max(1, state.outings[0]?.members.length ?? 1)) : 0;

  return (
    <Screen variant="bill">
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: Spacing.md }}>
        <Pressable onPress={() => router.back()} hitSlop={12} style={{ marginRight: 10, padding: 4 }}>
          <Ionicons name="arrow-back" size={22} color={colors.primary} />
        </Pressable>
        <Th size="h2" weight="bold">
          Lịch sử nhậu 🏆
        </Th>
      </View>

      {/* Tổng quan */}
      <SectionTitle>Tổng quan</SectionTitle>
      <Card>
        <View style={styles.grid}>
          <View style={styles.cell}>
            <Th size="h1" weight="bold">
              {stats.totalOutings}
            </Th>
            <Th size="caption" color="secondary">
              buổi nhậu
            </Th>
          </View>
          <View style={styles.cell}>
            <Th size="h1" weight="bold">
              {Math.round(stats.totalSpent / 1000)}k
            </Th>
            <Th size="caption" color="secondary">
              tổng chi ({formatVND(stats.totalSpent)})
            </Th>
          </View>
          <View style={styles.cell}>
            <Th size="h1" weight="bold">
              {Math.round(stats.avgPerOuting / 1000)}k
            </Th>
            <Th size="caption" color="secondary">
              trung bình/buổi
            </Th>
          </View>
          <View style={styles.cell}>
            <Th size="h1" weight="bold">
              {stats.settledOutings}/{stats.totalOutings}
            </Th>
            <Th size="caption" color="secondary">
              buổi đã tất toán
            </Th>
          </View>
        </View>
      </Card>

      {/* Huy hiệu */}
      {badges.length > 0 ? (
        <>
          <SectionTitle>Huy hiệu của nhóm 🏅</SectionTitle>
          <Card>
            <View style={{ gap: Spacing.md }}>
              {badges.map((b) => (
                <View key={b.title} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <Th size="h2">{b.emoji}</Th>
                  <View style={{ flex: 1 }}>
                    <Th size="body" weight="bold">
                      {b.title}
                    </Th>
                    <Th size="caption" color="secondary">
                      {b.desc}
                    </Th>
                  </View>
                </View>
              ))}
            </View>
          </Card>
        </>
      ) : null}

      {/* Bảng xếp hạng */}
      <SectionTitle>Bảng xếp hạng</SectionTitle>
      {stats.hostCount.length > 0 ? (
        <Card style={{ marginBottom: Spacing.md }}>
          <Th size="body" weight="bold">
            👑 Chủ tiệc đáng đời nhất
          </Th>
          <Th size="caption" color="secondary" style={{ marginTop: 4 }}>
            Người hay đứng ra nhận tiền cả nhóm
          </Th>
          <View style={{ marginTop: Spacing.md, gap: 8 }}>
            {stats.hostCount.map((h, i) => (
              <View key={h.name} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Badge text={`${i + 1}`} tone={i === 0 ? 'warning' : 'neutral'} />
                <Th size="body" weight={i === 0 ? 'bold' : 'normal'}>
                  {h.name}
                </Th>
                <View style={{ flex: 1 }} />
                <Th size="caption" color="secondary">
                  {h.count} lần
                </Th>
              </View>
            ))}
          </View>
        </Card>
      ) : null}

      {stats.payerLeaderboard.length > 0 ? (
        <Card style={{ marginBottom: Spacing.md }}>
          <Th size="body" weight="bold">
            💰 Ai ứng tiền nhiều nhất
          </Th>
          <View style={{ marginTop: Spacing.md, gap: 8 }}>
            {stats.payerLeaderboard.map((p, i) => (
              <View key={p.name} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Badge text={`${i + 1}`} tone={i === 0 ? 'warning' : 'neutral'} />
                <Th size="body" weight={i === 0 ? 'bold' : 'normal'}>
                  {p.name}
                </Th>
                <View style={{ flex: 1 }} />
                <Th size="caption" color="secondary">
                  {formatVND(p.amount)}
                </Th>
              </View>
            ))}
          </View>
        </Card>
      ) : null}

      {stats.debtLeaderboard.length > 0 ? (
        <Card style={{ marginBottom: Spacing.md }}>
          <Th size="body" weight="bold">
            🪤 Vua công nợ (chưa trả)
          </Th>
          <Th size="caption" color="secondary" style={{ marginTop: 4 }}>
            Ước lượng qua các bill chưa tất toán — mở từng bill để nhắc trả
          </Th>
          <View style={{ marginTop: Spacing.md, gap: 8 }}>
            {stats.debtLeaderboard.map((d, i) => (
              <View key={d.name} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Badge text={`${i + 1}`} tone={i === 0 ? 'danger' : 'neutral'} />
                <Th size="body" weight={i === 0 ? 'bold' : 'normal'}>
                  {d.name}
                </Th>
                <View style={{ flex: 1 }} />
                <Th size="caption" color="danger">
                  {formatVND(d.amount)}
                </Th>
              </View>
            ))}
          </View>
        </Card>
      ) : null}

      {/* Món hay nấu */}
      {topDishes.length > 0 ? (
        <>
          <SectionTitle>Món bạn hay tự nấu 👨‍🍳</SectionTitle>
          <Card>
            <View style={{ gap: Spacing.md }}>
              {topDishes.map((r) => (
                <Pressable key={r!.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }} onPress={() => router.push({ pathname: '/recipe/[id]', params: { id: r!.id } })}>
                  <Th size="h3">{r!.emoji}</Th>
                  <Th size="body" weight="medium">
                    {r!.name}
                  </Th>
                </Pressable>
              ))}
            </View>
          </Card>
        </>
      ) : null}

      <Th size="caption" color="muted" style={{ marginTop: Spacing.lg, textAlign: 'center' }}>
        Trung bình mỗi người mỗi buổi ~{formatVND(totalPerPerson)} — chốt kèo nhậu sau chuẩn hơn!
      </Th>
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.md },
  cell: { minWidth: '45%', alignItems: 'flex-start', gap: 2 },
});
