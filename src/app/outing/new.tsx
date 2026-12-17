import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { View } from 'react-native';

import { Button, Card, Chip, Field, InfoBanner, Screen, StyledInput, Th } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useAppStore } from '@/store/AppStore';

export default function NewOutingScreen() {
  const { createOuting } = useAppStore();
  const params = useLocalSearchParams<{ placeName?: string }>();
  const [name, setName] = useState('');
  const [place, setPlace] = useState(params.placeName ?? '');
  const [note, setNote] = useState('');
  const [memberInput, setMemberInput] = useState('');
  const [members, setMembers] = useState<string[]>(['Tôi']);

  const addMember = () => {
    const n = memberInput.trim();
    if (!n || members.includes(n)) return;
    setMembers([...members, n]);
    setMemberInput('');
  };

  const submit = () => {
    if (members.length < 2) {
      // Vẫn cho tạo với 1 người, nhưng nhắc nhẹ
    }
    const id = createOuting({
      name,
      date: new Date().toISOString(),
      place,
      note,
      memberNames: members,
    });
    router.replace({ pathname: '/outing/[id]', params: { id } });
  };

  return (
    <Screen variant="bill">
      <Th size="h1" weight="bold">
        Tạo buổi nhậu mới 🍻
      </Th>
      <Th size="body" color="secondary">
        Chỉ vài thông tin là xong — bill và cách chia có thể chỉnh sau.
      </Th>

      <Card style={{ marginTop: Spacing.lg }}>
        <Field label="Tên buổi nhậu" required>
          <StyledInput
            placeholder="Ví dụ: Nhậu cuối tuần với hội anh em"
            value={name}
            onChangeText={setName}
          />
        </Field>

        <Field label="Ngày giờ" hint="Mặc định là thời điểm tạo buổi nhậu.">
          <StyledInput
            placeholder="Bây giờ"
            value={new Date().toLocaleString('vi-VN')}
            editable={false}
            icon="time-outline"
          />
        </Field>

        <Field label="Quán / địa điểm buổi đầu (không bắt buộc)">
          <StyledInput
            placeholder="Ví dụ: Quán lẩu ếch Lê Văn Sỹ"
            value={place}
            onChangeText={setPlace}
            icon="location-outline"
          />
        </Field>

        <Field label="Ghi chú (không bắt buộc)">
          <StyledInput placeholder="Ví dụ: sinh nhật Tí, tăng 2 là karaoke..." value={note} onChangeText={setNote} />
        </Field>

        <Field label="Thành viên" required hint="Nhập tên từng người, bấm Thêm. Có thể thêm bớt sau.">
          <View style={{ flexDirection: 'row', gap: Spacing.md }}>
            <View style={{ flex: 1 }}>
              <StyledInput
                placeholder="Tên thành viên"
                value={memberInput}
                onChangeText={setMemberInput}
                onSubmitEditing={addMember}
                returnKeyType="done"
              />
            </View>
            <Button title="Thêm" variant="secondary" onPress={addMember} icon="add" />
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: Spacing.md }}>
            {members.map((m) => (
              <Chip
                key={m}
                label={`${m}  ✕`}
                selected
                onPress={() => setMembers(members.filter((x) => x !== m))}
              />
            ))}
          </View>
        </Field>

        {members.length < 2 ? (
          <InfoBanner message="Buổi nhậu một mình cũng... OK! Nhưng thêm bạn bè vào mới cần chia bill nhé 😄" />
        ) : null}

        <Button title="Tạo buổi nhậu" icon="beer-outline" onPress={submit} disabled={members.length === 0} />
      </Card>
    </Screen>
  );
}
