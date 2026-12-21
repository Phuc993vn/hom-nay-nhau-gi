/**
 * Supabase Edge Function: nhận diện nguyên liệu món nhậu từ ảnh.
 *
 * Triển khai (xem README.md mục "Bật AI"):
 *   supabase secrets set ANTHROPIC_API_KEY=sk-ant-...
 *   supabase functions deploy recognize-ingredients
 *   → Dán URL hàm vào file .env của app: EXPO_PUBLIC_AI_ENDPOINT=https://<project>.functions.supabase.co/recognize-ingredients
 *
 * API key Claude chỉ nằm trong secret máy chủ — không bao giờ gửi xuống app.
 */

import Anthropic from 'npm:@anthropic-ai/sdk';
import { CORS_HEADERS, json } from '../_shared/cors.ts';

// Claude Haiku — model rẻ nhất nhà Anthropic, đủ giỏi để "nhìn ảnh liệt kê nguyên liệu".
// Chi phí ~0.001-0.003 USD/lần nhận diện (khoảng 30-90 đ Việt Nam) — rẻ hơn Opus gần 10 lần.
const MODEL = 'claude-haiku-5-5';

const SYSTEM_PROMPT = `Bạn là trợ lý bếp Việt Nam. Người dùng gửi ảnh nguyên liệu trong tủ lạnh hoặc chợ.
Nhiệm vụ: liệt kê MỖI nguyên liệu nhìn thấy được, tên tiếng Việt thông dụng (ví dụ: "thịt bò", "rau muống", "trứng gà", "sả", "ớt", "tỏi").
Yêu cầu:
- Chỉ liệt kê những gì thực sự nhìn thấy, KHÔNG đoán thêm.
- Tên ngắn gọn, không mô tả, không số lượng.
- Nếu không thấy nguyên liệu nào, trả về danh sách rỗng.
- Trả lời ĐÚNG một JSON duy nhất dạng: {"names": ["tên 1", "tên 2"]}`;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS_HEADERS });
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);

  try {
    const { imageBase64, mediaType } = await req.json();
    if (typeof imageBase64 !== 'string' || imageBase64.length < 100) {
      return json({ error: 'invalid_image' }, 400);
    }
    const mt = mediaType === 'image/png' ? 'image/png' : 'image/jpeg';

    const client = new Anthropic(); // đọc ANTHROPIC_API_KEY từ môi trường secret
    const response = await client.messages.create({
      model: MODEL,
      max_tokens: 1024,
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: 'user',
          content: [
            { type: 'image', source: { type: 'base64', media_type: mt, data: imageBase64 } },
            { type: 'text', text: 'Nguyên liệu trong ảnh này là những gì? Trả về JSON như hướng dẫn.' },
          ],
        },
      ],
    });

    if (response.stop_reason === 'refusal') {
      return json({ error: 'content_refused' }, 422);
    }

    const text = response.content
      .filter((b): b is Anthropic.TextBlock => b.type === 'text')
      .map((b) => b.text)
      .join('\n');

    // Trích JSON từ câu trả lời (phòng khi model bọc trong ```json ... ```)
    let names: string[] = [];
    const match = text.match(/\{[\s\S]*\}/);
    if (match) {
      try {
        const parsed = JSON.parse(match[0]) as { names?: unknown };
        if (Array.isArray(parsed.names)) {
          names = parsed.names.filter((n): n is string => typeof n === 'string' && n.trim().length > 0).slice(0, 25);
        }
      } catch {
        // JSON hỏng — trả mảng rỗng, client sẽ hiện thông báo phù hợp
      }
    }

    return json({ names });
  } catch (err) {
    if (err instanceof Anthropic.RateLimitError) return json({ error: 'rate_limited' }, 429);
    if (err instanceof Anthropic.AuthenticationError) return json({ error: 'bad_key' }, 500);
    console.error('recognize-ingredients failed:', err);
    return json({ error: 'internal' }, 500);
  }
});
