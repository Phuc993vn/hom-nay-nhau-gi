/**
 * Client gọi dịch vụ AI nhận diện nguyên liệu.
 *
 * 2 chế độ:
 * 1. MIỄN PHÍ (khuyến nghị): Gemini API của Google — gói Free không cần thẻ.
 *    Chỉ cần EXPO_PUBLIC_GEMINI_API_KEY (tạo tại aistudio.google.com/apikey).
 *    Lưu ý trung thực: key nằm trong app (web/APK) — gói free có hạn mức theo ngày,
 *    nếu bị lạm dụng chỉ cần tạo key mới thay vào .env.
 * 2. Qua máy chủ trung gian: EXPO_PUBLIC_AI_ENDPOINT (Supabase Edge Function + Anthropic) —
 *    khi muốn ẩn key hoàn toàn và trả phí theo dùng.
 *
 * Kèm giới hạn lượt gọi mỗi ngày (mặc định 20) để kiểm soát chi phí.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

const DAILY_LIMIT_KEY = 'homnaynhaugi_ai_daily';
export const DAILY_AI_LIMIT = 20;

const GEMINI_MODEL = process.env.EXPO_PUBLIC_GEMINI_MODEL ?? 'gemini-2.0-flash';

export function getGeminiKey(): string | undefined {
  const k = process.env.EXPO_PUBLIC_GEMINI_API_KEY;
  return k && k.length > 20 ? k : undefined;
}

export function getAiEndpoint(): string | undefined {
  const url = process.env.EXPO_PUBLIC_AI_ENDPOINT;
  return url && url.startsWith('http') ? url : undefined;
}

export function isAiConfigured(): boolean {
  return getGeminiKey() !== undefined || getAiEndpoint() !== undefined;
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

const RECOGNIZE_PROMPT = `Bạn là trợ lý bếp Việt Nam. Người dùng gửi ảnh nguyên liệu trong tủ lạnh hoặc chợ.
Liệt kê MỖI nguyên liệu nhìn thấy được, tên tiếng Việt thông dụng (ví dụ: "thịt bò", "rau muống", "trứng gà", "sả", "ớt", "tỏi").
Yêu cầu:
- Chỉ liệt kê những gì thực sự nhìn thấy, KHÔNG đoán thêm.
- Tên ngắn gọn, không mô tả, không số lượng.
- Nếu không thấy nguyên liệu nào, trả về danh sách rỗng.
- Trả lời ĐÚNG một JSON duy nhất dạng: {"names": ["tên 1", "tên 2"]}`;

/** Gọi Gemini API trực tiếp (miễn phí với gói Free của Google AI Studio). */
async function recognizeWithGemini(base64: string, mediaType: string): Promise<RecognizeResult> {
  const key = getGeminiKey()!;
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${key}`;
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30_000);
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: RECOGNIZE_PROMPT },
              { inline_data: { mime_type: mediaType, data: base64 } },
            ],
          },
        ],
        generationConfig: { temperature: 0.1, maxOutputTokens: 500 },
      }),
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (res.status === 429) {
      return { ok: false, error: 'Gemini đang quá tải hoặc hết hạn mức miễn phí hôm nay — thử lại sau ít phút.' };
    }
    if (res.status === 400 || res.status === 403) {
      return { ok: false, error: 'Gemini từ chối yêu cầu — kiểm tra lại API key trong .env (EXPO_PUBLIC_GEMINI_API_KEY).' };
    }
    if (!res.ok) {
      return { ok: false, error: `Gemini báo lỗi (${res.status}). Thử lại sau ít phút.` };
    }

    const data = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const text =
      data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('\n') ?? '';
    const match = text.match(/\{[\s\S]*\}/);
    if (!match) {
      return { ok: false, error: 'Không đọc được kết quả AI. Thử chụp ảnh khác hoặc nhập tay.' };
    }
    const parsed = JSON.parse(match[0]) as { names?: unknown };
    if (!Array.isArray(parsed.names)) {
      return { ok: false, error: 'Ảnh không nhận diện được nguyên liệu nào. Thử chụp gần và sáng hơn.' };
    }
    const names = parsed.names.filter((n): n is string => typeof n === 'string' && n.trim().length > 0);
    if (names.length === 0) {
      return { ok: false, error: 'Không thấy nguyên liệu nào trong ảnh. Thử ảnh khác hoặc nhập tay.' };
    }
    return { ok: true, names: names.slice(0, 25) };
  } catch (e) {
    if (e instanceof Error && e.name === 'AbortError') {
      return { ok: false, error: 'Hết thời gian chờ AI (30 giây). Kiểm tra kết nối mạng rồi thử lại.' };
    }
    return { ok: false, error: 'Không kết nối được Gemini. Kiểm tra mạng rồi thử lại.' };
  }
}

/** Gửi ảnh tới dịch vụ AI (ưu tiên Gemini miễn phí, có endpoint trung gian thì dùng endpoint). */
export async function recognizeIngredients(photo: { base64: string; mediaType?: string }): Promise<RecognizeResult> {
  const used = await getTodayUsage();
  if (used >= DAILY_AI_LIMIT) {
    return {
      ok: false,
      error: `Đã dùng hết ${DAILY_AI_LIMIT} lượt nhận diện AI hôm nay. Quay lại vào ngày mai — hoặc nhập nguyên liệu tay nhé!`,
    };
  }

  const endpoint = getAiEndpoint();
  const mediaType = photo.mediaType ?? 'image/jpeg';
  const names = await (async (): Promise<RecognizeResult> => {
    if (getGeminiKey()) return recognizeWithGemini(photo.base64, mediaType);
    if (endpoint) {
      // Chế độ qua máy chủ trung gian (Edge Function Anthropic)
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 30_000);
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ imageBase64: photo.base64, mediaType }),
          signal: controller.signal,
        });
        clearTimeout(timeout);
        if (res.status === 429) return { ok: false, error: 'Dịch vụ AI đang quá tải — thử lại sau ít phút.' };
        if (!res.ok) return { ok: false, error: `Dịch vụ AI báo lỗi (${res.status}).` };
        const data = (await res.json()) as { names?: unknown };
        if (!Array.isArray(data.names)) return { ok: false, error: 'Ảnh không nhận diện được nguyên liệu nào.' };
        const list = data.names.filter((n): n is string => typeof n === 'string' && n.trim().length > 0);
        return list.length > 0 ? { ok: true, names: list } : { ok: false, error: 'Không thấy nguyên liệu nào trong ảnh.' };
      } catch {
        return { ok: false, error: 'Không kết nối được dịch vụ AI. Kiểm tra mạng và cấu hình endpoint.' };
      }
    }
    return { ok: false, error: 'Chưa cấu hình AI. Cần EXPO_PUBLIC_GEMINI_API_KEY (miễn phí) hoặc EXPO_PUBLIC_AI_ENDPOINT.' };
  })();

  if (names.ok) await incrementUsage();
  return names;
}
