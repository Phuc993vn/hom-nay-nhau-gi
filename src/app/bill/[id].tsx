import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Alert, Pressable, Share, StyleSheet, Text, TextInput, View } from 'react-native';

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
import { computeAllocation, splitEvenly } from '@/lib/billSplit';
import { formatVND } from '@/lib/format';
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
      <Screen>
        <EmptyState title="Không tìm thấy bill" subtitle="Bill có thể đã bị xoá." />
      </Screen>
    );
  }

  const total = billTotal(bill);
  const memberName = (mid: ID) => outing.members.find((m) => m.id === mid)?.name ?? 'Người đã rời';
  const update = (patch: Parameters<typeof updateBill>[1]) => updateBill(bill.id, patch);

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
      await Share.share({ message });
    } catch {
      // Người dùng huỷ chia sẻ — không cần xử lý
    }
  };

  const pctSum = bill.memberIds.reduce((s, mid) => s + (bill.percentShares[mid] ?? 0), 0);
  const settledCount = bill.memberIds.filter((m) => bill.settled[m]).length;

  return (
    <Screen>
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
                </Pressable>
              );
            })}
          </Card>
        </>
      ) : sumPaid === 0 ? (
        <InfoBanner message="Chưa ghi nhận ai trả tiền. Sau khi nhập, app sẽ gợi ý ai cần chuyển khoản cho ai." />
      ) : (
        <InfoBanner message="Số tiền ghi nhận chưa khớp bill — kiểm tra lại phần 'Ai đã trả tiền quán?' để tính hoàn tiền chính xác." />
      )}

      {/* Chia sẻ & xoá */}
      <View style={{ flexDirection: 'row', gap: Spacing.md, marginTop: Spacing.xl }}>
        <Button title="Chia sẻ bill" icon="share-social-outline" onPress={shareBill} style={{ flex: 1 }} />
        <Button
          title="Xoá bill"
          variant="danger"
          icon="trash-outline"
          onPress={() =>
            Alert.alert('Xoá bill này?', 'Hành động không thể hoàn tác.', [
              { text: 'Huỷ', style: 'cancel' },
              {
                text: 'Xoá',
                style: 'destructive',
                onPress: () => {
                  deleteBill(bill.id);
                  router.back();
                },
              },
            ])
          }
          style={{ flex: 1 }}
        />
      </View>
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
});
