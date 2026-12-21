import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as Sharing from 'expo-sharing';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useMemo, useRef, useState } from 'react';
import { Alert, Image, Platform, Pressable, Share, StyleSheet, Text, TextInput, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';

import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  InfoBanner,
  LoadingView,
  MoneyInput,
  Screen,
  SectionTitle,
  StyledInput,
  Th,
} from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { DeleteConfirmButton } from '@/components/DeleteConfirmButton';
import { SpinWheel } from '@/components/SpinWheel';
import { computeAllocation, splitEvenly } from '@/lib/billSplit';
import { formatDate, formatVND } from '@/lib/format';
import { buildReminderText, shareText } from '@/lib/share';
import { buildBillShareText, computeTransfers } from '@/lib/settlement';
import { AUTO, billTotal, type ID, type SplitMode } from '@/lib/types';
import { useAppStore } from '@/store/AppStore';

const MODE_LABEL: Record<SplitMode, string> = {
  even: 'Chia đều',
  percent: 'Theo tỷ lệ %',
  fixed: 'Số tiền cố định',
};

export default function BillDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const { state, loading, updateBill, deleteBill, addMember, toggleSettledProxy } = useAppStoreProxy();

  const bill = state.bills.find((b) => b.id === id);
  const outing = state.outings.find((o) => o.id === bill?.outingId);
  const [newMemberName, setNewMemberName] = useState('');
  const [sharingImage, setSharingImage] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [wheelOpen, setWheelOpen] = useState(false);
  const shareCardRef = useRef<React.ComponentRef<typeof View>>(null);

  const allocation = useMemo(() => (bill ? computeAllocation(bill) : null), [bill]);

  const payerAmounts = useMemo(() => {
    if (!bill) return {};
    return Object.fromEntries(Object.entries(bill.payerAmounts).filter(([k]) => bill.memberIds.includes(k)));
  }, [bill]);

  const transfers = useMemo(
    () => (allocation && allocation.ok ? computeTransfers(payerAmounts, allocation.amounts) : []),
    [allocation, payerAmounts],
  );

  const sumPaid = useMemo(() => Object.values(payerAmounts).reduce((a, b) => a + b, 0), [payerAmounts]);

  if (loading) return <LoadingView />;
  if (!bill || !outing) {
    return (
      <Screen variant="bill">
        <EmptyState title="Không tìm thấy bill" subtitle="Bill có thể đã bị xoá." />
      </Screen>
    );
  }

  const total = billTotal(bill);
  const memberName = (mid: ID) => outing.members.find((m) => m.id === mid)?.name ?? 'Người đã rời';
  const update = (patch: Parameters<typeof updateBill>[1]) => updateBill(bill.id, patch);

  // Chủ tiệc = người nhận tiền cả nhóm. Mặc định: người trả quán nhiều nhất, nếu chưa ai trả thì người đầu tiên.
  const topPayer = [...bill.memberIds]
    .filter((mid) => (bill.payerAmounts[mid] ?? 0) > 0)
    .sort((a, b) => (bill.payerAmounts[b] ?? 0) - (bill.payerAmounts[a] ?? 0))[0];
  const hostId = bill.hostId && bill.memberIds.includes(bill.hostId) ? bill.hostId : topPayer ?? bill.memberIds[0];
  const hostName = memberName(hostId);
  const hostReceives = allocation && allocation.ok ? total - (allocation.amounts[hostId] ?? 0) : 0;

  const pickQr = async () => {
    try {
      const res = await ImagePicker.launchImageLibraryAsync({
        quality: 0.9,
        allowsEditing: true,
        aspect: [1, 1],
      });
      if (res.canceled) return;
      const asset = res.assets[0];
      if (asset) update({ payQrUri: asset.uri });
    } catch {
      Alert.alert('Lỗi', 'Không mở được thư viện ảnh.');
    }
  };

  const shareBillImage = async () => {
    if (!allocation || !allocation.ok) {
      Alert.alert('Chưa chia hợp lệ', 'Hãy sửa lỗi phân bổ trước khi chia sẻ bill.');
      return;
    }
    if (Platform.OS === 'web') {
      Alert.alert(
        'Chia sẻ ảnh',
        'Tính năng tạo ảnh bill chỉ dùng được trên app điện thoại. Trên web, hãy dùng nút "Gửi tin nhắn" nhé.',
      );
      return;
    }
    setSharingImage(true);
    try {
      const uri = await captureRef(shareCardRef, { format: 'png', quality: 1, result: 'tmpfile' });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: 'Chia sẻ bill nhậu' });
      } else {
        Alert.alert('Chia sẻ ảnh', 'Tính năng chia sẻ chỉ dùng được trên điện thoại.');
      }
    } catch {
      // Người dùng huỷ chia sẻ — không cần xử lý
    } finally {
      setSharingImage(false);
    }
  };

  const toggleMember = (mid: ID) => {
    const inBill = bill.memberIds.includes(mid);
    if (inBill && bill.memberIds.length === 1) {
      Alert.alert('Không thể bỏ hết', 'Bill cần ít nhất một người.');
      return;
    }
    const nextMembers = inBill ? bill.memberIds.filter((x) => x !== mid) : [...bill.memberIds, mid];
    // Dọn dữ liệu liên quan khi bỏ người ra khỏi bill
    const nextPayerAmounts = { ...bill.payerAmounts };
    delete nextPayerAmounts[mid];
    const nextSettled = { ...bill.settled };
    delete nextSettled[mid];
    const nextPercent = { ...bill.percentShares };
    delete nextPercent[mid];
    const nextFixed = { ...bill.fixedAmounts };
    delete nextFixed[mid];
    update({
      memberIds: nextMembers,
      payerAmounts: nextPayerAmounts,
      settled: nextSettled,
      percentShares: nextPercent,
      fixedAmounts: nextFixed,
    });
  };

  const switchMode = (mode: SplitMode) => {
    if (mode === 'percent') {
      // Mặc định chia đều tỷ lệ theo số người
      const n = bill.memberIds.length;
      const r = splitEvenly(100, bill.memberIds);
      const shares: Record<ID, number> = {};
      if (r.ok) {
        bill.memberIds.forEach((mid) => (shares[mid] = r.amounts[mid] ?? 0));
      } else {
        bill.memberIds.forEach((mid) => (shares[mid] = n ? Math.floor(100 / n) : 0));
      }
      update({ splitMode: mode, percentShares: shares });
      return;
    }
    if (mode === 'fixed') {
      const fixed: Record<ID, number> = {};
      bill.memberIds.forEach((mid) => (fixed[mid] = AUTO));
      update({ splitMode: mode, fixedAmounts: fixed });
      return;
    }
    update({ splitMode: mode });
  };

  const setPercent = (mid: ID, text: string) => {
    const v = text.replace(/[^\d]/g, '');
    const num = v === '' ? 0 : Math.min(100, parseInt(v, 10));
    update({ percentShares: { ...bill.percentShares, [mid]: num } });
  };

  const setFixed = (mid: ID, amount: number | typeof AUTO) => {
    update({ fixedAmounts: { ...bill.fixedAmounts, [mid]: amount } });
  };

  const setPaid = (mid: ID, amount: number) => {
    update({ payerAmounts: { ...bill.payerAmounts, [mid]: amount } });
  };

  const onePayerPaysAll = (mid: ID) => {
    const next: Record<ID, number> = {};
    bill.memberIds.forEach((m) => (next[m] = m === mid ? total : 0));
    update({ payerAmounts: next });
  };

  const settleMember = (mid: ID) => {
    toggleSettledProxy(bill.id, mid);
  };

  const shareBill = async () => {
    if (!allocation || !allocation.ok) {
      Alert.alert('Chưa chia hợp lệ', 'Hãy sửa lỗi phân bổ trước khi chia sẻ bill.');
      return;
    }
    const message = buildBillShareText({
      outingName: outing.name,
      billTitle: `Tăng ${bill.round} — ${bill.title}`,
      place: bill.place,
      total,
      hostLine: `${hostName}: ${formatVND(hostReceives)}`,
      payAccount: bill.payAccount?.trim() || undefined,
      perMember: bill.memberIds.map((mid) => ({ name: memberName(mid), amount: allocation.amounts[mid] ?? 0 })),
      payerSummary:
        sumPaid > 0
          ? `Đã ghi nhận trả trước: ${formatVND(sumPaid)}` +
            (Object.entries(payerAmounts).some(([mid, v]) => v > 0)
              ? ` (${Object.entries(payerAmounts)
                  .filter(([, v]) => v > 0)
                  .map(([mid, v]) => `${memberName(mid)}: ${formatVND(v)}`)
                  .join(', ')})`
              : '')
          : undefined,
      transfers: transfers.map((t) => ({
        from: memberName(t.fromId),
        to: memberName(t.toId),
        amount: t.amount,
      })),
    });
    try {
      if (Platform.OS === 'web') {
        // Web không có sheet chia sẻ hệ thống — sao chép vào clipboard cho tiện
        await navigator.clipboard.writeText(message);
        Alert.alert('Đã sao chép tin nhắn', 'Nội dung bill đã nằm trong bộ nhớ tạm — dán vào Zalo/Messenger để gửi.');
        return;
      }
      await Share.share({ message });
    } catch {
      // Người dùng huỷ chia sẻ — không cần xử lý
    }
  };

  const pctSum = bill.memberIds.reduce((s, mid) => s + (bill.percentShares[mid] ?? 0), 0);
  const settledCount = bill.memberIds.filter((m) => bill.settled[m]).length;

  // ---- Nhắc trả tiền: gửi tin nhắn cho người còn thiếu ----
  const remindMember = async (mid: ID, amount: number) => {
    const message = buildReminderText({
      name: memberName(mid),
      amount,
      outingName: `${outing.name} — Tăng ${bill.round} (${bill.title})`,
      hostName,
      payAccount: bill.payAccount?.trim() || undefined,
      hasQr: Boolean(bill.payQrUri),
    });
    const result = await shareText(`Nhắc ${memberName(mid)} trả tiền`, message);
    if (result === 'copied') {
      setNotice(`Tin nhắn nhắc ${memberName(mid)} đã sao chép — dán vào Zalo/Messenger để gửi.`);
    }
  };

  return (
    <Screen variant="bill">
      {/* Thông tin bill */}
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: Spacing.md }}>
          <Badge text={`Tăng ${bill.round}`} tone="primary" />
          <Th size="caption" color="secondary">
            của buổi “{outing.name}”
          </Th>
        </View>
        <StyledInput
          placeholder="Tên bill, ví dụ: Lẩu ếch"
          value={bill.title}
          onChangeText={(t) => update({ title: t })}
          icon="restaurant-outline"
        />
        <View style={{ height: Spacing.md }} />
        <StyledInput
          placeholder="Địa điểm (không bắt buộc)"
          value={bill.place ?? ''}
          onChangeText={(t) => update({ place: t })}
          icon="location-outline"
        />

        <View style={{ marginTop: Spacing.lg, gap: Spacing.md }}>
          <Th size="caption" weight="medium">
            Số tiền
          </Th>
          <View style={{ flexDirection: 'row', gap: Spacing.md }}>
            <View style={{ flex: 1 }}>
              <Th size="caption" color="secondary">
                Tổng bill món ăn
              </Th>
              <MoneyInput value={bill.subtotal} onChange={(v) => update({ subtotal: v })} />
            </View>
            <View style={{ flex: 1 }}>
              <Th size="caption" color="secondary">
                Phí dịch vụ
              </Th>
              <MoneyInput value={bill.serviceFee} onChange={(v) => update({ serviceFee: v })} />
            </View>
          </View>
          <View style={{ flexDirection: 'row', gap: Spacing.md }}>
            <View style={{ flex: 1 }}>
              <Th size="caption" color="secondary">
                Tiền tip
              </Th>
              <MoneyInput value={bill.tip} onChange={(v) => update({ tip: v })} />
            </View>
            <View style={{ flex: 1 }}>
              <Th size="caption" color="secondary">
                Chi phí khác
              </Th>
              <MoneyInput value={bill.extra} onChange={(v) => update({ extra: v })} />
            </View>
          </View>
          <StyledInput
            placeholder="Ghi chú (không bắt buộc)"
            value={bill.note ?? ''}
            onChangeText={(t) => update({ note: t })}
            icon="create-outline"
          />
        </View>

        <View style={[styles.totalBox, { backgroundColor: colors.primarySoft, borderColor: colors.primary }]}>
          <Th size="caption" color="secondary">
            Tổng bill
          </Th>
          <Th size="h1" weight="bold">
            {formatVND(total)}
          </Th>
        </View>
      </Card>

      {/* Thành viên */}
      <SectionTitle>Thành viên bill này ({bill.memberIds.length})</SectionTitle>
      <Card>
        <Th size="caption" color="secondary">
          Chạm tên để thêm/bỏ người khỏi bill này. Người bị bỏ không bị tính tiền tăng này.
        </Th>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: Spacing.md }}>
          {outing.members.map((m) => {
            const inBill = bill.memberIds.includes(m.id);
            return (
              <Pressable
                key={m.id}
                onPress={() => toggleMember(m.id)}
                style={[
                  styles.memberChip,
                  {
                    borderColor: inBill ? colors.primary : colors.border,
                    backgroundColor: inBill ? colors.primarySoft : colors.card,
                  },
                ]}
              >
                <Ionicons
                  name={inBill ? 'checkmark-circle' : 'add-circle-outline'}
                  size={16}
                  color={inBill ? colors.primary : colors.textMuted}
                />
                <Th size="caption" weight={inBill ? 'bold' : 'normal'}>
                  {m.name}
                </Th>
              </Pressable>
            );
          })}
        </View>
        <View style={{ flexDirection: 'row', gap: Spacing.md, marginTop: Spacing.md }}>
          <View style={{ flex: 1 }}>
            <StyledInput
              placeholder="Người mới đến trễ?"
              value={newMemberName}
              onChangeText={setNewMemberName}
              onSubmitEditing={() => {
                const n = newMemberName.trim();
                if (!n) return;
                const member = addMember(outing.id, n);
                update({ memberIds: [...bill.memberIds, member.id] });
                setNewMemberName('');
              }}
              returnKeyType="done"
            />
          </View>
          <Button
            title="Thêm vào bill"
            variant="secondary"
            icon="add"
            onPress={() => {
              const n = newMemberName.trim();
              if (!n) return;
              const member = addMember(outing.id, n);
              update({ memberIds: [...bill.memberIds, member.id] });
              setNewMemberName('');
            }}
          />
        </View>
      </Card>

      {/* Chế độ chia */}
      <SectionTitle>Cách chia tiền</SectionTitle>
      <Card>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {(Object.keys(MODE_LABEL) as SplitMode[]).map((m) => (
            <Pressable
              key={m}
              onPress={() => switchMode(m)}
              style={[
                styles.modeBtn,
                {
                  borderColor: bill.splitMode === m ? colors.primary : colors.border,
                  backgroundColor: bill.splitMode === m ? colors.primary : colors.card,
                },
              ]}
            >
              <Text
                style={{
                  color: bill.splitMode === m ? '#fff' : colors.text,
                  fontWeight: '700',
                  fontSize: 13.5,
                }}
              >
                {MODE_LABEL[m]}
              </Text>
            </Pressable>
          ))}
        </View>

        {bill.splitMode === 'percent' ? (
          <View style={{ marginTop: Spacing.md }}>
            <View style={styles.rowBetween}>
              <Th size="caption" color="secondary">
                Nhập tỷ lệ từng người (%)
              </Th>
              <Badge text={`${pctSum}% / 100%`} tone={pctSum === 100 ? 'success' : 'danger'} />
            </View>
            {bill.memberIds.map((mid) => (
              <View key={mid} style={styles.allocRow}>
                <Th size="body" style={{ flex: 1 }}>
                  {memberName(mid)}
                </Th>
                <View style={styles.pctInputWrap}>
                  <TextInput
                    value={String(bill.percentShares[mid] ?? 0)}
                    onChangeText={(t) => setPercent(mid, t)}
                    keyboardType="number-pad"
                    style={[styles.pctInput, { color: colors.text }]}
                  />
                  <Th size="caption" color="muted">
                    %
                  </Th>
                </View>
                {allocation && allocation.ok ? (
                  <Th size="caption" color="secondary" style={{ width: 90, textAlign: 'right' }}>
                    {formatVND(allocation.amounts[mid] ?? 0)}
                  </Th>
                ) : null}
              </View>
            ))}
            {pctSum !== 100 ? (
              <ErrorBanner message={`Tổng tỷ lệ đang là ${pctSum}% — phải bằng đúng 100% mới hợp lệ.`} />
            ) : null}
          </View>
        ) : null}

        {bill.splitMode === 'fixed' ? (
          <View style={{ marginTop: Spacing.md }}>
            <Th size="caption" color="secondary">
              Nhập số tiền cố định cho từng người. Người nào không nhập sẽ chia đều phần còn lại. Nhập 0 = miễn trả.
            </Th>
            {bill.memberIds.map((mid) => {
              const fixed = bill.fixedAmounts[mid];
              const isAuto = fixed === undefined || fixed === AUTO;
              return (
                <View key={mid} style={[styles.allocRow, { flexWrap: 'wrap' }]}>
                  <Th size="body" style={{ flex: 1 }}>
                    {memberName(mid)}
                  </Th>
                  {isAuto ? (
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <Badge text="Chia phần còn lại" tone="info" />
                      {allocation && allocation.ok ? (
                        <Th size="caption" color="secondary">
                          → {formatVND(allocation.amounts[mid] ?? 0)}
                        </Th>
                      ) : null}
                      <Button title="Khoá số" variant="ghost" onPress={() => setFixed(mid, 0)} />
                    </View>
                  ) : (
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <MoneyInput value={fixed ?? 0} onChange={(v) => setFixed(mid, v)} style={{ width: 150 }} />
                      <Button title="Tự chia" variant="ghost" onPress={() => setFixed(mid, AUTO)} />
                    </View>
                  )}
                </View>
              );
            })}
          </View>
        ) : null}

        {bill.splitMode === 'even' ? (
          <InfoBanner message={`Chia đều ${formatVND(total)} cho ${bill.memberIds.length} người. Phần dư (nếu có) được cộng từng đồng cho những người đầu danh sách — tổng luôn khớp bill.`} />
        ) : null}
      </Card>

      {/* Kết quả phân bổ */}
      <SectionTitle>Kết quả phân bổ</SectionTitle>
      {allocation && !allocation.ok ? (
        <ErrorBanner message={allocation.error} />
      ) : allocation && allocation.ok ? (
        <Card>
          {bill.memberIds.map((mid) => (
            <View key={mid} style={styles.allocRow}>
              <Th size="body" style={{ flex: 1 }}>
                {memberName(mid)}
              </Th>
              <Th size="body" weight="bold">
                {formatVND(allocation.amounts[mid] ?? 0)}
              </Th>
            </View>
          ))}
          <View style={[styles.rowBetween, { marginTop: Spacing.md, paddingTop: Spacing.md, borderTopWidth: 1, borderTopColor: colors.border }]}>
            <Th size="caption" color="secondary">
              Đối chiếu: tổng phân bổ
            </Th>
            <Th size="caption" weight="bold">
              {formatVND(Object.values(allocation.amounts).reduce((a, b) => a + b, 0))} / {formatVND(total)} ✓
            </Th>
          </View>
        </Card>
      ) : null}

      {/* Người thanh toán */}
      <SectionTitle>Ai đã trả tiền quán?</SectionTitle>
      <Card>
        <Th size="caption" color="secondary">
          Ghi nhận số tiền mỗi người đã ứng. Nhiều người cùng trả cũng được — app tự tính phương án hoàn ít giao dịch nhất.
        </Th>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: Spacing.md }}>
          {bill.memberIds.map((mid) => (
            <Pressable
              key={mid}
              onPress={() => onePayerPaysAll(mid)}
              style={[styles.memberChip, { borderColor: colors.accent, backgroundColor: colors.accentSoft }]}
            >
              <Ionicons name="card-outline" size={14} color={colors.warning} />
              <Th size="caption">{memberName(mid)} trả hết</Th>
            </Pressable>
          ))}
        </View>
        <View style={{ marginTop: Spacing.md }}>
          {bill.memberIds.map((mid) => (
            <View key={mid} style={styles.allocRow}>
              <Th size="body" style={{ flex: 1 }}>
                {memberName(mid)}
              </Th>
              <MoneyInput value={payerAmounts[mid] ?? 0} onChange={(v) => setPaid(mid, v)} style={{ width: 160 }} />
            </View>
          ))}
        </View>
        <View style={{ marginTop: Spacing.md }}>
          <Badge
            text={`Đã ghi nhận: ${formatVND(sumPaid)} / ${formatVND(total)}`}
            tone={sumPaid === total ? 'success' : 'warning'}
          />
        </View>
      </Card>

      {/* Thông báo nhỏ (nhắc tiền đã sao chép...) */}
      {notice ? <InfoBanner message={notice} /> : null}

      {/* Hoàn tiền */}
      {transfers.length > 0 ? (
        <>
          <SectionTitle>Cách hoàn tiền ({settledCount}/{bill.memberIds.length} đã xong)</SectionTitle>
          <Card>
            {transfers.map((t, i) => {
              const done = bill.settled[t.fromId];
              return (
                <Pressable
                  key={i}
                  onPress={() => settleMember(t.fromId)}
                  style={[styles.transferRow, { borderColor: done ? colors.successSoft : colors.border, backgroundColor: done ? colors.successSoft : colors.card }]}
                >
                  <Ionicons
                    name={done ? 'checkmark-circle' : 'arrow-forward'}
                    size={18}
                    color={done ? colors.success : colors.primary}
                  />
                  <View style={{ flex: 1 }}>
                    <Th size="body" weight={done ? 'medium' : 'bold'} color={done ? 'secondary' : 'default'}>
                      {memberName(t.fromId)} → {memberName(t.toId)}
                    </Th>
                    <Th size="caption" color="secondary">
                      {formatVND(t.amount)}
                      {done ? ' • đã thanh toán' : ' • chạm để đánh dấu đã thanh toán'}
                    </Th>
                  </View>
                  {!done ? (
                    <Pressable
                      hitSlop={10}
                      onPress={() => void remindMember(t.fromId, t.amount)}
                      style={{
                        paddingHorizontal: 10,
                        paddingVertical: 6,
                        borderRadius: 12,
                        backgroundColor: colors.warning,
                      }}
                    >
                      <Th size="caption" weight="bold">
                        💸 Nhắc
                      </Th>
                    </Pressable>
                  ) : null}
                </Pressable>
              );
            })}
            <Th size="caption" color="muted" style={{ marginTop: Spacing.md }}>
              Bấm nút Nhắc để gửi tin nhắn kèm số tiền + số tài khoản cho người còn thiếu.
            </Th>
          </Card>
        </>
      ) : sumPaid === 0 ? (
        <InfoBanner message="Chưa ghi nhận ai trả tiền. Sau khi nhập, app sẽ gợi ý ai cần chuyển khoản cho ai." />
      ) : (
        <InfoBanner message="Số tiền ghi nhận chưa khớp bill — kiểm tra lại phần 'Ai đã trả tiền quán?' để tính hoàn tiền chính xác." />
      )}

      {/* Vòng quay ai trả bill */}
      {bill.memberIds.length >= 2 ? (
        <Card style={{ marginTop: Spacing.lg, alignItems: 'center' }}>
          <Th size="body" weight="bold">
            🎯 Chưa ai chịu trả cả bill?
          </Th>
          <Th size="caption" color="secondary" style={{ marginTop: 4, textAlign: 'center' }}>
            Quay vòng quay — số phận sẽ chọn người trả tiền 💸
          </Th>
          <Button title="Quay vòng quay" icon="reload-outline" variant="secondary" onPress={() => setWheelOpen(true)} style={{ marginTop: Spacing.md }} />
        </Card>
      ) : null}

      {/* Nhận tiền về đâu? */}
      <SectionTitle>Nhận tiền về đâu? 🏦</SectionTitle>
      <Card>
        <Th size="caption" color="secondary">
          Thêm ảnh QR nhận tiền (bank, MoMo, ZaloPay...) hoặc số tài khoản — sẽ hiện kèm trong ảnh bill khi bạn chia
          sẻ, để cả nhóm chuyển tiền cho chủ tiệc cho nhanh.
        </Th>

        {/* Chủ tiệc */}
        <Th size="caption" weight="medium" style={{ marginTop: Spacing.md }}>
          Chủ tiệc (người nhận tiền)
        </Th>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 6 }}>
          {bill.memberIds.map((mid) => {
            const isHost = mid === hostId;
            return (
              <Pressable
                key={mid}
                onPress={() => update({ hostId: mid })}
                style={[
                  styles.memberChip,
                  {
                    borderColor: isHost ? colors.warning : colors.border,
                    backgroundColor: isHost ? colors.accentSoft : colors.card,
                  },
                ]}
              >
                <Ionicons name={isHost ? 'star' : 'star-outline'} size={14} color={colors.warning} />
                <Th size="caption" weight={isHost ? 'bold' : 'normal'}>
                  {memberName(mid)}
                </Th>
              </Pressable>
            );
          })}
        </View>

        {/* Ảnh QR */}
        <Th size="caption" weight="medium" style={{ marginTop: Spacing.md }}>
          Ảnh QR nhận tiền
        </Th>
        {bill.payQrUri ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.md, marginTop: 8 }}>
            <Image source={{ uri: bill.payQrUri }} style={styles.qrPreview} />
            <View style={{ gap: Spacing.sm }}>
              <Badge text="Đã thêm QR ✓" tone="success" />
              <Button
                title="Đổi ảnh khác"
                variant="ghost"
                icon="image-outline"
                onPress={() => void pickQr()}
                style={{ marginTop: 4 }}
              />
              <Button title="Xoá QR" variant="danger" icon="trash-outline" onPress={() => update({ payQrUri: undefined })} />
            </View>
          </View>
        ) : (
          <Button
            title="Chọn ảnh QR từ máy"
            variant="secondary"
            icon="qr-code-outline"
            onPress={() => void pickQr()}
            style={{ marginTop: 8 }}
          />
        )}

        {/* Số tài khoản */}
        <Th size="caption" weight="medium" style={{ marginTop: Spacing.md }}>
          Hoặc số tài khoản
        </Th>
        <StyledInput
          placeholder="VD: VCB 0123456789 - NGUYEN VAN A"
          value={bill.payAccount ?? ''}
          onChangeText={(t) => update({ payAccount: t })}
          icon="card-outline"
        />
        <Th size="caption" color="muted" style={{ marginTop: 6 }}>
          Số tiền chủ tiệc nhận: {formatVND(hostReceives)} (đã trừ phần của {hostName})
        </Th>
      </Card>

      {/* Chia sẻ & xoá */}
      <View style={{ flexDirection: 'row', gap: Spacing.md, marginTop: Spacing.xl }}>
        <Button
          title={sharingImage ? 'Đang tạo ảnh...' : 'Chia sẻ ảnh bill'}
          icon="image-outline"
          onPress={shareBillImage}
          disabled={sharingImage}
          style={{ flex: 1.4 }}
        />
        <Button
          title="Gửi tin nhắn"
          variant="secondary"
          icon="share-social-outline"
          onPress={shareBill}
          style={{ flex: 1 }}
        />
      </View>
      {/* Xoá bill — xác nhận 2 lần bấm ngay trong app, xoá sạch và về buổi nhậu cha */}
      <DeleteConfirmButton
        label="Xoá bill (xoá sạch, không lưu lại)"
        confirmLabel="Bấm lần nữa để XOÁ SẠCH bill"
        onConfirm={() => {
          deleteBill(bill.id);
          setTimeout(() => {
            try {
              router.replace({ pathname: '/outing/[id]', params: { id: bill.outingId } });
            } catch {
              router.back();
            }
          }, 50);
        }}
        style={{ marginTop: Spacing.md }}
      />

      {/* Thẻ bill dùng để chụp ảnh chia sẻ (ẩn ngoài màn hình) */}
      <View style={styles.offscreen} pointerEvents="none" collapsable={false}>
        <View ref={shareCardRef} collapsable={false} style={shareCard.card}>
          <View style={shareCard.header}>
            <Text style={shareCard.brand}>🍻 HÔM NAY NHẬU GÌ</Text>
            <Text style={shareCard.outingName} numberOfLines={2}>
              {outing.name}
            </Text>
            <Text style={shareCard.subTitle}>
              Tăng {bill.round} — {bill.title}
            </Text>
            <Text style={shareCard.meta}>
              {formatDate(outing.date)}
              {bill.place ? ` • ${bill.place}` : ''}
            </Text>
          </View>

          <View style={shareCard.totalRow}>
            <Text style={shareCard.totalLabel}>TỔNG CHI PHÍ</Text>
            <Text style={shareCard.totalValue}>{formatVND(total)}</Text>
          </View>

          <View style={shareCard.hostBox}>
            <Text style={shareCard.hostLabel}>💰 Số tiền cần thanh toán cho chủ tiệc</Text>
            <Text style={shareCard.hostName} numberOfLines={1}>
              {hostName}
            </Text>
            <Text style={shareCard.hostAmount}>{formatVND(hostReceives)}</Text>
          </View>

          <Text style={shareCard.sectionTitle}>MỖI NGƯỜI CHỊU</Text>
          {bill.memberIds.map((mid) => (
            <View key={mid} style={shareCard.memberRow}>
              <Text style={shareCard.memberName} numberOfLines={1}>
                {memberName(mid)}
              </Text>
              <Text style={shareCard.memberAmount}>
                {allocation?.ok ? formatVND(allocation.amounts[mid] ?? 0) : '—'}
              </Text>
            </View>
          ))}

          {bill.payAccount?.trim() ? (
            <View style={shareCard.accountRow}>
              <Text style={shareCard.accountText}>💳 {bill.payAccount.trim()}</Text>
            </View>
          ) : null}

          {bill.payQrUri ? (
            <View style={shareCard.qrWrap}>
              <Image source={{ uri: bill.payQrUri }} style={shareCard.qrImage} resizeMode="contain" />
              <Text style={shareCard.qrCaption}>Quét QR để chuyển tiền cho chủ tiệc</Text>
            </View>
          ) : null}

          <Text style={shareCard.footer}>Chia bill chính xác bằng app Hôm nay nhậu gì 🍺</Text>
        </View>
      </View>

      {/* Vòng quay "ai trả bill hôm nay" */}
      {wheelOpen ? (
        <SpinWheel names={bill.memberIds.map((mid) => memberName(mid))} onClose={() => setWheelOpen(false)} />
      ) : null}
    </Screen>
  );
}

