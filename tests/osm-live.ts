/**
 * Kiểm thử trực tiếp logic tìm quán (đúng mã chạy trong app) qua mạng thật.
 * Chạy: npx tsx tests/osm-live.ts
 */
import { geocodeAddress, searchPlaces } from '../src/lib/osm';

async function main() {
  console.log('1) Tìm địa chỉ "Ho Chi Minh" qua Nominatim (có User-Agent chuẩn)...');
  const geo = await geocodeAddress('Ho Chi Minh');
  if (geo.ok) {
    console.log(`   ✅ OK — ${geo.results.length} kết quả. Đầu tiên: ${geo.results[0].name.slice(0, 60)}`);
    console.log(`   Toạ độ: ${geo.results[0].lat}, ${geo.results[0].lng}`);
  } else {
    console.log(`   ❌ LỖI: ${geo.error}`);
    process.exit(1);
  }

  console.log('2) Tìm quán trong bán kính 2km quanh toạ độ đó qua Overpass...');
  const places = await searchPlaces({ lat: geo.results[0].lat, lng: geo.results[0].lng, radiusM: 2000 });
  if (places.ok) {
    console.log(`   ✅ OK — ${places.places.length} quán nhậu/quán ăn quanh đó (sắp theo khoảng cách):`);
    places.places.slice(0, 8).forEach((p) => {
      console.log(`   • ${p.name} — ${cuisine(p)} — ${p.distanceM}m`);
    });
  } else {
    console.log(`   ❌ LỖI: ${places.error}`);
    process.exit(1);
  }
  console.log('\n🎉 LUỒNG TÌM QUÁN HOẠT ĐỘNG ĐẦY ĐỦ (đúng mã nguồn trong app).');
  process.exit(0);
}

function cuisine(p: { cuisine?: string; amenity: string }): string {
  if (p.cuisine?.includes('seafood')) return 'hải sản';
  if (p.amenity === 'pub' || p.amenity === 'bar') return 'quán nhậu/bia';
  if (p.amenity === 'cafe') return 'cà phê';
  return 'quán ăn';
}

main();
