/** Định dạng tiền tệ & tiện ích hiển thị tiếng Việt. */

/** 2400000 -> "2.400.000 ₫" (không phụ thuộc Intl, chạy ổn trên Hermes) */
export function formatVND(n: number): string {
  const sign = n < 0 ? '-' : '';
  const s = Math.round(Math.abs(n)).toString();
  return sign + s.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' ₫';
}

/** 2400000 -> "2,4tr", 400000 -> "400k", 15500 -> "15,5k" */
export function formatShort(n: number): string {
  const abs = Math.abs(n);
  if (abs >= 1_000_000_000) return trimZero(n / 1_000_000_000) + ' tỷ';
  if (abs >= 1_000_000) return trimZero(n / 1_000_000) + 'tr';
  if (abs >= 1_000) return trimZero(n / 1_000) + 'k';
  return String(Math.round(n));
}

function trimZero(v: number): string {
  const r = Math.round(v * 10) / 10;
  return r.toString().replace('.', ',');
}

/** "2.400.000" hoặc "2400000" -> 2400000. Bỏ mọi ký tự không phải số. */
export function parseMoneyInput(s: string): number {
  const digits = s.replace(/[^\d]/g, '');
  if (!digits) return 0;
  return parseInt(digits, 10);
}

/** Chuẩn hoá số phút thành chuỗi dễ đọc: 90 -> "1 giờ 30 phút" */
export function formatMinutes(min: number): string {
  if (min < 60) return `${min} phút`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m === 0 ? `${h} giờ` : `${h} giờ ${m} phút`;
}

/** Bỏ dấu tiếng Việt, thường hoá — dùng để so khớp nguyên liệu. */
export function normalizeVi(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/\s+/g, ' ')
    .trim();
}

const WEEKDAYS = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];

/** ISO string -> "Thứ bảy, 20/12/2025 19:30" (giờ địa phương) */
export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const wd = WEEKDAYS[d.getDay()];
  const p = (x: number) => String(x).padStart(2, '0');
  return `${wd}, ${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

export function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const p = (x: number) => String(x).padStart(2, '0');
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()}`;
}

/** Tạo id ngắn duy nhất trong đủ mức cho app local */
export function genId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

/** Định lượng theo khẩu phần: 300g x 1.5 -> "450"; 1 muỗng x 1.5 -> "1,5" */
export function scaleQty(qty: number, factor: number): string {
  const v = qty * factor;
  const r = Math.round(v * 10) / 10;
  if (Number.isInteger(r)) return String(r);
  return String(r).replace('.', ',');
}
