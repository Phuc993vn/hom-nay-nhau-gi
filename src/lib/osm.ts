/**
 * Tìm quán nhậu bằng dữ liệu OpenStreetMap — MIỄN PHÍ hoàn toàn, không cần API key.
 *
 * Nguồn dữ liệu:
 * - Địa chỉ → toạ độ: Nominatim (nominatim.openstreetmap.org)
 * - Danh sách quán quanh điểm: Overpass API (overpass-api.de, dự phòng kumi.systems)
 * - Bản đồ: tile OpenStreetMap
 *
 * Trung thực về giới hạn dữ liệu: OSM KHÔNG có điểm đánh giá và giá tiền.
 * App không bịa số liệu — thay vào đó mở Google Maps để xem đánh giá thật.
 */

export interface GeoResult {
  name: string;
  lat: number;
  lng: number;
}

export interface OsmPlace {
  id: string;
  name: string;
  lat: number;
  lng: number;
  amenity: string;
  cuisine?: string;
  address?: string;
  phone?: string;
  website?: string;
  openingHours?: string;
  outdoorSeating?: boolean;
  distanceM: number;
}

export type PlaceCategory = 'all' | 'beer' | 'seafood' | 'grill' | 'hotpot' | 'garden' | 'cafe';

export const CATEGORY_LABELS: Record<PlaceCategory, string> = {
  all: 'Tất cả',
  beer: '🍻 Nhậu & bia',
  seafood: '🦐 Hải sản',
  grill: '🍖 Nướng',
  hotpot: '🍲 Lẩu',
  garden: '🌿 Sân vườn',
  cafe: '☕ Cà phê',
};

export const CATEGORY_ORDER: PlaceCategory[] = ['all', 'beer', 'seafood', 'grill', 'hotpot', 'garden', 'cafe'];

// ---------- Khoảng cách ----------

export function haversineMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

export function formatDistance(m: number): string {
  if (m < 1000) return `${Math.round(m)} m`;
  return `${(m / 1000).toFixed(1).replace('.', ',')} km`;
}

// ---------- Phân loại ----------

function cuisineMatch(cuisine: string | undefined, keys: string[]): boolean {
  if (!cuisine) return false;
  const c = cuisine.toLowerCase();
  return keys.some((k) => c.includes(k));
}

export function matchesCategory(p: OsmPlace, cat: PlaceCategory): boolean {
  switch (cat) {
    case 'all':
      return true;
    case 'beer':
      return p.amenity === 'pub' || p.amenity === 'bar' || p.amenity === 'biergarten';
    case 'seafood':
      return cuisineMatch(p.cuisine, ['seafood']);
    case 'grill':
      return cuisineMatch(p.cuisine, ['bbq', 'grill']);
    case 'hotpot':
      return cuisineMatch(p.cuisine, ['hot_pot', 'fondue']);
    case 'garden':
      return p.outdoorSeating === true;
    case 'cafe':
      return p.amenity === 'cafe';
  }
}

export function cuisineLabel(p: OsmPlace): string {
  const c = (p.cuisine ?? '').toLowerCase();
  if (c.includes('seafood')) return 'Hải sản';
  if (c.includes('bbq') || c.includes('grill')) return 'Nướng';
  if (c.includes('hot_pot')) return 'Lẩu';
  if (c.includes('noodle') || c.includes('pho')) return 'Bún, phở';
  if (c.includes('chicken')) return 'Gà';
  if (c.includes('pizza') || c.includes('burger') || c.includes('italian')) return 'Món Âu';
  if (c.includes('vietnamese') || c.includes('regional')) return 'Món Việt';
  if (p.amenity === 'pub' || p.amenity === 'bar' || p.amenity === 'biergarten') return 'Quán nhậu, bia';
  if (p.amenity === 'cafe') return 'Cà phê';
  if (p.amenity === 'fast_food') return 'Ăn nhanh';
  return 'Quán ăn';
}

// ---------- Nominatim: địa chỉ → toạ độ ----------

/** Header nhận diện app theo chính sách sử dụng của Nominatim */
const OSM_HEADERS = {
  'User-Agent': 'HomNayNhauGiApp/0.1 (personal demo app)',
  Accept: 'application/json',
};

