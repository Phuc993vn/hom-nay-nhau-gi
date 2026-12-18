import { Ionicons } from '@expo/vector-icons';
import { Link, router } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, PanResponder, Pressable, StyleSheet, Text, View } from 'react-native';
import type { PanResponderGestureState } from 'react-native';

import { Badge, Button, Card, EmptyState, LoadingView, Screen, Th } from '@/components/ui';
import { SubmergedBanner } from '@/components/SubmergedBanner';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatDate, formatVND } from '@/lib/format';
import { type Outing } from '@/lib/types';
import { getOutingBills, useAppStore } from '@/store/AppStore';

/** Tạo PanResponder vuốt-ngang-qua-phải ngoài phạm vi render (tránh truy cập ref lúc render) */
function makeSwipePan(opts: {
  translate: Animated.Value;
  offsetRef: { current: number };
  openRef: { current: boolean };
  onOpen: () => void;
  close: () => void;
}) {
  const { translate, offsetRef, openRef, onOpen, close } = opts;
  return PanResponder.create({
    // Giai đoạn capture: giành quyền từ Pressable khi phát hiện vuốt NGANG rõ ràng.
    // Vuốt dọc (cuộn danh sách) vẫn nhường cho ScrollView.
    onMoveShouldSetPanResponderCapture: (_e, g: PanResponderGestureState) =>
      Math.abs(g.dx) > 12 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
    onMoveShouldSetPanResponder: (_e, g: PanResponderGestureState) =>
      Math.abs(g.dx) > 12 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
    onPanResponderGrant: () => translate.setOffset(offsetRef.current),
    onPanResponderMove: (_e, g) => {
      const v = Math.max(0, Math.min(104, offsetRef.current + g.dx));
      translate.setValue(v);
    },
    onPanResponderRelease: (_e, g) => {
      translate.flattenOffset();
      const v = Math.max(0, Math.min(104, offsetRef.current + g.dx));
      if (v > 64) {
        offsetRef.current = 104;
        openRef.current = true;
        onOpen();
        Animated.spring(translate, { toValue: 104, useNativeDriver: true, bounciness: 0 }).start();
      } else {
        close();
      }
    },
    onPanResponderTerminate: () => close(),
    // Quan trọng: từ chối nhượng quyền khi đang vuốt — Pressable/ScrollView xin cướp sẽ bị chặn,
    // nếu không cử chỉ vuốt bị chấm dứt giữa chừng (lỗi 'vuốt không ăn')
    onPanResponderTerminationRequest: () => false,
  });
}

