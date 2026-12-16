/**
 * So khớp nguyên liệu đang có với công thức (dữ liệu mẫu) và gợi ý thực đơn.
 * Logic thuần, không dùng AI — AI chỉ tham gia nhận diện ảnh nguyên liệu (khi cấu hình).
 */

import { RECIPES, type Recipe } from '@/data/recipes';
import { normalizeVi } from './format';

export type MatchStatus = 'now' | 'few' | 'many';

export interface RecipeMatch {
  recipe: Recipe;
  /** Nguyên liệu đã có (khớp theo tên) */
  have: string[];
  /** Nguyên liệu còn thiếu (không tính gia vị staple) */
  missing: string[];
  /** Thiếu nguyên liệu thiết yếu? */
  missingEssential: string[];
  status: MatchStatus;
  /** 0..1 mức khớp (theo nguyên liệu không phải staple) */
  score: number;
}

/** 1 nguyên liệu pantry khớp 1 nguyên liệu công thức nếu tên chứa nhau (đã bỏ dấu) */
function nameMatch(pantryItem: string, ingredientName: string): boolean {
  const p = normalizeVi(pantryItem);
  const i = normalizeVi(ingredientName);
  if (!p || !i) return false;
  return i.includes(p) || p.includes(i);
}

export function matchRecipe(recipe: Recipe, pantry: string[]): RecipeMatch {
  const have: string[] = [];
  const missing: string[] = [];
  const missingEssential: string[] = [];
  let coreCount = 0;
  let haveCore = 0;

  for (const ing of recipe.ingredients) {
    const found = pantry.find((p) => nameMatch(p, ing.name));
    if (found) {
      have.push(ing.name);
      if (!ing.staple) haveCore++;
    } else if (!ing.staple) {
      missing.push(ing.name);
      if (ing.essential) missingEssential.push(ing.name);
    }
    if (!ing.staple) coreCount++;
  }

  const score = coreCount === 0 ? 1 : haveCore / coreCount;
  let status: MatchStatus;
  if (missing.length === 0 && missingEssential.length === 0) {
    status = 'now';
  } else if (missingEssential.length > 0) {
    // Thiếu nguyên liệu thiết yếu: không được coi là nấu ngay được
    status = missing.length <= 2 ? 'few' : 'many';
  } else {
    status = missing.length <= 2 ? 'few' : 'many';
  }
  return { recipe, have, missing, missingEssential, status, score };
}

export function matchRecipes(pantry: string[]): RecipeMatch[] {
  return RECIPES.map((r) => matchRecipe(r, pantry)).sort((a, b) => {
    const order = { now: 0, few: 1, many: 2 } as const;
    if (order[a.status] !== order[b.status]) return order[a.status] - order[b.status];
    return b.score - a.score;
  });
}

// ---------- Bộ lọc món ăn ----------

export interface RecipeFilters {
  time: ('fast' | 'medium' | 'slow')[];
  difficulty: ('easy' | 'hard')[];
  methods: string[];
  mainKinds: ('meat' | 'seafood' | 'veg')[];
  spicy: ('mild' | 'hot')[];
  budgetFriendly: boolean;
  party: boolean;
}

export const EMPTY_FILTERS: RecipeFilters = {
  time: [],
  difficulty: [],
  methods: [],
  mainKinds: [],
  spicy: [],
  budgetFriendly: false,
  party: false,
};

export function applyFilters(matches: RecipeMatch[], f: RecipeFilters): RecipeMatch[] {
  return matches.filter(({ recipe: r }) => {
    const total = r.prepMinutes + r.cookMinutes;
    if (f.time.includes('fast') || f.time.includes('medium') || f.time.includes('slow')) {
      const okTime =
        (f.time.includes('fast') && total < 15) ||
        (f.time.includes('medium') && total >= 15 && total <= 30) ||
        (f.time.includes('slow') && total > 30);
      if (!okTime) return false;
    }
    if (f.difficulty.includes('easy') && r.difficulty !== 'Dễ') return false;
    if (f.difficulty.includes('hard') && r.difficulty === 'Dễ') return false;
    if (f.methods.length > 0 && !f.methods.includes(r.method)) return false;
    if (f.mainKinds.length > 0 && !f.mainKinds.includes(r.mainKind)) return false;
    if (f.spicy.includes('mild') && r.spicy !== 0) return false;
    if (f.spicy.includes('hot') && r.spicy === 0) return false;
    if (f.budgetFriendly && r.costPerServing > 30000) return false;
    if (f.party && !r.tags.includes('Đãi bạn bè')) return false;
    return true;
  });
}

export function hasActiveFilters(f: RecipeFilters): boolean {
  return (
    f.time.length + f.difficulty.length + f.methods.length + f.mainKinds.length + f.spicy.length > 0 ||
    f.budgetFriendly ||
    f.party
  );
}

// ---------- Gợi ý thực đơn "Hôm nay nhậu gì?" ----------

export interface MenuSuggestion {
  main?: Recipe;
  appetizer?: Recipe;
  veg?: Recipe;
  extra?: Recipe;
  totalCost: number;
}

function pick(arr: Recipe[]): Recipe | undefined {
  if (arr.length === 0) return undefined;
  return arr[Math.floor(Math.random() * arr.length)];
}

/** Chọn thực đơn ngẫu nhiên theo ngân sách & số người. Thuật toán quy tắc, không phải AI. */
export function suggestMenu(opts: {
  budget: number;
  people: number;
  preferKinds?: ('meat' | 'seafood' | 'veg')[];
}): MenuSuggestion {
  const { budget, people } = opts;
  const pool = RECIPES.filter((r) => {
    if (opts.preferKinds && opts.preferKinds.length > 0 && !opts.preferKinds.includes(r.mainKind)) return false;
    return true;
  });

  const costOf = (r: Recipe | undefined) => (r ? r.costPerServing * people : 0);
  const mains = pool.filter((r) => (r.mainKind === 'meat' || r.mainKind === 'seafood') && r.method !== 'Gỏi');
  const apps = pool.filter((r) => r.method === 'Gỏi' || (r.method === 'Chiên' && r.mainKind !== 'veg'));
  const veggies = pool.filter((r) => r.mainKind === 'veg');

  // Thử tối đa 30 lần chọn tổ hợp vừa ngân sách (không trùng món)
  for (let i = 0; i < 30; i++) {
    const main = pick(mains);
    const appetizer = pick(apps.filter((r) => r.id !== main?.id));
    const veg = pick(veggies.filter((r) => r.id !== main?.id && r.id !== appetizer?.id));
    const baseCost = costOf(main) + costOf(appetizer) + costOf(veg);
    if (main === undefined) break;
    if (baseCost > budget) continue;
    // Nếu còn dư ngân sách khá (>= 40% chi phí một món phụ) → thêm món dự phòng
    const extraPool = pool.filter(
      (r) => r !== main && r !== appetizer && r !== veg
    );
    const extra = budget - baseCost >= 150_000 * people ? pick(extraPool) : undefined;
    return {
      main,
      appetizer,
      veg,
      extra,
      totalCost: baseCost + costOf(extra),
    };
  }
  // Ngân sách nhỏ: chỉ chọn món chính rẻ nhất có thể
  const cheapest = [...mains].sort((a, b) => a.costPerServing - b.costPerServing)[0];
  return {
    main: cheapest,
    totalCost: costOf(cheapest),
  };
}
