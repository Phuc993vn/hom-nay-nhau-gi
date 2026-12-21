/**
 * Kiểu dữ liệu chính của ứng dụng "Hôm nay nhậu gì".
 *
 * Mô hình dữ liệu:
 * - Outing (buổi đi chơi) chứa danh sách thành viên chung và nhiều Bill.
 * - Bill (hóa đơn của từng tăng) độc lập: thành viên, tiền, cách chia riêng.
 *   Người không tham gia tăng 2 không xuất hiện trong memberIds của Bill tăng 2,
 *   nên hóa đơn tăng 1 không bao giờ bị ảnh hưởng.
 */

export type ID = string;

export type SplitMode = 'even' | 'percent' | 'fixed';

/** Giá trị đặc biệt trong fixedAmounts: thành viên chưa nhập số cố định,
 *  sẽ được chia đều phần tiền còn lại. */
export const AUTO = -1;

export interface Member {
  id: ID;
  name: string;
}

export interface Outing {
  id: ID;
  /** Tên buổi nhậu, ví dụ "Nhậu cuối tuần" */
  name: string;
  /** Ngày giờ diễn ra (ISO string) */
  date: string;
  /** Tên quán / địa điểm buổi đầu */
  place?: string;
  note?: string;
  /** Cả buổi đã được thanh toán xong (chủ tiệc đã thu đủ) */
  settled?: boolean;
  /** Thời điểm đánh dấu đã thanh toán (ISO) */
  settledAt?: string;
  createdAt: string;
  /** Thành viên của buổi đi chơi — pool chung cho các tăng */
  members: Member[];
  /** Các hóa đơn theo thứ tự tăng: tăng 1, tăng 2, tăng 3... */
  billIds: ID[];
}

export interface Bill {
  id: ID;
  outingId: ID;
  /** Tăng thứ mấy: 1, 2, 3... */
  round: number;
  title: string;
  place?: string;
  /** Tổng tiền món */
  subtotal: number;
  /** Phí dịch vụ */
  serviceFee: number;
  /** Tiền tip */
  tip: number;
  /** Chi phí phát sinh khác */
  extra: number;
  note?: string;
  createdAt: string;
  /** Thành viên tham gia bill này (tập con của outing.members) */
  memberIds: ID[];
  splitMode: SplitMode;
  /** Chế độ percent: tỷ lệ từng người (0-100). Tổng phải đúng 100. */
  percentShares: Record<ID, number>;
  /** Chế độ fixed: số tiền cố định từng người; AUTO(-1) = chia phần còn lại; 0 = miễn. */
  fixedAmounts: Record<ID, number>;
  /** Số tiền mỗi người đã ứng/trả cho quán. Tổng có thể nhỏ hơn bill. */
  payerAmounts: Record<ID, number>;
  /** memberId -> đã thanh toán xong phần của mình ở bill này */
  settled: Record<ID, boolean>;
  /** Người nhận tiền cả nhóm (chủ tiệc). Mặc định: người trả nhiều nhất. */
  hostId?: ID;
  /** URI ảnh QR nhận tiền (bank/MoMo/ZaloPay...) do người dùng chọn */
  payQrUri?: string;
  /** Số tài khoản + tên chủ TK để người khác chuyển khoản */
  payAccount?: string;
}

export interface ShoppingItem {
  id: ID;
  name: string;
  qty: string;
  checked: boolean;
  createdAt: string;
}

/** Quán nhậu yêu thích — sổ quán của người dùng */
export interface Venue {
  id: ID;
  name: string;
  /** Địa chỉ / mô tả vị trí (tuỳ chọn) */
  address?: string;
  /** Điểm 1-5 sao */
  rating: number;
  /** Ghi chú kiểu "ốc sốt me ngon, tối đông sau 8h" */
  note?: string;
  /** Số lần đã nhậu ở đây */
  visits: number;
  /** Lần gần nhất ghé (ISO) */
  lastVisitAt?: string;
  createdAt: string;
}

/** Kết quả phân bổ tiền cho từng thành viên của một bill */
export type Allocation = Record<ID, number>;

export function billTotal(b: Pick<Bill, 'subtotal' | 'serviceFee' | 'tip' | 'extra'>): number {
  return b.subtotal + b.serviceFee + b.tip + b.extra;
}

/** Trạng thái tích hợp dịch vụ bên ngoài — hiển thị trung thực trong app */
export interface IntegrationStatus {
  aiVision: 'chua-cau-hinh' | 'da-cau-hinh';
  maps: 'chua-cau-hinh' | 'da-cau-hinh';
}
