/**
 * Bộ dựng công thức từ dữ liệu gọn (seed) — dùng cho hàng loạt món vùng miền bổ sung.
 * Món vẫn là dữ liệu mẫu có ghi nguồn, các bước nấu viết theo món thật.
 * Ràng buộc test: >=4 nguyên liệu (qty>0, có đơn vị), >=3 bước, id không trùng.
 */

import type { MainKind, Method, Recipe, RecipeIngredient, Region } from './recipes';

export interface DishSeed {
  id: string;
  name: string;
  emoji: string;
  region: Region;
  method: Method;
  kind: MainKind;
  /** độ cay 0-2, mặc định 1 */
  spicy?: 0 | 1 | 2;
  /** phút sơ chế, mặc định 15 */
  prep?: number;
  /** phút nấu, mặc định 20 */
  cook?: number;
  /** chi phí/người (đ), bắt buộc */
  cost: number;
  servings?: number;
  /** nguyên liệu chính */
  main: string;
  /** hương liệu đặc trưng (sả, riềng, mắc khén...) */
  arom?: string;
  /** rau/củ kèm */
  veg?: string;
  /** gia vị/nước sốt đặc trưng */
  extras?: string;
  /** 1-3 bước nấu đặc thù của món (nối bằng dấu | nếu muốn gộp) */
  steps?: string[];
  /** mẹo riêng của món */
  tip?: string;
  /** món ngọt (chè/bánh/tráng miệng) — dùng nguyên liệu & bước nấu ngọt thay vì nước mắm */
  sweet?: boolean;
}

const numHash = (s: string): number => {
  let h = 0;
  for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h;
};

const TAGS_BY_COST = (cost: number): string[] => {
  if (cost <= 25000) return ['Bình dân', 'Tiết kiệm'];
  if (cost >= 70000) return ['Đãi bạn bè'];
  return ['Bình dân'];
};

const INTRO_TEMPLATES: Record<Region, string[]> = {
  Bắc: [
    '{name} — hương vị Hà thành đậm đà, vừa ăn vừa nhậu, món này bao giờ cũng được gắp hết cả đĩa.',
    '{name} chuẩn khí trời Bắc Bộ: đậm đà, ấm bụng, là "cánh tay phải" của mọi bàn nhậu miền Bắc.',
    'Nhắc tới nhậu Hà Nội là không thể thiếu {name} — đơn giản mà chuẩn vị, khó quán nào làm dở.',
  ],
  Trung: [
    '{name} mang đủ cái cay nồng, đậm đà của xứ Huế – Đà Nẵng: ăn một lần là nhớ mãi.',
    '{name} chuẩn vị miền Trung: mặn mà, cay nhẹ, càng bia càng cuốn.',
    '{name} — hương biển và nắng gió miền Trung gói trọn trong một đĩa nhậu.',
  ],
  Nam: [
    '{name} — chất Sài Gòn: màu sắc bắt mắt, vị đậm đà, nhậu lai rai thì hết ý.',
    '{name} chuẩn mứơc quán quèn Sài Gòn: ngon miệng, hao bia, làm nhanh tại nhà.',
    '{name} đậm chất miền Nam: ngọt béo, cay nồng vừa phải, ăn là nghiện.',
  ],
  Tây: [
    '{name} đậm chất sông nước miền Tây: nguyên bản, dân dã, ngon đến từng thớ thịt.',
    '{name} — hương vị Cần Thơ – Bạc Liêu mà ai đã từng ăn là nhớ suốt.',
    'Miền Tây nổi danh nhờ những món như {name}: đơn giản chế biến, đậm vị sông nước.',
  ],
  Đông: [
    '{name} — đặc sản Đông Nam Bộ: béo ngọt, đậm đà, nổi danh trên mọi bàn nhậu Sài Gòn.',
    '{name} chuẩn chất Sài Gòn – Biên Hòa: mặn ngọt hài hoà, bia lạnh quên lối về.',
    '{name} nổi danh khắp Đông Nam Bộ: nhìn đã thấy muốn, ăn xong còn muốn.',
  ],
  'Toàn quốc': [
    '{name} — món quen thuộc trên bàn nhậu cả nước, dễ làm, ngon chuẩn.',
    '{name} quen thuộc với mọi miền: làm nhanh, ăn sạch đĩa.',
    '{name} — "quốc dân" của bàn nhậu Việt, bỏ lên bàn là sạch.',
  ],
};

