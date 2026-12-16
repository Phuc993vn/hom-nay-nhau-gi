/**
 * Bộ máy chia bill — LOGIC TÍNH TOÁN CHÍNH XÁC, không dùng AI, không dùng số thực.
 *
 * Nguyên tắc:
 * - Toàn bộ tính toán trên số nguyên đồng (VND).
 * - Tổng tiền phân bổ cho mọi người luôn BẰNG CHÍNH XÁC tổng bill
 *   (phần dư khi chia không hết được phân cho từng người đầu danh sách, mỗi người +1đ).
 * - Mọi trường hợp không hợp lệ trả về lỗi rõ ràng, không bao giờ trả kết quả sai.
 */

import { AUTO, type Allocation, type Bill, type ID, billTotal } from './types';

export type SplitResult =
  | { ok: true; amounts: Allocation; total: number }
  | { ok: false; error: string };

/** Chia đều total cho memberIds. Phần dư +1đ cho từng người đầu danh sách. */
export function splitEvenly(total: number, memberIds: ID[]): SplitResult {
  if (!Number.isFinite(total) || total < 0) return err('Tổng tiền không hợp lệ.');
  if (memberIds.length === 0) return err('Chưa có thành viên nào để chia tiền.');

  const n = memberIds.length;
  const base = Math.floor(total / n);
  const remainder = total - base * n; // 0..n-1
  const amounts: Allocation = {};
  memberIds.forEach((id, i) => {
    amounts[id] = base + (i < remainder ? 1 : 0);
  });
  return { ok: true, amounts, total };
}

/** Chia theo tỷ lệ phần trăm. Tổng tỷ lệ phải đúng 100%.
 *  Dùng phương pháp số dư lớn nhất (largest remainder) để tổng đúng bằng bill. */
export function splitByPercent(total: number, shares: Record<ID, number>, memberIds: ID[]): SplitResult {
  if (!Number.isFinite(total) || total < 0) return err('Tổng tiền không hợp lệ.');
  if (memberIds.length === 0) return err('Chưa có thành viên nào để chia tiền.');

  const sumPct = memberIds.reduce((s, id) => s + (shares[id] ?? 0), 0);
  if (sumPct !== 100) {
    return err(`Tổng tỷ lệ đang là ${sumPct}%, phải bằng đúng 100%.`);
  }
  for (const id of memberIds) {
    const p = shares[id] ?? 0;
    if (p < 0 || !Number.isInteger(p)) return err('Tỷ lệ mỗi người phải là số nguyên từ 0 đến 100.');
  }

  if (total === 0) {
    const amounts: Allocation = {};
    memberIds.forEach((id) => (amounts[id] = 0));
    return { ok: true, amounts, total };
  }

  // floor từng phần, sau đó phân số dư cho các phần có lẻ lớn nhất
  const floors: Record<ID, number> = {};
  const fracs: { id: ID; frac: number; index: number }[] = [];
  let sumFloor = 0;
  memberIds.forEach((id, index) => {
    const exact = (total * (shares[id] ?? 0)) / 100;
    const f = Math.floor(exact);
    floors[id] = f;
    sumFloor += f;
    fracs.push({ id, frac: exact - f, index });
  });
  let leftover = total - sumFloor;
  fracs.sort((a, b) => b.frac - a.frac || a.index - b.index);
  for (let i = 0; leftover > 0; i = (i + 1) % fracs.length) {
    floors[fracs[i].id] += 1;
    leftover -= 1;
  }
  return { ok: true, amounts: floors, total };
}

/** Chia với các số tiền cố định.
 *  fixedAmounts: id -> số tiền cố định (>=0). AUTO (-1) hoặc thiếu = chia đều phần còn lại.
 *  Quy ước: số cố định 0 đồng nghĩa "miễn trả".
 */
export function splitWithFixed(total: number, fixedAmounts: Record<ID, number>, memberIds: ID[]): SplitResult {
  if (!Number.isFinite(total) || total < 0) return err('Tổng tiền không hợp lệ.');
  if (memberIds.length === 0) return err('Chưa có thành viên nào để chia tiền.');

  let fixedSum = 0;
  const restIds: ID[] = [];
  for (const id of memberIds) {
    const v = fixedAmounts[id];
    if (v === undefined || v === AUTO) {
      restIds.push(id);
      continue;
    }
    if (!Number.isInteger(v) || v < 0) return err('Số tiền cố định phải là số nguyên không âm.');
    fixedSum += v;
  }

  if (fixedSum > total) {
    return err(
      `Tổng tiền cố định (${fixedSum.toLocaleString('vi-VN')} đ) đã vượt tổng bill (${total.toLocaleString('vi-VN')} đ).`,
    );
  }

  const remainder = total - fixedSum;
  if (restIds.length === 0) {
    if (remainder !== 0) {
      return err(
        `Còn ${remainder.toLocaleString('vi-VN')} đ chưa phân bổ nhưng không còn ai để chia phần còn lại.`,
      );
    }
    // Hoàn hảo: cố định đúng bằng tổng bill
    const amounts: Allocation = {};
    memberIds.forEach((id) => (amounts[id] = fixedAmounts[id]));
    return { ok: true, amounts, total };
  }

  const rest = splitEvenly(remainder, restIds);
  if (!rest.ok) return rest;
  const amounts: Allocation = {};
  memberIds.forEach((id) => {
    const v = fixedAmounts[id];
    amounts[id] = v === undefined || v === AUTO ? rest.amounts[id] : v;
  });
  return { ok: true, amounts, total };
}

/** Tính phân bổ cho một bill theo splitMode hiện tại. */
export function computeAllocation(bill: Bill): SplitResult {
  const total = billTotal(bill);
  switch (bill.splitMode) {
    case 'percent':
      return splitByPercent(total, bill.percentShares, bill.memberIds);
    case 'fixed':
      return splitWithFixed(total, bill.fixedAmounts, bill.memberIds);
    case 'even':
    default:
      return splitEvenly(total, bill.memberIds);
  }
}

/** Kiểm tra tổng các khoản đã phân bổ == tổng bill (phòng hộ, dùng trong test). */
export function allocationSum(amounts: Allocation): number {
  return Object.values(amounts).reduce((a, b) => a + b, 0);
}

function err(error: string): { ok: false; error: string } {
  return { ok: false, error };
}