// Proxy hook để giữ màn hình gọn — bọc useAppStore, thêm toggleSettled tiện dụng
function useAppStoreProxy() {
  const store = useAppStore();
  return {
    ...store,
    toggleSettledProxy(billId: string, memberId: ID) {
      const bill = store.state.bills.find((b) => b.id === billId);
      if (!bill) return;
      store.updateBill(billId, { settled: { ...bill.settled, [memberId]: !bill.settled[memberId] } });
    },
  };
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  totalBox: { borderRadius: 14, borderWidth: 1.5, padding: Spacing.md, marginTop: Spacing.md, alignItems: 'center' },
  memberChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderRadius: 999,
    paddingVertical: 7,
    paddingHorizontal: 12,
    marginRight: 8,
    marginBottom: 8,
  },
  modeBtn: {
    flex: 1,
    borderWidth: 1.5,
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
  },
  allocRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    gap: 8,
  },
  pctInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    minWidth: 74,
  },
  pctInput: { width: 44, paddingVertical: 6, fontSize: 15, fontWeight: '600', textAlign: 'right' },
  transferRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
  },
  qrPreview: { width: 140, height: 140, borderRadius: 12, backgroundColor: '#fff' },
  offscreen: { position: 'absolute', left: -9999, top: 0 },
});

