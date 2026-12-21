/**
 * Client gọi dịch vụ AI nhận diện nguyên liệu — MIỄN PHÍ qua các nhà cung cấp:
 *
 * 1. Gemini API (Google AI Studio) — EXPO_PUBLIC_GEMINI_API_KEY (aistudio.google.com/apikey)
 * 2. OpenRouter — EXPO_PUBLIC_OPENROUTER_API_KEY (openrouter.ai, đăng nhập Google, miễn phí
 *    với model ":free" như google/gemma-4-31b-it) — dùng khi AI Studio bị chặn tạo key.
 * 3. Qua máy chủ trung gian — EXPO_PUBLIC_AI_ENDPOINT (Edge Function + Anthropic).
 *
 * Kèm giới hạn lượt gọi mỗi ngày (mặc định 20).
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

const DAILY_LIMIT_KEY = 'homnaynhaugi_ai_daily';
export const DAILY_AI_LIMIT = 20;

const GEMINI_MODEL = process.env.EXPO_PUBLIC_GEMINI_MODEL ?? 'gemini-2.0-flash';
const OPENROUTER_MODELS = [
  process.env.EXPO_PUBLIC_OPENROUTER_MODEL,
  'google/gemma-4-31b-it:free',
  'google/gemma-4-26b-a4b-it:free',
  'nvidia/nemotron-3.5-super-vl:free',
].filter((m): m is string => Boolean(m));

export function getGeminiKey(): string | undefined {
  const k = process.env.EXPO_PUBLIC_GEMINI_API_KEY;
  return k && k.length > 20 ? k : undefined;
}

export function getOpenRouterKey(): string | undefined {
  const k = process.env.EXPO_PUBLIC_OPENROUTER_API_KEY;
  return k && k.startsWith('sk-or-') ? k : undefined;
}

const AI_KEY_STORAGE = 'homnaynhaugi_ai_openrouter_key';

/** Người dùng tự dán key trong app — lưu trên máy (không nằm trong bundle, GitHub không chặn). */
export async function saveOpenRouterKey(key: string): Promise<void> {
  await AsyncStorage.setItem(AI_KEY_STORAGE, key.trim());
}

export async function clearOpenRouterKey(): Promise<void> {
  await AsyncStorage.removeItem(AI_KEY_STORAGE);
}

/** Key ưu tiên: biến môi trường (nếu có) → key người dùng dán trong app. */
export async function resolveOpenRouterKey(): Promise<string | undefined> {
  const envKey = getOpenRouterKey();
  if (envKey) return envKey;
  try {
    const k = await AsyncStorage.getItem(AI_KEY_STORAGE);
    return k && k.startsWith('sk-or-') && k.length > 30 ? k : undefined;
  } catch {
    return undefined;
  }
}

/** Đã sẵn sàng dùng AI chưa — kể cả key người dùng dán. */
export async function isAiReady(): Promise<boolean> {
  if (isAiConfigured()) return true;
  return Boolean(await resolveOpenRouterKey());
}

export function getAiEndpoint(): string | undefined {
  const url = process.env.EXPO_PUBLIC_AI_ENDPOINT;
  return url && url.startsWith('http') ? url : undefined;
}

export function isAiConfigured(): boolean {
  return getGeminiKey() !== undefined || getOpenRouterKey() !== undefined || getAiEndpoint() !== undefined;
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

function parseNamesFromText(text: string): string[] {
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) return [];
  try {
    const parsed = JSON.parse(match[0]) as { names?: unknown };
    if (!Array.isArray(parsed.names)) return [];
    return parsed.names.filter((n): n is string => typeof n === 'string' && n.trim().length > 0).slice(0, 25);
  } catch {
    return [];
  }
}

/** Gọi OpenRouter (model ":free" nhìn ảnh — OpenAI-compatible). */
async function recognizeWithOpenRouter(base64: string, mediaType: string, key: string): Promise<RecognizeResult> {
  let lastError = 'OpenRouter không phản hồi.';
  for (const model of OPENROUTER_MODELS) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 45_000);
      const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${key}`,
        },
        body: JSON.stringify({
          model,
          messages: [
            {
              role: 'user',
              content: [
                { type: 'text', text: RECOGNIZE_PROMPT },
                { type: 'image_url', image_url: { url: `data:${mediaType};base64,${base64}` } },
              ],
            },
          ],
          max_tokens: 400,
        }),
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (res.status === 429) {
        lastError = 'Model miễn phí đang đông người dùng — thử lại sau ít phút hoặc vào giờ vắng (sáng sớm/đêm khuya).';
        continue;
      }
      if (res.status === 404) {
        lastError = `Model ${model} không còn miễn phí — thử model khác.`;
        continue;
      }
      if (!res.ok) {
        lastError = `OpenRouter báo lỗi (${res.status}). Thử lại sau ít phút.`;
        continue;
      }

      const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
      const text = data.choices?.[0]?.message?.content ?? '';
      const names = parseNamesFromText(text);
      if (names.length === 0) {
        return { ok: false, error: 'Không thấy nguyên liệu nào trong ảnh. Thử ảnh khác hoặc nhập tay.' };
      }
      return { ok: true, names };
    } catch (e) {
      if (e instanceof Error && e.name === 'AbortError') {
        lastError = 'Hết thời gian chờ AI (45 giây). Thử lại nhé.';
        continue;
      }
      lastError = 'Không kết nối được OpenRouter. Kiểm tra mạng rồi thử lại.';
    }
  }
  return { ok: false, error: lastError };
}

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
    const orKey = await resolveOpenRouterKey();
    if (orKey) return recognizeWithOpenRouter(photo.base64, mediaType, orKey);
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
