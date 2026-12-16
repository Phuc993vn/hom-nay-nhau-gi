/** Demo: dinh vi gia + tim quan lan can — dung code trong app. Chay: npx tsx tests/demo-nearby.ts */
import { searchPlaces } from '../src/lib/osm';

async function main() {
  const lat = 10.7765;
  const lng = 106.7009;
  console.log('=== 1) "VI TRI HIEN TAI" — GPS tra ve ===');
  console.log(`Vi do ${lat}, kinh do ${lng} (Quan 1, TP.HCM)`);

  console.log('\n=== 2) TIM QUAN LAN CAN TRONG BAN KINH 2 KM ===');
  const r = await searchPlaces({ lat, lng, radiusM: 2000 });
  if (r.ok) {
    console.log(`Ket qua: ${r.places.length} quan xung quanh, sap theo khoang cach:\n`);
    r.places.slice(0, 12).forEach((p, i) => {
      const loai =
        p.cuisine?.includes('seafood') ? 'HAI SAN'
        : p.amenity === 'pub' || p.amenity === 'bar' ? 'NHAU/BIA'
        : p.amenity === 'cafe' ? 'CA PHE'
        : 'QUAN AN';
      console.log(`${i + 1}. ${p.name} [${loai}] — ${p.distanceM} m${p.address ? ' — ' + p.address : ''}`);
    });
    const beer = r.places.filter((p) => p.amenity === 'pub' || p.amenity === 'bar').length;
    const sea = r.places.filter((p) => p.cuisine?.includes('seafood')).length;
    const cafe = r.places.filter((p) => p.amenity === 'cafe').length;
    const garden = r.places.filter((p) => p.outdoorSeating).length;
    console.log('\n=== 3) THONG KE THEO BO LOC CUA APP ===');
    console.log(`Nhau & bia: ${beer} | Hai san: ${sea} | Ca phe: ${cafe} | San vuon: ${garden} | Tong: ${r.places.length} quan`);
  } else {
    console.log('LOI: ' + r.error);
    process.exit(1);
  }
  process.exit(0);
}

main();
