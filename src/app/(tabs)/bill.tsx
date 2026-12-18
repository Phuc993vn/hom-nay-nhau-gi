import { Ionicons } from '@expo/vector-icons';
import { Link, router } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Badge, Button, Card, EmptyState, LoadingView, Screen, Th } from '@/components/ui';
import { SubmergedBanner } from '@/components/SubmergedBanner';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatDate, formatVND } from '@/lib/format';
import { getOutingBills, useAppStore } from '@/store/AppStore';

export default function BillScreen() {
  const { state, loading } = useAppStore();
  const { colors } = useTheme();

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
        state.outings.map((o) => {
          const bills = getOutingBills(state, o.id);
          const total = bills.reduce((s, b) => s + b.subtotal + b.serviceFee + b.tip + b.extra, 0);
          const unsettledBills = bills.filter((b) => b.memberIds.some((m) => !b.settled[m])).length;
          return (
            <Card
              key={o.id}
              style={{ marginTop: Spacing.md }}
              onPress={() => router.push({ pathname: '/outing/[id]', params: { id: o.id } })}
            >
              <View style={styles.rowBetween}>
                <Th size="h3" weight="bold">
                  {o.name}
                </Th>
                <Th size="h3" weight="bold">
                  {formatVND(total)}
                </Th>
              </View>
              <Th size="caption" color="secondary">
                {formatDate(o.date)}
                {o.place ? ` • ${o.place}` : ''} • {o.members.length} người
              </Th>
              <View style={[styles.rowBetween, { marginTop: 10 }]}>
                <Badge text={`${bills.length} tăng`} tone="primary" />
                {o.settled ? (
                  <Badge text="💰 Đã thanh toán" tone="success" />
                ) : unsettledBills > 0 ? (
                  <Badge text={`${unsettledBills} bill chưa xong tiền`} tone="warning" />
                ) : (
                  <Badge text="Đã xong tiền ✅" tone="success" />
                )}
              </View>
              <View style={[styles.rowBetween, { marginTop: 8 }]}>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', flex: 1 }}>
                  {o.members.slice(0, 6).map((m) => (
                    <View
                      key={m.id}
                      style={[styles.avatar, { backgroundColor: colors.primarySoft }]}
                    >
                      <Th size="caption" color="muted">
                        {m.name.slice(0, 1).toUpperCase()}
                      </Th>
                    </View>
                  ))}
                  {o.members.length > 6 ? (
                    <Th size="caption" color="muted">
                      +{o.members.length - 6}
                    </Th>
                  ) : null}
                </View>
                <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
              </View>
            </Card>
          );
        })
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
});