/** Thẻ buổi nhậu vuốt qua phải để mở nút Xoá (xác nhận 2 lần bấm ngay trên thẻ) */
function SwipeableOutingCard({ outing, onDelete }: { outing: Outing; onDelete: (id: string) => void }) {
  const { colors } = useTheme();
  const { state } = useAppStore();
  const [translate] = useState(() => new Animated.Value(0));
  const offsetRef = useRef(0);
  const openRef = useRef(false);
  const [open, setOpen] = useState(false);
  const [armed, setArmed] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  const bills = getOutingBills(state, outing.id);
  const total = bills.reduce((s, b) => s + b.subtotal + b.serviceFee + b.tip + b.extra, 0);
  const unsettledBills = bills.filter((b) => b.memberIds.some((m) => !b.settled[m])).length;

  const close = useCallback(() => {
    openRef.current = false;
    setOpen(false);
    setArmed(false);
    offsetRef.current = 0;
    Animated.spring(translate, { toValue: 0, useNativeDriver: true, bounciness: 0 }).start();
  }, [translate]);

  const handleOpen = useCallback(() => {
    setOpen(true);
  }, []);

  const handleTerminate = useCallback(() => {
    close();
  }, [close]);

  // Tạo PanResponder trong effect (refs chỉ được dùng ngoài render)
  const [pan, setPan] = useState<ReturnType<typeof PanResponder.create> | null>(null);
  useEffect(() => {
    setPan(makeSwipePan({ translate, offsetRef, openRef, onOpen: handleOpen, close: handleTerminate }));
  }, [translate, handleOpen, handleTerminate]);

  const tapDelete = () => {
    if (armed) {
      if (timer.current) clearTimeout(timer.current);
      onDelete(outing.id);
      return;
    }
    setArmed(true);
    timer.current = setTimeout(() => setArmed(false), 3500);
  };

  return (
    <View style={styles.swipeWrap}>
      {/* Dải đỏ xoá nằm BÊN TRÁI — lộ ra khi vuốt qua phải, bấm để xoá */}
      <Pressable onPress={tapDelete} style={[styles.deleteStrip, { backgroundColor: armed ? '#DC2626' : colors.danger }]}>
        <Text style={styles.deleteStripIcon}>{armed ? '⚠️' : '🗑️'}</Text>
        <Text style={styles.deleteStripText} numberOfLines={2}>
          {armed ? 'Bấm lần nữa XOÁ HẴN' : 'Xoá buổi'}
        </Text>
      </Pressable>

      <Animated.View style={{ transform: [{ translateX: translate }] }} {...(pan ? pan.panHandlers : {})}>
        <Card
          style={{ marginTop: Spacing.md }}
          onPress={() => {
            if (openRef.current) {
              close();
              return;
            }
            router.push({ pathname: '/outing/[id]', params: { id: outing.id } });
          }}
        >
          <View style={styles.rowBetween}>
            <Th size="h3" weight="bold">
              {outing.name}
            </Th>
            <Th size="h3" weight="bold">
              {formatVND(total)}
            </Th>
          </View>
          <Th size="caption" color="secondary">
            {formatDate(outing.date)}
            {outing.place ? ` • ${outing.place}` : ''} • {outing.members.length} người
          </Th>
          <View style={[styles.rowBetween, { marginTop: 10 }]}>
            <Badge text={`${bills.length} tăng`} tone="primary" />
            {outing.settled ? (
              <Badge text="💰 Đã thanh toán" tone="success" />
            ) : unsettledBills > 0 ? (
              <Badge text={`${unsettledBills} bill chưa xong tiền`} tone="warning" />
            ) : (
              <Badge text="Đã xong tiền ✅" tone="success" />
            )}
          </View>
          <View style={[styles.rowBetween, { marginTop: 8 }]}>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', flex: 1 }}>
              {outing.members.slice(0, 6).map((m) => (
                <View key={m.id} style={[styles.avatar, { backgroundColor: colors.primarySoft }]}>
                  <Th size="caption" color="muted">
                    {m.name.slice(0, 1).toUpperCase()}
                  </Th>
                </View>
              ))}
              {outing.members.length > 6 ? (
                <Th size="caption" color="muted">
                  +{outing.members.length - 6}
                </Th>
              ) : null}
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </View>
        </Card>
      </Animated.View>

      {/* Khi mở, chạm vào thẻ = thu lại (không điều hướng) */}
      {open ? (
        <View
          style={styles.openOverlay}
          pointerEvents="box-only"
          onStartShouldSetResponder={() => true}
          onResponderRelease={() => close()}
        />
      ) : null}
    </View>
  );
}

export default function BillScreen() {
  const { state, deleteOuting, loading } = useAppStore();

  if (loading) return <LoadingView />;

  return (
    <Screen variant="bill">
      <SubmergedBanner type="bills" style={{ padding: 16, marginBottom: 16 } as never}>
        <Text style={{ color: '#FCD34D', fontSize: 11, fontWeight: '700', marginBottom: 6 }}>
          🧾 Minh bạch từng đồng
        </Text>
        <Text style={{ color: '#FFFFFF', fontSize: 23, fontWeight: '800' }}>Chia bill 💸</Text>
        <Text style={{ color: 'rgba(255,237,213,0.9)', fontSize: 12.5, marginTop: 4, lineHeight: 18 }}>
          Chia tiền chuẩn từng đồng, quản lý tăng 1 tăng 2, không ngại đòi nợ.
        </Text>
      </SubmergedBanner>

      <Link href="/outing/new" asChild>
        <Button title="Tạo buổi nhậu mới" icon="add-circle-outline" style={{ marginTop: Spacing.lg }} />
      </Link>

      {state.outings.length === 0 ? (
        <EmptyState
          icon="wallet-outline"
          title="Chưa có buổi nhậu nào"
          subtitle="Tạo buổi đầu tiên — chỉ cần tên buổi, số tiền và danh sách bạn bè. Chia đều, theo tỷ lệ hay số tiền cố định đều được."
        />
      ) : (
        <>
          <Th size="caption" color="muted" style={{ marginTop: Spacing.md, textAlign: 'center' }}>
            👉 Mẹo: vuốt thẻ qua PHẢI để xoá nhanh buổi nhậu
          </Th>
          {state.outings.map((o) => (
            <SwipeableOutingCard key={o.id} outing={o} onDelete={(id) => deleteOuting(id)} />
          ))}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  avatar: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: -6,
    borderWidth: 2,
    borderColor: '#fff',
  },
  swipeWrap: { position: 'relative', overflow: 'hidden', borderRadius: 16, marginTop: Spacing.md },
  deleteStrip: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 104,
    borderTopLeftRadius: 16,
    borderBottomLeftRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 8,
  },
  deleteStripIcon: { fontSize: 24 },
  deleteStripText: { color: '#FFFFFF', fontWeight: '800', fontSize: 12, textAlign: 'center' },
  openOverlay: { position: 'absolute', left: 104, top: 0, right: 0, bottom: 0 },
});
