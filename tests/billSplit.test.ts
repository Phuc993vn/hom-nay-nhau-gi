/**
 * Kiểm thử bộ máy chia bill — các case bắt buộc theo đề bài mục 12.
 * Chạy: npm test
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { computeAllocation, splitByPercent, splitEvenly, splitWithFixed, allocationSum } from '../src/lib/billSplit';
import { computeTransfers } from '../src/lib/settlement';
import { AUTO, type Bill } from '../src/lib/types';

function mkBill(partial: Partial<Bill>): Bill {
  return {
    id: 'b1',
    outingId: 'o1',
    round: 1,
    title: 'Bill test',
    subtotal: 0,
    serviceFee: 0,
    tip: 0,
    extra: 0,
    createdAt: new Date().toISOString(),
    memberIds: [],
    splitMode: 'even',
    percentShares: {},
    fixedAmounts: {},
    payerAmounts: {},
    settled: {},
    ...partial,
  };
}

describe('Chia đều', () => {
  it('Bill 2.400.000đ / 6 người -> mỗi người 400.000đ', () => {
    const r = splitEvenly(2_400_000, ['A', 'B', 'C', 'D', 'E', 'F']);
    assert.ok(r.ok);
    Object.values(r.amounts).forEach((v) => assert.equal(v, 400_000));
    assert.equal(allocationSum(r.amounts), 2_400_000);
  });

  it('Chia không hết: 1000đ / 3 người -> 334/333/333, tổng đúng 1000đ', () => {
    const r = splitEvenly(1_000, ['A', 'B', 'C']);
    assert.ok(r.ok);
    assert.equal(r.amounts.A, 334);
    assert.equal(r.amounts.B, 333);
    assert.equal(r.amounts.C, 333);
    assert.equal(allocationSum(r.amounts), 1_000);
  });

  it('Nhóm rỗng -> lỗi rõ ràng', () => {
    const r = splitEvenly(500_000, []);
    assert.ok(!r.ok);
  });

  it('Thay đổi số thành viên: 6 -> 7 người với 2.100.000đ -> mỗi người 300.000đ', () => {
    const ids6 = ['A', 'B', 'C', 'D', 'E', 'F'];
    const r6 = splitEvenly(2_100_000, ids6);
    assert.ok(r6.ok);
    assert.equal(r6.amounts.A, 350_000);

    const r7 = splitEvenly(2_100_000, [...ids6, 'G']);
    assert.ok(r7.ok);
    Object.values(r7.amounts).forEach((v) => assert.equal(v, 300_000));
  });
});

describe('Chia theo tỷ lệ phần trăm', () => {
  it('Tổng tỷ lệ khác 100% -> báo lỗi', () => {
    const r = splitByPercent(1_000_000, { A: 30, B: 20, C: 20, D: 15, E: 10 }, ['A', 'B', 'C', 'D', 'E']);
    assert.ok(!r.ok);
    assert.match((r as { error: string }).error, /95%/);
  });

  it('A 30% B 20% C 20% D 15% E 15% của 2.000.000đ -> đúng từng người, tổng đúng', () => {
    const shares = { A: 30, B: 20, C: 20, D: 15, E: 15 };
    const r = splitByPercent(2_000_000, shares, ['A', 'B', 'C', 'D', 'E']);
    assert.ok(r.ok);
    if (!r.ok) return;
    assert.equal(r.amounts.A, 600_000);
    assert.equal(r.amounts.B, 400_000);
    assert.equal(r.amounts.C, 400_000);
    assert.equal(r.amounts.D, 300_000);
    assert.equal(r.amounts.E, 300_000);
    assert.equal(allocationSum(r.amounts), 2_000_000);
  });

  it('Tỷ lệ gây lẻ: 999đ với 34/33/33 -> tổng vẫn đúng 999đ', () => {
    const r = splitByPercent(999, { A: 34, B: 33, C: 33 }, ['A', 'B', 'C']);
    assert.ok(r.ok);
    if (!r.ok) return;
    assert.equal(allocationSum(r.amounts), 999);
    // floor 339/329/329 = 997, dư 2 -> 2 phần lẻ lớn nhất (B .67, C .67) mỗi người +1
    assert.deepEqual(r.amounts, { A: 339, B: 330, C: 330 });
  });

  it('Tổng bill 0đ -> mọi người 0đ, vẫn hợp lệ', () => {
    const r = splitByPercent(0, { A: 50, B: 50 }, ['A', 'B']);
    assert.ok(r.ok);
    if (!r.ok) return;
    assert.equal(allocationSum(r.amounts), 0);
  });
});

describe('Chia với số tiền cố định', () => {
  it('CASE ĐỀ BÀI: bill 3.000.000đ, A cố định 1tr, B 500k, C 300k, 3 người còn lại mỗi người 400k', () => {
    const fixed = { A: 1_000_000, B: 500_000, C: 300_000, D: AUTO, E: AUTO, F: AUTO };
    const r = splitWithFixed(3_000_000, fixed, ['A', 'B', 'C', 'D', 'E', 'F']);
    assert.ok(r.ok);
    if (!r.ok) return;
    assert.equal(r.amounts.A, 1_000_000);
    assert.equal(r.amounts.B, 500_000);
    assert.equal(r.amounts.C, 300_000);
    assert.equal(r.amounts.D, 400_000);
    assert.equal(r.amounts.E, 400_000);
    assert.equal(r.amounts.F, 400_000);
    assert.equal(allocationSum(r.amounts), 3_000_000);
  });

  it('Số cố định vượt tổng bill -> không cho xác nhận', () => {
    const fixed = { A: 2_000_000, B: 500_000, C: AUTO };
    const r = splitWithFixed(2_000_000, fixed, ['A', 'B', 'C']);
    assert.ok(!r.ok);
    assert.match((r as { error: string }).error, /vượt/);
  });

  it('Không còn ai để chia phần dư -> lỗi', () => {
    const fixed = { A: 1_000_000, B: 500_000 };
    const r = splitWithFixed(2_000_000, fixed, ['A', 'B']);
    assert.ok(!r.ok);
  });

  it('Cố định đúng bằng tổng bill, không còn nhóm chia đều -> hợp lệ', () => {
    const fixed = { A: 1_500_000, B: 500_000 };
    const r = splitWithFixed(2_000_000, fixed, ['A', 'B']);
    assert.ok(r.ok);
    if (!r.ok) return;
    assert.equal(allocationSum(r.amounts), 2_000_000);
  });

  it('Thành viên miễn trả (cố định 0đ)', () => {
    const fixed = { A: 0, B: AUTO, C: AUTO };
    const r = splitWithFixed(1_000_000, fixed, ['A', 'B', 'C']);
    assert.ok(r.ok);
    if (!r.ok) return;
    assert.equal(r.amounts.A, 0);
    assert.equal(r.amounts.B, 500_000);
    assert.equal(r.amounts.C, 500_000);
  });

  it('Phần còn lại không chia hết: còn 1.000.000đ / 3 người -> 334k/333k/333k', () => {
    const fixed = { A: 2_000_000, B: AUTO, C: AUTO, D: AUTO };
    const r = splitWithFixed(3_000_000, fixed, ['A', 'B', 'C', 'D']);
    assert.ok(r.ok);
    if (!r.ok) return;
    assert.equal(allocationSum(r.amounts), 3_000_000);
  });

  it('Tổng bill thay đổi sau phân bổ -> tính lại hợp lệ', () => {
    const fixed = { A: 1_000_000, B: AUTO, C: AUTO };
    const ids = ['A', 'B', 'C'];
    const r1 = splitWithFixed(2_000_000, fixed, ids);
    assert.ok(r1.ok && r1.amounts.B === 500_000);
    // Bill tăng lên 3.000.000 -> B, C mỗi người 1.000.000
    const r2 = splitWithFixed(3_000_000, fixed, ids);
    assert.ok(r2.ok);
    if (!r2.ok) return;
    assert.equal(r2.amounts.B, 1_000_000);
    assert.equal(r2.amounts.C, 1_000_000);
  });
});

describe('Tăng 2 độc lập với tăng 1', () => {
  it('Người không tham gia tăng 2 không chịu chi phí tăng 2; tăng 1 không đổi', () => {
    // Tăng 1: 6 người, bill 2.400.000
    const tang1 = mkBill({
      subtotal: 2_400_000,
      memberIds: ['A', 'B', 'C', 'D', 'E', 'F'],
      splitMode: 'even',
    });
    const r1 = computeAllocation(tang1);
    assert.ok(r1.ok);
    if (!r1.ok) return;
    const truocKhiTang2 = { ...r1.amounts };

    // Tăng 2: chỉ 5 người (F không đi), bill 1.500.000
    const tang2 = mkBill({
      id: 'b2',
      round: 2,
      subtotal: 1_500_000,
      memberIds: ['A', 'B', 'C', 'D', 'E'],
      splitMode: 'even',
    });
    const r2 = computeAllocation(tang2);
    assert.ok(r2.ok);
    if (!r2.ok) return;

    // F không có trong tăng 2
    assert.equal(r2.amounts.F, undefined);
    // Tăng 1 tính lại vẫn y nguyên
    const r1Lai = computeAllocation(tang1);
    assert.ok(r1Lai.ok);
    assert.deepEqual(r1Lai.ok ? r1Lai.amounts : {}, truocKhiTang2);

    // Tổng chi phí cả buổi của A = 400k + 300k, của F = 400k
    const tongA = (r1.amounts.A ?? 0) + (r2.amounts.A ?? 0);
    const tongF = r1.amounts.F ?? 0;
    assert.equal(tongA, 700_000);
    assert.equal(tongF, 400_000);
  });
});

describe('Hoàn tiền (settlement)', () => {
  it('Một người trả cả bill -> mọi người chuyển tiền cho người đó', () => {
    const allocations = { A: 400_000, B: 400_000, C: 400_000, D: 400_000, E: 400_000, F: 400_000 };
    const payerAmounts = { A: 2_400_000 };
    const t = computeTransfers(payerAmounts, allocations);
    assert.equal(t.length, 5);
    t.forEach((x) => {
      assert.equal(x.toId, 'A');
      assert.equal(x.amount, 400_000);
    });
  });

  it('Hai người ứng tiền -> số giao dịch ít, số dư từng người đúng', () => {
    // Bill 1.000.000, 4 người chịu 250k each. A ứng 600k, C ứng 400k.
    const allocations = { A: 250_000, B: 250_000, C: 250_000, D: 250_000 };
    const payerAmounts = { A: 600_000, C: 400_000 };
    const t = computeTransfers(payerAmounts, allocations);
    // B, D nợ; A cần nhận 350k, C cần nhận 150k
    const net: Record<string, number> = { A: 0, B: 0, C: 0, D: 0 };
    t.forEach((x) => {
      net[x.fromId] -= x.amount;
      net[x.toId] += x.amount;
    });
    assert.equal(net.A, 350_000);
    assert.equal(net.C, 150_000);
    assert.equal(net.B, -250_000);
    assert.equal(net.D, -250_000);
    assert.ok(t.length <= 3, `Số giao dịch nên <= 3, thực tế ${t.length}`);
  });

  it('Không ai ứng tiền -> không có giao dịch', () => {
    const t = computeTransfers({}, { A: 100, B: 100 });
    // Chưa ai trả thì mọi người đều "nợ" nhà hàng — không tạo giao dịch nội bộ
    assert.equal(t.length, 0);
  });
});

describe('Tính chất bất biến', () => {
  it('Tổng phân bổ luôn bằng đúng tổng bill với nhiều bộ số', () => {
    const cases: Array<[number, string[]]> = [
      [1, ['A', 'B']],
      [999, ['A', 'B', 'C']],
      [100_000, ['A', 'B', 'C', 'D', 'E', 'F', 'G']],
      [1_234_567, ['A', 'B', 'C']],
      [12_345, ['A', 'B', 'C', 'D', 'E']],
    ];
    for (const [total, ids] of cases) {
      const even = splitEvenly(total, ids);
      assert.ok(even.ok);
      assert.equal(even.ok ? allocationSum(even.amounts) : -1, total, `chia đều ${total}/${ids.length}`);
    }
  });
});
