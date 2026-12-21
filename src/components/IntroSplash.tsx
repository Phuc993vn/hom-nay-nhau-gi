/**
 * IntroSplash — màn hình chào mừng khi mở app (chạy 1 lần mỗi lần mở app):
 *  - Phát video chào mừng do chủ app tạo (assets/videos/intro.mp4, 10s phát nhanh ~2.8x)
 *  - Chữ "Chào mừng đến với HÔM NAY NHẬU GÌ" hiện dần ở cuối video
 *  - Mờ dần → vào app (chạm màn hình để bỏ qua bất cứ lúc nào)
 *  - Tổng thời lượng ~4 giây
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text } from 'react-native';
import { useVideoPlayer, VideoView } from 'expo-video';

const INTRO_TOTAL_MS = 4100;
const TEXT_AT_MS = 2200;
const VIDEO_RATE = 2.8; // video gốc 10s → phát nhanh còn ~3.6s

export function IntroSplash({ onDone }: { onDone: () => void }) {
  const [container] = useState(() => new Animated.Value(1));
  const [textIn] = useState(() => new Animated.Value(0));
  const doneRef = useRef(false);

  const player = useVideoPlayer(require('../../assets/videos/intro.mp4'), (p) => {
    p.loop = false;
    p.muted = true;
    p.playbackRate = VIDEO_RATE;
  });

  // Play sau khi mount — gọi play() trong setup callback bị mất trên web
  useEffect(() => {
    player.play();
  }, [player]);

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    player.pause();
    Animated.timing(container, { toValue: 0, duration: 420, useNativeDriver: true }).start(() => onDone());
  }, [container, onDone, player]);

  useEffect(() => {
    const timers = [
      setTimeout(
        () => Animated.timing(textIn, { toValue: 1, duration: 550, easing: Easing.out(Easing.back(1.15)), useNativeDriver: true }).start(),
        TEXT_AT_MS,
      ),
      setTimeout(finish, INTRO_TOTAL_MS),
    ];
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <Animated.View style={[styles.fill, { opacity: container }]}>
      <Pressable style={styles.fill} onPress={finish}>
        {/* Video chào mừng tràn màn hình */}
        <VideoView
          player={player}
          style={styles.fill}
          contentFit="cover"
          nativeControls={false}
          allowsPictureInPicture={false}
        />

        {/* Lời chào mừng hiện dần */}
        <Animated.View style={[styles.textWrap, { opacity: textIn }]} pointerEvents="none">
          <Text style={styles.welcomeSmall}>Chào mừng đến với</Text>
          <Text style={styles.welcomeBig}>HÔM NAY NHẬU GÌ</Text>
        </Animated.View>

        <Text style={styles.skipHint}>Chạm màn hình để bỏ qua</Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  fill: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, width: '100%', height: '100%', backgroundColor: '#000000' } as const,
  textWrap: {
    position: 'absolute',
    top: '66%',
    left: 24,
    right: 24,
    alignItems: 'center',
    backgroundColor: 'rgba(12,10,20,0.55)',
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 10,
  } as const,
  welcomeSmall: { color: '#F5E6B8', fontSize: 15, letterSpacing: 1, marginBottom: 6 },
  welcomeBig: { color: '#FCD34D', fontSize: 28, fontWeight: '900', letterSpacing: 1.2, textAlign: 'center' },
  skipHint: { position: 'absolute', bottom: 26, left: 0, right: 0, textAlign: 'center', color: 'rgba(255,255,255,0.55)', fontSize: 13, textShadowColor: 'rgba(0,0,0,0.6)', textShadowRadius: 6 },
});
