/**
 * DỮ LIỆU MẪU — công thức nấu ăn món nhậu Việt Nam.
 *
 * ⚠️ Lưu ý trung thực: đây là dữ liệu mẫu do đội ngũ phát triển soạn để app chạy thử.
 * Chi phí nguyên liệu là ước tính tham khảo (mùa 12/2025), sẽ khác theo khu vực & thời điểm.
 * Món do AI tạo (khi cấu hình API) sẽ được đánh dấu nguồn riêng.
 * Ảnh minh họa dùng biểu tượng cảm xúc — không dùng ảnh món ăn thật để tránh gây hiểu lầm.
 */

import { RECIPES_MORE } from './recipes-more';
import { RECIPES_REGIONS } from './recipes-regions';
import { RECIPES_SEED_A } from './recipes-seed-a';
import { RECIPES_SEED_B } from './recipes-seed-b';
import { RECIPES_SEED_C } from './recipes-seed-c';
import { RECIPES_SEED_D } from './recipes-seed-d';
import { RECIPES_SEED_E } from './recipes-seed-e';
import { RECIPES_SEED_F } from './recipes-seed-f';
import { RECIPE_IMAGES } from './recipe-images';
import { isExcludedRecipe } from './excluded-dishes';

export interface RecipeIngredient {
  name: string;
  /** Định lượng cho khẩu phần cơ sở */
  qty: number;
  unit: string;
  /** Thiếu nguyên liệu thiết yếu thì không tính là "nấu ngay được" */
  essential?: boolean;
  /** Gia vị quen thuộc thường có sẵn trong bếp */
  staple?: boolean;
  /** Có hay không vẫn nấu được */
  optional?: boolean;
}

export type Method = 'Xào' | 'Nướng' | 'Chiên' | 'Hấp/Luộc' | 'Lẩu' | 'Gỏi' | 'Kho' | 'Cháo/Nước';
export type MainKind = 'meat' | 'seafood' | 'veg';
/** Vùng miền đặc trưng của món — dùng để lọc gợi ý theo miền */
export type Region = 'Bắc' | 'Trung' | 'Nam' | 'Tây' | 'Đông' | 'Toàn quốc';
export const REGION_LABELS: { id: Region; label: string; emoji: string }[] = [
  { id: 'Bắc', label: 'Miền Bắc', emoji: '🏔️' },
  { id: 'Trung', label: 'Miền Trung', emoji: '🏯' },
  { id: 'Nam', label: 'Miền Nam', emoji: '🌴' },
  { id: 'Tây', label: 'Miền Tây', emoji: '🛶' },
  { id: 'Đông', label: 'Miền Đông', emoji: '🌊' },
  { id: 'Toàn quốc', label: 'Toàn quốc', emoji: '🇻🇳' },
];

export interface Recipe {
  id: string;
  name: string;
  emoji: string;
  intro: string;
  region: Region;
  /** Ảnh thật của món (Wikimedia Commons / nguồn miễn phí) — thiếu thì dùng emoji */
  image?: string;
  tags: string[];
  method: Method;
  mainKind: MainKind;
  prepMinutes: number;
  cookMinutes: number;
  difficulty: 'Dễ' | 'Trung bình' | 'Khó';
  servings: number;
  costPerServing: number;
  /** 0 = không cay, 1 = cay vừa, 2 = cay đậm */
  spicy: 0 | 1 | 2;
  ingredients: RecipeIngredient[];
  steps: string[];
  tips: string[];
  plating: string;
  pairsWith: string[];
  source: 'Dữ liệu mẫu';
}

