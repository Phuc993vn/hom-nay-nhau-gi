/**
 * Sổ quán nhậu của tôi — lưu quán + điểm sao + ghi chú + số lần đã ghé.
 * Dữ liệu lưu trên máy (AsyncStorage).
 */

import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Pressable, View } from 'react-native';

import { Button, Card, EmptyState, Screen, SectionTitle, StyledInput, Th } from '@/components/ui';
import { DeleteConfirmButton } from '@/components/DeleteConfirmButton';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAppStore } from '@/store/AppStore';
import type { Venue } from '@/lib/types';

function Stars({ value, onChange }: { value: number; onChange?: (v: number) => void }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: 4 }}>
      {[1, 2, 3, 4, 5].map((s) => (
        <Pressable key={s} onPress={onChange ? () => onChange(s) : undefined} hitSlop={8} disabled={!onChange}>
          <Ionicons name={s <= value ? 'star' : 'star-outline'} size={22} color={s <= value ? colors.warning : colors.textMuted} />
        </Pressable>
      ))}
    </View>
  );
}

export default function VenuesScreen() {
  const { state, addVenue, updateVenue, deleteVenue } = useAppStore();

  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [note, setNote] = useState('');
  const [rating, setRating] = useState(4);

  const submit = () => {
    if (!name.trim()) return;
    addVenue({ name, address, note, rating });
    setName('');
    setAddress('');
    setNote('');
    setRating(4);
    setAdding(false);
  };

  const incVisit = (v: Venue) => {
    updateVenue(v.id, { visits: v.visits + 1, lastVisitAt: new Date().toISOString() });
  };

  return (
    <Screen variant="profile">
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: Spacing.md }}>
        <Th size="h2" weight="bold">
          Quán nhậu của tôi 📍
        </Th>
        <View style={{ flex: 1 }} />
        <Button
          title={adding ? 'Đóng' : '+ Thêm quán'}
          variant="secondary"
          onPress={() => setAdding(!adding)}
        />
      </View>

      {adding ? (
        <Card style={{ marginBottom: Spacing.lg }}>
          <StyledInput placeholder="Tên quán (VD: Ốc chà búa Bình Tân)" value={name} onChangeText={setName} icon="storefront-outline" />
          <View style={{ height: Spacing.md }} />
          <StyledInput placeholder="Địa chỉ (tuỳ chọn)" value={address} onChangeText={setAddress} icon="location-outline" />
          <View style={{ height: Spacing.md }} />
          <StyledInput placeholder="Ghi chú (VD: ốc sốt me ngon, tối đông sau 8h)" value={note} onChangeText={setNote} icon="chatbubble-outline" />
          <View style={{ height: Spacing.md }} />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Th size="caption" weight="medium">Điểm:</Th>
            <Stars value={rating} onChange={setRating} />
          </View>
          <Button title="Lưu quán" icon="checkmark-outline" onPress={submit} disabled={!name.trim()} style={{ marginTop: Spacing.md }} />
        </Card>
      ) : null}

      {state.venues.length === 0 ? (
        <EmptyState title="Chưa có quán nào" subtitle="Thêm quán quen để lần sau chốt kèo nhanh hơn — kèm điểm sao và ghi chú." />
      ) : (
        <>
          <SectionTitle>{state.venues.length} quán đã lưu</SectionTitle>
          {state.venues.map((v) => (
            <Card key={v.id} style={{ marginBottom: Spacing.md }}>
              <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
                <View style={{ flex: 1 }}>
                  <Th size="body" weight="bold">
                    {v.name}
                  </Th>
                  <View style={{ marginTop: 4 }}>
                    <Stars value={v.rating} />
                  </View>
                  {v.address ? (
                    <Th size="caption" color="secondary" style={{ marginTop: 6 }}>
                      📍 {v.address}
                    </Th>
                  ) : null}
                  {v.note ? (
                    <Th size="caption" color="secondary" style={{ marginTop: 4 }}>
                      💬 {v.note}
                    </Th>
                  ) : null}
                  <Th size="caption" color="muted" style={{ marginTop: 6 }}>
                    Đã ghé {v.visits} lần
                  </Th>
                </View>
              </View>
              <View style={{ flexDirection: 'row', gap: Spacing.md, marginTop: Spacing.md }}>
                <Button title="+ Ghé lần nữa" variant="secondary" icon="beer-outline" onPress={() => incVisit(v)} style={{ flex: 1 }} />
                <DeleteConfirmButton label="Xoá quán" confirmLabel="Bấm lần nữa để xoá hẳn" onConfirm={() => deleteVenue(v.id)} />
              </View>
            </Card>
          ))}
        </>
      )}

      <Th size="caption" color="muted" style={{ marginTop: Spacing.lg, textAlign: 'center' }}>
        Sổ quán lưu trên máy bạn — không cần đăng nhập cũng dùng được.
      </Th>
    </Screen>
  );
}
