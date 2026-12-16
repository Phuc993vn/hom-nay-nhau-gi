import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { INGREDIENT_CATALOG, RECIPES, SIDE_SUGGESTIONS, getRecipe } from '../src/data/recipes';
import { INGREDIENT_GROUPS } from '../src/data/recipes-more';
import { matchRecipe } from '../src/lib/recipeMatch';

describe('Toàn vẹn dữ liệu công thức', () => {
  it('Có đủ 26 món và id không trùng', () => {
    assert.equal(RECIPES.length, 26);
    const ids = RECIPES.map((r) => r.id);
    assert.equal(new Set(ids).size, ids.length, 'id món bị trùng');
  });

  it('Mọi món có nguyên liệu và các bước nấu', () => {
    for (const r of RECIPES) {
      assert.ok(r.ingredients.length >= 4, `${r.id}: quá ít nguyên liệu`);
      assert.ok(r.steps.length >= 3, `${r.id}: quá ít bước nấu`);
      for (const ing of r.ingredients) {
        assert.ok(ing.qty > 0, `${r.id}: nguyên liệu "${ing.name}" thiếu định lượng`);
        assert.ok(ing.unit.length > 0, `${r.id}: nguyên liệu "${ing.name}" thiếu đơn vị`);
      }
    }
  });

  it('Món ăn kèm (pairsWith) phải tồn tại trong danh sách hoặc món chấm', () => {
    const known = new Set([...RECIPES.map((r) => r.id), ...Object.keys(SIDE_SUGGESTIONS)]);
    for (const r of RECIPES) {
      for (const pid of r.pairsWith) {
        assert.ok(known.has(pid), `${r.id}: món kèm "${pid}" không tồn tại`);
      }
    }
  });

  it('getRecipe tìm được cả món cũ và món mới', () => {
    assert.ok(getRecipe('bo-xao-sa-ot'));
    assert.ok(getRecipe('banh-trang-tron'));
    assert.ok(getRecipe('chao-ga'));
    assert.equal(getRecipe('mon-khong-ton-tai'), undefined);
  });

  it('Kho nguyên liệu phân nhóm không có mục trùng trong cùng nhóm', () => {
    for (const g of INGREDIENT_GROUPS) {
      assert.equal(new Set(g.items).size, g.items.length, `nhóm "${g.label}" có mục trùng`);
    }
  });

  it('So khớp nguyên liệu: báo đúng nguyên liệu còn thiếu', () => {
    const recipe = getRecipe('bo-xao-sa-ot')!;
    const have = ['thịt bò', 'rau muống', 'tỏi', 'ớt tươi', 'sả'];
    const m = matchRecipe(recipe, have);
    // Dầu hào không phải staple và không có trong pantry -> phải nằm trong danh sách thiếu
    assert.ok(m.missing.includes('Dầu hào'));
    assert.ok(!m.missing.includes('Nước mắm'), 'nước mắm là staple không tính vào thiếu');
    // Có nguyên liệu chính -> không bị đánh dấu thiếu nguyên liệu chính
    assert.equal(m.missingEssential.length, 0);
    assert.equal(m.status, 'few');
  });
});
