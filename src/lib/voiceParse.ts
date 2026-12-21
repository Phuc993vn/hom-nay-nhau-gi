/**
 * Đọc "ghi món bằng giọng nói" — bó văn bản tiếng Việt thành danh sách món.
 * Ví dụ: "hai đĩa ốc xào, 3 chai bia và một xị rượu" →
 *   [{ qty: 2, unit: 'đĩa', name: 'ốc xào' }, { qty: 3, unit: 'chai', name: 'bia' }, { qty: 1, unit: 'xị', name: 'rượu' }]
 * Hàm thuần — dễ test.
 */

const NUM_WORDS: Record<string, number> = {
  một: 1, mot: 1,
  hai: 2,
  ba: 3,
  bốn: 4, bon: 4,
  năm: 5, nam: 5,
  sáu: 6, sau: 6,
  bảy: 7, bay: 7,
  tám: 8, tam: 8,
  chín: 9,
  mười: 10, muoi: 10,
  'một chục': 12,
  'một tá': 12,
  chục: 12,
  tá: 12,
};

const UNITS = [
  'đĩa', 'dia', 'cái', 'chai', 'ly', 'xị', 'xi', 'bình', 'lốc', 'phần', 'tô', 'bát', 'suất', 'cân', 'kg', 'ký', 'ki',
  'gói', 'bó', 'táy', 'thùng', 'khay', 'nồi', 'chảo', 'miếng', 'quả', 'con', 'bịch',
];

export interface ParsedOrderItem {
  qty: number;
  unit?: string;
  name: string;
}

function stripAccentsLow(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .toLowerCase();
}

/** Tách số lượng đứng đầu cụm: số chữ (một..mười, chục, tá) hoặc chữ số. */
function parseLeadingQty(tokens: string[]): { qty: number; consumed: number } | null {
  if (tokens.length === 0) return null;
  const first = tokens[0];
  if (/^\d+$/.test(first)) return { qty: parseInt(first, 10), consumed: 1 };
  const one = NUM_WORDS[stripAccentsLow(first)];
  if (one !== undefined) return { qty: one, consumed: 1 };
  return null;
}

function parseSegment(segment: string): ParsedOrderItem | null {
  const cleaned = segment.trim().replace(/\s+/g, ' ');
  if (!cleaned) return null;
  const tokens = cleaned.split(' ');
  let i = 0;
  let qty = 1;
  let unit: string | undefined;

  const leading = parseLeadingQty(tokens.slice(0, 3));
  if (leading) {
    qty = Math.max(1, Math.min(999, leading.qty));
    i = leading.consumed;
  }

  // Đơn vị ngay sau số lượng
  const nextLow = tokens[i] ? stripAccentsLow(tokens[i]) : '';
  const unitHit = UNITS.find((u) => stripAccentsLow(u) === nextLow);
  if (unitHit) {
    unit = unitHit;
    i += 1;
  }

  const name = tokens.slice(i).join(' ').trim();
  if (!name) return null;
  return { qty, unit, name };
}

/** Bó cả câu nói thành danh sách món. Tách cụm bằng dấu , ; hoặc từ "và". */
export function parseVoiceOrder(text: string): ParsedOrderItem[] {
  const normalized = text.replace(/[.!?]+/g, ',').replace(/\n/g, ',');
  const segments = normalized.split(/[,;]|\s+và\s+|\s+va\s+/i);
  const items: ParsedOrderItem[] = [];
  for (const seg of segments) {
    const item = parseSegment(seg);
    if (item) items.push(item);
  }
  return items;
}

/** Ghép thành ShoppingItem: qty + unit + name */
export function orderItemToQtyString(item: ParsedOrderItem): string {
  if (item.unit) return `${item.qty} ${item.unit}`;
  return item.qty > 1 ? `${item.qty}` : '';
}