export async function geocodeAddress(
  query: string,
): Promise<{ ok: true; results: GeoResult[] } | { ok: false; error: string }> {
  const q = query.trim();
  if (q.length < 3) {
    return { ok: false, error: 'Nhập địa điểm rõ hơn (ví dụ: Quận 1, Nguyễn Huệ, Đà Lạt...).' };
  }
  try {
    const url =
      'https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&countrycodes=vn&accept-language=vi&q=' +
      encodeURIComponent(q);
    const res = await fetch(url, { headers: OSM_HEADERS, signal: AbortSignal.timeout(20000) });
    if (!res.ok) {
      return { ok: false, error: `Máy chủ tìm địa chỉ trả lỗi ${res.status}. Thử lại sau ít phút nhé.` };
    }
    const data = await res.json();
    if (!Array.isArray(data)) {
      return { ok: false, error: 'Phản hồi tìm địa chỉ không hợp lệ, thử lại nhé.' };
    }
    const results: GeoResult[] = [];
    for (const item of data as Record<string, unknown>[]) {
      const lat = Number(item.lat);
      const lng = Number(item.lon);
      const name = typeof item.display_name === 'string' ? item.display_name : '';
      if (Number.isFinite(lat) && Number.isFinite(lng) && name) {
        results.push({ name, lat, lng });
      }
    }
    if (results.length === 0) {
      return { ok: false, error: 'Không tìm thấy địa điểm này. Thử tên quận, đường hoặc thành phố khác.' };
    }
    return { ok: true, results };
  } catch {
    return { ok: false, error: 'Không kết nối được máy chủ tìm địa chỉ (Nominatim). Kiểm tra mạng rồi thử lại.' };
  }
}

// ---------- Overpass: tìm quán quanh toạ độ ----------

const OVERPASS_ENDPOINTS = [
  'https://overpass.kumi.systems/api/interpreter', // ổn định, ít quá tải
  'https://overpass.private.coffee/api/interpreter', // gương cộng đồng
  'https://overpass-api.de/api/interpreter', // chính thức, hay quá tải giờ cao điểm
];

export async function searchPlaces(opts: {
  lat: number;
  lng: number;
  radiusM: number;
}): Promise<{ ok: true; places: OsmPlace[] } | { ok: false; error: string }> {
  const q =
    '[out:json][timeout:25];(' +
    'node["amenity"~"^(restaurant|pub|bar|cafe|fast_food|biergarten|food_court)$"](around:' +
    `${opts.radiusM},${opts.lat},${opts.lng});` +
    'way["amenity"~"^(restaurant|pub|bar|cafe|fast_food|biergarten|food_court)$"](around:' +
    `${opts.radiusM},${opts.lat},${opts.lng});` +
    ');out center tags 120;';

  let lastError = 'Không kết nối được máy chủ dữ liệu quán.';
  // Máy chủ Overpass miễn phí hay quá tải — thử 2 vòng x 2 máy chủ, nghỉ 2 giây giữa vòng
  for (let round = 0; round < 2; round++) {
    if (round > 0) await new Promise((r) => setTimeout(r, 2000));
    for (const endpoint of OVERPASS_ENDPOINTS) {
      try {
        const data = (await fetchJsonWithTimeout(
          endpoint,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded', ...OSM_HEADERS },
            body: 'data=' + encodeURIComponent(q),
          },
          35000,
        )) as { elements?: unknown };
      const elements = Array.isArray(data?.elements) ? data.elements : [];
      const places: OsmPlace[] = [];
      for (const el of elements as Record<string, unknown>[]) {
        const tags = (el.tags ?? {}) as Record<string, string>;
        const name = (tags.name ?? '').trim();
        if (!name) continue; // bỏ quán không có tên trong dữ liệu (chất lượng kết quả)
        const lat = typeof el.lat === 'number' ? el.lat : (el.center as { lat?: number } | undefined)?.lat;
        const lng = typeof el.lon === 'number' ? el.lon : (el.center as { lon?: number } | undefined)?.lon;
        if (typeof lat !== 'number' || typeof lng !== 'number') continue;
        const street = tags['addr:street'] ?? '';
        const house = tags['addr:housenumber'] ?? '';
        const city = tags['addr:city'] ?? '';
        const address = [house ? house + ' ' + street : street, city].filter(Boolean).join(', ') || undefined;
        places.push({
          id: `${String(el.type)}/${String(el.id)}`,
          name,
          lat,
          lng,
          amenity: tags.amenity ?? 'restaurant',
          cuisine: tags.cuisine,
          address,
          phone: tags.phone ?? tags['contact:phone'],
          website: tags.website ?? tags['contact:website'],
          openingHours: tags.opening_hours,
          outdoorSeating: tags.outdoor_seating === 'yes',
          distanceM: Math.round(haversineMeters(opts.lat, opts.lng, lat, lng)),
        });
      }
      places.sort((a, b) => a.distanceM - b.distanceM);
      return { ok: true, places: places.slice(0, 80) };
    } catch {
      lastError = 'Máy chủ dữ liệu quán đang bận. Thử lại sau ít phút nhé.';
    }
    }
  }
  return { ok: false, error: lastError };
}

// ---------- Liên kết mở ngoài (miễn phí, không cần key) ----------

export function directionsUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(lat + ',' + lng)}`;
}

export function reviewsUrl(name: string, address?: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([name, address].filter(Boolean).join(' '))}`;
}

// ---------- Helper ----------

async function fetchJsonWithTimeout(url: string, init: RequestInit, timeoutMs: number): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...init, signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}
