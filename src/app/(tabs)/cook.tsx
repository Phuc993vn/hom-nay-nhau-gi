import { Ionicons } from '@expo/vector-icons';
import { Image as ExpoImage } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Image, Pressable, StyleSheet, Text, View } from 'react-native';

import {
  Badge,
  Button,
  Card,
  Chip,
  EmptyState,
  ErrorBanner,
  InfoBanner,
  Screen,
  SectionTitle,
  StyledInput,
  Th,
} from '@/components/ui';
import { SubmergedBanner } from '@/components/SubmergedBanner';
import { Spacing } from '@/constants/theme';
import { INGREDIENT_CATALOG } from '@/data/recipes';
import { INGREDIENT_GROUPS } from '@/data/recipes-more';
import { useTheme } from '@/hooks/use-theme';
import { useAppStore } from '@/store/AppStore';
import { isAiConfigured, isAiReady, recognizeIngredients, saveOpenRouterKey } from '@/lib/ai';
import { formatMinutes, formatVND, normalizeVi } from '@/lib/format';
import {
  applyFilters,
  EMPTY_FILTERS,
  hasActiveFilters,
  matchRecipes,
  type MatchStatus,
  type RecipeFilters,
} from '@/lib/recipeMatch';

const STATUS_META: Record<MatchStatus, { label: string; tone: 'success' | 'warning' | 'danger'; emoji: string }> = {
  now: { label: 'Nấu ngay được', tone: 'success', emoji: '🟢' },
  few: { label: 'Thiếu 1–2 nguyên liệu', tone: 'warning', emoji: '🟡' },
  many: { label: 'Thiếu nhiều nguyên liệu', tone: 'danger', emoji: '🔴' },
};

