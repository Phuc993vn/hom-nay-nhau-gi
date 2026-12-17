/** Bộ thành phần UI dùng chung của "Hôm nay nhậu gì". */

import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Spacing } from '@/constants/theme';
import { setVibe, setWatermarkLevel, useTheme } from '@/hooks/use-theme';
import { formatVND, parseMoneyInput } from '@/lib/format';
import { ThemedBackground, type ScreenVariant } from '@/components/ThemedBackground';
import { VIBE_OPTIONS, WATERMARK_LEVELS } from '@/theme/vibes';

/** Thanh đổi Vibe + độ rõ ảnh chìm — hiển thị cố định trên đầu mọi màn hình */
export function VibeSwitcherBar() {
  const { colors, vibe, watermark } = useTheme();
  return (
    <View style={{ paddingHorizontal: 14, paddingTop: 8, paddingBottom: 2, gap: 6 }}>
      <View
        style={[
          styles.vibeBarRow,
          { backgroundColor: colors.card, borderColor: colors.border }
        ]}
      >
        {VIBE_OPTIONS.map((opt) => {
          const active = vibe === opt.id;
          return (
            <Pressable
              key={opt.id}
              onPress={() => setVibe(opt.id)}
              style={[
                styles.vibeChip,
                active && { backgroundColor: colors.primary, borderColor: colors.primary }
              ]}
            >
              <Text style={{ fontSize: 11 }}>{opt.icon}</Text>
              <Text
                numberOfLines={1}
                style={{
                  fontSize: 10.5,
                  fontWeight: '800',
                  color: active ? '#140E0A' : colors.textMuted
                }}
              >
                {opt.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <View
        style={[
          styles.vibeBarRow2,
          { backgroundColor: colors.card, borderColor: colors.border }
        ]}
      >
        <Text style={{ fontSize: 10.5, fontWeight: '700', color: colors.textMuted }}>
          Độ rõ ảnh chìm:
        </Text>
        <View style={{ flexDirection: 'row', gap: 4 }}>
          {WATERMARK_LEVELS.map((lvl) => {
            const active = watermark === lvl.id;
            return (
              <Pressable
                key={lvl.id}
                onPress={() => setWatermarkLevel(lvl.id)}
                style={[
                  styles.wmChip,
                  active && { backgroundColor: colors.primarySoft, borderColor: colors.primary }
                ]}
              >
                <Text
                  style={{
                    fontSize: 10.5,
                    fontWeight: '800',
                    color: active ? colors.primary : colors.textMuted
                  }}
                >
                  {lvl.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}

/** Bọc màn hình: nền chủ đề (tuỳ chọn) + thanh đổi vibe + ScrollView + căn giữa nội dung trên máy to */
export function Screen({ children, style, variant, showVibeBar = true }: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  variant?: ScreenVariant;
  showVibeBar?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  return (
    <View style={[styles.flex, { paddingTop: insets.top, backgroundColor: colors.background }]}>
      {variant ? <ThemedBackground variant={variant} /> : null}
      {showVibeBar ? <VibeSwitcherBar /> : null}
      <ScrollView
        contentContainerStyle={[styles.screenContent, style]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {children}
      </ScrollView>
    </View>
  );
}

export function Th({ children, size = 'body', color, weight, style }: {
  children: React.ReactNode;
  size?: 'h1' | 'h2' | 'h3' | 'body' | 'caption';
  color?: string;
  weight?: 'normal' | 'medium' | 'bold';
  style?: StyleProp<TextStyle>;
}) {
  const { colors } = useThemeSafe();
  const sizes = {
    h1: 26,
    h2: 20,
    h3: 16,
    body: 15,
    caption: 12.5,
  } as const;
  const colors_ = { default: colors.text, secondary: colors.textSecondary, muted: colors.textMuted };
  return (
    <Text
      style={{
        fontSize: sizes[size],
        color: color ?? colors_.default,
        fontWeight: weight === 'bold' ? '700' : weight === 'medium' ? '600' : '400',
        lineHeight: sizes[size] * 1.45,
      }}
    >
      {children}
    </Text>
  );
}

export function Card({ children, style, onPress }: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
}) {
  const { colors } = useThemeSafe();
  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [
          styles.card,
          { backgroundColor: colors.card, borderColor: colors.border },
          pressed && { opacity: 0.75 },
          style,
        ]}
      >
        {children}
      </Pressable>
    );
  }
  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }, style]}>{children}</View>
  );
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  icon,
  disabled,
  style,
}: {
  title: string;
  onPress?: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  icon?: keyof typeof Ionicons.glyphMap;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useThemeSafe();
  const palette = {
    primary: { bg: colors.primary, fg: '#fff', border: colors.primary },
    secondary: { bg: colors.card, fg: colors.primary, border: colors.primary },
    ghost: { bg: 'transparent', fg: colors.textSecondary, border: colors.border },
    danger: { bg: colors.card, fg: colors.danger, border: colors.danger },
  }[variant];
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: palette.bg, borderColor: palette.border },
        pressed && { opacity: 0.8 },
        disabled && { opacity: 0.4 },
        style,
      ]}
    >
      {icon ? <Ionicons name={icon} size={18} color={palette.fg} /> : null}
      <Text style={{ color: palette.fg, fontSize: 15.5, fontWeight: '700' }}>{title}</Text>
    </Pressable>
  );
}

