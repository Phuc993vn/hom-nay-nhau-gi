/**
 * IntroSplash — màn hình chào mừng khi mở app (chạy 1 lần mỗi lần mở app):
 *  1) 2 ly bia 🍺 trượt vào cụng nhau → lóe sáng
 *  2) Bia tràn: cụm bọt bia phồng lên quanh miệng ly + bong bóng bay lên
 *  3) Chữ "Chào mừng đến với HÔM NAY NHẬU GÌ" hiện ra
 *  4) Logo app xuất hiện với vành sáng nhấp nháy xung quanh
 *  5) Mờ dần → vào app (chạm màn hình để bỏ qua bất cứ lúc nào)
 * Chỉ dùng Animated có sẵn của React Native — không thêm thư viện mới.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

const BUBBLES = Array.from({ length: 12 }, (_, i) => ({
  key: `b${i}`,
  size: 10 + ((i * 7) % 14),
  x: -110 + i * 20 + ((i % 3) * 6),
  drift: i % 2 === 0 ? -14 : 16,
}));

// Cụm bọt bia phồng lên quanh miệng ly (toạ độ so với tâm sân khấu)
const FOAM_BLOBS = [
  { key: 'f0', size: 58, x: -66, y: -34, delay: 0 },
  { key: 'f1', size: 44, x: 58, y: -42, delay: 60 },
  { key: 'f2', size: 34, x: -20, y: -58, delay: 120 },
  { key: 'f3', size: 64, x: 22, y: -18, delay: 180 },
  { key: 'f4', size: 40, x: -92, y: 6, delay: 240 },
  { key: 'f5', size: 48, x: 88, y: 2, delay: 300 },
  { key: 'f6', size: 30, x: 0, y: -72, delay: 360 },
];

export function IntroSplash({ onDone }: { onDone: () => void }) {
  // Mỗi hiệu ứng một Animated.Value riêng (khởi tạo trong useState để ổn định qua render)
  const [container] = useState(() => new Animated.Value(1));
  const [glassL] = useState(() => new Animated.Value(0));
  const [glassR] = useState(() => new Animated.Value(0));
  const [clink] = useState(() => new Animated.Value(0));
  const [flash] = useState(() => new Animated.Value(0));
  const [blobs] = useState(() => FOAM_BLOBS.map(() => new Animated.Value(0)));
  const [bubbles] = useState(() => BUBBLES.map(() => new Animated.Value(0)));
  const [textIn] = useState(() => new Animated.Value(0));
  const [glassesOut] = useState(() => new Animated.Value(1));
  const [logoIn] = useState(() => new Animated.Value(0));
  const [glowA] = useState(() => new Animated.Value(0));
  const [glowB] = useState(() => new Animated.Value(0));
  const doneRef = useRef(false);

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    Animated.timing(container, { toValue: 0, duration: 380, useNativeDriver: true }).start(() => onDone());
  }, [container, onDone]);

  useEffect(() => {
    const clinkStage = Animated.sequence([
      Animated.timing(clink, { toValue: 0.6, duration: 130, easing: Easing.in(Easing.quad), useNativeDriver: true }),
      Animated.timing(clink, { toValue: 1, duration: 180, easing: Easing.out(Easing.bounce), useNativeDriver: true }),
    ]);
    const seq = Animated.sequence([
      // 1) Hai ly bia trượt vào giữa
      Animated.parallel([
        Animated.timing(glassL, { toValue: 1, duration: 700, easing: Easing.out(Easing.back(1.3)), useNativeDriver: true }),
        Animated.timing(glassR, { toValue: 1, duration: 700, easing: Easing.out(Easing.back(1.3)), useNativeDriver: true }),
      ]),
      // 2) Cụng! — rung nhẹ + lóe sáng
      Animated.parallel([clinkStage, Animated.timing(flash, { toValue: 1, duration: 340, useNativeDriver: true })]),
      // 3) Bia tràn bọt: cụm bọt phồng lên + bong bóng bay
      Animated.parallel([
        Animated.stagger(
          55,
          blobs.map((b) =>
            Animated.timing(b, { toValue: 1, duration: 850, easing: Easing.out(Easing.back(1.6)), useNativeDriver: true }),
          ),
        ),
        Animated.stagger(
          45,
          bubbles.map((b) => Animated.timing(b, { toValue: 1, duration: 800, easing: Easing.out(Easing.quad), useNativeDriver: true })),
        ),
      ]),
      // 4) Chữ chào mừng hiện ra rồi giữ một nhịp
      Animated.timing(textIn, { toValue: 1, duration: 600, easing: Easing.out(Easing.back(1.15)), useNativeDriver: true }),
      Animated.delay(550),
      // 5) Ẩn 2 ly bia + chữ, logo hiện lên
      Animated.parallel([
        Animated.timing(glassesOut, { toValue: 0, duration: 450, useNativeDriver: true }),
        Animated.timing(textIn, { toValue: 0, duration: 450, useNativeDriver: true }),
        Animated.timing(logoIn, { toValue: 1, duration: 650, easing: Easing.out(Easing.back(1.25)), useNativeDriver: true }),
      ]),
      // 6) Vành sáng quanh logo nhấp nháy (vòng lặp — timer bên dưới sẽ kết thúc)
      Animated.parallel([
        Animated.loop(
          Animated.sequence([
            Animated.timing(glowA, { toValue: 1, duration: 850, useNativeDriver: true }),
            Animated.timing(glowA, { toValue: 0, duration: 850, useNativeDriver: true }),
          ]),
        ),
        Animated.loop(
          Animated.sequence([
            Animated.timing(glowB, { toValue: 1, duration: 1050, useNativeDriver: true }),
            Animated.timing(glowB, { toValue: 0, duration: 1050, useNativeDriver: true }),
          ]),
        ),
      ]),
    ]);
    seq.start();
    const timer = setTimeout(finish, 6100);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---- Nội suy hình ảnh ----
  const glassLStyle = {
    transform: [
      { translateX: glassL.interpolate({ inputRange: [0, 1], outputRange: [-190, -42] }) },
      { rotate: glassL.interpolate({ inputRange: [0, 1], outputRange: ['-28deg', '14deg'] }) },
      { scale: clink.interpolate({ inputRange: [0, 0.6, 0.75, 1], outputRange: [1, 1.16, 0.96, 1] }) },
    ],
    opacity: glassesOut,
  };
  const glassRStyle = {
    transform: [
      { translateX: glassR.interpolate({ inputRange: [0, 1], outputRange: [190, 42] }) },
      { rotate: glassR.interpolate({ inputRange: [0, 1], outputRange: ['28deg', '-14deg'] }) },
      { scale: clink.interpolate({ inputRange: [0, 0.6, 0.75, 1], outputRange: [1, 1.16, 0.96, 1] }) },
    ],
    opacity: glassesOut,
  };
  const flashStyle = {
    opacity: flash.interpolate({ inputRange: [0, 0.45, 1], outputRange: [0, 0.5, 0] }),
  };
  const textStyle = {
    opacity: textIn,
    transform: [{ scale: textIn.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] }) }, { translateY: textIn.interpolate({ inputRange: [0, 1], outputRange: [18, 0] }) }],
  };
  const logoStyle = {
    opacity: logoIn,
    transform: [{ scale: logoIn.interpolate({ inputRange: [0, 1], outputRange: [0.55, 1] }) }],
  };
  const ringA = {
    transform: [{ scale: glowA.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1.18] }) }],
    opacity: glowA.interpolate({ inputRange: [0, 1], outputRange: [0, 0.9] }),
  };
  const ringB = {
    transform: [{ scale: glowB.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1.38] }) }],
    opacity: glowB.interpolate({ inputRange: [0, 1], outputRange: [0, 0.8] }),
  };

  return (
    <Animated.View style={[styles.fill, { opacity: container }]}>
      <Pressable style={styles.fill} onPress={finish}>
        <LinearGradient colors={['#141B2E', '#1B1233', '#241030']} style={styles.fill}>
          {/* Lóe sáng lúc cụng ly */}
          <Animated.View pointerEvents="none" style={[styles.flash, flashStyle]} />

          {/* Hai ly bia cụng nhau + bọt bia tràn */}
          <View style={styles.stage} pointerEvents="none">
            {/* Cụm bọt bia phồng lên (nằm sau ly, mờ dần cùng ly) */}
            {blobs.map((b, i) => (
              <Animated.View
                key={FOAM_BLOBS[i].key}
                style={[
                  styles.blob,
                  {
                    width: FOAM_BLOBS[i].size,
                    height: FOAM_BLOBS[i].size,
                    left: '50%',
                    top: '50%',
                    marginLeft: FOAM_BLOBS[i].x - FOAM_BLOBS[i].size / 2,
                    marginTop: FOAM_BLOBS[i].y - FOAM_BLOBS[i].size / 2,
                  },
                  {
                    transform: [{ scale: b.interpolate({ inputRange: [0, 1], outputRange: [0, 1] }) }],
                    opacity: Animated.multiply(
                      b.interpolate({ inputRange: [0, 0.7, 1], outputRange: [0, 0.95, 0.8] }),
                      glassesOut,
                    ),
                  },
                ]}
              />
            ))}
            <Animated.View style={glassLStyle}>
              <Text style={styles.glass}>🍺</Text>
            </Animated.View>
            <Animated.View style={glassRStyle}>
              <Text style={styles.glass}>🍺</Text>
            </Animated.View>
            {/* Bong bóng bia bay lên */}
            {bubbles.map((b, i) => (
              <Animated.View
                key={BUBBLES[i].key}
                style={[
                  styles.bubble,
                  {
                    width: BUBBLES[i].size,
                    height: BUBBLES[i].size,
                    left: '50%',
                    marginLeft: BUBBLES[i].x,
                  },
                  {
                    transform: [
                      { translateY: b.interpolate({ inputRange: [0, 1], outputRange: [10, -95] }) },
                      { translateX: b.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, BUBBLES[i].drift, BUBBLES[i].drift * 0.4] }) },
                    ],
                    opacity: b.interpolate({ inputRange: [0, 0.25, 1], outputRange: [0, 0.9, 0] }),
                  },
                ]}
              />
            ))}
          </View>

          {/* Chữ chào mừng */}
          <Animated.View style={[textStyle, styles.textWrap]} pointerEvents="none">
            <Text style={styles.welcomeSmall}>Chào mừng đến với</Text>
            <Text style={styles.welcomeBig}>HÔM NAY NHẬU GÌ</Text>
          </Animated.View>

          {/* Logo app + vành sáng */}
          <View style={styles.logoWrap} pointerEvents="none">
            <Animated.View style={[ringA, styles.ring, styles.ringA]} />
            <Animated.View style={[ringB, styles.ring, styles.ringB]} />
            <Animated.View style={logoStyle}>
              <Image source={require('../../assets/images/icon.png')} style={styles.logo} resizeMode="cover" />
            </Animated.View>
          </View>

          <Text style={styles.skipHint}>Chạm màn hình để bỏ qua</Text>
        </LinearGradient>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  fill: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 } as const,
  flash: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: '#FFFFFF' } as const,
  stage: { position: 'absolute', top: '32%', left: 0, right: 0, height: 140, alignItems: 'center', justifyContent: 'center' },
  glass: { fontSize: 86, textAlign: 'center' },
  blob: {
    position: 'absolute',
    borderRadius: 999,
    backgroundColor: 'rgba(255,241,183,0.9)',
  },
  bubble: {
    position: 'absolute',
    top: -6,
    borderRadius: 999,
    backgroundColor: 'rgba(255,248,214,0.9)',
  },
  textWrap: { position: 'absolute', top: '50%', left: 12, right: 12, alignItems: 'center' },
  welcomeSmall: { color: '#D9C58B', fontSize: 15, letterSpacing: 1, marginBottom: 10 },
  welcomeBig: { color: '#FCD34D', fontSize: 29, fontWeight: '900', letterSpacing: 1.2, textShadowColor: 'rgba(252,211,77,0.45)', textShadowRadius: 16, textAlign: 'center' },
  logoWrap: { position: 'absolute', top: '50%', left: 0, right: 0, alignItems: 'center', marginTop: 84 },
  ring: { position: 'absolute', borderRadius: 999 },
  ringA: { width: 200, height: 200, backgroundColor: 'rgba(252,211,77,0.22)' },
  ringB: { width: 230, height: 230, borderWidth: 2, borderColor: 'rgba(252,211,77,0.75)', backgroundColor: 'transparent' },
  logo: { width: 148, height: 148, borderRadius: 34, borderWidth: 2, borderColor: 'rgba(252,211,77,0.55)' },
  skipHint: { position: 'absolute', bottom: 26, left: 0, right: 0, textAlign: 'center', color: 'rgba(255,255,255,0.45)', fontSize: 13 },
});