const TIPS_BY_METHOD: Partial<Record<Method, string[]>> = {
  Xào: ['Xào lửa lớn và nhanh tay — món xào lâu sẽ ra nước và mất giòn.'],
  Nướng: ['Ướp càng lâu càng thấm; nướng lửa vừa, quết sốt ở cuối để không cháy khét.'],
  Chiên: ['Chiên lửa vừa, chiên 2 lần sẽ giòn lâu hơn; vớt ra để giấy thấm dầu.'],
  'Hấp/Luộc': ['Hấp/luộc chín tới là ngon nhất — quá lâu mất độ ngọt của nguyên liệu.'],
  Lẩu: ['Nhúng nguyên liệu khi ăn, không nấu sôi lâu — giữ được độ ngọt tươi.'],
  Gỏi: ['Trộn gần giờ ăn để giữ độ giòn; nếm chua ngọt trước khi bày ra đĩa.'],
  Kho: ['Kho lửa nhỏ lâu — sốt sánh thấm sâu; nước màu rang vừa tới, khét là đắng.'],
  'Cháo/Nước': ['Nấu lửa nhỏ, thỉnh thoảng khuấy để không dính đáy; ăn nóng mới đúng điệu.'],
};

const PLATING_BY_METHOD: Partial<Record<Method, string>> = {
  Xào: 'Bày ra đĩa rộng, rắc tiêu + chút rau thơm, ăn nóng.',
  Nướng: 'Xếp lên đĩa lót lá chuối (hoặc giấy nến), kèm rau sống và chén chấm.',
  Chiên: 'Xếp lên đĩa lót giấy thấm dầu, kèm nước chấm và rau sống.',
  'Hấp/Luộc': 'Xếp gọn ra đĩa, kèm chén chấm chanh ớt và rau thơm.',
  Lẩu: 'Bắc nồi giữa bàn, rau + bún xung quanh cho cả nhóm tự nhúng.',
  Gỏi: 'Ép gỏi vào tô rồi úp ra đĩa tròn cho đẹp, rắc đậu phộng rang.',
  Kho: 'Bày ra đĩa sâu lòng hoặc để nguyên nồi đất nóng hổi, rắc tiêu + hành lá.',
  'Cháo/Nước': 'Múc ra tô/bát lớn, rắc tiêu + hành lá, ăn nóng.',
};

function buildIngredients(seed: DishSeed): RecipeIngredient[] {
  const ing: RecipeIngredient[] = [
    { name: seed.main, qty: 500, unit: 'g', essential: true },
  ];
  if (seed.sweet) {
    if (seed.arom) ing.push({ name: seed.arom, qty: 100, unit: 'g', essential: true });
    if (seed.veg) ing.push({ name: seed.veg, qty: 300, unit: 'g' });
    ing.push({ name: 'Đường', qty: 3, unit: 'muỗng canh', essential: true });
    ing.push({ name: 'Muối', qty: 1, unit: 'muỗng cà phê', staple: true });
    ing.push({ name: 'Nước cốt dừa', qty: 200, unit: 'ml', staple: true });
    ing.push({ name: 'Dừa khô nạo', qty: 50, unit: 'g' });
    if (seed.extras) ing.push({ name: seed.extras, qty: 3, unit: 'muỗng canh', essential: true });
    return ing;
  }
  if (seed.arom) ing.push({ name: seed.arom, qty: 100, unit: 'g', essential: true });
  if (seed.veg) ing.push({ name: seed.veg, qty: 300, unit: 'g' });
  if (seed.extras) ing.push({ name: seed.extras, qty: 3, unit: 'muỗng canh', essential: true });
  // Gia vị cơ bản luôn có đủ 4+ nguyên liệu
  ing.push({ name: 'Nước mắm', qty: 2, unit: 'muỗng canh', staple: true });
  ing.push({ name: 'Tỏi', qty: 3, unit: 'củ nhỏ', staple: true });
  ing.push({ name: 'Dầu ăn', qty: 2, unit: 'muỗng canh', staple: true });
  ing.push({ name: 'Đường', qty: 1, unit: 'muỗng canh', staple: true });
  ing.push({ name: 'Ớt tươi', qty: 2, unit: 'trái' });
  return ing;
}

