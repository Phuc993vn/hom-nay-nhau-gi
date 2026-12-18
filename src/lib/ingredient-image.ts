/**
 * Tìm ảnh minh hoạ cho nguyên liệu theo tên.
 * Ảnh nguồn Wikimedia Commons (miễn phí) — thiếu ảnh thì trả về undefined, UI dùng emoji thay thế.
 */

import { INGREDIENT_IMAGES } from '@/data/ingredient-images';
import { normalizeVi } from './format';

export function findIngredientImage(name: string): string | undefined {
  const n = normalizeVi(name);
  if (!n) return undefined;
  // Khớp chính xác trước
  const exact = INGREDIENT_IMAGES[n];
  if (exact) return exact;
  // Khớp "chứa" — ví dụ "Thịt bò (bắp/nạc)" chứa "thit bo"
  for (const [key, url] of Object.entries(INGREDIENT_IMAGES)) {
    if (n.includes(key) || key.includes(n)) return url;
  }
  return undefined;
}
