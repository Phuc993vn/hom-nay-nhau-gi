import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';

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
import { OsmWebView } from '@/components/OsmWebView';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAppStore } from '@/store/AppStore';
import {
  CATEGORY_LABELS,
  CATEGORY_ORDER,
  cuisineLabel,
  directionsUrl,
  formatDistance,
  geocodeAddress,
  matchesCategory,
  reviewsUrl,
  searchPlaces,
  type GeoResult,
  type OsmPlace,
  type PlaceCategory,
} from '@/lib/osm';

const RADII = [1000, 2000, 5000] as const;
const RADIUS_LABELS: Record<number, string> = { 1000: '1 km', 2000: '2 km', 5000: '5 km' };

export default function PlacesScreen() {
  const { colors } = useTheme();
  const { createOuting } = useAppStore();

  const [query, setQuery] = useState('');
  const [radius, setRadius] = useState<number>(2000);
  const [busy, setBusy] = useState<'idle' | 'geocoding' | 'searching' | 'locating'>('idle');
  const [error, setError] = useState<string | null>(null);
  const [geoMatches, setGeoMatches] = useState<GeoResult[] | null>(null);
  const [center, setCenter] = useState<{ lat: number; lng: number; label: string } | null>(null);
  const [places, setPlaces] = useState<OsmPlace[]>([]);
  const [category, setCategory] = useState<PlaceCategory>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showMap, setShowMap] = useState(true);

  const filtered = useMemo(() => places.filter((p) => matchesCategory(p, category)), [places, category]);

  const runSearch = async (lat: number, lng: number, label: string) => {
    setBusy('searching');
    setError(null);
    setSelectedId(null);
    setGeoMatches(null);
    const r = await searchPlaces({ lat, lng, radiusM: radius });
    if (r.ok) {
      setPlaces(r.places);
      setCenter({ lat, lng, label });
      setBusy('idle');
      if (r.places.length === 0) {
        setError(`Trong bán kính ${RADIUS_LABELS[radius]} quanh "${label}" chưa có quán nào trong dữ liệu OpenStreetMap. Thử tăng bán kính lên 5 km.`);
      }
    } else {
      setError(r.error);
      setBusy('idle');
    }
  };

  const searchByAddress = async () => {
    setBusy('geocoding');
    setError(null);
    setGeoMatches(null);
    const g = await geocodeAddress(query);
    if (!g.ok) {
      setError(g.error);
      setBusy('idle');
      return;
    }
    if (g.results.length === 1) {
      await runSearch(g.results[0].lat, g.results[0].lng, shortenName(g.results[0].name));
    } else {
      setGeoMatches(g.results);
      setBusy('idle');
    }
  };

  const useCurrentLocation = async () => {
    setBusy('locating');
    setError(null);
    setGeoMatches(null);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setError('Chưa cấp quyền vị trí — bạn vẫn tìm được bình thường bằng cách nhập địa chỉ bên dưới.');
        setBusy('idle');
        return;
      }
      // Chờ tối đa 15 giây — máy ảo/lâu xa GPS có thể không trả kết quả
      const pos = await Promise.race([
        Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('GPS_TIMEOUT')), 15000),
        ),
      ]);
      await runSearch(pos.coords.latitude, pos.coords.longitude, 'Vị trí hiện tại');
    } catch {
      setError(
        'Máy này không trả được vị trí GPS (máy ảo thường vậy). Hãy nhập địa điểm vào ô phía trên — ví dụ "Quận 1" — rồi bấm "Tìm quán quanh đây".',
      );
      setBusy('idle');
    }
  };

  const pickGeo = async (g: GeoResult) => {
    setQuery(shortenName(g.name));
    await runSearch(g.lat, g.lng, shortenName(g.name));
  };

  const changeRadius = (r: number) => {
    setRadius(r);
    if (center) {
      runSearch(center.lat, center.lng, center.label);
    }
  };

  const openLink = (url: string) => {
    Linking.openURL(url).catch(() => setError('Không mở được liên kết trên máy này.'));
  };

  /** Tạo buổi nhậu ngay tại quán — tên quán điền sẵn */
  const createOutingHere = (p: OsmPlace) => {
    const id = createOuting({
      name: `Nhậu tại ${p.name}`,
      date: new Date().toISOString(),
      place: p.name,
      memberNames: ['Tôi'],
    });
    router.push({ pathname: '/outing/[id]', params: { id } });
  };

  return (
    <Screen variant="places">
      <SubmergedBanner type="places" style={{ padding: 16, marginBottom: 16 } as never}>
        <Text style={{ color: '#FCD34D', fontSize: 11, fontWeight: '700', marginBottom: 6 }}>
          🏮 Đèn lồng vỉa hè
        </Text>
        <Text style={{ color: '#FFFFFF', fontSize: 23, fontWeight: '800' }}>Tìm quán nhậu 🗺️</Text>
        <Text style={{ color: 'rgba(255,237,213,0.9)', fontSize: 12.5, marginTop: 4, lineHeight: 18 }}>
          Dữ liệu thật từ OpenStreetMap — miễn phí. Đánh giá mở Google Maps xem.
        </Text>
      </SubmergedBanner>

      {/* Tìm kiếm */}
      <Card style={{ marginTop: Spacing.lg }}>
        <Th size="caption" weight="medium">
          Khu vực tìm kiếm
        </Th>
        <View style={{ marginTop: 6 }}>
          <StyledInput
            placeholder="Nhập địa điểm: Quận 1, Bùi Viện, Đà Lạt..."
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={searchByAddress}
            returnKeyType="search"
            icon="search-outline"
          />
        </View>
        <View style={{ flexDirection: 'row', gap: Spacing.md, marginTop: Spacing.md }}>
          <Button
            title={busy === 'geocoding' || busy === 'searching' ? 'Đang tìm...' : 'Tìm quán quanh đây'}
            icon="search"
            onPress={searchByAddress}
            disabled={busy !== 'idle'}
            style={{ flex: 1 }}
          />
          <Button
            title={busy === 'locating' ? 'Đang định vị...' : 'Vị trí hiện tại'}
            variant="secondary"
            icon="locate-outline"
            onPress={useCurrentLocation}
            disabled={busy !== 'idle'}
            style={{ flex: 1 }}
          />
        </View>
        <View style={{ flexDirection: 'row', marginTop: Spacing.md, alignItems: 'center' }}>
          <Th size="caption" color="secondary">
            Bán kính:
          </Th>
          {RADII.map((r) => (
            <View key={r} style={{ marginLeft: 8 }}>
              <Chip label={RADIUS_LABELS[r]} selected={radius === r} onPress={() => changeRadius(r)} />
            </View>
          ))}
        </View>
        <Th size="caption" color="muted">
          Không cấp quyền vị trí vẫn tìm được bằng địa chỉ nhập tay.
        </Th>
      </Card>

      {error ? <View style={{ marginTop: Spacing.md }}><ErrorBanner message={error} /></View> : null}

      {/* Nhiều kết quả địa chỉ — chọn 1 */}
      {geoMatches && geoMatches.length > 1 ? (
        <Card style={{ marginTop: Spacing.md }}>
          <Th size="body" weight="bold">
            Chọn đúng địa điểm:
          </Th>
          {geoMatches.map((g) => (
            <Pressable
              key={`${g.lat},${g.lng}`}
              onPress={() => pickGeo(g)}
              style={({ pressed }) => [styles.geoRow, pressed && { opacity: 0.6 }]}
            >
              <Ionicons name="location-outline" size={16} color={colors.primary} />
              <Th size="caption" color="secondary" style={{ flex: 1 }}>
                {g.name}
              </Th>
            </Pressable>
          ))}
        </Card>
      ) : null}

      {/* Kết quả */}
      {center ? (
        <>
          <SectionTitle
            action={
              <Pressable onPress={() => setShowMap(!showMap)} hitSlop={8}>
                <Badge text={showMap ? 'Xem danh sách' : 'Xem bản đồ'} tone="primary" />
              </Pressable>
            }
          >
            Quán quanh “{center.label}”
          </SectionTitle>

          {showMap ? (
            <View style={{ marginBottom: Spacing.md }}>
              <OsmWebView
                center={center}
                places={filtered}
                selectedId={selectedId}
                onSelectPlace={setSelectedId}
                height={300}
              />
            </View>
          ) : null}

          {/* Bộ lọc loại quán */}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: Spacing.md }}>
            {CATEGORY_ORDER.map((c) => (
              <Chip
                key={c}
                label={CATEGORY_LABELS[c]}
                selected={category === c}
                onPress={() => {
                  setCategory(c);
                  setSelectedId(null);
                }}
              />
            ))}
          </View>

          {filtered.length === 0 ? (
            <EmptyState
              icon="beer-outline"
              title="Không có quán nào ở nhóm này"
              subtitle="Thử nhóm “Tất cả” hoặc tăng bán kính tìm kiếm."
            />
          ) : (
            <>
              <Th size="caption" color="secondary" style={{ marginBottom: Spacing.md }}>
                {filtered.length} quán — sắp xếp theo khoảng cách
              </Th>
              {filtered.map((p) => {
                const isSel = p.id === selectedId;
                return (
                  <Card
                    key={p.id}
                    style={[styles.placeCard, isSel && { borderColor: colors.primary, borderWidth: 2 }]}
                    onPress={() => setSelectedId(isSel ? null : p.id)}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                      <Text style={{ fontSize: 26 }}>{categoryEmoji(p)}</Text>
                      <View style={{ flex: 1 }}>
                        <Th size="body" weight="bold">
                          {p.name}
                        </Th>
                        <Th size="caption" color="secondary">
                          {cuisineLabel(p)} • cách {formatDistance(p.distanceM)}
                        </Th>
                        {p.address ? (
                          <Th size="caption" color="muted">
                            {p.address}
                          </Th>
                        ) : null}
                      </View>
                      {p.openingHours ? <Badge text="Có giờ mở cửa" tone="info" /> : null}
                    </View>

                    {/* Chi tiết quán khi được chọn */}
                    {isSel ? (
                      <View style={{ marginTop: Spacing.md }}>
                        <View style={[styles.detailBox, { backgroundColor: colors.background }]}>
                          {p.address ? (
                            <Th size="caption" color="secondary">
                              📍 {p.address}
                            </Th>
                          ) : (
                            <Th size="caption" color="muted">
                              📍 Chưa có địa chỉ chi tiết trong dữ liệu OpenStreetMap
                            </Th>
                          )}
                          {p.openingHours ? (
                            <Th size="caption" color="secondary" style={{ marginTop: 4 }}>
                              🕐 Giờ mở cửa (dữ liệu OSM): {p.openingHours}
                            </Th>
                          ) : (
                            <Th size="caption" color="muted" style={{ marginTop: 4 }}>
                              🕐 Chưa có giờ mở cửa trong dữ liệu — xem Google Maps để chắc chắn
                            </Th>
                          )}
                          {p.phone ? (
                            <Th size="caption" color="secondary" style={{ marginTop: 4 }}>
                              📞 {p.phone}
                            </Th>
                          ) : null}
                          {p.outdoorSeating ? (
                            <Th size="caption" color="secondary" style={{ marginTop: 4 }}>
                              🌿 Có chỗ ngồi ngoài trời
                            </Th>
                          ) : null}
                        </View>

                        <View style={{ flexDirection: 'row', gap: Spacing.md, marginTop: Spacing.md }}>
                          <Button
                            title="Chỉ đường"
                            icon="navigate-outline"
                            onPress={() => openLink(directionsUrl(p.lat, p.lng))}
                            style={{ flex: 1 }}
                          />
                          {p.phone ? (
                            <Button
                              title="Gọi điện"
                              variant="secondary"
                              icon="call-outline"
                              onPress={() => openLink('tel:' + p.phone!.replace(/\s/g, ''))}
                              style={{ flex: 1 }}
                            />
                          ) : null}
                        </View>
                        <View style={{ flexDirection: 'row', gap: Spacing.md, marginTop: Spacing.md }}>
                          <Button
                            title="Xem đánh giá Google Maps"
                            variant="secondary"
                            icon="star-outline"
                            onPress={() => openLink(reviewsUrl(p.name, p.address))}
                            style={{ flex: 1 }}
                          />
                          <Button
                            title="Nhậu tại đây"
                            icon="beer-outline"
                            onPress={() => createOutingHere(p)}
                            style={{ flex: 1 }}
                          />
                        </View>
                        <Th size="caption" color="muted" style={{ marginTop: Spacing.md }}>
                          OpenStreetMap không có điểm đánh giá — app không tự tạo số liệu; bấm nút trên để xem đánh giá thật từ Google Maps.
                        </Th>
                      </View>
                    ) : null}
                  </Card>
                );
              })}
            </>
          )}
        </>
      ) : (
        !error &&
        busy === 'idle' && (
          <EmptyState
            icon="map-outline"
            title="Bắt đầu bằng một khu vực"
            subtitle="Nhập địa điểm (ví dụ: Bùi Viện, Quận 1) hoặc dùng vị trí hiện tại — app sẽ vẽ bản đồ và liệt kê quán nhậu gần đó."
          />
        )
      )}

      {busy !== 'idle' ? (
        <View style={{ marginTop: Spacing.md }}>
          <InfoBanner
            message={
              busy === 'locating'
                ? 'Đang lấy vị trí hiện tại...'
                : busy === 'geocoding'
                  ? 'Đang tra toạ độ địa điểm (Nominatim — miễn phí)...'
                  : 'Đang tải danh sách quán từ OpenStreetMap (có thể mất 5–15 giây)...'
            }
          />
        </View>
      ) : null}

      <Th size="caption" color="muted" style={{ textAlign: 'center', marginTop: Spacing.xl }}>
        Bản đồ & dữ liệu quán: OpenStreetMap contributors (miễn phí, không cần API key).{'\n'}
        Đánh giá & chỉ đường mở qua Google Maps. App không tạo dữ liệu quán giả.
      </Th>
    </Screen>
  );
}

function shortenName(display: string): string {
  const parts = display.split(',');
  return parts.slice(0, 2).join(',').trim();
}

function categoryEmoji(p: OsmPlace): string {
  if (matchesCategory(p, 'seafood')) return '🦐';
  if (matchesCategory(p, 'grill')) return '🍖';
  if (matchesCategory(p, 'hotpot')) return '🍲';
  if (matchesCategory(p, 'beer')) return '🍻';
  if (matchesCategory(p, 'cafe')) return '☕';
  return '🍽️';
}

const styles = StyleSheet.create({
  geoRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 10 },
  placeCard: { marginBottom: Spacing.md },
  detailBox: { borderRadius: 12, padding: Spacing.md, gap: 2 },
});
