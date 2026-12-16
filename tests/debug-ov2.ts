import { searchPlaces } from '../src/lib/osm';

const ENDPOINTS = [
  'https://overpass.kumi.systems/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
  'https://overpass-api.de/api/interpreter',
];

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
  const q = buildQuery(10.7765, 106.7009, 2000);
  for (const ep of ENDPOINTS) {
    try {
      const res = await fetch(ep, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'User-Agent': 'HomNayNhauGiApp/0.1 (personal demo app)',
          Accept: 'application/json',
        },
        body: 'data=' + encodeURIComponent(q),
      });
      const text = await res.text();
      const isJson = text.trim().startsWith('{');
      let elements = '?';
      if (isJson) {
        try {
          elements = String((JSON.parse(text) as { elements?: unknown[] }).elements?.length);
        } catch {
          elements = 'parse-fail';
        }
      }
      console.log(`${ep.replace('https://', '')}`);
      console.log(`  HTTP ${res.status} | JSON: ${isJson ? 'YES' : 'NO (HTML)'} | elements: ${elements}`);
      if (!isJson) console.log(`  Body: ${text.replace(/\s+/g, ' ').slice(0, 130)}`);
    } catch (e) {
      console.log(`${ep.replace('https://', '')}`);
      console.log(`  FETCH THREW: ${(e as Error).message}`);
    }
  }
  process.exit(0);
}
main();
