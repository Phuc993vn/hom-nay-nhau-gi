import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import { Badge, Button, Card, EmptyState, Screen, SectionTitle, Th } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { getRecipe, SIDE_SUGGESTIONS } from '@/data/recipes';
import { RECIPE_IMAGE_SOURCES } from '@/data/recipe-images';
import { useTheme } from '@/hooks/use-theme';
import { formatMinutes, formatVND, scaleQty } from '@/lib/format';
import { findIngredientImage } from '@/lib/ingredient-image';
import { buildDishShareText, shareText } from '@/lib/share';
import { useAppStore } from '@/store/AppStore';

export default function RecipeDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const { state, toggleFavoriteRecipe, markViewedRecipe, markCookedRecipe, addShoppingItems } = useAppStore();
  const recipe = getRecipe(id ?? '');
  const [servings, setServings] = useState<number>(recipe?.servings ?? 2);

  useEffect(() => {
    if (recipe) markViewedRecipe(recipe.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recipe?.id]);

  const factor = useMemo(() => (recipe ? servings / recipe.servings : 1), [recipe, servings]);

  if (!recipe) {
    return (
      <Screen variant="cook">
        <EmptyState title="Không tìm thấy công thức" subtitle="Công thức có thể đã bị xoá hoặc liên kết sai." />
      </Screen>
    );
  }

  const isFav = state.favoriteRecipeIds.includes(recipe.id);
  const hasCooked = state.cookedRecipeIds.includes(recipe.id);

  const openVideoSearch = () => {
    const url = `https://www.youtube.com/results?search_query=${encodeURIComponent('cách làm ' + recipe.name)}`;
    Linking.openURL(url).catch(() => Alert.alert('Không mở được', 'Không thể mở trình duyệt trên máy này.'));
  };

  const shareDish = async (recipeId: string) => {
    const r = getRecipe(recipeId);
    if (!r) return;
    const result = await shareText(`Chia sẻ món ${r.name}`, buildDishShareText(r));
    if (result === 'copied') {
      Alert.alert('Đã sao chép', 'Nội dung món đã nằm trong bộ nhớ tạm — dán vào Zalo/Messenger để gửi.');
    }
  };

  const addMissingToShopping = () => {
    const items = recipe.ingredients
      .filter((i) => !i.staple)
      .map((i) => ({
        name: i.name,
        qty: `${scaleQty(i.qty, factor)} ${i.unit}${i.optional ? ' (tuỳ thích)' : ''}`,
      }));
    addShoppingItems(items);
    Alert.alert('Đã thêm vào danh sách đi chợ', `${items.length} nguyên liệu cho ${servings} người. Xem trong tab Cá nhân.`);
  };

  return (
    <Screen variant="cook">
      {/* Hero */}
      <Card style={{ alignItems: 'center' }}>
        {recipe.image ? (
          <Image source={{ uri: recipe.image }} style={styles.heroImage} contentFit="cover" transition={200} />
        ) : (
          <View style={[styles.heroEmoji, { backgroundColor: colors.primarySoft }]}>
            <Text style={{ fontSize: 56 }}>{recipe.emoji}</Text>
          </View>
        )}
        <View style={{ alignItems: 'center', marginTop: Spacing.md }}>
          <Badge
            text={
              recipe.image
                ? RECIPE_IMAGE_SOURCES[recipe.id] === 'commons'
                  ? 'Ảnh thật — nguồn Wikimedia Commons'
                  : 'Ảnh minh hoạ'
                : 'Chưa có ảnh — dữ liệu mẫu'
            }
            tone="neutral"
          />
        </View>
        <Th size="h1" weight="bold" style={{ textAlign: 'center', marginTop: Spacing.md }}>
          {recipe.name}
        </Th>
        <Th size="body" color="secondary" style={{ textAlign: 'center', marginTop: 6 }}>
          {recipe.intro}
        </Th>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6, marginTop: Spacing.md }}>
          <Badge text={`📍 ${recipe.region}`} tone="info" />
          <Badge text={recipe.method} tone="primary" />
          <Badge text={recipe.difficulty} tone="info" />
          <Badge text={recipe.spicy === 0 ? 'Không cay' : recipe.spicy === 1 ? 'Cay vừa 🌶️' : 'Cay đậm 🌶️🌶️'} tone="warning" />
          <Badge text={`Sơ chế ${recipe.prepMinutes}′`} tone="neutral" />
          <Badge text={`Nấu ${recipe.cookMinutes}′`} tone="neutral" />
          <Badge text={`~${formatVND(recipe.costPerServing)}/người`} tone="neutral" />
        </View>

        <View style={{ flexDirection: 'row', gap: Spacing.md, marginTop: Spacing.lg }}>
          <Button
            title={isFav ? 'Đã yêu thích' : 'Yêu thích'}
            icon={isFav ? 'heart' : 'heart-outline'}
            variant={isFav ? 'primary' : 'secondary'}
            onPress={() => toggleFavoriteRecipe(recipe.id)}
            style={{ flex: 1 }}
          />
          <Button
            title={hasCooked ? 'Đã nấu ✓' : 'Đã nấu món này'}
            icon={hasCooked ? 'checkmark-circle' : 'checkmark-circle-outline'}
            variant={hasCooked ? 'primary' : 'secondary'}
            onPress={() => markCookedRecipe(recipe.id)}
            style={{ flex: 1 }}
          />
        </View>
        <Button
          title="Chia sẻ món này 📤"
          icon="share-social-outline"
          variant="ghost"
          onPress={() => void shareDish(recipe.id)}
          style={{ marginTop: Spacing.md }}
        />
      </Card>

      {/* Khẩu phần */}
      <Card style={{ marginTop: Spacing.md }}>
        <Th size="h3" weight="bold">
          Khẩu phần
        </Th>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: Spacing.md }}>
          <Pressable onPress={() => setServings(Math.max(1, servings - 1))} style={[styles.servingBtn, { borderColor: colors.border }]}>
            <Ionicons name="remove" size={20} color={colors.text} />
          </Pressable>
          <View style={{ alignItems: 'center' }}>
            <Th size="h2" weight="bold">
              {servings} người
            </Th>
            <Th size="caption" color="muted">
              công thức gốc: {recipe.servings} người
            </Th>
          </View>
          <Pressable onPress={() => setServings(Math.min(30, servings + 1))} style={[styles.servingBtn, { borderColor: colors.border }]}>
            <Ionicons name="add" size={20} color={colors.text} />
          </Pressable>
        </View>
        <View style={{ flexDirection: 'row', gap: 8, justifyContent: 'center', marginTop: Spacing.md }}>
          {[2, 4, 6, 8].map((s) => (
            <Pressable
              key={s}
              onPress={() => setServings(s)}
              style={[
                styles.servingQuick,
                { borderColor: servings === s ? colors.primary : colors.border, backgroundColor: servings === s ? colors.primarySoft : colors.card },
              ]}
            >
              <Th size="caption" weight={servings === s ? 'bold' : 'normal'}>
                {s} người
              </Th>
            </Pressable>
          ))}
        </View>
        <View style={{ alignItems: 'center', marginTop: Spacing.md }}>
          <Th size="caption" color="secondary">
            Chi phí ước tính cho {servings} người: {formatVND(recipe.costPerServing * servings)} (dữ liệu mẫu)
          </Th>
        </View>
        <Button title="Thêm nguyên liệu vào danh sách đi chợ" icon="cart-outline" onPress={addMissingToShopping} />
      </Card>

      {/* Nguyên liệu */}
      <SectionTitle>Nguyên liệu (cho {servings} người)</SectionTitle>
      <Card>
        {recipe.ingredients.map((ing, i) => {
          const ingImg = findIngredientImage(ing.name);
          return (
            <View key={i} style={[styles.ingRow, { borderBottomWidth: i === recipe.ingredients.length - 1 ? 0 : 1, borderBottomColor: colors.border }]}>
              <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                {ingImg ? (
                  <Image source={{ uri: ingImg }} style={styles.ingThumb} contentFit="cover" transition={150} />
                ) : (
                  <Ionicons
                    name={ing.staple ? 'checkmark-done' : ing.essential ? 'star' : 'ellipse'}
                    size={14}
                    color={ing.staple ? colors.success : ing.essential ? colors.warning : colors.textMuted}
                  />
                )}
                <Th size="body">
                  {ing.name}
                  {ing.optional ? ' (tuỳ thích)' : ''}
                </Th>
              </View>
              <Th size="body" weight="bold">
                {scaleQty(ing.qty, factor)} {ing.unit}
              </Th>
            </View>
          );
        })}
        <Th size="caption" color="muted" style={{ marginTop: Spacing.md }}>
          ⭐ nguyên liệu chính • ✅ gia vị thường có sẵn trong bếp
        </Th>
      </Card>

      {/* Các bước */}
      <SectionTitle>Cách làm</SectionTitle>
      <Card>
        <Th size="caption" color="secondary">
          Sơ chế: {formatMinutes(recipe.prepMinutes)} • Nấu: {formatMinutes(recipe.cookMinutes)}
        </Th>
        <View style={{ marginTop: Spacing.md, gap: Spacing.lg }}>
          {recipe.steps.map((step, i) => (
            <View key={i} style={{ flexDirection: 'row', gap: 12 }}>
              <View style={[styles.stepNum, { backgroundColor: colors.primary }]}>
                <Text style={{ color: '#fff', fontWeight: '800', fontSize: 15 }}>{i + 1}</Text>
              </View>
              <Th size="body" color="secondary" style={{ flex: 1 }}>
                {step}
              </Th>
            </View>
          ))}
        </View>
      </Card>

      {/* Mẹo */}
      <SectionTitle>Mẹo nấu ngon</SectionTitle>
      <Card style={{ gap: 10 }}>
        {recipe.tips.map((tip, i) => (
          <View key={i} style={{ flexDirection: 'row', gap: 8 }}>
            <Text style={{ fontSize: 15 }}>💡</Text>
            <Th size="body" color="secondary" style={{ flex: 1 }}>
              {tip}
            </Th>
          </View>
        ))}
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Text style={{ fontSize: 15 }}>🍽️</Text>
          <Th size="body" color="secondary" style={{ flex: 1 }}>
            Trình bày: {recipe.plating}
          </Th>
        </View>
      </Card>

      {/* Món kèm */}
      <SectionTitle>Món ăn kèm hợp vibe</SectionTitle>
      <View style={{ gap: Spacing.md }}>
        {recipe.pairsWith.map((pid) => {
          const pair = getRecipe(pid) ?? (SIDE_SUGGESTIONS[pid]
            ? { id: pid, name: SIDE_SUGGESTIONS[pid].name, emoji: SIDE_SUGGESTIONS[pid].emoji, method: 'Món chấm', difficulty: 'Dễ' }
            : null);
          if (!pair) return null;
          return (
            <Card key={pid} onPress={() => (getRecipe(pid) ? router.push({ pathname: '/recipe/[id]', params: { id: pid } }) : undefined)}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <Text style={{ fontSize: 28 }}>{pair.emoji}</Text>
                <View style={{ flex: 1 }}>
                  <Th size="body" weight="bold">
                    {pair.name}
                  </Th>
                  {SIDE_SUGGESTIONS[pid] ? (
                    <Th size="caption" color="secondary">
                      {SIDE_SUGGESTIONS[pid].note}
                    </Th>
                  ) : (
                    <Th size="caption" color="secondary">
                      {pair.method} • {pair.difficulty}
                    </Th>
                  )}
                </View>
                {getRecipe(pid) ? <Ionicons name="chevron-forward" size={18} color={colors.textMuted} /> : null}
              </View>
            </Card>
          );
        })}
      </View>

      {/* Video */}
      <SectionTitle>Video hướng dẫn</SectionTitle>
      <Card style={{ alignItems: 'center' }}>
        <Ionicons name="videocam-outline" size={32} color={colors.primary} />
        <Th size="body" color="secondary" style={{ textAlign: 'center', marginTop: 6 }}>
          App chưa nhúng video riêng (tránh video rác/liên kết giả). Bấm nút bên dưới để mở YouTube tìm video hướng dẫn món này.
        </Th>
        <Button title={`Tìm video "${recipe.name}" trên YouTube`} icon="logo-youtube" variant="secondary" onPress={openVideoSearch} />
      </Card>

      <Th size="caption" color="muted" style={{ textAlign: 'center', marginTop: Spacing.xl }}>
        Nguồn: {recipe.source} — kiểm tra định lượng theo khẩu vị & thương hiệu gia vị bạn dùng.
      </Th>
    </Screen>
  );
}

const styles = StyleSheet.create({
  heroEmoji: { width: 110, height: 110, borderRadius: 55, alignItems: 'center', justifyContent: 'center' },
  heroImage: { width: '100%', height: 210, borderRadius: 14 },
  ingThumb: { width: 36, height: 36, borderRadius: 9 },
  servingBtn: { width: 44, height: 44, borderRadius: 22, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  servingQuick: { borderWidth: 1, borderRadius: 999, paddingVertical: 6, paddingHorizontal: 12 },
  ingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 10, gap: 8 },
  stepNum: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
});
