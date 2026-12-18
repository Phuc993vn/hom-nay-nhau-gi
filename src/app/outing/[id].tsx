import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  InfoBanner,
  LoadingView,
  Screen,
  SectionTitle,
  StyledInput,
  Th,
} from '@/components/ui';
import { SubmergedBanner } from '@/components/SubmergedBanner';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { computeAllocation } from '@/lib/billSplit';
import { formatDateTime, formatVND } from '@/lib/format';
import { billTotal, type ID } from '@/lib/types';
import { getOutingBills, useAppStore } from '@/store/AppStore';

export default function OutingDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const { state, loading, addRound, deleteOuting, updateOuting, addMember, removeMember } = useAppStore();

  const [showAddRound, setShowAddRound] = useState(false);
  const [roundTitle, setRoundTitle] = useState('');
  const [roundPlace, setRoundPlace] = useState('');
  const [roundMembers, setRoundMembers] = useState<ID[] | null>(null); // null = mặc định tất cả
  const [newMemberName, setNewMemberName] = useState('');

  const outing = state.outings.find((o) => o.id === id);
  const bills = useMemo(() => (outing ? getOutingBills(state, outing.id) : []), [state, outing]);

  const totals = useMemo(() => {
    let grand = 0;
    const perMember: Record<ID, number> = {};
    const errors: string[] = [];
    for (const b of bills) {
      grand += billTotal(b);
      const r = computeAllocation(b);
      if (r.ok) {
        Object.entries(r.amounts).forEach(([mid, amt]) => {
          perMember[mid] = (perMember[mid] ?? 0) + amt;
        });
      } else {
        errors.push(`Tăng ${b.round}: ${r.error}`);
      }
    }
    return { grand, perMember, errors };
  }, [bills]);

  if (loading) return <LoadingView />;
  if (!outing) {
    return (
      <Screen variant="bill">
        <EmptyState title="Không tìm thấy buổi nhậu" subtitle="Buổi nhậu có thể đã bị xoá." />
      </Screen>
    );
  }

  const nextRound = bills.length + 1;
  const selectedRoundMembers = roundMembers ?? outing.members.map((m) => m.id);

  const createRound = () => {
    if (selectedRoundMembers.length === 0) {
      Alert.alert('Chưa chọn ai', 'Hãy chọn ít nhất một người tham gia tăng này.');
      return;
    }
    const billId = addRound(outing.id, {
      title: roundTitle.trim() || `Tăng ${nextRound}`,
      place: roundPlace.trim() || undefined,
      memberIds: selectedRoundMembers,
    });
    setShowAddRound(false);
    setRoundTitle('');
    setRoundPlace('');
    setRoundMembers(null);
    router.push({ pathname: '/bill/[id]', params: { id: billId } });
  };

  return (
    <Screen variant="bill">
      <Card>
        <View style={styles.rowBetween}>
          <View style={{ flex: 1 }}>
            <Th size="h2" weight="bold">
              {outing.name}
            </Th>
            <Th size="caption" color="secondary">
              {formatDateTime(outing.date)}
            </Th>
            {outing.settled ? (
              <View style={{ marginTop: 4 }}>
                <Badge text="💰 ĐÃ THANH TOÁN" tone="success" />
              </View>
            ) : null}
            {outing.place ? (
              <Th size="caption" color="secondary">
                📍 {outing.place}
              </Th>
            ) : null}
            {outing.note ? (
              <Th size="caption" color="muted">
                📝 {outing.note}
              </Th>
            ) : null}
          </View>
        </View>

        <SubmergedBanner type="sessionDetail" style={{ padding: 20, alignItems: 'center' } as never}>
          <Text style={{ color: 'rgba(252,211,77,0.9)', fontSize: 12, fontWeight: '600', letterSpacing: 1 }}>
            TỔNG CHI PHÍ {bills.length} TĂNG
          </Text>
          <Text style={{ color: '#FFE066', fontSize: 30, fontWeight: '800', marginTop: 4 }}>
            {formatVND(totals.grand)}
          </Text>
        </SubmergedBanner>

        {/* Nút đánh dấu đã thanh toán cả buổi */}
        {outing.settled ? (
          <View style={{ marginTop: Spacing.md, gap: 8 }}>
            <View style={[styles.settledBox, { backgroundColor: colors.successSoft, borderColor: colors.success }]}>
              <Ionicons name="checkmark-done-circle" size={22} color={colors.success} />
              <View style={{ flex: 1 }}>
                <Th size="body" weight="bold" color="default">
                  Đã thanh toán xong
                </Th>
                <Th size="caption" color="secondary">
                  Chủ tiệc đã thu đủ tiền cho cả buổi{outing.settledAt ? ` • ${formatDateTime(outing.settledAt)}` : ''}
                </Th>
              </View>
            </View>
            <Button
              title="Bỏ đánh dấu đã thanh toán"
              variant="ghost"
              icon="refresh-outline"
              onPress={() => updateOuting(outing.id, { settled: false, settledAt: undefined })}
            />
          </View>
        ) : (
          <Button
            title="Đánh dấu đã thanh toán cả buổi"
            icon="checkmark-done"
            variant="secondary"
            onPress={() =>
              Alert.alert('Đánh dấu đã thanh toán?', 'Cả buổi nhậu này sẽ được ghi nhận là đã thu đủ tiền.', [
                { text: 'Huỷ', style: 'cancel' },
                {
                  text: 'Đã thanh toán',
                  style: 'default',
                  onPress: () => updateOuting(outing.id, { settled: true, settledAt: new Date().toISOString() }),
                },
              ])
            }
            style={{ marginTop: Spacing.md }}
          />
        )}

        <Th size="caption" color="secondary" style={{ marginTop: Spacing.md }}>
          Chi phí mỗi người (cả buổi):
        </Th>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 6 }}>
          {outing.members.map((m) => (
            <View key={m.id} style={[styles.memberCost, { backgroundColor: colors.backgroundElement }]}>
              <Th size="caption" weight="bold">
                {m.name}
              </Th>
              <Th size="caption" color="secondary">
                {formatVND(totals.perMember[m.id] ?? 0)}
              </Th>
            </View>
          ))}
        </View>
        {totals.errors.length > 0 ? <ErrorBanner message={totals.errors[0]} /> : null}
      </Card>

      <InfoBanner message="Mỗi tăng là một bill độc lập. Người không đi tăng sau không phải chịu chi phí tăng đó." />

      {/* Timeline các tăng */}
      <SectionTitle>Dòng thời gian</SectionTitle>
      {bills.map((b, idx) => {
        const allSettled = b.memberIds.every((m) => b.settled[m]);
        return (
          <View key={b.id}>
            {idx > 0 ? <View style={styles.timelineConnector} /> : null}
            <Card onPress={() => router.push({ pathname: '/bill/[id]', params: { id: b.id } })}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View style={[styles.roundBadge, { backgroundColor: colors.primary }]}>
                  <Text style={{ color: '#fff', fontWeight: '800', fontSize: 15 }}>{b.round}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <View style={styles.rowBetween}>
                    <Th size="body" weight="bold">
                      {b.title}
                    </Th>
                    <Th size="body" weight="bold">
                      {formatVND(billTotal(b))}
                    </Th>
                  </View>
                  <Th size="caption" color="secondary">
                    {b.place ? `📍 ${b.place} • ` : ''}
                    {b.memberIds.length} người tham gia
                  </Th>
                  <View style={{ marginTop: 6 }}>
                    <Badge
                      text={allSettled ? 'Đã xong tiền ✅' : 'Chưa xong tiền'}
                      tone={allSettled ? 'success' : 'warning'}
                    />
                  </View>
                </View>
                <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
              </View>
            </Card>
          </View>
        );
      })}

      {/* Thêm tăng */}
      {!showAddRound ? (
        <Button
          title={`Thêm tăng ${nextRound} (tăng tiếp)`}
          icon="add-circle-outline"
          variant="secondary"
          onPress={() => setShowAddRound(true)}
          style={{ marginTop: Spacing.md }}
        />
      ) : (
        <Card style={{ marginTop: Spacing.md }}>
          <Th size="h3" weight="bold">
            Tạo tăng {nextRound}
          </Th>
          <Th size="caption" color="secondary">
            Ai tiếp tục đi? Bỏ chọn người đã về. Có thể thêm người mới bên dưới.
          </Th>
          <View style={{ marginTop: Spacing.md }}>
            <StyledInput
              placeholder={`Tên tăng (mặc định: Tăng ${nextRound}) — ví dụ: Karaoke`}
              value={roundTitle}
              onChangeText={setRoundTitle}
            />
          </View>
          <View style={{ marginTop: Spacing.md }}>
            <StyledInput
              placeholder="Địa điểm tăng này (không bắt buộc)"
              value={roundPlace}
              onChangeText={setRoundPlace}
              icon="location-outline"
            />
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: Spacing.md }}>
            {outing.members.map((m) => {
              const selected = selectedRoundMembers.includes(m.id);
              return (
                <Pressable
                  key={m.id}
                  onPress={() => {
                    if (roundMembers === null) {
                      setRoundMembers(outing.members.map((x) => x.id).filter((x) => x !== m.id));
                    } else {
                      setRoundMembers(
                        selected ? roundMembers.filter((x) => x !== m.id) : [...roundMembers, m.id],
                      );
                    }
                  }}
                  style={[
                    styles.pickMember,
                    {
                      borderColor: selected ? colors.primary : colors.border,
                      backgroundColor: selected ? colors.primarySoft : colors.card,
                    },
                  ]}
                >
                  <Ionicons
                    name={selected ? 'checkmark-circle' : 'ellipse-outline'}
                    size={18}
                    color={selected ? colors.primary : colors.textMuted}
                  />
                  <Th size="caption" weight={selected ? 'bold' : 'normal'}>
                    {m.name}
                  </Th>
                </Pressable>
              );
            })}
          </View>
          <View style={{ flexDirection: 'row', gap: Spacing.md, marginTop: Spacing.md }}>
            <Button title="Tạo tăng này" icon="beer" onPress={createRound} style={{ flex: 1 }} />
            <Button title="Huỷ" variant="ghost" onPress={() => setShowAddRound(false)} style={{ flex: 1 }} />
          </View>
        </Card>
      )}

      {/* Quản lý thành viên */}
      <SectionTitle>Thành viên ({outing.members.length})</SectionTitle>
      <Card>
        <View style={{ flexDirection: 'row', gap: Spacing.md }}>
          <View style={{ flex: 1 }}>
            <StyledInput
              placeholder="Thêm người mới cho buổi đi chơi"
              value={newMemberName}
              onChangeText={setNewMemberName}
              onSubmitEditing={() => {
                if (newMemberName.trim()) {
                  addMember(outing.id, newMemberName);
                  setNewMemberName('');
                }
              }}
              returnKeyType="done"
            />
          </View>
          <Button
            title="Thêm"
            variant="secondary"
            icon="add"
            onPress={() => {
              if (newMemberName.trim()) {
                addMember(outing.id, newMemberName);
                setNewMemberName('');
              }
            }}
          />
        </View>
        <View style={{ marginTop: Spacing.md, gap: 4 }}>
          {outing.members.map((m) => {
            const billsIn = bills.filter((b) => b.memberIds.includes(m.id)).length;
            return (
              <View key={m.id} style={[styles.rowBetween, { paddingVertical: 6 }]}>
                <View>
                  <Th size="body">{m.name}</Th>
                  <Th size="caption" color="muted">
                    Tham gia {billsIn}/{bills.length} tăng
                  </Th>
                </View>
                <Pressable
                  onPress={() =>
                    Alert.alert('Xoá thành viên?', `${m.name} sẽ bị xoá khỏi buổi đi chơi và mọi bill.`, [
                      { text: 'Huỷ', style: 'cancel' },
                      { text: 'Xoá', style: 'destructive', onPress: () => removeMember(outing.id, m.id) },
                    ])
                  }
                  hitSlop={10}
                >
                  <Ionicons name="person-remove-outline" size={20} color={colors.danger} />
                </Pressable>
              </View>
            );
          })}
        </View>
      </Card>

      {/* Xoá buổi nhậu — nút to rõ, xoá xong quay về danh sách bill */}
      <Button
        title="Xoá buổi nhậu này"
        variant="danger"
        icon="trash-outline"
        onPress={() =>
          Alert.alert('Xoá cả buổi nhậu?', 'Toàn bộ bill và lịch sử của buổi này sẽ bị xoá vĩnh viễn.', [
            { text: 'Huỷ', style: 'cancel' },
            {
              text: 'Xoá',
              style: 'destructive',
              onPress: () => {
                deleteOuting(outing.id);
                // Quay về danh sách bill bằng replace — không để lại màn hình của buổi đã xoá
                setTimeout(() => {
                  try {
                    router.replace('/(tabs)/bill');
                  } catch {
                    router.back();
                  }
                }, 50);
              },
            },
          ])
        }
        style={{ marginTop: Spacing.xl }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  totalBox: {
    borderRadius: 14,
    borderWidth: 1.5,
    padding: Spacing.md,
    marginTop: Spacing.lg,
    alignItems: 'center',
  },
  memberCost: { borderRadius: 10, paddingVertical: 6, paddingHorizontal: 10, marginRight: 8, marginBottom: 8 },
  roundBadge: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  timelineConnector: {
    width: 2,
    height: 18,
    backgroundColor: '#D6D3D1',
    marginLeft: 30,
    marginVertical: 2,
  },
  pickMember: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 999,
    paddingVertical: 7,
    paddingHorizontal: 12,
    marginRight: 8,
    marginBottom: 8,
  },
  settledBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1.5,
    borderRadius: 12,
    padding: Spacing.md,
  },
});