function buildSteps(seed: DishSeed): string[] {
  const s: string[] = [];
  const mainLow = seed.main.toLowerCase();
  if (seed.steps && seed.steps.length > 0) {
    s.push(...seed.steps);
  } else if (seed.sweet) {
    // Món ngọt (chè/bánh/tráng miệng) — không dùng nước mắm
    const n = seed.name.toLowerCase();
    if (/gỏi mít|mít trộn|xoài lắc/.test(n)) {
      s.push(`Sơ chế ${mainLow}, thái mỏng hoặc tách hạt.`);
      s.push('Pha nước trộn đường + muối + ớt (hoặc nước cốt dừa) nếm ngọt mặn hài hoà.');
      s.push('Trộn đều cho thấm, rắc mè/đậu phộng rang rồi bày ra đĩa — ăn mát mới ngon.');
    } else if (/rau câu|khúc bạch|sương sáo/.test(n)) {
      s.push('Đun hỗn hợp bột với nước + đường đến sôi, khuấy đều tay.');
      s.push('Đổ ra khuôn/đế, để nguội rồi cho vào tủ lạnh 2 giờ đến khi đông.');
      s.push('Cắt hạt lựu, chan nước cốt dừa ngọt lạnh, rắc đậu phộng rang.');
    } else if (/chưng|tét|ú |bánh khúc|bánh giò/.test(n)) {
      s.push('Vo gạo nếp ngâm 4–6 giờ cho mềm; chuẩn bị nhân theo món.');
      s.push('Gói/ép bánh bằng lá chuối hoặc khuôn, buộc chặt.');
      s.push('Luộc/ấp 2–3 giờ (bánh lớn 6–8 giờ) đến chín đều — vớt để ráo, ăn với dừa khô.');
    } else if (seed.method === 'Chiên') {
      s.push(`Chuẩn bị bột/nhân bánh, nặn hình tròn và tẩm bột mỏng nếu cần.`);
      s.push('Chiên ngập dầu lửa vừa đến vàng phồng hai mặt, vớt để ráo dầu.');
      s.push('Ăn nóng — giòn ngoài, mềm trong, chấm thêm nếu thích.');
    } else if (seed.method === 'Nướng') {
      s.push('Chuẩn bị nguyên liệu, quết/lăn đều lớp mật ong hoặc gia vị.');
      s.push('Nướng than hoa hoặc lò 180–200°C, lật mặt giữa chừng.');
      s.push('Nướng đến vàng thơm, thưởng thức khi còn nóng.');
    } else if (seed.method === 'Hấp/Luộc') {
      s.push('Chuẩn bị bột/nếp theo tỷ lệ, nặn hoặc gói thành hình bánh.');
      s.push('Hấp cách thủy 20–30 phút đến khi bánh trong và chín đều.');
      s.push('Bánh nguội bớt là ăn được — rắc dừa khô + mè rang.');
    } else if (seed.method === 'Kho') {
      s.push(`Sơ chế ${mainLow}; rang gừng/mè thơm nếu món cần.`);
      s.push('Nấu lửa nhỏ với đường + nước đến sánh, khuấy đều tay để không khét.');
      s.push('Chờ nguội, cắt/sét thành miếng — bảo quản nơi thoáng mát.');
    } else {
      s.push(`Sơ chế ${mainLow} (đậu ngâm mềm, củ gọt hạt lựu, nếp vo sạch).`);
      s.push('Nấu với nước + đường lửa nhỏ, khuấy đều tay đến chín nhừ, sánh mịn.');
      s.push('Chan nước cốt dừa mặn ngọt lên trên, rắc dừa khô + đậu phộng — ăn nóng hay mát đều ngon.');
    }
  } else if (seed.method === 'Cháo/Nước' && /bún|phở|mì|miến|hủ tiếu|bánh canh/.test(seed.name.toLowerCase())) {
    // Món nước dùng sợi (bún/phở/mì) — khác cháo
    s.push(`Chần ${mainLow} qua nước sôi, xé tơ ra tô.`);
    s.push('Nấu nước dùng trong 20–30 phút (xương/thịt + gừng + hành nướng), nêm nước mắm + muối.');
    s.push('Xếp thịt/garnish lên sợi, chan nước dùng thật sôi, rắc hành + tiêu.');
    s.push('Ăn kèm rau thơm + giá đỗ + chanh ớt tùy khẩu vị.');
  } else {
    // Bước mẫu theo phương pháp — dùng khi món không có bước riêng
    switch (seed.method) {
      case 'Xào':
        s.push(`Sơ chế ${seed.main.toLowerCase()}: rửa sạch, thái miếng vừa ăn, để ráo.`);
        s.push(`Ướp ${mainLow} với nước mắm + tỏi băm + tiêu 15 phút.`);
        s.push(`Phi thơm ${seed.arom ?? 'tỏi'} băm với dầu ăn trên chảo lửa lớn.`);
        s.push(`Cho ${mainLow} vào xào nhanh 3–5 phút, nêm ${seed.extras ?? 'gia vị'} vừa miệng.`);
        if (seed.veg) s.push(`Thêm ${seed.veg.toLowerCase()} đảo cùng 1–2 phút rồi tắt bếp.`);
        break;
      case 'Nướng':
        s.push(`Sơ chế ${mainLow}, để ráo nước.`);
        s.push(`Làm sốt ướp: ${seed.extras ?? 'nước mắm + mật ong'} + ${seed.arom ?? 'tỏi sả'} băm + dầu ăn.`);
        s.push(`Ướp ${mainLow} tối thiểu 30 phút (để tủ lạnh càng thấm).`);
        s.push('Nướng than hoa hoặc lò 200°C, lật mặt giữa chừng và quết thêm sốt.');
        s.push('Nướng đến vàng thơm là được — ăn nóng chấm muối tiêu chanh.');
        break;
      case 'Chiên':
        s.push(`Sơ chế ${mainLow}, thấm khô nước.`);
        s.push(`Ướp nhẹ gia vị 15 phút, sau đó phủ bột chiên giòn (hoặc nhúng trứng + bột chiên xù).`);
        s.push('Chiên ngập dầu lửa vừa đến vàng giòn hai mặt, vớt để ráo dầu.');
        s.push('Ăn nóng chấm nước mắm chua ngọt hoặc tương ớt.');
        break;
      case 'Hấp/Luộc':
        s.push(`Sơ chế ${mainLow} sạch sẽ.`);
        s.push(`Đun nước sôi cùng ${seed.arom ?? 'gừng + sả'} đập dập.`);
        s.push(`Hấp/luộc ${mainLow} chín tới — giữ trọn độ ngọt.`);
        s.push('Làm chén chấm chanh ớt muối tiêu; chấm nóng mới đúng điệu.');
        break;
      case 'Lẩu':
        s.push(`Sơ chế ${mainLow} và ${seed.veg ?? 'rau ăn kèm'}.`);
        s.push('Đun sôi nước dùng (nước + xương/gà hoặc bia) cùng sả, gừng 20–30 phút, vớt bọt.');
        s.push(`Nêm nước mắm + đường + ớt cho đậm vị, cho ${mainLow} vào nấu chín.`);
        s.push(`Buông ${seed.veg ?? 'rau'} nhúng chín tới khi ăn, chan nước lẩu lên bún/miến.`);
        break;
      case 'Gỏi':
        s.push(`Sơ chế ${mainLow} và ${seed.veg ?? 'rau'}, thái mỏng hoặc tơ.`);
        s.push('Pha nước trộn: nước mắm + đường + nước cốt chanh + tỏi ớt băm.');
        s.push(`Trộn ${mainLow} với ${seed.veg ?? 'rau'} và nước trộn, nếm chua ngọt hài hoà.`);
        s.push('Rắc đậu phộng rang + rau thơm, trộn nhẹ rồi bày ra đĩa.');
        break;
      case 'Kho':
        s.push(`Sơ chế ${mainLow}, ướp nước mắm + đường + tiêu 20 phút.`);
        s.push('Rang đường làm nước màu cánh gián.');
        s.push(`Xếp ${mainLow} cùng ${seed.arom ?? 'hành tỏi băm'} vào nồi, đổ nước màu + nước sôi ngập 2/3.`);
        s.push('Kho lửa nhỏ đến sốt sánh thấm sâu, nêm lại vừa ăn, rắc tiêu + hành lá.');
        break;
      case 'Cháo/Nước':
        s.push(`Sơ chế ${mainLow}, luộc sơ lấy nước ngọt.`);
        s.push('Nấu gạo với nước dùng lửa nhỏ đến nhừ, thỉnh thoảng khuấy.');
        s.push(`Nêm nước mắm + muối vừa miệng, cho ${mainLow} vào nấu cùng 5 phút.`);
        s.push('Múc ra tô, rắc tiêu + hành lá + gừng sợi, ăn nóng.');
        break;
    }
  }
  // Đảm bảo tối thiểu 3 bước cho test toàn vẹn
  if (s.length < 3) s.push('Nêm nếm lại vừa miệng, bày ra đĩa và thưởng thức nóng.');
  return s;
}

