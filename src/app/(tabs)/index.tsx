import { Ionicons } from '@expo/vector-icons';
import { Link, router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet as RNStyleSheet, Text, View } from 'react-native';

import { Badge, Button, Card, Field, MoneyInput, Screen, SectionTitle, Th } from '@/components/ui';
import { SubmergedBanner } from '@/components/SubmergedBanner';
import { setVibe, useTheme } from '@/hooks/use-theme';
import { VIBE_OPTIONS } from '@/theme/vibes';
import { Spacing } from '@/constants/theme';
import { type Recipe } from '@/data/recipes';
import { dailySuggestions } from '@/lib/dailySuggest';
import { formatDate, formatMinutes, formatShort, formatVND } from '@/lib/format';
import { suggestMenu } from '@/lib/recipeMatch';
import { getOutingBills, useAppStore } from '@/store/AppStore';

function RecipeMiniCard({ recipe }: { recipe: Recipe }) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/recipe/[id]', params: { id: recipe.id } })}
      style={({ pressed }) => [styles.miniCard, { borderColor: colors.border, backgroundColor: colors.background }, pressed && { opacity: 0.7 }]}
    >
      <Text style={{ fontSize: 30 }}>{recipe.emoji}</Text>
      <View style={{ flex: 1 }}>
        <Th size="body" weight="bold">
          {recipe.name}
        </Th>
        <Th size="caption" color="secondary">
          {recipe.method} • {formatMinutes(recipe.prepMinutes + recipe.cookMinutes)} •{' '}
          {formatVND(recipe.costPerServing)}/người
        </Th>
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
    </Pressable>
  );
}

