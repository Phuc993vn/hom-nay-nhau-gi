import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Badge, Button, Card, EmptyState, LoadingView, Screen, SectionTitle, Th } from '@/components/ui';
import { SubmergedBanner } from '@/components/SubmergedBanner';
import { AccountSection } from '@/components/AccountSection';
import { VoiceShopping } from '@/components/VoiceShopping';
import { Spacing } from '@/constants/theme';
import { getRecipe } from '@/data/recipes';
import { useTheme } from '@/hooks/use-theme';
import { isAiConfigured, isAiReady } from '@/lib/ai';
import { isAuthConfigured } from '@/lib/auth';
import { useAppStore } from '@/store/AppStore';

function IntegrationRow({ icon, name, desc, configured }: {
  icon: keyof typeof Ionicons.glyphMap;
  name: string;
  desc: string;
  configured: boolean;
}) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 }}>
      <View style={[styles.iconBox, { backgroundColor: configured ? colors.successSoft : colors.backgroundElement }]}>
        <Ionicons name={icon} size={20} color={configured ? colors.success : colors.textMuted} />
      </View>
      <View style={{ flex: 1 }}>
        <Th size="body" weight="bold">
          {name}
        </Th>
        <Th size="caption" color="secondary">
          {desc}
        </Th>
      </View>
      <Badge text={configured ? 'Đã cấu hình' : 'Chưa cấu hình'} tone={configured ? 'success' : 'neutral'} />
    </View>
  );
}

