/**
 * Đăng nhập bằng Supabase Auth — email/mật khẩu, Google (Gmail), Facebook.
 *
 * Nguyên tắc: app dùng được đầy đủ KHÔNG cần đăng nhập (dữ liệu lưu trên máy).
 * Chỉ khi bạn cấu hình Supabase (xem README mục "Đăng nhập") thì phần tài khoản mới bật.
 * Anon key là khoá công khai, an toàn khi đi kèm app — dữ liệu được bảo vệ bằng RLS phía Supabase.
 */

import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type Session, type SupabaseClient } from '@supabase/supabase-js';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { Platform } from 'react-native';

export type AuthProvider = 'google' | 'facebook';

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

export function isAuthConfigured(): boolean {
  return Boolean(
    SUPABASE_URL && SUPABASE_URL.startsWith('http') && SUPABASE_ANON_KEY && SUPABASE_ANON_KEY.length > 20,
  );
}

let client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient | null {
  if (!isAuthConfigured()) return null;
  if (!client) {
    client = createClient(SUPABASE_URL!, SUPABASE_ANON_KEY!, {
      auth: {
        storage: {
          getItem: async (key: string) => await AsyncStorage.getItem(key),
          setItem: async (key: string, value: string) => {
            await AsyncStorage.setItem(key, value);
          },
          removeItem: async (key: string) => {
            await AsyncStorage.removeItem(key);
          },
        },
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    });
  }
  return client;
}

// ---------- Email / mật khẩu ----------

export type EmailAuthResult =
  | { ok: true; needsEmailConfirm?: boolean }
  | { ok: false; error: string };

export async function signUpEmail(email: string, password: string): Promise<EmailAuthResult> {
  const supabase = getSupabase();
  if (!supabase) return { ok: false, error: NOT_CONFIGURED_MSG };
  try {
    const { data, error } = await supabase.auth.signUp({ email: email.trim(), password });
    if (error) return { ok: false, error: viAuthError(error.message) };
    if (data.session) return { ok: true }; // bật nhanh: tạo xong đăng nhập luôn
    return { ok: true, needsEmailConfirm: true }; // Supabase đang bật xác nhận email
  } catch {
    return { ok: false, error: 'Không kết nối được máy chủ tài khoản. Kiểm tra mạng rồi thử lại.' };
  }
}

export async function signInEmail(email: string, password: string): Promise<EmailAuthResult> {
  const supabase = getSupabase();
  if (!supabase) return { ok: false, error: NOT_CONFIGURED_MSG };
  try {
    const { error } = await supabase.auth.signInWithPassword({ email: idToEmail(email), password });
    if (error) return { ok: false, error: viAuthError(error.message) };
    return { ok: true };
  } catch {
    return { ok: false, error: 'Không kết nối được máy chủ tài khoản. Kiểm tra mạng rồi thử lại.' };
  }
}

// ---------- Tài khoản nhanh: chỉ cần ID + mật khẩu ----------

/**
 * Supabase bắt buộc định danh là email — với tài khoản nhanh theo ID,
 * ghép ID thành email ẩn `id@quick.homnaynhaugi.app`. Người dùng chỉ thấy ID.
 * Nếu ô nhập đã là email thật (có @) thì giữ nguyên.
 */
export function idToEmail(id: string): string {
  const clean = id.trim().toLowerCase();
  if (clean.includes('@')) return clean;
  return `${clean}@quick.homnaynhaugi.app`;
}

export type QuickSignupResult =
  | { ok: true }
  | { ok: false; error: string; idTaken?: boolean };

/** Tạo tài khoản nhanh: chỉ cần ID (3-20 ký tự, không khoảng trắng) + mật khẩu. */
export async function signUpQuick(id: string, password: string): Promise<QuickSignupResult> {
  const supabase = getSupabase();
  if (!supabase) return { ok: false, error: NOT_CONFIGURED_MSG };
  const username = id.trim().toLowerCase();
  const email = idToEmail(username);
  try {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { username, auth_kind: 'quick-id' } },
    });
    if (error) {
      if (/user already registered|already been registered/i.test(error.message)) {
        return { ok: false, error: 'ID này đã có người dùng — chọn ID khác nhé.', idTaken: true };
      }
      return { ok: false, error: viAuthError(error.message) };
    }
    if (!data.session) {
      // Supabase đang bật "Confirm email" — tài khoản ID không nhận được thư xác nhận.
      return {
        ok: false,
        error:
          'Chủ app cần tắt mục "Confirm email" trong Supabase (Authentication → Sign In / Providers → Email) để tạo tài khoản nhanh bằng ID hoạt động.',
      };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: 'Không kết nối được máy chủ tài khoản. Kiểm tra mạng rồi thử lại.' };
  }
}

// ---------- Google / Facebook ----------

/** URL trong app để Supabase quay về sau khi mở link email / OAuth. */
export function appAuthRedirectUrl(): string {
  if (Platform.OS === 'web') {
    try {
      return `${window.location.origin}/`;
    } catch {
      return '/';
    }
  }
  return Linking.createURL('/'); // exp://<ip>:8081 (Expo Go) hoặc homnaynhaugi:// (app cài đặt)
}

/** Gửi email "đặt lại mật khẩu" — link trong thư mở lại app để đặt mật khẩu mới. */
export async function sendPasswordReset(email: string): Promise<EmailAuthResult> {
  const supabase = getSupabase();
  if (!supabase) return { ok: false, error: NOT_CONFIGURED_MSG };
  try {
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: appAuthRedirectUrl() });
    if (error) return { ok: false, error: viAuthError(error.message) };
    return { ok: true };
  } catch {
    return { ok: false, error: 'Không kết nối được máy chủ tài khoản. Kiểm tra mạng rồi thử lại.' };
  }
}