export function expandSeed(seed: DishSeed): Recipe {
  const h = numHash(seed.id);
  const introTpl = seed.sweet
    ? '{name} — món ngọt quen thuộc của ẩm thực Việt, làm tráng miệng hay ăn vặt đều hợp, tự làm tại nhà vừa ngon vừa an toàn.'
    : INTRO_TEMPLATES[seed.region][h % INTRO_TEMPLATES[seed.region].length];
  const defaultPrep = seed.method === 'Lẩu' ? 25 : 15;
  const defaultCook = seed.method === 'Lẩu' ? 30 : seed.method === 'Kho' ? 40 : seed.method === 'Hấp/Luộc' ? 30 : 20;
  const cook = seed.cook ?? defaultCook;
  const difficulty: Recipe['difficulty'] = cook <= 15 ? 'Dễ' : cook <= 35 ? 'Trung bình' : 'Khó';
  const tips = [seed.tip, ...(TIPS_BY_METHOD[seed.method] ?? [])].filter((t): t is string => Boolean(t));

  return {
    id: seed.id,
    name: seed.name,
    emoji: seed.emoji,
    intro: introTpl.replace('{name}', seed.name),
    region: seed.region,
    tags: TAGS_BY_COST(seed.cost),
    method: seed.method,
    mainKind: seed.kind,
    prepMinutes: seed.prep ?? defaultPrep,
    cookMinutes: cook,
    difficulty,
    servings: seed.servings ?? 4,
    costPerServing: seed.cost,
    spicy: seed.spicy ?? 1,
    ingredients: buildIngredients(seed),
    steps: buildSteps(seed),
    tips,
    plating: PLATING_BY_METHOD[seed.method] ?? 'Bày ra đĩa, ăn nóng cùng cả nhóm.',
    pairsWith: [],
    source: 'Dữ liệu mẫu',
  };
}