export default function ProfileScreen() {
  const { state, loading, toggleShoppingItem, removeShoppingItem, clearShoppingList, toggleFavoriteRecipe, addShoppingItems } =
    useAppStore();
  const [aiOn, setAiOn] = React.useState(isAiConfigured());
  React.useEffect(() => {
    isAiReady().then(setAiOn);
  }, []);
  const { colors } = useTheme();

  if (loading) return <LoadingView />;

  const favorites = state.favoriteRecipeIds.map(getRecipe).filter(Boolean);
  const viewed = state.viewedRecipeIds.map(getRecipe).filter(Boolean);
  const cooked = state.cookedRecipeIds.map(getRecipe).filter(Boolean);

  return (
    <Screen variant="profile">
      <SubmergedBanner type="profile" style={{ padding: 16, marginBottom: 16 } as never}>
        <Text style={{ color: '#FCD34D', fontSize: 11, fontWeight: '700', marginBottom: 6 }}>
          🍺 Quầy bar của riêng bạn
        </Text>
        <Text style={{ color: '#FFFFFF', fontSize: 23, fontWeight: '800' }}>Cá nhân 👤</Text>
        <Text style={{ color: 'rgba(255,237,213,0.9)', fontSize: 12.5, marginTop: 4, lineHeight: 18 }}>
          Món yêu thích, đi chợ, lịch sử — dữ liệu lưu ngay trên máy, dùng không cần đăng nhập.
        </Text>
      </SubmergedBanner>

      <AccountSection />

      <SectionTitle>Trạng thái tích hợp</SectionTitle>
      <Card>
        <IntegrationRow
          icon="sparkles-outline"
          name="AI nhận diện nguyên liệu"
          desc={aiOn ? 'Đang hoạt động' : 'Chưa bật — mở tab Nấu món, chụp ảnh rồi dán key miễn phí (openrouter.ai)'}
          configured={aiOn}
        />
        <IntegrationRow
          icon="map-outline"
          name="Bản đồ & tìm quán"
          desc="OpenStreetMap miễn phí — đã hoạt động, không cần key"
          configured={true}
        />
        <IntegrationRow
          icon="person-circle-outline"
          name="Đăng nhập (email, Google, Facebook)"
          desc={isAuthConfigured() ? 'Đang hoạt động' : 'Cần project Supabase miễn phí — xem khối Tài khoản phía trên'}
          configured={isAuthConfigured()}
        />
      </Card>

      <SectionTitle>Món yêu thích ❤️</SectionTitle>
      {favorites.length === 0 ? (
        <EmptyState
          icon="heart-outline"
          title="Chưa có món yêu thích"
          subtitle="Nhấn trái tim trong trang công thức để lưu món vào đây."
        />
      ) : (
        favorites.map((r) => (
          <Card
            key={r!.id}
            style={{ marginBottom: Spacing.md }}
            onPress={() => router.push({ pathname: '/recipe/[id]', params: { id: r!.id } })}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Text style={{ fontSize: 30 }}>{r!.emoji}</Text>
              <View style={{ flex: 1 }}>
                <Th size="body" weight="bold">
                  {r!.name}
                </Th>
                <Th size="caption" color="secondary">
                  {r!.method} • {r!.difficulty}
                </Th>
              </View>
              <Pressable onPress={() => toggleFavoriteRecipe(r!.id)} hitSlop={10}>
                <Ionicons name="heart" size={22} color={colors.danger} />
              </Pressable>
            </View>
          </Card>
        ))
      )}

      <SectionTitle>Nhậu của tôi 🎉</SectionTitle>
      <Card>
        <View style={{ gap: Spacing.md }}>
          <Button title="🏆 Lịch sử nhậu & bảng xếp hạng" icon="stats-chart-outline" onPress={() => router.push('/stats')} />
          <Button title="📍 Quán nhậu của tôi" icon="location-outline" onPress={() => router.push('/venues')} />
        </View>
      </Card>

      <SectionTitle>Danh sách đi chợ 🛒</SectionTitle>
      <VoiceShopping onAdd={(items) => addShoppingItems(items)} />
      {state.shoppingList.length === 0 ? (
        <Card>
          <Th size="body" color="secondary">
            Trống. Mở một công thức và nhấn “Thêm nguyên liệu vào danh sách đi chợ” — app tự tổng hợp theo khẩu phần đã chọn.
          </Th>
        </Card>
      ) : (
        <Card>
          {state.shoppingList.map((item) => (
            <View key={item.id} style={styles.shopRow}>
              <Pressable onPress={() => toggleShoppingItem(item.id)} hitSlop={10}>
                <Ionicons
                  name={item.checked ? 'checkbox' : 'square-outline'}
                  size={22}
                  color={item.checked ? colors.success : colors.textMuted}
                />
              </Pressable>
              <View style={{ flex: 1 }}>
                <Th size="body" style={{ textDecorationLine: item.checked ? 'line-through' : 'none' }}>
                  {item.name}
                </Th>
                {item.qty ? (
                  <Th size="caption" color="muted">
                    {item.qty}
                  </Th>
                ) : null}
              </View>
              <Pressable onPress={() => removeShoppingItem(item.id)} hitSlop={10}>
                <Ionicons name="close" size={18} color={colors.textMuted} />
              </Pressable>
            </View>
          ))}
          <Pressable onPress={clearShoppingList} style={{ marginTop: Spacing.md, alignSelf: 'flex-start' }}>
            <Th size="caption" color="danger">
              Xoá tất cả
            </Th>
          </Pressable>
        </Card>
      )}

      <SectionTitle>Lịch sử</SectionTitle>
      <Card>
        <View style={styles.statRow}>
          <View style={styles.statBox}>
            <Th size="h2" weight="bold">
              {state.outings.length}
            </Th>
            <Th size="caption" color="secondary">
              buổi nhậu
            </Th>
          </View>
          <View style={styles.statBox}>
            <Th size="h2" weight="bold">
              {cooked.length}
            </Th>
            <Th size="caption" color="secondary">
              món đã nấu
            </Th>
          </View>
          <View style={styles.statBox}>
            <Th size="h2" weight="bold">
              {viewed.length}
            </Th>
            <Th size="caption" color="secondary">
              món đã xem
            </Th>
          </View>
        </View>
        {viewed.length > 0 ? (
          <View style={{ marginTop: Spacing.md }}>
            <Th size="caption" color="secondary">
              Xem gần đây:
            </Th>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 6 }}>
              {viewed.slice(0, 6).map((r) => (
                <Pressable
                  key={r!.id}
                  onPress={() => router.push({ pathname: '/recipe/[id]', params: { id: r!.id } })}
                  style={[styles.viewedChip, { backgroundColor: colors.backgroundElement }]}
                >
                  <Th size="caption">
                    {r!.emoji} {r!.name}
                  </Th>
                </Pressable>
              ))}
            </View>
          </View>
        ) : null}
      </Card>

      <Card style={{ marginTop: Spacing.xl }}>
        <Th size="caption" color="muted">
          “Hôm nay nhậu gì” phiên bản thử nghiệm 0.1.0{'\n'}
          Dữ liệu cá nhân lưu trên thiết bị (AsyncStorage), không gửi lên máy chủ.{'\n'}
          Công thức hiện tại là dữ liệu mẫu do đội ngũ phát triển soạn.
        </Th>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  iconBox: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  shopRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 },
  statRow: { flexDirection: 'row', gap: 8 },
  statBox: { flex: 1, alignItems: 'center', paddingVertical: 8 },
  viewedChip: { borderRadius: 999, paddingVertical: 6, paddingHorizontal: 12, marginRight: 8, marginBottom: 8 },
});
