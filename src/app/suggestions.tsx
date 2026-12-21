/**
 * Trang "Gợi ý hôm nay" — mở là 30 món đổi mới mỗi ngày,
 * bấm "Xem thêm" nhận thêm 10 món, có bộ lọc theo miền (Bắc/Trung/Nam/Tây/Đông...).
 */

import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';

import { Badge, Button, Card, Chip, Screen, Th } from '@/components/ui';
import { RecipeRow } from '@/components/RecipeRow';
import { getRecipe, REGION_LABELS, type Recipe, type Region } from '@/data/recipes';
import { dailyOrder } from '@/lib/dailySuggest';
import { formatDate } from '@/lib/format';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const PAGE_SIZE = 30;
const MORE_STEP = 10;

export default function SuggestionsScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const [start, setStart] = useState(0);
  const [shown, setShown] = useState(PAGE_SIZE);
  const [region, setRegion] = useState<Region | 'Tất cả'>('Tất cả');

  const order = useMemo<Recipe[]>(
    () => dailyOrder(new Date()).map((id) => getRecipe(id)).filter((r): r is Recipe => Boolean(r)),
    [],
  );

  const pool = useMemo(() => {
    const off = start % order.length;
    const rotated = [...order.slice(off), ...order.slice(0, off)];
    return region === 'Tất cả' ? rotated : rotated.filter((r) => r.region === region);
  }, [order, start, region]);

  const visible = useMemo(() => pool.slice(0, shown), [pool, shown]);
  const hasMore = shown < pool.length;

  const showMore = () => {
    if (hasMore) {
      setShown(Math.min(shown + MORE_STEP, pool.length));
    } else {
      // Đã xem hết vòng này — quay một vòng mới cho 30 món tiếp theo
      setShown(PAGE_SIZE);
      setStart((s) => s + Math.floor(order.length / 2));
    }
  };

  return (
    <Screen variant="cook">
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Ionicons name="sparkles" size={20} color={colors.primary} />
          <Th size="h2" weight="bold">
            Gợi ý hôm nay
          </Th>
          <View style={{ marginLeft: 'auto' }}>
            <Badge text={formatDate(new Date().toISOString())} tone="primary" />
          </View>
        </View>
        <Th size="caption" color="secondary">
          {PAGE_SIZE} món đổi mới mỗi ngày — bấm nút bên dưới để nhận thêm {MORE_STEP} món. Lọc theo miền nếu thích.
        </Th>

        {/* Bộ lọc vùng miền */}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: Spacing.md }}>
          <Chip label="Tất cả" selected={region === 'Tất cả'} onPress={() => setRegion('Tất cả')} />
          {REGION_LABELS.filter((r) => r.id !== 'Toàn quốc').map((r) => (
            <Chip
              key={r.id}
              label={`${r.emoji} ${r.id}`}
              selected={region === r.id}
              onPress={() => setRegion(r.id)}
            />
          ))}
          <Chip label="🇻🇳 Toàn quốc" selected={region === 'Toàn quốc'} onPress={() => setRegion('Toàn quốc')} />
        </View>
      </Card>

      <View style={{ marginTop: Spacing.md }}>
        {visible.map((r) => (
          <RecipeRow key={r.id} recipe={r} showRegion shareable />
        ))}
      </View>

      {visible.length === 0 ? (
        <Card>
          <Th size="body" color="secondary">
            Chưa có món nào cho miền này trong vòng gợi ý hôm nay — thử chọn miền khác nhé!
          </Th>
        </Card>
      ) : null}

      <Button
        title={hasMore ? `Xem thêm ${MORE_STEP} món` : 'Xem lại từ đầu'}
        variant="secondary"
        icon={hasMore ? 'add-circle-outline' : 'refresh-outline'}
        onPress={showMore}
        style={{ marginTop: Spacing.md }}
      />

      <Th size="caption" color="muted" style={{ textAlign: 'center', marginTop: Spacing.lg, marginBottom: Spacing.xl }}>
        Bộ gợi ý thay đổi mỗi ngày • Dựa trên {order.length} món trong app
      </Th>

      <Pressable onPress={() => router.back()} style={{ alignItems: 'center', paddingBottom: Spacing.lg }}>
        <Th size="caption" color="secondary">
          ← Quay lại trang chủ
        </Th>
      </Pressable>
    </Screen>
  );
}
