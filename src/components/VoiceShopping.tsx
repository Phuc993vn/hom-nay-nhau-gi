/**
 * VoiceShopping — ghi món đi chợ bằng GIỌNG NÓI (trên web, dùng Web Speech API).
 * Nói ví dụ: "hai cân sườn, một gói bánh đa, 3 chai nước ngọt" → app tự thêm vào danh sách.
 * Trên điện thoại: tính năng này cần module riêng, hiện đã có ở bản web — hiển thị ghi chú thân thiện.
 */

import React, { useCallback, useRef, useState } from 'react';
import { Platform, View } from 'react-native';

import { Button, Th } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { orderItemToQtyString, parseVoiceOrder } from '@/lib/voiceParse';

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error?: string }) => void) | null;
  onend: (() => void) | null;
}

function getRecognition(): SpeechRecognitionLike | null {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  };
  const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
  return Ctor ? new Ctor() : null;
}

export function VoiceShopping({ onAdd }: { onAdd: (items: { name: string; qty: string }[]) => void }) {
  const [listening, setListening] = useState(false);
  const [lastHeard, setLastHeard] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const recogRef = useRef<SpeechRecognitionLike | null>(null);

  const supported = Platform.OS === 'web' && getRecognition() !== null;

  const start = useCallback(() => {
    setError(null);
    setLastHeard(null);
    const recog = getRecognition();
    if (!recog) {
      setError('Trình duyệt này chưa hỗ trợ nói. Hãy dùng Chrome hoặc Edge trên máy tính.');
      return;
    }
    recogRef.current = recog;
    recog.lang = 'vi-VN';
    recog.interimResults = false;
    recog.continuous = false;
    recog.onresult = (e) => {
      const transcript = e.results?.[0]?.[0]?.transcript ?? '';
      if (!transcript.trim()) return;
      setLastHeard(transcript);
      const parsed = parseVoiceOrder(transcript);
      if (parsed.length > 0) {
        onAdd(parsed.map((p) => ({ name: p.name, qty: orderItemToQtyString(p) })));
      } else {
        setError('Chưa hiểu món nào từ câu nói. Thử nói rõ hơn: "hai cân sườn, một gói bánh đa".');
      }
    };
    recog.onerror = (e) => {
      if (e?.error === 'not-allowed') setError('Chưa cấp quyền micro — cho phép micro trong trình duyệt rồi thử lại.');
      else if (e?.error === 'no-speech') setError('Không nghe thấy giọng nói — thử lại nhé.');
      else setError('Có lỗi khi nghe micro. Thử lại nhé.');
      setListening(false);
    };
    recog.onend = () => setListening(false);
    setListening(true);
    recog.start();
  }, [onAdd]);

  const stop = useCallback(() => {
    recogRef.current?.stop();
    setListening(false);
  }, []);

  if (Platform.OS !== 'web') {
    return (
      <View style={{ marginBottom: Spacing.md }}>
        <Th size="caption" color="muted">
          🎙️ Ghi món bằng giọng nói hiện có trên bản web (mở app bằng Chrome/Edge).
        </Th>
      </View>
    );
  }

  return (
    <View style={{ marginBottom: Spacing.md }}>
      <Button
        title={listening ? '🎤 Đang nghe... (bấm để dừng)' : '🎙️ Nói để thêm món đi chợ'}
        variant={listening ? 'danger' : 'secondary'}
        onPress={listening ? stop : start}
      />
      {lastHeard ? (
        <Th size="caption" color="secondary" style={{ marginTop: Spacing.md }}>
          Đã nghe: “{lastHeard}” — món đã thêm vào danh sách bên dưới ✓
        </Th>
      ) : null}
      {error ? (
        <Th size="caption" color="danger" style={{ marginTop: Spacing.md }}>
          {error}
        </Th>
      ) : null}
      {!supported ? (
        <Th size="caption" color="muted" style={{ marginTop: Spacing.md }}>
          Trình duyệt chưa hỗ trợ giọng nói — dùng Chrome hoặc Edge nhé.
        </Th>
      ) : null}
    </View>
  );
}
