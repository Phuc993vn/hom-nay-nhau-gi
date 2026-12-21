/**
 * Khối "Tài khoản" trong tab Cá nhân:
 * - Chưa cấu hình Supabase → hiện hướng dẫn, mọi chức năng khác vẫn dùng bình thường.
 * - Chưa đăng nhập → form email/mật khẩu (đăng nhập hoặc tạo tài khoản) + Google + Facebook.
 * - Đã đăng nhập → hiện email, nút đăng xuất.
 */

import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useRef, useState } from 'react';
import { Linking, Platform, Pressable, StyleSheet, View } from 'react-native';

import { Badge, Button, Card, ErrorBanner, InfoBanner, StyledInput, Th } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import {
  getSupabase,
  getCurrentSession,
  isAuthConfigured,
  onAuthChange,
  parseAuthUrl,
  sendPasswordReset,
  setNewPassword,
  signInEmail,
  signInWithProvider,
  signOut,
  signUpEmail,
  signUpQuick,
  type AuthProvider,
} from '@/lib/auth';
import { validateEmail, validatePassword } from '@/lib/validate';
import type { Session } from '@supabase/supabase-js';

export function AccountSection() {
  const { colors } = useTheme();
  const configured = isAuthConfigured();
  const [session, setSession] = useState<Session | null>(null);
  const [checking, setChecking] = useState(configured);

  const [mode, setMode] = useState<'sign-in' | 'sign-up' | 'quick' | 'forgot' | 'reset-new'>('sign-in');
  const [email, setEmail] = useState('');
  const [quickId, setQuickId] = useState('');
  const [password, setPassword] = useState('');
  const [password2, setPassword2] = useState('');
  const [changePw, setChangePw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const handledLinkRef = useRef(false);
  const oauthBusyRef = useRef(false);

  /** Khôi phục phiên từ token trong URL (Gmail/Facebook trên web quay về trang app). */
  const restoreSessionFromUrl = async (url: string) => {
    const parsed = parseAuthUrl(url);
    if (!parsed.accessToken || !parsed.refreshToken) return;
    const supabase = getSupabase();
    if (!supabase) return;
    const { error } = await supabase.auth.setSession({
      access_token: parsed.accessToken,
      refresh_token: parsed.refreshToken,
    });
    if (!error) setNotice('Đăng nhập thành công! Chào mừng bạn đến với Hôm Nay Nhậu Gì 🍻');
  };

  /** Link "đặt lại mật khẩu" trong email → hiện form đặt mật khẩu mới. */
  const completePasswordResetLink = async (url: string) => {
    const parsed = parseAuthUrl(url);
    if (!parsed.accessToken || !parsed.refreshToken) {
      if (parsed.error) setError('Link đặt lại mật khẩu không hợp lệ hoặc đã hết hạn. Gửi lại email thử nhé.');
      return;
    }
    const supabase = getSupabase();
    if (!supabase) return;
    await supabase.auth.setSession({ access_token: parsed.accessToken, refresh_token: parsed.refreshToken });
    setMode('reset-new');
    setNotice('Đã xác nhận qua email. Đặt mật khẩu mới cho tài khoản bên dưới.');
  };

  const submitChangePassword = async () => {
    setError(null);
    setNotice(null);
    const pwErr = validatePassword(password);
    if (pwErr) return setError(pwErr);
    if (password !== password2) return setError('Hai ô mật khẩu chưa giống nhau.');
    setBusy(true);
    const r = await setNewPassword(password);
    setBusy(false);
    if (!r.ok) return setError(r.error);
    setNotice('Đã đổi mật khẩu thành công!');
    setPassword('');
    setPassword2('');
    setChangePw(false);
  };

  useEffect(() => {
    if (!configured) return;
    getCurrentSession().then((s) => {
      setSession(s);
      setChecking(false);
    });
    const unsubscribe = onAuthChange((s) => setSession(s));
    return unsubscribe;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Trên máy: link "đặt lại mật khẩu" trong email mở lại app → hiện form đặt mật khẩu mới.
  // Khi đang chạy đăng nhập Gmail/Facebook (trình duyệt cũng quay về app scheme) thì bỏ qua.
  useEffect(() => {
    if (!configured || Platform.OS === 'web') return;
    const handle = (url: string | null | undefined) => {
      if (!url || handledLinkRef.current || oauthBusyRef.current) return;
      if (!url.includes('access_token')) return;
      handledLinkRef.current = true;
      void completePasswordResetLink(url);
    };
    void Linking.getInitialURL().then(handle);
    const sub = Linking.addEventListener('url', ({ url }) => handle(url));
    return () => sub.remove();
  }, [configured]);

  // Trên web: Gmail/Facebook hoặc link email quay về chính trang web → khôi phục phiên
  useEffect(() => {
    if (!configured || Platform.OS !== 'web') return;
    if (typeof window === 'undefined') return;
    if (!window.location.hash.includes('access_token')) return;
    const timer = setTimeout(() => {
      void restoreSessionFromUrl(window.location.href);
    }, 0);
    return () => clearTimeout(timer);
  }, [configured]);

  if (!configured) {
    return (
      <Card style={{ marginTop: Spacing.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Ionicons name="person-circle-outline" size={22} color={colors.textMuted} />
          <Th size="h3" weight="bold">
            Tài khoản
          </Th>
          <Badge text="Chưa cấu hình" tone="neutral" />
        </View>
        <Th size="body" color="secondary" style={{ marginTop: Spacing.md }}>
          App dùng đầy đủ mọi chức năng mà không cần tài khoản (dữ liệu lưu trên máy).
        </Th>
        <Th size="caption" color="secondary" style={{ marginTop: Spacing.md }}>
          Muốn bật đăng nhập email + Google + Facebook (miễn phí):
        </Th>
        <View style={{ marginTop: 6, gap: 6 }}>
          {[
            'Tạo project miễn phí tại supabase.com (không cần thẻ tín dụng).',
            'Chép URL và anon key vào file .env của dự án.',
            'Bật các nhà cung cấp trong Authentication → Providers.',
          ].map((s, i) => (
            <Th key={i} size="caption" color="muted">
              {i + 1}. {s}
            </Th>
          ))}
        </View>
        <Th size="caption" color="muted" style={{ marginTop: Spacing.md }}>
          Hướng dẫn chi tiết từng bước nằm trong README.md mục “Đăng nhập”.
        </Th>
      </Card>
    );
  }

  if (checking) {
    return (
      <Card style={{ marginTop: Spacing.md }}>
        <Th size="caption" color="secondary">
          Đang kiểm tra phiên đăng nhập...
        </Th>
      </Card>
    );
  }

  if (session) {
    const username = typeof session.user.user_metadata?.username === 'string' ? session.user.user_metadata.username : null;
    const email = session.user.email ?? 'Tài khoản';
    const provider = session.user.app_metadata?.provider ?? 'email';
    const isQuickId = Boolean(username) && email.endsWith('@quick.homnaynhaugi.app');
    const displayName = username ?? email;
    const providerLabel =
      provider === 'google' ? 'Google' : provider === 'facebook' ? 'Facebook' : isQuickId ? 'tài khoản nhanh' : 'email';
    return (
      <Card style={{ marginTop: Spacing.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={[styles.avatar, { backgroundColor: colors.primarySoft }]}>
            <Ionicons
              name={provider === 'google' ? 'logo-google' : provider === 'facebook' ? 'logo-facebook' : isQuickId ? 'person-outline' : 'mail-outline'}
              size={22}
              color={colors.primary}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Th size="body" weight="bold">
              {displayName}
            </Th>
            <Th size="caption" color="secondary">
              Đăng nhập qua {providerLabel}
            </Th>
          </View>
        </View>
        <Th size="caption" color="muted" style={{ marginTop: Spacing.md }}>
          Dữ liệu nhậu hiện vẫn lưu trên máy bạn. Đồng bộ đám mây giữa nhiều thiết bị sẽ mở ở phiên bản sau.
        </Th>
        {provider === 'email' ? (
          <Pressable
            onPress={() => {
              setChangePw((v) => !v);
              setError(null);
              setNotice(null);
              setPassword('');
              setPassword2('');
            }}
            style={{ alignItems: 'flex-start', marginTop: Spacing.md, paddingVertical: 4 }}
          >
            <Th size="caption" color="secondary">
              {changePw ? '▲ Đóng phần đổi mật khẩu' : 'Đổi mật khẩu'}
            </Th>
          </Pressable>
        ) : null}
        {changePw && provider === 'email' ? (
          <View style={{ marginTop: Spacing.md, gap: Spacing.md }}>
            <StyledInput
              placeholder="Mật khẩu mới (từ 6 ký tự)"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoComplete="new-password"
              icon="lock-closed-outline"
            />
            <StyledInput
              placeholder="Nhập lại mật khẩu mới"
              value={password2}
              onChangeText={setPassword2}
              secureTextEntry
              autoComplete="new-password"
              icon="lock-closed-outline"
            />
            <Button title="Lưu mật khẩu mới" icon="checkmark-outline" onPress={submitChangePassword} disabled={busy} />
          </View>
        ) : null}
        <Button
          title="Đăng xuất"
          variant="ghost"
          icon="log-out-outline"
          onPress={() => {
            setBusy(true);
            signOut().finally(() => setBusy(false));
          }}
          style={{ marginTop: Spacing.md }}
        />
      </Card>
    );
  }

  const submitEmail = async () => {
    setError(null);
    setNotice(null);
    const emailErr = validateEmail(email);
    if (emailErr) return setError(emailErr);
    const pwErr = validatePassword(password);
    if (pwErr) return setError(pwErr);
    setBusy(true);
    const r = mode === 'sign-in' ? await signInEmail(email, password) : await signUpEmail(email, password);
    setBusy(false);
    if (!r.ok) return setError(r.error);
    if ('needsEmailConfirm' in r && r.needsEmailConfirm) {
      setNotice('Đã tạo tài khoản! Kiểm tra hộp thư (cả Spam) để bấm liên kết xác nhận, rồi đăng nhập lại.');
      setPassword('');
    }
    // Đăng nhập thành công: session listener sẽ tự cập nhật giao diện
  };

  const submitQuick = async () => {
    setError(null);
    setNotice(null);
    const id = quickId.trim();
    if (!/^[a-zA-Z0-9_.]{3,20}$/.test(id)) {
      return setError('ID cần 3–20 ký tự, chỉ gồm chữ, số, dấu chấm hoặc gạch dưới (không khoảng trắng).');
    }
    const pwErr = validatePassword(password);
    if (pwErr) return setError(pwErr);
    if (password !== password2) return setError('Hai ô mật khẩu chưa giống nhau.');
    setBusy(true);
    const r = await signUpQuick(id, password);
    setBusy(false);
    if (!r.ok) return setError(r.error);
    // Tạo + đăng nhập thành công: session listener tự cập nhật giao diện
  };

  const submitForgot = async () => {
    setError(null);
    setNotice(null);
    const emailErr = validateEmail(email);
    if (emailErr) return setError(emailErr);
    setBusy(true);
    const r = await sendPasswordReset(email);
    setBusy(false);
    if (!r.ok) return setError(r.error);
    setNotice('Đã gửi email đặt lại mật khẩu! Mở hộp thư (cả Spam), bấm liên kết trong email để đặt mật khẩu mới.');
    setMode('sign-in');
  };

  const submitResetNew = async () => {
    setError(null);
    setNotice(null);
    const pwErr = validatePassword(password);
    if (pwErr) return setError(pwErr);
    if (password !== password2) return setError('Hai ô mật khẩu chưa giống nhau.');
    setBusy(true);
    const r = await setNewPassword(password);
    setBusy(false);
    if (!r.ok) return setError(r.error);
    setNotice('Đã đặt mật khẩu mới! Bây giờ có thể đăng nhập bằng mật khẩu này.');
    setPassword('');
    setPassword2('');
    setMode('sign-in');
  };

  const submitProvider = async (provider: AuthProvider) => {
    setError(null);
    setNotice(null);
    setBusy(true);
    oauthBusyRef.current = true; // trình duyệt đăng nhập quay về app scheme — bỏ qua Linking listener
    try {
      const r = await signInWithProvider(provider);
      if (!r.ok) setError(r.error);
    } finally {
      oauthBusyRef.current = false;
      setBusy(false);
    }
  };

  return (
    <Card style={{ marginTop: Spacing.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: Spacing.md }}>
        <Ionicons name="person-circle-outline" size={22} color={colors.primary} />
        <Th size="h3" weight="bold">
          {mode === 'sign-in'
            ? 'Đăng nhập'
            : mode === 'sign-up'
              ? 'Tạo tài khoản'
              : mode === 'quick'
                ? 'Tạo tài khoản nhanh'
                : mode === 'forgot'
                  ? 'Quên mật khẩu'
                  : 'Đặt mật khẩu mới'}
        </Th>
      </View>

      {error ? <ErrorBanner message={error} /> : null}
      {notice ? <InfoBanner message={notice} /> : null}

      {mode === 'reset-new' ? (
        <>
          <StyledInput
            placeholder="Mật khẩu mới (từ 6 ký tự)"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoComplete="new-password"
            icon="lock-closed-outline"
          />
          <View style={{ height: Spacing.md }} />
          <StyledInput
            placeholder="Nhập lại mật khẩu mới"
            value={password2}
            onChangeText={setPassword2}
            secureTextEntry
            autoComplete="new-password"
            icon="lock-closed-outline"
          />
          <Button title="Đặt mật khẩu mới" icon="checkmark-outline" onPress={submitResetNew} disabled={busy} style={{ marginTop: Spacing.md }} />
        </>
      ) : mode === 'quick' ? (
        <>
          <Th size="caption" color="secondary">
            Tạo tài khoản siêu tốc — chỉ cần ID và mật khẩu, không cần email.
          </Th>
          <View style={{ height: Spacing.md }} />
          <StyledInput
            placeholder="ID đăng nhập (VD: minhnhau)"
            value={quickId}
            onChangeText={setQuickId}
            autoCapitalize="none"
            autoComplete="username"
            icon="person-outline"
          />
          <View style={{ height: Spacing.md }} />
          <StyledInput
            placeholder="Mật khẩu (từ 6 ký tự)"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoComplete="new-password"
            icon="lock-closed-outline"
          />
          <View style={{ height: Spacing.md }} />
          <StyledInput
            placeholder="Nhập lại mật khẩu"
            value={password2}
            onChangeText={setPassword2}
            secureTextEntry
            autoComplete="new-password"
            icon="lock-closed-outline"
          />
          <Button title="Tạo nhanh tài khoản" icon="rocket-outline" onPress={submitQuick} disabled={busy} style={{ marginTop: Spacing.md }} />
          <Pressable
            onPress={() => {
              setMode('sign-in');
              setError(null);
              setNotice(null);
            }}
            style={{ alignItems: 'center', paddingVertical: 10 }}
          >
            <Th size="caption" color="secondary">← Đăng nhập cách khác</Th>
          </Pressable>
        </>
      ) : mode === 'forgot' ? (
        <>
          <StyledInput
            placeholder="Email bạn dùng để đăng ký"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            icon="mail-outline"
          />
          <Button title="Gửi email đặt lại mật khẩu" icon="paper-plane-outline" onPress={submitForgot} disabled={busy} style={{ marginTop: Spacing.md }} />
          <Pressable
            onPress={() => {
              setMode('sign-in');
              setError(null);
              setNotice(null);
            }}
            style={{ alignItems: 'center', paddingVertical: 10 }}
          >
            <Th size="caption" color="secondary">← Quay lại đăng nhập</Th>
          </Pressable>
        </>
      ) : (
        <>
          <StyledInput
            placeholder="Email (ví dụ: ten@gmail.com)"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            icon="mail-outline"
          />
          <View style={{ height: Spacing.md }} />
          <StyledInput
            placeholder="Mật khẩu (từ 6 ký tự)"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoComplete={mode === 'sign-in' ? 'password' : 'new-password'}
            icon="lock-closed-outline"
          />

          <Button
            title={mode === 'sign-in' ? 'Đăng nhập' : 'Tạo tài khoản'}
            icon="log-in-outline"
            onPress={submitEmail}
            disabled={busy}
            style={{ marginTop: Spacing.md }}
          />
          {mode === 'sign-in' ? (
            <Pressable
              onPress={() => {
                setMode('forgot');
                setError(null);
                setNotice(null);
                setPassword('');
              }}
              style={{ alignItems: 'center', paddingTop: 8 }}
            >
              <Th size="caption" color="secondary">Quên mật khẩu?</Th>
            </Pressable>
          ) : null}
          <Pressable
            onPress={() => {
              setMode(mode === 'sign-in' ? 'sign-up' : 'sign-in');
              setError(null);
              setNotice(null);
            }}
            style={{ alignItems: 'center', paddingVertical: 10 }}
          >
            <Th size="caption" color="secondary">
              {mode === 'sign-in' ? 'Chưa có tài khoản? Tạo tài khoản mới' : 'Đã có tài khoản? Đăng nhập'}
            </Th>
          </Pressable>

          <View style={styles.dividerRow}>
            <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
            <Th size="caption" color="muted">
              hoặc
            </Th>
            <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
          </View>

          <Button
            title="Đăng nhập bằng Gmail"
            icon="logo-google"
            variant="secondary"
            onPress={() => submitProvider('google')}
            disabled={busy}
          />
          <View style={{ height: Spacing.md }} />
          <Button
            title="Đăng nhập bằng Facebook"
            icon="logo-facebook"
            variant="secondary"
            onPress={() => submitProvider('facebook')}
            disabled={busy}
          />

          <View style={[styles.dividerRow, { marginVertical: Spacing.sm }]}>
            <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
            <Th size="caption" color="muted">
              hoặc
            </Th>
            <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
          </View>

          <Button
            title="⚡ Tạo tài khoản nhanh (chỉ cần ID + mật khẩu)"
            icon="rocket-outline"
            variant="ghost"
            onPress={() => {
              setMode('quick');
              setError(null);
              setNotice(null);
              setPassword('');
              setPassword2('');
            }}
            disabled={busy}
          />
        </>
      )}

      <Th size="caption" color="muted" style={{ marginTop: Spacing.md }}>
        Đăng nhập không bắt buộc — mọi dữ liệu vẫn lưu trên máy bạn.
      </Th>
    </Card>
  );
}

const styles = StyleSheet.create({
  avatar: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  dividerRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: Spacing.md },
  dividerLine: { flex: 1, height: 1 },
});
