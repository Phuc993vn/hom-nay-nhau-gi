import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { billTotal, type Bill, type Outing } from '../src/lib/types';
import { computeBadges, computeNhauStats } from '../src/lib/stats';

function mkOuting(id: string, opts?: Partial<Outing>): Outing {
  return {
    id,
    name: 'Buổi ' + id,
    date: '2026-12-21',
    createdAt: '2026-12-21T00:00:00.000Z',
    members: [
      { id: 'm1', name: 'Tùng' },
      { id: 'm2', name: 'Long' },
    ],
    billIds: [id + '-b1'],
    ...opts,
  };
}

function mkBill(id: string, outingId: string, opts?: Partial<Bill>): Bill {
  return {
    id,
    outingId,
    round: 1,
    title: 'Tăng 1',
    subtotal: 0,
    serviceFee: 0,
    tip: 0,
    extra: 0,
    createdAt: '2026-12-21T00:00:00.000Z',
    memberIds: ['m1', 'm2'],
    splitMode: 'even',
    percentShares: {},
    fixedAmounts: {},
    payerAmounts: {},
    settled: {},
    ...opts,
  };
}

describe('computeNhauStats', () => {
  const nameOf = (_outingId: string, memberId: string) => (memberId === 'm1' ? 'Tùng' : 'Long');

  it('Tổng buổi, tổng tiền, trung bình', () => {
    const outings = [mkOuting('o1'), mkOuting('o2', { settled: true })];
    const bills = [
      mkBill('b1', 'o1', { subtotal: 100000, serviceFee: 10000 }),
      mkBill('b2', 'o2', { subtotal: 200000, tip: 20000 }),
    ];
    const s = computeNhauStats({ outings, bills, memberNameOf: nameOf });
    assert.equal(s.totalOutings, 2);
    assert.equal(s.settledOutings, 1);
    assert.equal(s.totalSpent, 330000);
    assert.equal(s.avgPerOuting, 165000);
  });

  it('Chủ tiệc = người trả quán nhiều nhất; đếm số lần + tổng tiền ứng', () => {
    const bills = [
      mkBill('b1', 'o1', { subtotal: 200000, payerAmounts: { m1: 200000 } }),
      mkBill('b2', 'o1', { subtotal: 100000, payerAmounts: { m1: 60000, m2: 40000 } }),
    ];
    const s = computeNhauStats({ outings: [mkOuting('o1')], bills, memberNameOf: nameOf });
    assert.equal(s.hostCount[0].name, 'Tùng');
    assert.equal(s.hostCount[0].count, 2);
    assert.equal(s.payerLeaderboard[0].name, 'Tùng');
    assert.equal(s.payerLeaderboard[0].amount, 260000);
  });

  it('Nợ: bill chưa tất toán, chưa trả thì tính là nợ phần chia đều', () => {
    const bills = [mkBill('b1', 'o1', { subtotal: 200000, payerAmounts: { m1: 200000 } })];
    const s = computeNhauStats({ outings: [mkOuting('o1')], bills, memberNameOf: nameOf });
    // mỗi người phải chịu 100k; Long trả 0 → nợ 100k
    assert.equal(s.debtLeaderboard[0].name, 'Long');
    assert.equal(s.debtLeaderboard[0].amount, 100000);
  });

  it('Buổi đã tất toán thì không tính nợ', () => {
    const outings = [mkOuting('o1', { settled: true })];
    const bills = [mkBill('b1', 'o1', { subtotal: 200000, payerAmounts: { m1: 200000 } })];
    const s = computeNhauStats({ outings, bills, memberNameOf: nameOf });
    assert.equal(s.debtLeaderboard.length, 0);
  });
});

describe('computeBadges', () => {
  const base = {
    totalOutings: 0,
    settledOutings: 0,
    totalSpent: 0,
    avgPerOuting: 0,
    hostCount: [],
    payerLeaderboard: [],
    debtLeaderboard: [],
    moneyCollected: 0,
  };

  it('Chưa có buổi nhậu thì không có huy hiệu', () => {
    assert.equal(computeBadges(base, 0).length, 0);
  });

  it('Nhậu >= 10 buổi có huy hiệu kỳ cựu', () => {
    const b = computeBadges({ ...base, totalOutings: 12, settledOutings: 12, moneyCollected: 12 }, 0);
    assert.ok(b.some((x) => x.title === 'Nhậu kỳ cựu'));
  });

  it('Chủ tiệc >= 3 lần có huy hiệu hảo hán', () => {
    const b = computeBadges(
      { ...base, totalOutings: 5, hostCount: [{ name: 'Tùng', count: 4, amount: 500000 }] },
      0,
    );
    assert.ok(b.some((x) => x.title === 'Hảo hán giữ lửa'));
  });
});

describe('billTotal', () => {
  it('Tổng = món + phí dịch vụ + tip + khác', () => {
    assert.equal(billTotal({ subtotal: 100, serviceFee: 10, tip: 5, extra: 1 }), 116);
  });
});
