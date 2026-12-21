/**
 * Thống kê vui từ lịch sử nhậu — hàm thuần, dễ test.
 * Dữ liệu vào: outings + bills trong store; favoriteRecipeIds/cookedRecipeIds cho phần món.
 */

import type { Bill, Outing } from './types';
import { billTotal } from './types';

export interface NhauStats {
  totalOutings: number;
  settledOutings: number;
  totalSpent: number;
  avgPerOuting: number;
  /** Số lần mỗi người là "chủ tiệc" (người nhận/ứng tiền nhiều nhất trong bill) */
  hostCount: { name: string; count: number; amount: number }[];
  /** Ai còn nợ nhiều nhất (tổng phần chưa trả qua các bill) */
  debtLeaderboard: { name: string; amount: number }[];
  /** Ai trả tiền nhiều nhất (đã ứng tiền quán) */
  payerLeaderboard: { name: string; amount: number }[];
  /** Số buổi đã tất toán */
  moneyCollected: number;
}

export interface StatsInput {
  outings: Outing[];
  bills: Bill[];
  memberNameOf: (outingId: string, memberId: string) => string;
}

export function computeNhauStats({ outings, bills, memberNameOf }: StatsInput): NhauStats {
  const totalOutings = outings.length;
  const settledOutings = outings.filter((o) => o.settled).length;
  const totalSpent = bills.reduce((s, b) => s + billTotal(b), 0);
  const avgPerOuting = totalOutings > 0 ? Math.round(totalSpent / totalOutings) : 0;

  // Đếm vai trò chủ tiệc + tổng tiền ứng quán
  const hostMap = new Map<string, { count: number; amount: number }>();
  const payerMap = new Map<string, number>();
  for (const b of bills) {
    const topPayer = [...b.memberIds]
      .filter((mid) => (b.payerAmounts[mid] ?? 0) > 0)
      .sort((a, c) => (b.payerAmounts[c] ?? 0) - (b.payerAmounts[a] ?? 0))[0];
    const hostId = b.hostId && b.memberIds.includes(b.hostId) ? b.hostId : topPayer;
    if (hostId) {
      const name = memberNameOf(b.outingId, hostId);
      const prev = hostMap.get(name) ?? { count: 0, amount: 0 };
      const received = b.payerAmounts[hostId] ?? 0;
      hostMap.set(name, { count: prev.count + 1, amount: prev.amount + received });
    }
    for (const mid of b.memberIds) {
      const paid = b.payerAmounts[mid] ?? 0;
      if (paid > 0) {
        const name = memberNameOf(b.outingId, mid);
        payerMap.set(name, (payerMap.get(name) ?? 0) + paid);
      }
    }
  }

  const hostCount = [...hostMap.entries()]
    .map(([name, v]) => ({ name, count: v.count, amount: v.amount }))
    .sort((a, b) => b.count - a.count || b.amount - a.amount)
    .slice(0, 5);

  const payerLeaderboard = [...payerMap.entries()]
    .map(([name, amount]) => ({ name, amount }))
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 5);

  // Nợ: trong các bill chưa settled, phần phải chịu mà chưa trả.
  // Ước lượng đơn giản: even/percent → chia đều; fixed → giá trị cố định (AUTO tính như chia đều phần còn lại).
  const debtMap = new Map<string, number>();
  for (const b of bills) {
    const outing = outings.find((o) => o.id === b.outingId);
    if (outing?.settled) continue;
    const total = billTotal(b);
    const fixed = b.fixedAmounts;
    const autoIds = b.memberIds.filter((mid) => fixed[mid] === undefined || fixed[mid] < 0);
    const fixedSum = Object.entries(fixed)
      .filter(([mid, v]) => b.memberIds.includes(mid) && v > 0)
      .reduce((s, [, v]) => s + v, 0);
    for (const mid of b.memberIds) {
      if (b.settled[mid]) continue;
      let share: number;
      if (b.splitMode === 'fixed') {
        share = fixed[mid] !== undefined && fixed[mid] > 0 ? fixed[mid] : (total - fixedSum) / Math.max(1, autoIds.length);
      } else {
        share = total / b.memberIds.length; // even và percent đều ước lượng bằng chia đều cho thống kê nhanh
      }
      const debt = share - (b.payerAmounts[mid] ?? 0);
      if (debt > 0) {
        const name = memberNameOf(b.outingId, mid);
        debtMap.set(name, (debtMap.get(name) ?? 0) + debt);
      }
    }
  }
  const debtLeaderboard = [...debtMap.entries()]
    .map(([name, amount]) => ({ name, amount: Math.round(amount) }))
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 5);

  const moneyCollected = settledOutings;

  return {
    totalOutings,
    settledOutings,
    totalSpent,
    avgPerOuting,
    hostCount,
    payerLeaderboard,
    debtLeaderboard,
    moneyCollected,
  };
}

export interface Badge {
  emoji: string;
  title: string;
  desc: string;
}

/** Huy hiệu vui dựa trên thống kê — rỗng nếu chưa đủ dữ liệu. */
export function computeBadges(stats: NhauStats, cookedCount: number): Badge[] {
  const badges: Badge[] = [];
  if (stats.totalOutings === 0) return badges;
  if (stats.totalOutings >= 10) badges.push({ emoji: '🏅', title: 'Nhậu kỳ cựu', desc: `Đã qua ${stats.totalOutings} buổi nhậu` });
  if (stats.hostCount[0] && stats.hostCount[0].count >= 3) {
    badges.push({ emoji: '👑', title: 'Hảo hán giữ lửa', desc: `${stats.hostCount[0].name} chủ tiệc ${stats.hostCount[0].count} lần` });
  }
  if (stats.payerLeaderboard[0] && stats.payerLeaderboard[0].amount >= 1000000) {
    badges.push({ emoji: '💰', title: 'Ví trên trời', desc: `${stats.payerLeaderboard[0].name} đã ứng ${Math.round(stats.payerLeaderboard[0].amount / 1000)}k` });
  }
  if (stats.debtLeaderboard[0] && stats.debtLeaderboard[0].amount >= 200000) {
    badges.push({ emoji: '🪤', title: 'Vua công nợ', desc: `${stats.debtLeaderboard[0].name} còn nợ ${Math.round(stats.debtLeaderboard[0].amount / 1000)}k — nhắc kẻo quên!` });
  }
  if (cookedCount >= 5) badges.push({ emoji: '👨‍🍳', title: 'Đầu bếp nhậu', desc: `Đã tự nấu ${cookedCount} món` });
  return badges;
}