/** Đặt mật khẩu mới (đang có phiên, hoặc sau khi bấm link đặt lại mật khẩu). */
export async function setNewPassword(password: string): Promise<EmailAuthResult> {
  const supabase = getSupabase();
  if (!supabase) return { ok: false, error: NOT_CONFIGURED_MSG };
  try {
    const { error } = await supabase.auth.updateUser({ password });
    if (error) return { ok: false, error: viAuthError(error.message) };
    return { ok: true };
  } catch {
    return { ok: false, error: 'Không đặt được mật khẩu mới. Kiểm tra mạng rồi thử lại.' };
  }
}

export interface ParsedAuthUrl {
  accessToken?: string;
  refreshToken?: string;
  error?: string;
}

/** Đọc token từ link Supabase quay về app (#access_token=... hoặc ?access_token=...). */
export function parseAuthUrl(rawUrl: string): ParsedAuthUrl {
  try {
    const url = decodeURIComponent(rawUrl);
    const hashIdx = url.indexOf('#');
    const qIdx = url.indexOf('?');
    const raw = hashIdx >= 0 ? url.substring(hashIdx + 1) : qIdx >= 0 ? url.substring(qIdx + 1) : '';
    const params = new URLSearchParams(raw);
    const accessToken = params.get('access_token') ?? undefined;
    const refreshToken = params.get('refresh_token') ?? undefined;
    if (!accessToken || !refreshToken) {
      const errDesc = params.get('error_description') ?? params.get('error') ?? undefined;
      return { error: errDesc };
    }
    return { accessToken, refreshToken };
  } catch {
    return { error: 'Link không hợp lệ' };
  }
}

export async function signInWithProvider(provider: AuthProvider): Promise<EmailAuthResult> {
  const supabase = getSupabase();
  if (!supabase) return { ok: false, error: NOT_CONFIGURED_MSG };
  const providerLabel = provider === 'google' ? 'Google (Gmail)' : 'Facebook';
  try {
    const redirectTo = appAuthRedirectUrl();
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo, skipBrowserRedirect: true },
    });
    if (error) {
      if (/not enabled|disabled/i.test(error.message)) {
        return {
          ok: false,
          error: `Đăng nhập ${providerLabel} chưa được bật trong Supabase (mục Authentication → Providers). Hướng dẫn trong README.`,
        };
      }
      return { ok: false, error: `Không khởi tạo được đăng nhập ${providerLabel}: ${error.message}` };
    }
    if (!data?.url) return { ok: false, error: 'Không tạo được liên kết đăng nhập.' };

    const res = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
    if (res.type !== 'success' || !('url' in res) || !res.url) {
      return { ok: false, error: 'Bạn đã đóng cửa sổ đăng nhập.' };
    }

    // Supabase trả session qua fragment (#access_token=...) theo luồng implicit
    const parsed = parseAuthUrl(res.url);
    if (!parsed.accessToken || !parsed.refreshToken) {
      return {
        ok: false,
        error: parsed.error
          ? `Đăng nhập không thành công: ${parsed.error}`
          : 'Không nhận được phiên đăng nhập. Kiểm tra Redirect URLs trong Supabase đã chứa liên kết ứng dụng (README).',
      };
    }
    const { error: setErr } = await supabase.auth.setSession({
      access_token: parsed.accessToken,
      refresh_token: parsed.refreshToken,
    });
    if (setErr) return { ok: false, error: 'Đăng nhập thất bại: ' + setErr.message };
    return { ok: true };
  } catch {
    return { ok: false, error: `Không mở được trang đăng nhập ${providerLabel}. Kiểm tra mạng rồi thử lại.` };
  }
}

// ---------- Phiên làm việc ----------

export async function getCurrentSession(): Promise<Session | null> {
  const supabase = getSupabase();
  if (!supabase) return null;
  try {
    const { data } = await supabase.auth.getSession();
    return data.session ?? null;
  } catch {
    return null;
  }
}

/** Đăng ký theo dõi thay đổi phiên; trả về hàm huỷ đăng ký. */
export function onAuthChange(callback: (session: Session | null) => void): () => void {
  const supabase = getSupabase();
  if (!supabase) return () => {};
  const { data } = supabase.auth.onAuthStateChange((_event, session) => callback(session));
  return () => data.subscription.unsubscribe();
}

export async function signOut(): Promise<void> {
  const supabase = getSupabase();
  if (!supabase) return;
  try {
    await supabase.auth.signOut();
  } catch {
    // Đăng xuất offline: xoá phiên nội bộ vẫn đủ dùng
  }
}

// ---------- Thông báo lỗi tiếng Việt ----------

const NOT_CONFIGURED_MSG =
  'Đăng nhập chưa cấu hình: cần project Supabase miễn phí và 2 biến môi trường (EXPO_PUBLIC_SUPABASE_URL, EXPO_PUBLIC_SUPABASE_ANON_KEY). Hướng dẫn trong README.';

function viAuthError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes('invalid login credentials')) return 'Email hoặc mật khẩu chưa đúng.';
  if (m.includes('email not confirmed')) return 'Bạn cần xác nhận email trước (kiểm tra hộp thư, cả thư mục Spam).';
  if (m.includes('user already registered')) return 'Email này đã có tài khoản — hãy đăng nhập thay vì tạo mới.';
  if (m.includes('rate limit')) return 'Gửi quá nhiều lần trong lúc này, đợi ít phút rồi thử lại nhé.';
  if (m.includes('password')) return 'Mật khẩu cần ít nhất 6 ký tự.';
  if (m.includes('signup requires a valid password') || m.includes('valid email')) return 'Email hoặc mật khẩu chưa hợp lệ.';
  return message;
}
