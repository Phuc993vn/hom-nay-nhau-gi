import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { RECIPES } from '../src/data/recipes';
import { dailyOrder, dailySuggestions, daySeed } from '../src/lib/dailySuggest';
import { buildBillShareText } from '../src/lib/settlement';

describe('Gợi ý 5 món mỗi ngày', () => {
  it('Cùng một ngày cho cùng bộ gợi ý (deterministic)', () => {
    const d = new Date(2026, 11, 17, 8, 30); // 17/12/2026
    const a = dailySuggestions(d);
    const b = dailySuggestions(new Date(2026, 11, 17, 22, 10));
    assert.deepEqual(
      a.map((r) => r.id),
      b.map((r) => r.id),
    );
  });

  it('Mỗi bộ đủ 5 món, không trùng nhau trong bộ', () => {
    const picks = dailySuggestions(new Date(2026, 11, 17));
    assert.equal(picks.length, 5);
    assert.equal(new Set(picks.map((r) => r.id)).size, 5, 'trùng món trong 1 bộ');
  });

  it('Các bộ "xem thêm" không lặp món cho tới khi hết toàn bộ món', () => {
    const d = new Date(2026, 5, 1);
    const sets = Math.ceil(RECIPES.length / 5);
    const allSeen = new Set<string>();
    for (let offset = 0; offset < sets; offset++) {
      const batch = dailySuggestions(d, 5, offset);
      assert.equal(batch.length, 5, `bộ ${offset} không đủ 5 món`);
      assert.equal(new Set(batch.map((r) => r.id)).size, 5, `bộ ${offset} trùng món trong bộ`);
      batch.forEach((r) => allSeen.add(r.id));
    }
    assert.equal(allSeen.size, RECIPES.length, 'xem hết các bộ phải thấy đủ mọi món');
  });

  it('Xem thêm vòng lại từ đầu khi đã hết món mới', () => {
    const d = new Date(2026, 5, 1);
    const sets = Math.ceil(RECIPES.length / 5) + 1;
    let ok = true;
    for (let offset = 0; offset < sets; offset++) {
      const batch = dailySuggestions(d, 5, offset);
      if (batch.length !== 5 || new Set(batch.map((r) => r.id)).size !== 5) ok = false;
    }
    assert.ok(ok, 'bộ sau khi vòng lại vẫn phải đủ 5 món khác nhau');
  });

  it('Hạt giống theo ngày khác nhau giữa các ngày', () => {
    assert.notEqual(daySeed(new Date(2026, 11, 16)), daySeed(new Date(2026, 11, 17)));
    assert.equal(dailyOrder(new Date(2026, 0, 1)).length, RECIPES.length);
  });
});

describe('Tin nhắn chia sẻ bill', () => {
  const base = {
    outingName: 'Nhậu cuối tuần',
    billTitle: 'Tăng 1 — Lẩu ếch',
    total: 1200000,
    perMember: [
      { name: 'Tùng', amount: 600000 },
      { name: 'Hằng', amount: 600000 },
    ],
  };

  it('Có dòng nổi bật số tiền cần thanh toán cho chủ tiệc', () => {
    const text = buildBillShareText({ ...base, hostLine: 'Tùng: 600.000 đ' });
    assert.ok(text.includes('Hôm nay nhậu gì'), 'thiếu tên app');
    assert.ok(text.includes('Tổng chi phí'), 'thiếu tổng chi phí');
    assert.ok(text.includes('SỐ TIỀN CẦN THANH TOÁN CHO CHỦ TIỆC: Tùng: 600.000 đ'));
  });

  it('Có số tài khoản khi người dùng nhập', () => {
    const text = buildBillShareText({ ...base, hostLine: 'Tùng: 600.000 đ', payAccount: 'VCB 0123456789 - TUNG' });
    assert.ok(text.includes('💳 Chuyển khoản tới: VCB 0123456789 - TUNG'));
  });

  it('Không có dòng chủ tiệc khi không truyền hostLine', () => {
    const text = buildBillShareText(base);
    assert.ok(!text.includes('CHỦ TIỆC'));
    assert.ok(text.includes('• Tùng: 600.000 đ'));
  });
});
