/**
 * Gợi ý món theo ngày: mỗi ngày một bộ 5 món khác nhau, xác định bởi ngày
 * (deterministic — ai mở app trong cùng ngày cũng thấy cùng bộ gợi ý).
 * Bấm "xem thêm" sẽ ra bộ tiếp theo (không trùng món đã hiện trong cùng ngày).
 */

import { RECIPES, type Recipe } from '@/data/recipes';

/** PRNG mulberry32 — nhỏ, nhanh, đủ cho xáo trộn danh sách món */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Hạt giống theo ngày dạng YYYYMMDD (giờ địa phương) */
export function daySeed(date: Date): number {
  const y = date.getFullYear();
  const m = date.getMonth() + 1;
  const d = date.getDate();
  return y * 10000 + m * 100 + d;
}

/** Thứ tự xáo trộn cố định cho 1 ngày (trả về mảng id món) */
export function dailyOrder(date: Date): string[] {
  const rng = mulberry32(daySeed(date) ^ 0x9e3779b9);
  const ids = RECIPES.map((r) => r.id);
  // Fisher–Yates shuffle với PRNG theo ngày
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  return ids;
}

/**
 * Bộ gợi ý trang `offset` của một ngày.
 * - offset 0: 5 món mặc định của ngày.
 * - offset tăng dần: các bộ tiếp theo, KHÔNG trùng món đã hiện trong cùng vòng.
 * - Bộ cuối nếu thiếu (26 món / 5 = dư 1) sẽ mượn món từ đầu danh sách cho đủ 5.
 * - Xem quá số bộ của ngày thì vòng lại từ đầu (lặp chu kỳ).
 */
export function dailySuggestions(date: Date, count = 5, offset = 0): Recipe[] {
  const order = dailyOrder(date);
  const byId = new Map(RECIPES.map((r) => [r.id, r] as const));
  const sets = Math.ceil(order.length / count);
  const idx = ((offset % sets) + sets) % sets;
  const slice = order.slice(idx * count, idx * count + count);
  if (slice.length >= count) {
    return slice.map((id) => byId.get(id)!);
  }
  // Bộ cuối thiếu món — mượn từ đầu danh sách cho đủ count món, không trùng
  const out: Recipe[] = slice.map((id) => byId.get(id)!);
  const have = new Set(slice);
  for (const id of order) {
    if (out.length >= count) break;
    if (!have.has(id)) {
      out.push(byId.get(id)!);
      have.add(id);
    }
  }
  return out;
}
