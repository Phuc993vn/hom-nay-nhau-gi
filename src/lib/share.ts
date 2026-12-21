/**
 * Chia sẻ văn bản ra Zalo/Messenger/SMS... — dùng Share API của hệ điều hành,
 * web thì ưu tiên Web Share API, không có thì copy vào clipboard.
 */

import { Platform, Share } from 'react-native';

import type { Recipe } from '../data/recipes';

export type ShareResult = 'shared' | 'copied' | 'failed';

export async function shareText(title: string, message: string): Promise<ShareResult> {
  if (Platform.OS === 'web') {
    try {
      const nav = navigator as Navigator & {
        share?: (d: { title?: string; text?: string }) => Promise<void>;
        clipboard?: { writeText?: (t: string) => Promise<void> };
      };
      if (typeof nav.share === 'function') {
        await nav.share({ title, text: message });
        return 'shared';
      }
      if (typeof nav.clipboard?.writeText === 'function') {
        await nav.clipboard.writeText(message);
        return 'copied';
      }
      return 'failed';
    } catch {
      return 'failed';
    }
  }
  try {
    await Share.share({ message });
    return 'shared';
  } catch {
    return 'failed';
  }
}

/** Tin nhắn nhắc trả tiền gửi cho 1 người trong bill. */
export function buildReminderText(opts: {
  name: string;
  amount: number;
  outingName: string;
  hostName: string;
  payAccount?: string;
  hasQr?: boolean;
}): string {
  const lines: string[] = [];
  lines.push(`💸 ${opts.name} ơi — còn thiếu ${opts.amount.toLocaleString('vi-VN')} đ tiền nhậu "${opts.outingName}"!`);
  lines.push('');
  lines.push(`Bạn chuyển cho ${opts.hostName} nhé:`);
  if (opts.payAccount) lines.push(`💳 ${opts.payAccount}`);
  if (opts.hasQr) lines.push('📲 Mở app "Hôm nay nhậu gì" → xem ảnh QR trong bill.');
  lines.push('');
  lines.push('Chuyển xong báo chủ tiệc một tiếng để app ghi nha 🍻');
  return lines.join('\n');
}

/** Tin nhắn chia sẻ 1 món nhậu/gợi ý. */
export function buildDishShareText(recipe: Recipe): string {
  const lines: string[] = [];
  lines.push(`${recipe.emoji} ${recipe.name} — ${recipe.region}`);
  lines.push('');
  lines.push(recipe.intro);
  lines.push('');
  const essentials = recipe.ingredients
    .filter((i) => i.essential)
    .slice(0, 4)
    .map((i) => i.name);
  if (essentials.length) lines.push(`🛒 Nguyên liệu chính: ${essentials.join(', ')}`);
  lines.push(`⏱ ${recipe.prepMinutes + recipe.cookMinutes} phút • ${recipe.difficulty} • ~${recipe.costPerServing.toLocaleString('vi-VN')} đ/người`);
  lines.push('');
  lines.push('👉 Xem công thức đầy đủ trong app "Hôm nay nhậu gì" 🍺');
  lines.push('https://phuc993vn.github.io/hom-nay-nhau-gi/');
  return lines.join('\n');
}
