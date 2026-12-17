/**
 * Tính phương án hoàn tiền sau buổi nhậu.
 *
 * net[i] = đã trả[i] - phải chịu[i]
 *  - net > 0: người này ứng nhiều hơn phần của mình -> cần NHẬN tiền.
 *  - net < 0: người này nợ -> cần CHUYỂN tiền.
 *  - net = 0: không cần làm gì.
 *
 * Thuật toán tham lam: ghép người nợ nhiều nhất với người cần nhận nhiều nhất.
 * Với nhóm size <= vài chục người, số giao dịch rất gần tối thiểu và luôn chính xác số dư.
 */

import type { Allocation, ID } from './types';

export interface Transfer {
  fromId: ID;
  toId: ID;
  amount: number;
}

export function computeTransfers(payerAmounts: Record<ID, number>, allocations: Allocation): Transfer[] {
  const ids = new Set<ID>([...Object.keys(payerAmounts), ...Object.keys(allocations)]);
  const net: Record<ID, number> = {};
  ids.forEach((id) => {
    net[id] = (payerAmounts[id] ?? 0) - (allocations[id] ?? 0);
  });

  const debtors = Object.entries(net)
    .filter(([, v]) => v < 0)
    .map(([id, v]) => ({ id, amt: -v }))
    .sort((a, b) => b.amt - a.amt);
  const creditors = Object.entries(net)
    .filter(([, v]) => v > 0)
    .map(([id, v]) => ({ id, amt: v }))
    .sort((a, b) => b.amt - a.amt);

  const transfers: Transfer[] = [];
  let i = 0;
  let j = 0;
  while (i < debtors.length && j < creditors.length) {
    const d = debtors[i];
    const c = creditors[j];
    const t = Math.min(d.amt, c.amt);
    if (t > 0) transfers.push({ fromId: d.id, toId: c.id, amount: t });
    d.amt -= t;
    c.amt -= t;
    if (d.amt <= 0) i++;
    if (c.amt <= 0) j++;
  }
  return transfers;
}

/** Chuỗi văn bản bill để chia sẻ qua Zalo/Messenger... */
export function buildBillShareText(opts: {
  outingName: string;
  billTitle: string;
  place?: string;
  total: number;
  perMember: { name: string; amount: number }[];
  payerSummary?: string;
  transfers?: { from: string; to: string; amount: number }[];
  /** Dòng nổi bật "số tiền cần thanh toán cho chủ tiệc" — ví dụ: "Tùng: 320.000 đ" */
  hostLine?: string;
  /** Số tài khoản nhận tiền (kèm tên chủ TK) */
  payAccount?: string;
}): string {
  const lines: string[] = [];
  lines.push(`🍻 Hôm nay nhậu gì — ${opts.outingName} — ${opts.billTitle}`);
  if (opts.place) lines.push(`📍 ${opts.place}`);
  lines.push(`💵 Tổng chi phí: ${opts.total.toLocaleString('vi-VN')} đ`);
  lines.push('');
  if (opts.hostLine) {
    lines.push(`💰 SỐ TIỀN CẦN THANH TOÁN CHO CHỦ TIỆC: ${opts.hostLine}`);
    lines.push('');
  }
  lines.push('Mỗi người chịu:');
  opts.perMember.forEach((m) => lines.push(`• ${m.name}: ${m.amount.toLocaleString('vi-VN')} đ`));
  if (opts.payerSummary) {
    lines.push('');
    lines.push(opts.payerSummary);
  }
  if (opts.payAccount) {
    lines.push('');
    lines.push(`💳 Chuyển khoản tới: ${opts.payAccount}`);
  }
  if (opts.transfers && opts.transfers.length > 0) {
    lines.push('');
    lines.push('Cách hoàn tiền:');
    opts.transfers.forEach((t) => lines.push(`• ${t.from} chuyển ${t.amount.toLocaleString('vi-VN')} đ cho ${t.to}`));
  }
  lines.push('');
  lines.push('— Tính bằng app "Hôm nay nhậu gì" 🍺');
  return lines.join('\n');
}