// Thẻ bill chụp thành ảnh để chia sẻ — nền tối cố định, số tiền nổi bật màu vàng
const shareCard = StyleSheet.create({
  card: {
    width: 360,
    backgroundColor: '#141B2E',
    borderRadius: 18,
    padding: 18,
  },
  header: { borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.14)', paddingBottom: 12 },
  brand: { color: '#FCD34D', fontSize: 12, fontWeight: '800', letterSpacing: 1.5 },
  outingName: { color: '#FFFFFF', fontSize: 20, fontWeight: '800', marginTop: 6 },
  subTitle: { color: 'rgba(255,255,255,0.85)', fontSize: 14, fontWeight: '600', marginTop: 2 },
  meta: { color: 'rgba(255,255,255,0.55)', fontSize: 12, marginTop: 4 },
  totalRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 14 },
  totalLabel: { color: 'rgba(255,255,255,0.7)', fontSize: 12, fontWeight: '700', letterSpacing: 1 },
  totalValue: { color: '#FFFFFF', fontSize: 22, fontWeight: '800' },
  hostBox: {
    backgroundColor: '#FCD34D',
    borderRadius: 12,
    padding: 12,
    marginTop: 12,
    alignItems: 'center',
  },
  hostLabel: { color: '#4A2B00', fontSize: 12, fontWeight: '700' },
  hostName: { color: '#4A2B00', fontSize: 15, fontWeight: '800', marginTop: 2 },
  hostAmount: { color: '#4A2B00', fontSize: 28, fontWeight: '900', marginTop: 2 },
  sectionTitle: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.2,
    marginTop: 14,
    marginBottom: 4,
  },
  memberRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
  },
  memberName: { color: '#FFFFFF', fontSize: 15, flex: 1, marginRight: 8 },
  memberAmount: { color: '#7DD3FC', fontSize: 15, fontWeight: '800' },
  accountRow: {
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
    borderRadius: 10,
    padding: 10,
    marginTop: 10,
  },
  accountText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  qrWrap: { alignItems: 'center', marginTop: 12 },
  qrImage: { width: 170, height: 170, borderRadius: 12, backgroundColor: '#FFFFFF' },
  qrCaption: { color: 'rgba(255,255,255,0.6)', fontSize: 11, marginTop: 6 },
  footer: { color: 'rgba(255,255,255,0.45)', fontSize: 11, textAlign: 'center', marginTop: 14 },
});
