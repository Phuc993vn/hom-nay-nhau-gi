/**
 * Client gọi dịch vụ AI nhận diện nguyên liệu.
 *
 * Bảo mật: app KHÔNG chứa API key của Claude. Ảnh được gửi tới một máy chủ trung gian
 * (Supabase Edge Function) do chính bạn triển khai; key chỉ nằm trong biến secret máy chủ.
 * Xem README.md mục "Bật AI nhận diện nguyên liệu".
 *
 * Kèm giới hạn lượt gọi mỗi ngày (mặc định 20) để kiểm soát chi phí.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

const DAILY_LIMIT_KEY = 'homnaynhaugi_ai_daily';
export const DAILY_AI_LIMIT = 20;

export function getAiEndpoint(): string | undefined {
  const url = process.env.EXPO_PUBLIC_AI_ENDPOINT;
  return url && url.startsWith('http') ? url : undefined;
}

export function isAiConfigured(): boolean {
  return getAiEndpoint() !== undefined;
}

async function getTodayUsage(): Promise<number> {
  try {
    const raw = await AsyncStorage.getItem(DAILY_LIMIT_KEY);
    if (!raw) return 0;
    const { day, count } = JSON.parse(raw) as { day: string; count: number };
    if (day !== new Date().toDateString()) return 0;
    return count;
  } catch {
    return 0;
  }
}

async function incrementUsage(): Promise<void> {
  const count = (await getTodayUsage()) + 1;
  AsyncStorage.setItem(DAILY_LIMIT_KEY, JSON.stringify({ day: new Date().toDateString(), count })).catch(() => {});
}

export async function getRemainingAiCalls(): Promise<number> {
  return Math.max(0, DAILY_AI_LIMIT - (await getTodayUsage()));
}

export type RecognizeResult = { ok: true; names: string[] } | { ok: false; error: string };

/** Gửi ảnh base64 tới endpoint AI, nhận về danh sách nguyên liệu tiếng Việt. */
export async function recognizeIngredients(photo: { base64: string; mediaType?: string }): Promise<RecognizeResult> {
  const endpoint = getAiEndpoint();
  if (!endpoint) {
    return { ok: false, error: 'Chưa cấu hình địa chỉ dịch vụ AI (EXPO_PUBLIC_AI_ENDPOINT).' };
  }

  const used = await getTodayUsage();
  if (used >= DAILY_AI_LIMIT) {
    return {
      ok: false,
      error: `Đã dùng hết ${DAILY_AI_LIMIT} lượt nhận diện AI hôm nay. Quay lại vào ngày mai — hoặc nhập nguyên liệu tay nhé!`,
    };
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30_000);
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ imageBase64: photo.base64, mediaType: photo.mediaType ?? 'image/jpeg' }),
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (res.status === 429) {
      return { ok: false, error: 'Dịch vụ AI đang quá tải hoặc hết hạn mức — thử lại sau ít phút.' };
    }
    if (res.status === 401 || res.status === 403) {
      return { ok: false, error: 'Dịch vụ AI từ chối truy cập — kiểm tra lại cấu hình máy chủ.' };
    }
    if (!res.ok) {
      return { ok: false, error: `Dịch vụ AI báo lỗi (${res.status}). Kiểm tra endpoint trong README.` };
    }

    const data = (await res.json()) as { names?: unknown };
    if (!Array.isArray(data.names)) {
      return { ok: false, error: 'Ảnh không nhận diện được nguyên liệu nào. Thử chụp gần và sáng hơn.' };
    }
    const names = data.names.filter((n): n is string => typeof n === 'string' && n.trim().length > 0);
    if (names.length === 0) {
      return { ok: false, error: 'Không thấy nguyên liệu nào trong ảnh. Thử ảnh khác hoặc nhập tay.' };
    }
    await incrementUsage();
    return { ok: true, names };
  } catch (e) {
    if (e instanceof Error && e.name === 'AbortError') {
      return { ok: false, error: 'Hết thời gian chờ AI (30 giây). Kiểm tra kết nối mạng rồi thử lại.' };
    }
    return { ok: false, error: 'Không kết nối được dịch vụ AI. Kiểm tra mạng và cấu hình endpoint.' };
  }
}