export function Chip({ label, selected, onPress, icon }: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  icon?: string;
}) {
  const { colors } = useThemeSafe();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        {
          backgroundColor: selected ? colors.primary : colors.card,
          borderColor: selected ? colors.primary : colors.border,
        },
        pressed && { opacity: 0.75 },
      ]}
    >
      <Text style={{ color: selected ? '#fff' : colors.text, fontSize: 13, fontWeight: selected ? '700' : '500' }}>
        {label}
      </Text>
    </Pressable>
  );
}

export function Badge({ text, tone = 'neutral' }: { text: string; tone?: 'neutral' | 'success' | 'warning' | 'danger' | 'info' | 'primary' }) {
  const { colors } = useThemeSafe();
  const map = {
    neutral: { bg: colors.backgroundElement, fg: colors.textSecondary },
    success: { bg: colors.successSoft, fg: colors.success },
    warning: { bg: colors.warningSoft, fg: colors.warning },
    danger: { bg: colors.dangerSoft, fg: colors.danger },
    info: { bg: colors.infoSoft, fg: colors.info },
    primary: { bg: colors.primarySoft, fg: colors.primary },
  }[tone];
  return (
    <View style={[styles.badge, { backgroundColor: map.bg }]}>
      <Text style={{ color: map.fg, fontSize: 11.5, fontWeight: '700' }}>{text}</Text>
    </View>
  );
}

/** Ô nhập liệu có nhãn tiếng Việt */
export function Field({ label, hint, children, required }: {
  label: string;
  hint?: string;
  children: React.ReactNode;
  required?: boolean;
}) {
  return (
    <View style={{ marginBottom: Spacing.lg }}>
      <Th size="caption" weight="medium">
        {label}
        {required ? <Text style={{ color: '#DC2626' }}> *</Text> : null}
      </Th>
      <View style={{ marginTop: 6 }}>{children}</View>
      {hint ? (
        <Th size="caption" color="muted" style={{ marginTop: 4 }}>
          {hint}
        </Th>
      ) : null}
    </View>
  );
}

export function StyledInput({ icon, style, ...props }: TextInputProps & { icon?: string }) {
  const { colors } = useThemeSafe();
  return (
    <View
      style={[styles.inputWrap, { backgroundColor: colors.background, borderColor: colors.border }]}
    >
      {icon ? <Ionicons name={icon as never} size={16} color={colors.textMuted} /> : null}
      <TextInput
        placeholderTextColor={colors.textMuted}
        style={[styles.input, { color: colors.text }, icon && { marginLeft: 8 }, style]}
        {...props}
      />
    </View>
  );
}