export default function HomeScreen() {
  const { colors, vibe } = useTheme();
  const { state } = useAppStore();
  const [people, setPeople] = useState(4);
  const [budget, setBudget] = useState(500000);
  const [menu, setMenu] = useState<ReturnType<typeof suggestMenu> | null>(null);
  // Gợi ý 5 món mỗi ngày — bộ đầu của ngày hiện sẵn, "Xem thêm" nối thêm bộ mới
  const [dailyOffset, setDailyOffset] = useState(0);
  const [dailyPicks, setDailyPicks] = useState<Recipe[]>(() => dailySuggestions(new Date(), 5, 0));

  const recentOutings = useMemo(() => state.outings.slice(0, 3), [state.outings]);

  const g = () => {
    setMenu(suggestMenu({ budget, people }));
  };

  const showMoreDaily = () => {
    const next = dailyOffset + 1;
    const more = dailySuggestions(new Date(), 5, next);
    setDailyOffset(next);
    setDailyPicks((prev) => {
      const seen = new Set(prev.map((r) => r.id));
      return [...prev, ...more.filter((r) => !seen.has(r.id))];
    });
  };

  return (
    <Screen variant="home">
      {/* Banner Ảnh Chìm: bia tươi & đồ nướng than hồng */}
      <SubmergedBanner type="home" style={{ padding: 20 } as never}>
        <View style={styles.bannerTopRow}>
          <View style={styles.bannerBadge}>
            <Ionicons name="flame" size={13} color="#FCD34D" />
            <Text style={styles.bannerBadgeText}>Đêm nay tới bến!</Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Pressable
              onPress={() => {
                const idx = VIBE_OPTIONS.findIndex((v) => v.id === vibe);
                setVibe(VIBE_OPTIONS[(idx + 1) % VIBE_OPTIONS.length].id);
              }}
              style={styles.bannerRoundBtn}
            >
              <Ionicons name="color-palette" size={16} color="#FCD34D" />
            </Pressable>
            <Pressable onPress={() => router.push('/(tabs)/profile')} style={styles.bannerRoundBtn}>
              <Ionicons name="settings" size={16} color="#FFFFFF" />
            </Pressable>
          </View>
        </View>
        <Text style={styles.heroTitle}>Hôm nay nhậu gì? 🍻</Text>
        <Text style={styles.heroSlogan}>
          Không biết ăn gì? Để app lo.{'\n'}Đi nhậu hết mình, chia tiền cực gọn!
        </Text>
        <Text style={styles.vibeLabel}>
          {VIBE_OPTIONS.find((v) => v.id === vibe)?.icon} {VIBE_OPTIONS.find((v) => v.id === vibe)?.label} — bấm
         palette để đổi
        </Text>
      </SubmergedBanner>

      {/* Gợi ý 5 món mỗi ngày */}
      <Card style={{ marginTop: Spacing.lg }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Ionicons name="today" size={20} color={colors.accent} />
          <Th size="h2" weight="bold">
            Gợi ý hôm nay
          </Th>
          <View style={{ marginLeft: 'auto' }}>
            <Badge text={formatDate(new Date().toISOString())} tone="primary" />
          </View>
        </View>
        <Th size="caption" color="secondary">
          5 món đổi mới mỗi ngày — bấm nút Xem thêm nếu chưa ưng ý.
        </Th>
        <View style={{ marginTop: Spacing.md }}>
          {dailyPicks.map((r) => (
            <RecipeMiniCard key={r.id} recipe={r} />
          ))}
        </View>
        <Button
          title="Xem thêm gợi ý"
          variant="secondary"
          icon="refresh-outline"
          onPress={showMoreDaily}
          style={{ marginTop: Spacing.md }}
        />
      </Card>

      {/* Gợi ý thực đơn */}
      <Card style={{ marginTop: Spacing.lg }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Ionicons name="sparkles" size={20} color={colors.primary} />
          <Th size="h2" weight="bold">
            Gợi ý thực đơn nhậu
          </Th>
        </View>
        <Th size="caption" color="secondary">
          Chọn nhanh theo ngân sách và số người — dựa trên 26 công thức mẫu có sẵn trong app.
        </Th>

        <View style={{ flexDirection: 'row', gap: Spacing.md, marginTop: Spacing.lg }}>
          <View style={{ flex: 1 }}>
            <Field label="Số người">
              <View style={[styles.stepper, { borderColor: colors.border, backgroundColor: colors.background }]}>
                <Pressable onPress={() => setPeople(Math.max(1, people - 1))} style={styles.stepperBtn}>
                  <Ionicons name="remove" size={18} color={colors.text} />
                </Pressable>
                <Text style={{ fontSize: 16, fontWeight: '700', color: colors.text }}>{people}</Text>
                <Pressable onPress={() => setPeople(Math.min(30, people + 1))} style={styles.stepperBtn}>
                  <Ionicons name="add" size={18} color={colors.text} />
                </Pressable>
              </View>
            </Field>
          </View>
          <View style={{ flex: 1.4 }}>
            <Field label="Ngân sách tổng">
              <MoneyInput value={budget} onChange={setBudget} />
            </Field>
          </View>
        </View>

        <View style={{ flexDirection: 'row', gap: Spacing.md }}>
          <Button title="Gợi ý thực đơn" icon="sparkles-outline" onPress={g} style={{ flex: 1 }} />
          <Button
            title="Ngẫu nhiên cho tôi"
            variant="secondary"
            icon="dice-outline"
            onPress={g}
            style={{ flex: 1 }}
          />
        </View>

        {menu ? (
          <View style={{ marginTop: Spacing.lg }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Th size="h3" weight="bold">
                Thực đơn gợi ý
              </Th>
              <Badge
                text={`${formatShort(menu.totalCost)} / ${formatShort(budget)}`}
                tone={menu.totalCost <= budget ? 'success' : 'danger'}
              />
            </View>
            <View style={{ marginTop: Spacing.md }}>
              {menu.main ? <RecipeMiniCard recipe={menu.main} /> : null}
              {menu.appetizer ? <RecipeMiniCard recipe={menu.appetizer} /> : null}
              {menu.veg ? <RecipeMiniCard recipe={menu.veg} /> : null}
              {menu.extra ? <RecipeMiniCard recipe={menu.extra} /> : null}
            </View>
            <Th size="caption" color="muted">
              Tổng ước tính: {formatVND(menu.totalCost)} (chi phí mẫu, chưa gồm gia vị sẵn có)
            </Th>
          </View>
        ) : null}
      </Card>

      {/* Quick actions */}
      <SectionTitle>Thao tác nhanh</SectionTitle>
      <View style={styles.quickGrid}>
        <Link href="/outing/new" asChild>
          <Pressable style={({ pressed }) => [styles.quickBtn, { backgroundColor: colors.primarySoft }, pressed && { opacity: 0.7 }]}>
            <Ionicons name="add-circle" size={26} color={colors.primary} />
            <Th size="caption" weight="bold">
              Tạo buổi nhậu
            </Th>
            <Th size="caption" color="secondary">
              & chia bill
            </Th>
          </Pressable>
        </Link>
        <Link href="/cook" asChild>
          <Pressable style={({ pressed }) => [styles.quickBtn, { backgroundColor: colors.accentSoft }, pressed && { opacity: 0.7 }]}>
            <Ionicons name="camera" size={26} color={colors.warning} />
            <Th size="caption" weight="bold">
              Tủ lạnh có gì?
            </Th>
            <Th size="caption" color="secondary">
              nấu món từ nguyên liệu
            </Th>
          </Pressable>
        </Link>
        <Link href="/(tabs)/bill" asChild>
          <Pressable style={({ pressed }) => [styles.quickBtn, { backgroundColor: colors.infoSoft }, pressed && { opacity: 0.7 }]}>
            <Ionicons name="wallet" size={26} color={colors.info} />
            <Th size="caption" weight="bold">
              Lịch sử bill
            </Th>
            <Th size="caption" color="secondary">
              tăng 1, tăng 2...
            </Th>
          </Pressable>
        </Link>
      </View>

      {/* Buổi nhậu gần đây */}
      <SectionTitle>Buổi nhậu gần đây</SectionTitle>
      {recentOutings.length === 0 ? (
        <Card>
          <Th size="body" color="secondary">
            Chưa có buổi nhậu nào. Tạo buổi đầu tiên để bắt đầu chia bill! 🍻
          </Th>
        </Card>
      ) : (
        recentOutings.map((o) => {
          const bills = getOutingBills(state, o.id);
          const total = bills.reduce(
            (s, b) => s + b.subtotal + b.serviceFee + b.tip + b.extra,
            0,
          );
          return (
            <Card
              key={o.id}
              style={{ marginBottom: Spacing.md }}
              onPress={() => router.push({ pathname: '/outing/[id]', params: { id: o.id } })}
            >
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <View style={{ flex: 1 }}>
                  <Th size="body" weight="bold">
                    {o.name}
                  </Th>
                  <Th size="caption" color="secondary">
                    {formatDate(o.date)} • {o.members.length} người • {bills.length} tăng
                    {o.place ? ` • ${o.place}` : ''}
                  </Th>
                </View>
                <Th size="body" weight="bold">
                  {formatShort(total)}
                </Th>
              </View>
            </Card>
          );
        })
      )}

      <Th size="caption" color="muted" style={{ textAlign: 'center', marginTop: Spacing.xl }}>
        Phiên bản thử nghiệm • Công thức là dữ liệu mẫu • Chia bill tính chính xác offline
      </Th>
    </Screen>
  );
}

const styles = RNStyleSheet.create({
  bannerTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  bannerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(0,0,0,0.32)',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)'
  },
  bannerBadgeText: { color: '#FCD34D', fontSize: 12, fontWeight: '700' },
  bannerRoundBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(0,0,0,0.32)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center'
  },
  vibeLabel: { color: 'rgba(254,243,199,0.85)', fontSize: 11, fontWeight: '600', marginTop: 10 },
  heroTitle: { fontSize: 26, fontWeight: '800', color: '#fff', marginTop: 14 },
  heroSlogan: { fontSize: 14, color: '#FFEDD5', lineHeight: 21, marginTop: 6 },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 4,
    minHeight: 46,
  },
  stepperBtn: { padding: 12 },
  quickGrid: { flexDirection: 'row', gap: Spacing.md },
  quickBtn: {
    flex: 1,
    borderRadius: 16,
    padding: Spacing.md,
    alignItems: 'center',
    gap: 4,
  },
  miniCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 12,
    padding: 10,
    marginBottom: 8,
  },
});