const RECIPES_BASE: Recipe[] = [
  {
    id: 'bo-xao-sa-ot',
    name: 'Bò xào sả ớt',
    emoji: '🥩',
    region: 'Toàn quốc',
    intro:
      'Món nhậu kinh điển khó cưỡng: thịt bò mềm ngọt, sả ớt thơm nồng, xào lửa lớn trong vài phút. Ăn nóng cùng bia lạnh thì hết ý kiến.',
    tags: ['Bình dân', 'Đãi bạn bè', 'Nấu nhanh'],
    method: 'Xào',
    mainKind: 'meat',
    prepMinutes: 15,
    cookMinutes: 8,
    difficulty: 'Dễ',
    servings: 2,
    costPerServing: 65000,
    spicy: 2,
    ingredients: [
      { name: 'Thịt bò (bắp/nạc)', qty: 400, unit: 'g', essential: true },
      { name: 'Sả', qty: 4, unit: 'cây', essential: true },
      { name: 'Ớt tươi', qty: 3, unit: 'trái' },
      { name: 'Tỏi', qty: 3, unit: 'củ nhỏ', staple: true },
      { name: 'Hành tây', qty: 0.5, unit: 'củ' },
      { name: 'Dầu hào', qty: 1, unit: 'muỗng canh' },
      { name: 'Nước mắm', qty: 1, unit: 'muỗng canh', staple: true },
      { name: 'Dầu ăn', qty: 2, unit: 'muỗng canh', staple: true },
      { name: 'Bột ngọt', qty: 0.5, unit: 'muỗng cà phê', staple: true },
      { name: 'Tiêu xay', qty: 0.5, unit: 'muỗng cà phê', staple: true },
    ],
    steps: [
      'Thịt bò thái miếng mỏng ngang thớ, ướp 1 muỗng canh nước mắm + 1 muỗng canh dầu hào + tiêu + 1/2 củ tỏi băm, để 15 phút.',
      'Sả băm nhỏ 2 cây, còn lại thái khúc chéo. Ớt thái chéo. Hành tây bổ múi cau.',
      'Chảo để lửa lớn, chảo thật nóng mới cho 2 muỗng dầu ăn.',
      'Cho sả băm + tỏi băm + ớt vào phi thơm 30 giây.',
      'Cho toàn bộ thịt bò vào, đảo nhanh tay 3–5 phút đến khi thịt chín tái se mặt, không đảo quá lâu thịt sẽ ra nước.',
      'Cho hành tây + sả thái khúc vào đảo thêm 1 phút rồi tắt bếp, nêm lại vừa miệng.',
    ],
    tips: [
      'Chọn bò bắp hoặc nạc mông, thái mỏng ngang thớ thịt sẽ mềm.',
      'Xào lửa lớn và nhanh — thịt bò xào lâu sẽ dai.',
      'Không ướp muối sớm làm thịt bò ra nước.',
    ],
    plating: 'Úp ra đĩa rộng, rắc thêm sả phi và đậu phộng rang nếu thích. Ăn nóng.',
    pairsWith: ['rau-muong-xao-toi', 'muoi-tieu-chanh'],
    source: 'Dữ liệu mẫu',
  },
  {
    id: 'rau-muong-xao-toi',
    name: 'Rau muống xào tỏi',
    emoji: '🥬',
    region: 'Toàn quốc',
    intro: 'Món rau "quốc dân" của mọi bàn nhậu: giòn xanh, thơm mùi tỏi, làm nhanh chưa đầy 10 phút.',
    tags: ['Bình dân', 'Tiết kiệm', 'Nấu nhanh', 'Rau củ'],
    method: 'Xào',
    mainKind: 'veg',
    prepMinutes: 8,
    cookMinutes: 4,
    difficulty: 'Dễ',
    servings: 2,
    costPerServing: 10000,
    spicy: 0,
    ingredients: [
      { name: 'Rau muống', qty: 500, unit: 'g', essential: true },
      { name: 'Tỏi', qty: 5, unit: 'củ nhỏ', essential: true, staple: true },
      { name: 'Dầu ăn', qty: 2, unit: 'muỗng canh', staple: true },
      { name: 'Nước mắm', qty: 1, unit: 'muỗng canh', staple: true },
      { name: 'Bột ngọt', qty: 0.5, unit: 'muỗng cà phê', staple: true },
      { name: 'Ớt tươi (tuỳ thích)', qty: 1, unit: 'trái' },
    ],
    steps: [
      'Rau muống nhặt bỏ cọng già, rửa sạch, để ráo nước (rau ướt xào sẽ bị nhũn).',
      'Tỏi băm nhỏ, chia làm 2 phần.',
      'Chảo nóng 2 muỗng dầu, cho 1/2 tỏi vào phi vàng thơm trên lửa vừa.',
      'Cho rau muống vào đảo nhanh tay 2–3 phút trên lửa lớn, nêm nước mắm + bột ngọt.',
      'Tắt bếp, rắt phần tỏi còn lại vào đảo đều để giữ mùi tỏi tươi.',
    ],
    tips: [
      'Muốn rau xanh giòn: chuẩn bị sẵn thau nước lạnh, chần rau 20 giây rồi nhúng ngay vào nước lạnh trước khi xào.',
      'Tỏi chia 2 lần cho giúp món thơm dậy hơn.',
    ],
    plating: 'Cho rau ra đĩa ngay khi còn nóng, không úp đĩa làm rau bị vàng.',
    pairsWith: ['bo-xao-sa-ot', 'canh-ga-chien-nuoc-mam'],
    source: 'Dữ liệu mẫu',
  },
  {
    id: 'bo-xao-rau-muong',
    name: 'Bò xào rau muống',
    emoji: '🍖',
    region: 'Toàn quốc',
    intro: 'Giữ vị bò xào sả ớt nhưng thanh hơn với rau muống giòn ngọt — có thể gộp từ nguyên liệu của 2 món trên.',
    tags: ['Bình dân', 'Nấu nhanh'],
    method: 'Xào',
    mainKind: 'meat',
    prepMinutes: 15,
    cookMinutes: 8,
    difficulty: 'Dễ',
    servings: 2,
    costPerServing: 60000,
    spicy: 1,
    ingredients: [
      { name: 'Thịt bò (bắp/nạc)', qty: 300, unit: 'g', essential: true },
      { name: 'Rau muống', qty: 300, unit: 'g', essential: true },
      { name: 'Tỏi', qty: 3, unit: 'củ nhỏ', staple: true },
      { name: 'Ớt tươi', qty: 2, unit: 'trái' },
      { name: 'Dầu hào', qty: 1, unit: 'muỗng canh' },
      { name: 'Nước mắm', qty: 1, unit: 'muỗng canh', staple: true },
      { name: 'Dầu ăn', qty: 2, unit: 'muỗng canh', staple: true },
      { name: 'Bột ngọt', qty: 0.5, unit: 'muỗng cà phê', staple: true },
    ],
    steps: [
      'Bò thái mỏng ướp dầu hào + nước mắm + tỏi băm 15 phút.',
      'Rau muống rửa sạch để ráo, tép tỏi băm nhỏ.',
      'Phi thơm tỏi, cho bò vào xào lửa lớn 3 phút rồi trút bò ra đĩa riêng.',
      'Dùng chảo đó xào rau muống 2 phút với lửa lớn.',
      'Trả bò vào đảo cùng rau 1 phút, nêm nếm lại rồi tắt bếp.',
    ],
    tips: ['Xào bò trước rồi mới xào rau, trộn sau cùng để bò không bị dai và rau không bị chín nát.'],
    plating: 'Rắc thêm tiêu và chút hành phi lên trên.',
    pairsWith: ['muoi-tieu-chanh'],
    source: 'Dữ liệu mẫu',
  },
  {
    id: 'ga-nuong-muoi-ot',
    name: 'Gà nướng muối ớt',
    emoji: '🍗',
    region: 'Toàn quốc',
    intro: 'Da gà giòn rụm, thịt mọng nước, muối ớt mặn cay đậm đà — món "kéo" cả xóm khi mở nắp nồi chiên không dầu.',
    tags: ['Đãi bạn bè'],
    method: 'Nướng',
    mainKind: 'meat',
    prepMinutes: 30,
    cookMinutes: 35,
    difficulty: 'Trung bình',
    servings: 4,
    costPerServing: 55000,
    spicy: 1,
    ingredients: [
      { name: 'Đùi gà hoặc cánh gà', qty: 1, unit: 'kg', essential: true },
      { name: 'Ớt tươi hoặc ớt bột', qty: 3, unit: 'trái' },
      { name: 'Muối tinh', qty: 1.5, unit: 'muỗng cà phê', essential: true, staple: true },
      { name: 'Tỏi', qty: 2, unit: 'củ nhỏ', staple: true },
      { name: 'Sả', qty: 2, unit: 'cây' },
      { name: 'Nước cốt chanh', qty: 1, unit: 'muỗng canh' },
      { name: 'Dầu ăn', qty: 1, unit: 'muỗng canh', staple: true },
      { name: 'Bột ngọt', qty: 0.5, unit: 'muỗng cà phê', staple: true },
    ],
    steps: [
      'Sơ chế gà, chặt miếng vừa ăn, để ráo. Ướp gà với muối + bột ngọt + tỏi băm + sả băm + ớt + nước cốt chanh + dầu ăn, để 30 phút (ướp qua tủ lạnh 2 tiếng càng ngon).',
      'Làm sốt muối ớt chấm: muối rang + ớt băm + chanh + chút bột ngọt.',
      'Nướng: lò 200°C hoặc nồi chiên không dầu 180°C, nướng 15 phút rồi lật mặt.',
      'Quết lớp dầu ướp còn lại lên mặt da, nướng tiếp 15–20 phút đến khi da vàng giòn.',
      'Để nghỉ 5 phút rồi xếp ra đĩa, chấm muối ớt chanh.',
    ],
    tips: [
      'Da khô trước khi nướng sẽ giòn hơn — dùng khăn giấy thấm thật khô.',
      'Không ướp chanh quá lâu (quá 2 tiếng) thịt sẽ bào mòn mất vị ngọt.',
    ],
    plating: 'Xếp gà lên lá chuối, rắc hành phi, chấm muối ớt chanh nóng hổi.',
    pairsWith: ['goi-ga-xe-phay', 'rau-muong-xao-toi'],
    source: 'Dữ liệu mẫu',
  },
  {
    id: 'canh-ga-chien-nuoc-mam',
    name: 'Cánh gà chiên nước mắm',
    emoji: '🍯',
    region: 'Nam',
    intro: 'Cánh gà vàng ruộm, sốt nước mắm đường keo đẹp, mặn ngọt vừa ăn — hao bia phải biết.',
    tags: ['Bình dân', 'Đãi bạn bè', 'Nấu nhanh'],
    method: 'Chiên',
    mainKind: 'meat',
    prepMinutes: 20,
    cookMinutes: 15,
    difficulty: 'Dễ',
    servings: 2,
    costPerServing: 50000,
    spicy: 0,
    ingredients: [
      { name: 'Cánh gà', qty: 600, unit: 'g', essential: true },
      { name: 'Nước mắm', qty: 2, unit: 'muỗng canh', essential: true, staple: true },
      { name: 'Đường', qty: 1.5, unit: 'muỗng canh', staple: true },
      { name: 'Tỏi', qty: 2, unit: 'củ nhỏ', staple: true },
      { name: 'Ớt tươi (tuỳ thích)', qty: 1, unit: 'trái' },
      { name: 'Dầu ăn để chiên', qty: 300, unit: 'ml', staple: true },
      { name: 'Tiêu xay', qty: 0.5, unit: 'muỗng cà phê', staple: true },
    ],
    steps: [
      'Cánh gà chặt đôi, ướp tiêu + 1 muỗng tỏi băm + 0.5 muỗng đường, để 20 phút.',
      'Phi thơm tỏi với 1 muỗng dầu, trút ra bát để riêng (tỏi phi).',
      'Chiên gà ngập dầu lửa vừa, đến khi vàng đều hai mặt (10–12 phút), vớt để ráo dầu.',
      'Làm sốt: 2 muỗng nước mắm + 1 muỗng đường + 2 muỗng nước lọc, khuấy tan.',
      'Tráng chảo, đổ sốt vào sên trên lửa nhỏ đến khi sánh nhẹ, cho gà vào lăn đều sốt.',
      'Rắc tỏi phi + ớt thái lên trên, tắt bếp.',
    ],
    tips: [
      'Sốt phải sên đến "keo bóng" mới bám vào cánh gà đẹp.',
      'Chiên 2 lần (chiên chín, để nguội, chiên lại 2 phút) da sẽ giòn lâu.',
    ],
    plating: 'Rắc vừng trắng nếu có, ăn nóng kèm tương ớt.',
    pairsWith: ['rau-muong-xao-toi', 'goi-ga-xe-phay'],
    source: 'Dữ liệu mẫu',
  },
  {
    id: 'lau-ga-la-e',
    name: 'Lẩu gà lá é',
    emoji: '🍲',
    region: 'Trung',
    intro: 'Nước lẩu ngọt thanh vị gà, lá é thơm đặc trưng kiểu Tây Bắc — 6–8 người quây quần vừa ăn vừa lau (lẩu).',
    tags: ['Đãi bạn bè'],
    method: 'Lẩu',
    mainKind: 'meat',
    prepMinutes: 40,
    cookMinutes: 30,
    difficulty: 'Trung bình',
    servings: 6,
    costPerServing: 60000,
    spicy: 1,
    ingredients: [
      { name: 'Gà ta (nửa con)', qty: 1, unit: 'kg', essential: true },
      { name: 'Lá é', qty: 200, unit: 'g', essential: true },
      { name: 'Măng chua', qty: 300, unit: 'g' },
      { name: 'Sả', qty: 5, unit: 'cây' },
      { name: 'Gừng', qty: 1, unit: 'củ' },
      { name: 'Hành tím', qty: 4, unit: 'củ', staple: true },
      { name: 'Nước mắm', qty: 2, unit: 'muỗng canh', staple: true },
      { name: 'Muối', qty: 1, unit: 'muỗng cà phê', staple: true },
      { name: 'Ớt tươi', qty: 3, unit: 'trái' },
      { name: 'Rau ăn kèm (cải, rau muống)', qty: 500, unit: 'g' },
      { name: 'Bún tươi', qty: 1, unit: 'kg' },
    ],
    steps: [
      'Gà chặt miếng, xào sơ với hành tím băm + sả đập dập cho săn và thơm.',
      'Đun sôi 2,5 lít nước, thả gừng đập dập + măng chua, hầm 25 phút vớt bọt.',
      'Nêm nước mắm + muối + ớt đập dập, nếm nước lẩu ngọt thanh mặn vừa.',
      'Trước khi ăn 5 phút thả lá é vào, nấu sôi lại thì tắt bếp (lá é nấu lâu sẽ đắng).',
      'Ăn kèm bún và rau sống nhúng nhanh.',
    ],
    tips: [
      'Lá é là "linh hồn" món — thiếu thì không còn vị lẩu gà lá é, có thể thay bằng lá ngái hoặc rau mùi nhưng vị sẽ khác.',
      'Măng chua phải luộc kỹ lại để hết vị chát.',
    ],
    plating: 'Bày lẩu giữa bàn, rau và bún xung quanh, chan nước lẩu nóng.',
    pairsWith: ['goi-ga-xe-phay', 'muoi-tieu-chanh'],
    source: 'Dữ liệu mẫu',
  },
  {
    id: 'goi-ga-xe-phay',
    name: 'Gỏi gà xé phay',
    emoji: '🥗',
    region: 'Toàn quốc',
    intro: 'Khai vị chua ngọt mát lành: gà xé dai dai, bắp cải giòn, đậu phộng béo bùi — món mở màn cho buổi nhậu.',
    tags: ['Đãi bạn bè', 'Tiết kiệm'],
    method: 'Gỏi',
    mainKind: 'meat',
    prepMinutes: 30,
    cookMinutes: 20,
    difficulty: 'Dễ',
    servings: 4,
    costPerServing: 35000,
    spicy: 0,
    ingredients: [
      { name: 'Ức gà hoặc đùi gà', qty: 600, unit: 'g', essential: true },
      { name: 'Bắp cải', qty: 400, unit: 'g', essential: true },
      { name: 'Cà rốt', qty: 1, unit: 'củ' },
      { name: 'Hành tây', qty: 0.5, unit: 'củ' },
      { name: 'Rau răm', qty: 50, unit: 'g' },
      { name: 'Đậu phộng rang', qty: 50, unit: 'g' },
      { name: 'Nước cốt chanh', qty: 3, unit: 'muỗng canh' },
      { name: 'Đường', qty: 2, unit: 'muỗng canh', staple: true },
      { name: 'Nước mắm', qty: 2, unit: 'muỗng canh', staple: true },
      { name: 'Tỏi', qty: 2, unit: 'củ nhỏ', staple: true },
      { name: 'Ớt tươi', qty: 1, unit: 'trái' },
    ],
    steps: [
      'Luộc gà với chút muối + gừng đập dập, 15–20 phút, vớt ra ngâm nước lạnh cho giòn rồi xé sợi.',
      'Bắp cải + cà rốt thái sợi nhỏ, trộn 1 muỗng đường + 1 muỗng dấm/giấm, để 10 phút cho thấm rồi vắt nhẹ bớt nước.',
      'Pha nước trộn gỏi: 2 muỗng nước mắm + 1,5 muỗng đường + nước cốt chanh + tỏi ớt băm, khuấy tan.',
      'Trộn gà xé + bắp cải + cà rốt + hành tây mỏng + rau răm cắt khúc với nước trộn.',
      'Rắc đậu phộng đập dập lên trên, trộn nhẹ rồi bày ra đĩa.',
    ],
    tips: [
      'Gà ngâm nước lạnh sau luộc giúp da giòn, thịt không bở.',
      'Trộn gỏi gần giờ ăn, trộn sớm bắp cải sẽ ra nước mất giòn.',
    ],
    plating: 'Ép gỏi vào bát con rồi úp ra đĩa cho đẹp, trang trí rau răm + ớt thái.',
    pairsWith: ['ga-nuong-muoi-ot', 'lau-ga-la-e'],
    source: 'Dữ liệu mẫu',
  },
  {
    id: 'ngheu-xao-bo-toi',
    name: 'Nghêu xào bơ tỏi',
    emoji: '🦪',
    region: 'Nam',
    intro: 'Nghêu mọng nước, bơ thơm lừng, tép tỏi vàng — chan nước sốt với bánh mì hoặc ăn không cũng nghiện.',
    tags: ['Bình dân', 'Nấu nhanh'],
    method: 'Xào',
    mainKind: 'seafood',
    prepMinutes: 15,
    cookMinutes: 7,
    difficulty: 'Dễ',
    servings: 2,
    costPerServing: 45000,
    spicy: 1,
    ingredients: [
      { name: 'Nghêu (ngao) tươi', qty: 1, unit: 'kg', essential: true },
      { name: 'Bơ nhạt', qty: 30, unit: 'g', essential: true },
      { name: 'Tỏi', qty: 6, unit: 'củ nhỏ', essential: true, staple: true },
      { name: 'Ớt tươi', qty: 2, unit: 'trái' },
      { name: 'Rau mùi (ngò gai)', qty: 20, unit: 'g' },
      { name: 'Nước mắm', qty: 1, unit: 'muỗng canh', staple: true },
      { name: 'Đường', qty: 0.5, unit: 'muỗng cà phê', staple: true },
      { name: 'Bột ngọt', qty: 0.5, unit: 'muỗng cà phê', staple: true },
    ],
    steps: [
      'Nghêu ngâm nước vo gạo 1–2 tiếng cho nhả cát, chà sạch vỏ.',
      'Tỏi băm nhỏ. Rau mùi cắt nhỏ.',
      'Chảo nóng cho bơ vào tan, thả tỏi vào phi vàng thơm trên lửa nhỏ (cháy tỏi là mất ngon).',
      'Cho nghêu + ớt vào, đảo đều, đậy nắp 3–4 phút đến khi nghêu há miệng.',
      'Nêm nước mắm + đường + bột ngọt, đảo nhẹ, rắc rau mùi rồi tắt bếp.',
    ],
    tips: [
      'Không xào quá 5 phút sau khi nghêu mở miệng — nghêu sẽ teo lại mất ngọt.',
      'Nghêu chưa há miệng sau 5 phút thường là con chết, bỏ đi.',
    ],
    plating: 'Đổ tất cả ra đĩa sâu lòng, giữ nước sốt nóng để chấm bánh mì.',
    pairsWith: ['rau-muong-xao-toi', 'muc-nuong-sa-te'],
    source: 'Dữ liệu mẫu',
  },
  {
    id: 'muc-nuong-sa-te',
    name: 'Mực nướng sa tế',
    emoji: '🐙',
    region: 'Nam',
    intro: 'Mực tươi nướng vàng, quết sa tế cay xé lưỡi — món "gọi thêm bia" kinh điển của quán nhậu ven đường.',
    tags: ['Đãi bạn bè'],
    method: 'Nướng',
    mainKind: 'seafood',
    prepMinutes: 20,
    cookMinutes: 12,
    difficulty: 'Dễ',
    servings: 3,
    costPerServing: 70000,
    spicy: 2,
    ingredients: [
      { name: 'Mực tươi (mực lá)', qty: 700, unit: 'g', essential: true },
      { name: 'Sa tế ớt (lọ)', qty: 3, unit: 'muỗng canh', essential: true },
      { name: 'Sả', qty: 3, unit: 'cây' },
      { name: 'Tỏi', qty: 3, unit: 'củ nhỏ', staple: true },
      { name: 'Mật ong', qty: 1, unit: 'muỗng canh' },
      { name: 'Nước mắm', qty: 1, unit: 'muỗng canh', staple: true },
      { name: 'Dầu ăn', qty: 1, unit: 'muỗng canh', staple: true },
    ],
    steps: [
      'Mực làm sạch, bỏ túi mực và mai, để nguyên con hoặc khứa hoa.',
      'Pha hỗn hợp quết: sa tế + sả băm + tỏi băm + mật ong + nước mắm + dầu ăn.',
      'Ướp mực với 2/3 hỗn hợp trong 20 phút.',
      'Nướng than hoa hoặc lò 220°C mỗi mặt 5–6 phút, quết phần sốt còn lại 1–2 lần trong lúc nướng.',
      'Mực chín vàng mặt, cuộn nhẹ lại là được, cắt miếng vừa ăn.',
    ],
    tips: [
      'Không nướng quá lâu — mực lâu lửa sẽ dai như cao su.',
      'Khứa hoa giúp mực chín đều và ngấm gia vị hơn.',
    ],
    plating: 'Xếp lên đĩa lót lá chuối, chấm muối tiêu chanh hoặc sa tế.',
    pairsWith: ['ngheu-xao-bo-toi', 'muoi-tieu-chanh'],
    source: 'Dữ liệu mẫu',
  },
  {
    id: 'dau-phu-chien-sa-ot',
    name: 'Đậu phụ chiên sả ớt',
    emoji: '🧈',
    region: 'Toàn quốc',
    intro: 'Món chay mặn mà cho bàn nhậu có bạn ăn chay: đậu vàng giòn ngoài, mềm trong, sả ớt thơm cay.',
    tags: ['Bình dân', 'Tiết kiệm', 'Rau củ'],
    method: 'Chiên',
    mainKind: 'veg',
    prepMinutes: 10,
    cookMinutes: 12,
    difficulty: 'Dễ',
    servings: 2,
    costPerServing: 15000,
    spicy: 1,
    ingredients: [
      { name: 'Đậu phụ', qty: 3, unit: 'bánh', essential: true },
      { name: 'Sả', qty: 3, unit: 'cây', essential: true },
      { name: 'Ớt tươi', qty: 2, unit: 'trái' },
      { name: 'Tỏi', qty: 2, unit: 'củ nhỏ', staple: true },
      { name: 'Nước tương', qty: 2, unit: 'muỗng canh' },
      { name: 'Đường', qty: 0.5, unit: 'muỗng cà phê', staple: true },
      { name: 'Dầu ăn để chiên', qty: 250, unit: 'ml', staple: true },
    ],
    steps: [
      'Đậu phụ cắt miếng vuông dày 1cm, thấm khô nước.',
      'Chiên đậu ngập dầu lửa vừa đến khi vàng đều các mặt, vớt ra để ráo.',
      'Phần sả băm + tỏi băm + ớt thái, phi thơm với 1 muỗng dầu.',
      'Cho nước tương + đường + 2 muỗng nước lọc vào, sôi nhẹ.',
      'Trộn đều hỗn hợp sả ớt với đậu chiên, đảo nhẹ tay cho không vỡ đậu.',
    ],
    tips: ['Thấm khô đậu trước khi chiên để không bị bắn dầu và giòn hơn.'],
    plating: 'Rắc sả phi khô lên trên, ăn nóng với cơm hoặc cuốn bánh tráng.',
    pairsWith: ['rau-muong-xao-toi', 'goi-ga-xe-phay'],
    source: 'Dữ liệu mẫu',
  },
  {
    id: 'bo-luoc-cham-muoi-tieu',
    name: 'Bắp bò luộc chấm muối tiêu',
    emoji: '🥩',
    region: 'Bắc',
    intro: 'Tinh tế trong đơn giản: bắp bò luộc chín tới, thái mỏng chấm muối tiêu chanh ớt — chuẩn vị nhậu nhẹ đầu buổi.',
    tags: ['Bình dân', 'Đãi bạn bè', 'Ít dầu mỡ'],
    method: 'Hấp/Luộc',
    mainKind: 'meat',
    prepMinutes: 10,
    cookMinutes: 60,
    difficulty: 'Dễ',
    servings: 4,
    costPerServing: 80000,
    spicy: 1,
    ingredients: [
      { name: 'Bắp bò nguyên khoanh', qty: 800, unit: 'g', essential: true },
      { name: 'Gừng', qty: 1, unit: 'củ' },
      { name: 'Sả', qty: 3, unit: 'cây' },
      { name: 'Muối tinh', qty: 1, unit: 'muỗng cà phê', essential: true, staple: true },
      { name: 'Tiêu sọ xay', qty: 1, unit: 'muỗng cà phê', essential: true },
      { name: 'Chanh', qty: 1, unit: 'trái' },
      { name: 'Ớt tươi', qty: 2, unit: 'trái' },
    ],
    steps: [
      'Rửa bắp bò, cuộn chặt lại và buộc dây để giữ hình tròn khi thái.',
      'Luộc bò với nước ngập + gừng đập + sả đập + 1 muỗng cà phê muối, hầm 50–60 phút (dùng que xiên thử, que xuyên nhẹ là chín tới).',
      'Vớt bò ngâm nước đá 10 phút rồi để nguội hẳn mới thái — thái mỏng 2mm ngang thớ.',
      'Giã muối + tiêu sọ + chút bột ngọt, vắt chanh + ớt thái vào thành muối tiêu ướt.',
    ],
    tips: [
      'Thái khi bò còn nóng sẽ vỡ miếng — phải để nguội hoàn toàn.',
      'Nước luộc bò lược bỏ bọt dùng làm nền lẩu hoặc canh rất ngọt.',
    ],
    plating: 'Xếp hoa bò lên đĩa trắng, chén muối tiêu chanh đặt giữa.',
    pairsWith: ['rau-muong-xao-toi', 'goi-ga-xe-phay'],
    source: 'Dữ liệu mẫu',
  },
];

