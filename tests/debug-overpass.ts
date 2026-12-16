/** Debug nguyên nhân Overpass lỗi trong searchPlaces — chạy: npx tsx tests/debug-overpass.ts */
import { searchPlaces } from '../src/lib/osm';

const URL_KUMI = 'https://overpass.kumi.systems/api/interpreter';

function buildQuery(lat: number, lng: number, radiusM: number): string {
  return (
    '[out:json][timeout:25];(' +
    'node["amenity"~"^(restaurant|pub|bar|cafe|fast_food|biergarten|food_court)$"](around:' +
    `${radiusM},${lat},${lng});` +
    'way["amenity"~"^(restaurant|pub|bar|cafe|fast_food|biergarten|food_court)$"](around:' +
    `${radiusM},${lat},${lng});` +
    ');out center tags 120;'
  );
}

async function main() {
  const lat = 10.7737261;
  const lng = 106.7166008;
  const q = buildQuery(lat, lng, 2000);
  console.log('--- Query (200 ký tự đầu):');
  console.log(q.slice(0, 200));

  console.log('\n--- Gọi trực tiếp kumi với body giống hệt app:');
  try {
    const res = await fetch(URL_KUMI, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'User-Agent': 'HomNayNhauGiApp/0.1 (personal demo app)',
        Accept: 'application/json',
      },
      body: 'data=' + encodeURIComponent(q),
    });
    console.log('HTTP', res.status);
    const text = await res.text();
    console.log('Body đầu:', text.slice(0, 200).replace(/\n/g, ' '));
    try {
      const j = JSON.parse(text) as { elements?: unknown[] };
      console.log('elements:', Array.isArray(j.elements) ? j.elements.length : 'KHÔNG PHẢI MẢNG');
    } catch {
      console.log('KHÔNG parse được JSON');
    }
  } catch (e) {
    console.log('FETCH THREW:', (e as Error).message);
  }

  console.log('\n--- Qua searchPlaces (hàm thật của app):');
  const r = await searchPlaces({ lat, lng, radiusM: 2000 });
  if (r.ok) {
    console.log(`✅ OK — ${r.places.length} quán. Vài quán đầu:`);
    r.places.slice(0, 6).forEach((p) => console.log(`  • ${p.name} (${p.amenity}) — ${p.distanceM}m`));
  } else {
    console.log('❌', r.error);
  }
  process.exit(0);
}

main();