/** Ô nhập tiền VND: gõ số, hiển thị tự thêm dấu chấm ngăn cách */
export function MoneyInput({
  value,
  onChange,
  placeholder = '0',
  style,
  autoFocus,
}: {
  value: number;
  onChange: (v: number) => void;
  placeholder?: string;
  style?: StyleProp<ViewStyle>;
  autoFocus?: boolean;
}) {
  const { colors } = useThemeSafe();
  const [focused, setFocused] = useState(false);
  const display = useMemo(() => {
    if (focused) return value === 0 ? '' : formatVND(value).replace(' ₫', '');
    return value === 0 ? '' : formatVND(value).replace(' ₫', '');
  }, [value, focused]);
  return (
    <View
      style={[
        styles.inputWrap,
        { backgroundColor: colors.background, borderColor: colors.border },
        focused && { borderColor: colors.primary },
        style,
      ]}
    >
      <TextInput
        value={display}
        onChangeText={(t) => onChange(parseMoneyInput(t))}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        keyboardType="number-pad"
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        style={[styles.input, { color: colors.text, fontWeight: '600', fontSize: 16 }]}
        autoFocus={autoFocus}
      />
      <Text style={{ color: colors.textMuted, fontSize: 13, fontWeight: '600' }}>đ</Text>
    </View>
  );
}

export function SectionTitle({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <View style={styles.sectionTitle}>
      <Th size="h3" weight="bold">
        {children}
      </Th>
      {action}
    </View>
  );
}

export function EmptyState({ icon, title, subtitle, action }: {
  icon?: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  const { colors } = useThemeSafe();
  return (
    <View style={styles.empty}>
      <View style={[styles.emptyIcon, { backgroundColor: colors.backgroundElement }]}>
        <Ionicons name={icon ?? 'restaurant-outline'} size={34} color={colors.textMuted} />
      </View>
      <Th size="h3" weight="bold" style={{ marginTop: Spacing.md }}>
        {title}
      </Th>
      {subtitle ? (
        <Th size="body" color="secondary" style={{ textAlign: 'center', marginTop: 6 }}>
          {subtitle}
        </Th>
      ) : null}
      {action ? <View style={{ marginTop: Spacing.lg }}>{action}</View> : null}
    </View>
  );
}

export function Divider() {
  const { colors } = useThemeSafe();
  return <View style={{ height: 1, backgroundColor: colors.border, marginVertical: Spacing.md }} />;
}

export function ErrorBanner({ message }: { message: string }) {
  const { colors } = useThemeSafe();
  return (
    <View style={[styles.banner, { backgroundColor: colors.dangerSoft }]}>
      <Ionicons name="warning" size={18} color={colors.danger} />
      <Text style={{ color: colors.danger, fontSize: 13.5, fontWeight: '600', flex: 1 }}>{message}</Text>
    </View>
  );
}

export function InfoBanner({ message }: { message: string }) {
  const { colors } = useThemeSafe();
  return (
    <View style={[styles.banner, { backgroundColor: colors.infoSoft }]}>
      <Ionicons name="information-circle" size={18} color={colors.info} />
      <Text style={{ color: colors.info, fontSize: 13.5, fontWeight: '500', flex: 1 }}>{message}</Text>
    </View>
  );
}

export function LoadingView() {
  return (
    <View style={[styles.flex, styles.center]}>
      <ActivityIndicator size="large" />
    </View>
  );
}

function useThemeSafe() {
  return useTheme();
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { alignItems: 'center', justifyContent: 'center' },
  screenContent: { padding: Spacing.lg, paddingBottom: 48, maxWidth: 640, width: '100%', alignSelf: 'center' },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: Spacing.lg,
  },
  button: {
    borderRadius: 14,
    borderWidth: 1.5,
    paddingVertical: 13,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  chip: {
    borderRadius: 999,
    borderWidth: 1,
    paddingVertical: 7,
    paddingHorizontal: 13,
    marginRight: 8,
    marginBottom: 8,
  },
  badge: {
    borderRadius: 999,
    paddingVertical: 3,
    paddingHorizontal: 9,
    alignSelf: 'flex-start',
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 4,
    minHeight: 46,
  },
  input: { flex: 1, fontSize: 15, paddingVertical: 10 },
  sectionTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.md,
    marginTop: Spacing.xl,
  },
  empty: { alignItems: 'center', paddingVertical: 48, paddingHorizontal: Spacing.xl },
  emptyIcon: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center' },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 12,
    padding: 12,
    marginBottom: Spacing.md,
  },
  vibeBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: 999,
    borderWidth: 1,
    padding: 4,
  },
  vibeBarRow2: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  vibeChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'transparent',
    paddingVertical: 6,
    paddingHorizontal: 6,
  },
  wmChip: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'transparent',
    paddingVertical: 3,
    paddingHorizontal: 10,
  },
});