export default function CookScreen() {
  const { colors } = useTheme();
  const { addShoppingItems } = useAppStore();
  const [pantry, setPantry] = useState<string[]>([]);
  const [pickGroup, setPickGroup] = useState(-1); // -1 = Tất cả
  const [input, setInput] = useState('');
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [photoBase64, setPhotoBase64] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [aiReady, setAiReady] = useState(isAiConfigured());
  const [showKeyForm, setShowKeyForm] = useState(false);
  const [aiKeyInput, setAiKeyInput] = useState('');

  useEffect(() => {
    isAiReady().then(setAiReady);
  }, []);
  const [filters, setFilters] = useState<RecipeFilters>(EMPTY_FILTERS);

  const suggestions = useMemo(() => {
    const q = normalizeVi(input);
    if (!q) return [];
    return INGREDIENT_CATALOG.filter((c) => normalizeVi(c).includes(q) && !pantry.some((p) => p === c)).slice(0, 6);
  }, [input, pantry]);

  /** Nguyên liệu của nhóm đang chọn, loại bỏ những thứ đã có trong pantry */
  const pickerItems = useMemo(() => {
    const pool =
      pickGroup === -1 ? INGREDIENT_GROUPS.flatMap((g) => g.items) : (INGREDIENT_GROUPS[pickGroup]?.items ?? []);
    return pool.filter((item) => !pantry.some((p) => normalizeVi(p) === normalizeVi(item))).slice(0, 40);
  }, [pickGroup, pantry]);

  const results = useMemo(() => {
    const matched = matchRecipes(pantry);
    return hasActiveFilters(filters) ? applyFilters(matched, filters) : matched;
  }, [pantry, filters]);

  const grouped = useMemo(() => {
    return {
      now: results.filter((r) => r.status === 'now'),
      few: results.filter((r) => r.status === 'few'),
      many: results.filter((r) => r.status === 'many'),
    };
  }, [results]);

  const addIngredient = (name: string) => {
    const n = name.trim();
    if (!n || pantry.includes(n)) return;
    setPantry([...pantry, n]);
    setInput('');
  };

  const pickPhoto = async (fromCamera: boolean) => {
    setAiError(null);
    const options: ImagePicker.ImagePickerOptions = {
      quality: 0.6,
      base64: true,
      allowsEditing: true,
      aspect: [4, 3],
    };
    const res = fromCamera
      ? await ImagePicker.launchCameraAsync(options)
      : await ImagePicker.launchImageLibraryAsync(options);
    if (res.canceled) return;
    const asset = res.assets[0];
    if (!asset) return;
    setPhotoUri(asset.uri);
    setPhotoBase64(asset.base64 ?? null);
  };

  const runAi = async () => {
    if (!photoBase64) return;
    if (!(await isAiReady())) {
      setShowKeyForm(true);
      return;
    }
    setAiLoading(true);
    setAiError(null);
    try {
      const r = await recognizeIngredients({ base64: photoBase64 });
      if (r.ok) {
        setPantry(Array.from(new Set([...pantry, ...r.names])));
        Alert.alert('Nhận diện xong', `Đã thêm ${r.names.length} nguyên liệu. Hãy kiểm tra và chỉnh sửa trước khi tìm món.`);
      } else {
        setAiError(r.error);
      }
    } finally {
      setAiLoading(false);
    }
  };

  const toggleFilter = <K extends keyof RecipeFilters>(key: K, value: string, single = false) => {
    setFilters((f) => {
      const arr = f[key] as string[];
      const has = arr.includes(value);
      const next = single ? [] : has ? arr.filter((v) => v !== value) : [...arr, value];
      return { ...f, [key]: next } as RecipeFilters;
    });
  };

  return (
    <Screen variant="cook">
      <SubmergedBanner type="cook" style={{ padding: 16, marginBottom: 16 } as never}>
        <Text style={{ color: '#FCD34D', fontSize: 11, fontWeight: '700', marginBottom: 6 }}>
          🔥 Bếp nhậu tại gia
        </Text>
        <Text style={{ color: '#FFFFFF', fontSize: 23, fontWeight: '800' }}>Nấu món gì nhỉ? 👨‍🍳</Text>
        <Text style={{ color: 'rgba(255,237,213,0.9)', fontSize: 12.5, marginTop: 4 }}>
          Khui tủ lạnh ra — có gì nhậu nấy nấu!
        </Text>
      </SubmergedBanner>
      <Th size="body" color="secondary">
        Cho app biết nguyên liệu trong tủ lạnh — nhận ngay gợi ý món nhậu nấu được.
      </Th>

      {/* Bước 1: nguyên liệu */}
      <Card style={{ marginTop: Spacing.lg }}>
        <Th size="h3" weight="bold">
          1. Nguyên liệu bạn đang có
        </Th>

        <View style={{ flexDirection: 'row', gap: Spacing.md, marginTop: Spacing.md }}>
          <Button title="Chụp ảnh" icon="camera-outline" onPress={() => pickPhoto(true)} style={{ flex: 1 }} />
          <Button
            title="Thư viện ảnh"
            variant="secondary"
            icon="images-outline"
            onPress={() => pickPhoto(false)}
            style={{ flex: 1 }}
          />
        </View>

        {photoUri ? (
          <View style={{ marginTop: Spacing.md }}>
            <View style={{ flexDirection: 'row', gap: Spacing.md, alignItems: 'center' }}>
              <Image source={{ uri: photoUri }} style={styles.photoPreview} />
              <View style={{ flex: 1, gap: 8 }}>
                <Button
                  title={aiLoading ? 'Đang nhận diện...' : 'Nhận diện bằng AI'}
                  icon="sparkles-outline"
                  onPress={runAi}
                  disabled={aiLoading}
                />
                <Button
                  title="Xoá ảnh"
                  variant="ghost"
                  icon="trash-outline"
                  onPress={() => {
                    setPhotoUri(null);
                    setPhotoBase64(null);
                  }}
                />
              </View>
            </View>
            {aiReady ? null : (
              <View style={{ marginTop: Spacing.md, gap: Spacing.md }}>
                {showKeyForm ? (
                  <>
                    <Th size="caption" color="secondary">
                      Dán key OpenRouter miễn phí (lấy tại openrouter.ai → Keys, đăng nhập bằng Google). Key lưu
                      ngay trên máy bạn, không gửi đi đâu khác.
                    </Th>
                    <StyledInput
                      placeholder="sk-or-v1-..."
                      value={aiKeyInput}
                      onChangeText={setAiKeyInput}
                      autoCapitalize="none"
                      icon="key-outline"
                    />
                    <Button
                      title="Lưu key và bật AI"
                      icon="save-outline"
                      disabled={aiKeyInput.trim().length < 20}
                      onPress={async () => {
                        await saveOpenRouterKey(aiKeyInput);
                        setAiReady(true);
                        setShowKeyForm(false);
                        setAiKeyInput('');
                      }}
                    />
                  </>
                ) : (
                  <>
                    <InfoBanner message="Nhận diện AI chưa bật — chạm nút Nhận diện bằng AI để dán key miễn phí (openrouter.ai), hoặc nhập nguyên liệu tay bên dưới." />
                  </>
                )}
              </View>
            )}
            {aiError ? <ErrorBanner message={aiError} /> : null}
          </View>
        ) : null}

        <View style={{ marginTop: Spacing.md }}>
          <StyledInput
            placeholder="Nhập nguyên liệu, ví dụ: thịt bò, sả, rau muống..."
            value={input}
            onChangeText={setInput}
            onSubmitEditing={() => addIngredient(input)}
            returnKeyType="done"
            icon="pricetag-outline"
          />
          {suggestions.length > 0 ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 8 }}>
              {suggestions.map((s) => (
                <Chip key={s} label={s} onPress={() => addIngredient(s)} />
              ))}
            </View>
          ) : null}
        </View>

        {pantry.length > 0 ? (
          <View style={{ marginTop: Spacing.md }}>
            <Th size="caption" color="secondary">
              Nguyên liệu đã chọn ({pantry.length}) — chạm để xoá:
            </Th>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 8 }}>
              {pantry.map((p) => (
                <Chip key={p} label={`${p}  ✕`} selected onPress={() => setPantry(pantry.filter((x) => x !== p))} />
              ))}
            </View>
          </View>
        ) : null}

        {/* Chọn nhanh nguyên liệu theo nhóm — không cần gõ tay */}
        <View style={{ marginTop: Spacing.lg }}>
          <Th size="caption" weight="medium">
            Chọn nhanh theo nhóm:
          </Th>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 6 }}>
            <Chip label="Tất cả" selected={pickGroup === -1} onPress={() => setPickGroup(-1)} />
            {INGREDIENT_GROUPS.map((g, i) => (
              <Chip
                key={g.label}
                label={`${g.emoji} ${g.label}`}
                selected={pickGroup === i}
                onPress={() => setPickGroup(i)}
              />
            ))}
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 8 }}>
            {pickerItems.map((item) => (
              <Chip key={item} label={`+ ${item}`} onPress={() => addIngredient(item)} />
            ))}
          </View>
        </View>
      </Card>

      {/* Bộ lọc */}
      <Card style={{ marginTop: Spacing.md }}>
        <Pressable onPress={() => setShowFilters(!showFilters)} style={styles.rowBetween}>
          <Th size="h3" weight="bold">
            2. Bộ lọc {hasActiveFilters(filters) ? '(đang bật)' : ''}
          </Th>
          <Ionicons name={showFilters ? 'chevron-up' : 'chevron-down'} size={18} color={colors.textSecondary} />
        </Pressable>
        {showFilters ? (
          <View style={{ marginTop: Spacing.md }}>
            <Th size="caption" color="secondary">
              Thời gian nấu
            </Th>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 6 }}>
              <Chip label="Dưới 15 phút" selected={filters.time.includes('fast')} onPress={() => toggleFilter('time', 'fast')} />
              <Chip label="15–30 phút" selected={filters.time.includes('medium')} onPress={() => toggleFilter('time', 'medium')} />
              <Chip label="Trên 30 phút" selected={filters.time.includes('slow')} onPress={() => toggleFilter('time', 'slow')} />
            </View>
            <Th size="caption" color="secondary">
              Cách nấu
            </Th>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 6 }}>
              {['Xào', 'Nướng', 'Chiên', 'Hấp/Luộc', 'Lẩu', 'Gỏi', 'Kho', 'Cháo/Nước'].map((m) => (
                <Chip key={m} label={m} selected={filters.methods.includes(m)} onPress={() => toggleFilter('methods', m)} />
              ))}
            </View>
            <Th size="caption" color="secondary">
              Nguyên liệu chính
            </Th>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 6 }}>
              <Chip label="Thịt" selected={filters.mainKinds.includes('meat')} onPress={() => toggleFilter('mainKinds', 'meat')} />
              <Chip label="Hải sản" selected={filters.mainKinds.includes('seafood')} onPress={() => toggleFilter('mainKinds', 'seafood')} />
              <Chip label="Rau củ" selected={filters.mainKinds.includes('veg')} onPress={() => toggleFilter('mainKinds', 'veg')} />
            </View>
            <Th size="caption" color="secondary">
              Khác
            </Th>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 6 }}>
              <Chip label="Dễ làm" selected={filters.difficulty.includes('easy')} onPress={() => toggleFilter('difficulty', 'easy')} />
              <Chip label="Cầu kỳ" selected={filters.difficulty.includes('hard')} onPress={() => toggleFilter('difficulty', 'hard')} />
              <Chip label="Ít cay" selected={filters.spicy.includes('mild')} onPress={() => toggleFilter('spicy', 'mild')} />
              <Chip label="Cay đậm" selected={filters.spicy.includes('hot')} onPress={() => toggleFilter('spicy', 'hot')} />
              <Chip
                label="Tiết kiệm (<30k/người)"
                selected={filters.budgetFriendly}
                onPress={() => setFilters((f) => ({ ...f, budgetFriendly: !f.budgetFriendly }))}
              />
              <Chip
                label="Đãi bạn bè"
                selected={filters.party}
                onPress={() => setFilters((f) => ({ ...f, party: !f.party }))}
              />
            </View>
            <Button title="Xoá tất cả bộ lọc" variant="ghost" onPress={() => setFilters(EMPTY_FILTERS)} />
          </View>
        ) : null}
      </Card>

      {/* Kết quả */}
      <SectionTitle>Kết quả gợi ý</SectionTitle>
      {pantry.length > 0 && results.length > 0 ? (
        <Card style={{ marginBottom: Spacing.md }}>
          <Th size="body">
            Bạn có <Th size="body" weight="bold">{pantry.length} nguyên liệu</Th> →{' '}
            <Th size="body" weight="bold" color={colors.success}>
              {grouped.now.length} món nấu ngay được
            </Th>
            {grouped.few.length > 0 ? (
              <Th size="body" color={colors.warning}>
                {' '}
                • {grouped.few.length} món chỉ cần mua thêm 1–2 thứ
              </Th>
            ) : null}
          </Th>
          {grouped.few.length > 0 || grouped.now.length > 0 ? (
            <Th size="caption" color="muted" style={{ marginTop: 4 }}>
              Nguyên liệu còn thiếu của từng món hiển thị ngay bên dưới — bấm “Thêm còn thiếu vào đi chợ” để ghi nhớ.
            </Th>
          ) : null}
        </Card>
      ) : null}
      {pantry.length === 0 ? (
        <EmptyState
          icon="nutrition-outline"
          title="Chưa có nguyên liệu nào"
          subtitle="Chụp ảnh tủ lạnh hoặc nhập tay nguyên liệu ở trên để nhận gợi ý món nhậu nấu được ngay."
        />
      ) : results.length === 0 ? (
        <EmptyState
          icon="search-outline"
          title="Không còn món khớp"
          subtitle="Thử bỏ bớt bộ lọc hoặc thêm nguyên liệu để có thêm gợi ý."
          action={<Button title="Xoá bộ lọc" variant="secondary" onPress={() => setFilters(EMPTY_FILTERS)} />}
        />
      ) : (
        (['now', 'few', 'many'] as MatchStatus[]).map((status) => {
          const group = grouped[status];
          if (group.length === 0) return null;
          const meta = STATUS_META[status];
          return (
            <View key={status} style={{ marginBottom: Spacing.md }}>
              <View style={styles.rowBetween}>
                <Th size="body" weight="bold">
                  {meta.emoji} {meta.label}
                </Th>
                <Badge text={`${group.length} món`} tone={meta.tone} />
              </View>
              {group.map((m) => (
                <Card
                  key={m.recipe.id}
                  style={{ marginTop: Spacing.md }}
                  onPress={() => router.push({ pathname: '/recipe/[id]', params: { id: m.recipe.id } })}
                >
                  <View style={{ flexDirection: 'row', gap: 12 }}>
                    {m.recipe.image ? (
                      <ExpoImage source={{ uri: m.recipe.image }} style={styles.cardThumb} contentFit="cover" transition={150} />
                    ) : (
                      <Text style={{ fontSize: 34 }}>{m.recipe.emoji}</Text>
                    )}
                    <View style={{ flex: 1 }}>
                      <Th size="body" weight="bold">
                        {m.recipe.name}
                      </Th>
                      <Th size="caption" color="secondary">
                        {m.recipe.method} • {m.recipe.difficulty} • {formatMinutes(m.recipe.prepMinutes + m.recipe.cookMinutes)} •{' '}
                        {formatVND(m.recipe.costPerServing)}/người • {m.recipe.servings} khẩu phần
                      </Th>
                      {m.missing.length === 0 ? (
                        <View style={{ marginTop: 6 }}>
                          <Badge text="Đủ nguyên liệu — nấu luôn!" tone="success" />
                        </View>
                      ) : (
                        <View style={{ marginTop: 6 }}>
                          <Badge
                            text={m.missingEssential.length > 0 ? 'Thiếu nguyên liệu chính' : `Thiếu ${m.missing.length} nguyên liệu`}
                            tone={m.status === 'few' ? 'warning' : 'danger'}
                          />
                          <Th size="caption" color="muted" style={{ marginTop: 4 }}>
                            Cần mua thêm: {m.missing.slice(0, 4).join(', ')}
                            {m.missing.length > 4 ? '...' : ''}
                          </Th>
                          <Button
                            title="Thêm còn thiếu vào đi chợ"
                            variant="ghost"
                            icon="cart-outline"
                            onPress={() => {
                              addShoppingItems(m.missing.map((n) => ({ name: n, qty: 'theo công thức' })));
                              Alert.alert(
                                'Đã ghi nhớ',
                                `${m.missing.length} nguyên liệu còn thiếu của “${m.recipe.name}” đã vào danh sách đi chợ (xem tab Cá nhân).`,
                              );
                            }}
                            style={{ marginTop: 6, alignSelf: 'flex-start' }}
                          />
                        </View>
                      )}
                    </View>
                    <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
                  </View>
                </Card>
              ))}
            </View>
          );
        })
      )}

      <Th size="caption" color="muted" style={{ textAlign: 'center', marginTop: Spacing.lg }}>
        Gợi ý dựa trên công thức mẫu có sẵn trong app. Món AI tạo riêng sẽ xuất hiện khi bạn cấu hình dịch vụ AI.
      </Th>
    </Screen>
  );
}

const styles = StyleSheet.create({
  photoPreview: { width: 84, height: 84, borderRadius: 12 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  cardThumb: { width: 62, height: 62, borderRadius: 12 },
});
