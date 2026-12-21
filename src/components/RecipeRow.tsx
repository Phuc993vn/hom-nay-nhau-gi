/**
 * Card món ăn có ảnh thật (thumbnail) — dùng ở Trang chủ + trang Gợi ý hôm nay.
 * Ảnh nguồn Wikimedia Commons; không có ảnh thì hiện emoji.
 */

import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Th } from '@/components/ui';
import { type Recipe } from '@/data/recipes';
import { useTheme } from '@/hooks/use-theme';
import { formatMinutes, formatVND } from '@/lib/format';
import { buildDishShareText, shareText } from '@/lib/share';

export function RecipeRow({ recipe, showRegion = false, shareable = false }: { recipe: Recipe; showRegion?: boolean; shareable?: boolean }) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/recipe/[id]', params: { id: recipe.id } })}
      style={({ pressed }) => [styles.card, { borderColor: colors.border, backgroundColor: colors.card }, pressed && { opacity: 0.7 }]}
    >
      {recipe.image ? (
        <Image source={{ uri: recipe.image }} style={styles.thumb} contentFit="cover" transition={150} />
      ) : (
        <View style={[styles.thumb, styles.thumbEmoji, { backgroundColor: colors.primarySoft }]}>
          <Text style={{ fontSize: 28 }}>{recipe.emoji}</Text>
        </View>
      )}
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <Th size="body" weight="bold">
            {recipe.name}
          </Th>
          {showRegion ? (
            <View style={[styles.regionChip, { backgroundColor: colors.primarySoft }]}>
              <Th size="caption" weight="bold" color="secondary">
                {recipe.region}
              </Th>
            </View>
          ) : null}
        </View>
        <Th size="caption" color="secondary">
          {recipe.method} • {formatMinutes(recipe.prepMinutes + recipe.cookMinutes)} • {formatVND(recipe.costPerServing)}/người
        </Th>
      </View>
      {shareable ? (
        <Pressable
          hitSlop={12}
          onPress={(e) => {
            e.stopPropagation();
            void shareText(`Chia sẻ món ${recipe.name}`, buildDishShareText(recipe));
          }}
        >
          <Ionicons name="share-social-outline" size={20} color={colors.primary} />
        </Pressable>
      ) : null}
      <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 14,
    padding: 10,
    marginBottom: 8,
  },
  thumb: { width: 56, height: 56, borderRadius: 12 },
  thumbEmoji: { alignItems: 'center', justifyContent: 'center' },
  regionChip: { borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 },
});