/** Danh sách món đầy đủ: món nền tảng + bổ sung + vùng miền + 3 đợt mở rộng (+ ảnh thật nếu có) */
/** Chỉ giữ MÓN NHẬU: lọc bỏ món ăn cơm/bữa sáng/tráng miệng (xem excluded-dishes.ts) */
export const RECIPES: Recipe[] = [
  ...RECIPES_BASE,
  ...RECIPES_MORE,
  ...RECIPES_REGIONS,
  ...RECIPES_SEED_A,
  ...RECIPES_SEED_B,
  ...RECIPES_SEED_C,
  ...RECIPES_SEED_D,
  ...RECIPES_SEED_E,
  ...RECIPES_SEED_F,
]
  .filter((r) => !isExcludedRecipe(r.id))
  .map((r) => ({
    ...r,
    pairsWith: r.pairsWith.filter((p) => !isExcludedRecipe(p)),
    image: RECIPE_IMAGES[r.id],
  }));

/** Món kèm đơn giản: muối tiêu chanh — hiển thị kèm để gợi ý, không cần công thức dài */
export const SIDE_SUGGESTIONS: Record<string, { name: string; emoji: string; note: string }> = {
  'muoi-tieu-chanh': {
    name: 'Muối tiêu chanh ớt',
    emoji: '🧂',
    note: 'Muối + tiêu sọ giã + chanh + ớt — chấm bắp bò luộc, mực nướng đều hợp.',
  },
};

/** Danh mục nguyên liệu gợi ý nhập nhanh (gộp từ các công thức mẫu) */
export const INGREDIENT_CATALOG: string[] = Array.from(
  new Set(RECIPES.flatMap((r) => r.ingredients.map((i) => i.name))),
).sort((a, b) => a.localeCompare(b, 'vi'));

export function getRecipe(id: string): Recipe | undefined {
  return RECIPES.find((r) => r.id === id);
}
