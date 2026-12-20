import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  INGREDIENT_CATALOG,
  RECIPES,
  SIDE_SUGGESTIONS,
  getRecipe,
  type Region,
} from '../src/data/recipes';
import { INGREDIENT_GROUPS } from '../src/data/recipes-more';
import { matchRecipe } from '../src/lib/recipeMatch';

const VALID_REGIONS: Region[] = ['Bắc', 'Trung', 'Nam', 'Tây', 'Đông', 'Toàn quốc'];

describe('Toàn vẹn dữ liệu công thức', () => {
  it('Có đủ 316 món nhậu, id và tên không trùng', () => {
    assert.equal(RECIPES.length, 316);
    const ids = RECIPES.map((r) => r.id);
    assert.equal(new Set(ids).size, ids.length, 'id món bị trùng');
    const names = RECIPES.map((r) => r.name.normalize('NFC').toLowerCase());
    assert.equal(new Set(names).size, names.length, 'tên món bị trùng');
  });

  it('Không còn món không phải món nhậu (đã loại theo excluded-dishes)', () => {
    const ids = new Set(RECIPES.map((r) => r.id));
    for (const banned of ['pho-bo', 'bun-cha', 'com-tam', 'che-buoi', 'banh-chung', 'chao-ga', 'banh-mi-viet-nam', 'xoi-xeo', 'banh-troi-tau', 'vit-tiem']) {
      assert.ok(!ids.has(banned), `món không phải nhậu vẫn còn: ${banned}`);
    }
  });

  it('Mọi món đều có vùng miền hợp lệ và đủ món cho từng miền', () => {
    for (const r of RECIPES) {
      assert.ok(VALID_REGIONS.includes(r.region), `${r.id}: vùng miền "${r.region}" không hợp lệ`);
    }
    const countBy = (region: Region) => RECIPES.filter((r) => r.region === region).length;
    assert.ok(countBy('Bắc') >= 5, 'miền Bắc cần tối thiểu 5 món');
    assert.ok(countBy('Trung') >= 5, 'miền Trung cần tối thiểu 5 món');
    assert.ok(countBy('Tây') >= 5, 'miền Tây cần tối thiểu 5 món');
    assert.ok(countBy('Đông') >= 3, 'miền Đông cần tối thiểu 3 món');
    assert.ok(countBy('Nam') >= 5, 'miền Nam cần tối thiểu 5 món');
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
    assert.ok(getRecipe('cua-sot-tieu-den'));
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
