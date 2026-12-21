import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { orderItemToQtyString, parseVoiceOrder } from '../src/lib/voiceParse';

describe('parseVoiceOrder', () => {
  it('Số chữ + đơn vị + tên món', () => {
    const r = parseVoiceOrder('hai đĩa ốc xào');
    assert.deepEqual(r, [{ qty: 2, unit: 'đĩa', name: 'ốc xào' }]);
  });

  it('Số chữ số + nhiều món ngăn cách bằng dấu phẩy', () => {
    const r = parseVoiceOrder('2 chai bia, 1 đĩa mực');
    assert.equal(r.length, 2);
    assert.deepEqual(r[0], { qty: 2, unit: 'chai', name: 'bia' });
    assert.deepEqual(r[1], { qty: 1, unit: 'đĩa', name: 'mực' });
  });

  it('Ngăn cách bằng từ "và"', () => {
    const r = parseVoiceOrder('một xị rượu và ba ly nước ngọt');
    assert.equal(r.length, 2);
    assert.equal(r[0].qty, 1);
    assert.equal(r[0].unit, 'xị');
    assert.equal(r[0].name, 'rượu');
    assert.equal(r[1].qty, 3);
  });

  it('Không có số lượng → mặc định 1', () => {
    const r = parseVoiceOrder('bánh đa');
    assert.deepEqual(r, [{ qty: 1, unit: undefined, name: 'bánh đa' }]);
  });

  it('Số đứng sau đơn vị kiểu "ốc hai đĩa" không rơi vào qty đầu — vẫn tạo món', () => {
    const r = parseVoiceOrder('ốc hai đĩa');
    assert.equal(r.length, 1);
    assert.equal(r[0].name.includes('ốc'), true);
  });

  it('Câu dài đầy đủ dấu câu', () => {
    const r = parseVoiceOrder('Hai đĩa ốc xào. Ba chai bia Sài Gòn, một gói bánh đa.');
    assert.equal(r.length, 3);
    assert.equal(r[1].qty, 3);
    assert.equal(r[2].unit, 'gói');
  });

  it('orderItemToQtyString ghép số + đơn vị', () => {
    assert.equal(orderItemToQtyString({ qty: 2, unit: 'đĩa', name: 'ốc' }), '2 đĩa');
    assert.equal(orderItemToQtyString({ qty: 1, name: 'bánh đa' }), '');
  });
});
