/**
 * Banner Ảnh Chìm (SubmergedBanner) — theo prototype thiết kế mới:
 *  - Ảnh nền quán nhậu (Unsplash) hoà màu, mờ theo mức watermark
 *  - Gradient theo vibe × màn hình
 *  - Lớp phủ tối dần sang phải cho chữ nổi
 *  - Hoạ tiết vector SVG riêng cho từng màn hình (ly bia, chảo lửa, hoá đơn...)
 */

import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { useTheme } from '@/hooks/use-theme';
import { BANNER_GRADIENTS, BANNER_IMAGES } from '@/theme/vibes';

export type BannerType = keyof typeof BANNER_IMAGES;

/** Hoạ tiết vector từng màn hình — chuyển thẳng từ prototype SVG */
function BannerArt({ type, size = 150 }: { type: BannerType; size?: number }) {
  const stroke = '#FDE047';
  const common = { fill: 'none', strokeWidth: 2.2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };

  return (
    <Svg width={size} height={size} viewBox="0 0 160 160">
      {type === 'home' && (
        <>
          <Path d="M38 66l26-10 18 46a8 8 0 0 1-4.5 10.3l-12 4.6a8 8 0 0 1-10.3-4.5L38 66z" fill="#FDE047" fillOpacity={0.12} stroke="none" />
          <Path d="M122 66l-26-10-18 46a8 8 0 0 0 4.5 10.3l12 4.6a8 8 0 0 0 10.3-4.5L122 66z" fill="#FDE047" fillOpacity={0.12} stroke="none" />
          <Path d="M36 64c-2-8 5-14 12-11 4-7 14-6 18 1" {...common} />
          <Path d="M124 64c2-8-5-14-12-11-4-7-14-6-18 1" {...common} />
          <Path d="M80 20v14M62 28l7 10M98 28l-7 10" stroke={stroke} {...common} />
          <Circle cx={80} cy={48} r={3} fill={stroke} />
          <Circle cx={132} cy={36} r={2.5} fill={stroke} />
          <Circle cx={28} cy={42} r={2} fill={stroke} />
        </>
      )}
      {type === 'cook' && (
        <>
          <Path d="M30 98c8 22 30 32 54 32s46-10 54-32H30z" fill="#FDE047" fillOpacity={0.15} stroke="none" />
          <Path d="M138 98l16-10" stroke="#FDE047" strokeWidth={3.5} strokeLinecap="round" />
          <Path d="M58 84c0-14 14-18 10-34 10 6 18 16 14 34" stroke={stroke} {...common} />
          <Path d="M86 84c0-10 10-14 8-26 8 5 14 12 10 26" stroke="#FB923C" {...common} />
          <Path d="M46 60c-3-8 4-14 1-22M108 56c-3-8 4-14 1-22" stroke="#FDE047" {...common} opacity={0.7} />
        </>
      )}
      {type === 'bills' && (
        <>
          <Path d="M56 26h58v104l-9-6-9 6-10-6-10 6-10-6-10 6V26z" fill="#FDE047" fillOpacity={0.12} stroke="none" />
          <Path d="M70 50h30M70 66h30M70 82h18M70 98h26" stroke="#FDE047" {...common} />
          <Circle cx={122} cy={112} r={18} fill="#FDE047" fillOpacity={0.18} />
          <Path d="M122 103v18M117 108h8a3 3 0 0 1 0 6h-6a3 3 0 0 0 0 6h8" stroke={stroke} {...common} />
        </>
      )}
      {type === 'sessionDetail' && (
        <>
          <Path d="M54 54h28v44a10 10 0 0 1-10 10H64a10 10 0 0 1-10-10V54z" fill="#FDE047" fillOpacity={0.14} stroke="none" />
          <Path d="M82 64h10a6 6 0 0 1 6 6v14a6 6 0 0 1-6 6H82" stroke="#FDE047" {...common} />
          <Path d="M52 54c0-8 7-11 11-8 4-6 13-6 16 0 5-3 10 1 10 8" stroke="#FDE047" {...common} />
          <Path d="M114 34l4 10 10 4-10 4-4 10-4-10-10-4 10-4z" fill={stroke} />
          <Circle cx={38} cy={40} r={3} fill={stroke} />
        </>
      )}
      {type === 'createSession' && (
        <>
          <Path d="M44 42h76v72H44z" fill="#FDE047" fillOpacity={0.12} stroke="none" />
          <Path d="M44 64h76M64 32v18M100 32v18" stroke="#FDE047" {...common} />
          <Path d="M68 86l10 10 20-20" stroke={stroke} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <Path d="M128 24l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill={stroke} />
        </>
      )}
      {type === 'places' && (
        <>
          <Path d="M96 36c-18 0-32 14-32 32 0 24 32 58 32 58s32-34 32-58c0-18-14-32-32-32z" fill="#FDE047" fillOpacity={0.14} stroke="none" />
          <Circle cx={96} cy={68} r={11} stroke={stroke} {...common} />
          <Path d="M36 44h22v28a11 11 0 0 1-22 0V44z" fill="#FDE047" fillOpacity={0.12} stroke="none" />
          <Path d="M47 30v14M47 83v12" stroke={stroke} {...common} />
        </>
      )}
      {type === 'profile' && (
        <>
          <Path d="M44 108h76M56 108V76h52v32" stroke="#FDE047" {...common} />
          <Path d="M66 56l14-14 14 14 12-10-4 22H58l-4-22 12 10z" stroke={stroke} fill={stroke} fillOpacity={0.18} />
        </>
      )}
    </Svg>
  );
}

export function SubmergedBanner({
  type,
  className,
  style,
  children
}: {
  type: BannerType;
  className?: string;
  style?: Record<string, number | string> | undefined;
  children: React.ReactNode;
}) {
  const { vibe, watermark } = useTheme();
  const level = watermark === 'strong' ? { img: 0.6, svg: 0.45 } : watermark === 'light' ? { img: 0.22, svg: 0.2 } : { img: 0.4, svg: 0.32 };
  const grad = (BANNER_GRADIENTS[type] || BANNER_GRADIENTS.home)[vibe];
  const img = BANNER_IMAGES[type] || BANNER_IMAGES.home;

  return (
    <View
      style={[
        styles.banner,
        style as never
      ]}
    >
      <Image
        source={{ uri: img.url }}
        accessibilityLabel={img.alt}
        style={[StyleSheet.absoluteFill, { opacity: level.img }]}
        contentFit="cover"
        transition={200}
        recyclingKey={type}
      />
      <LinearGradient colors={grad} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={StyleSheet.absoluteFill} />
      <View
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: 'rgba(14,9,6,0.38)' }
        ]}
        pointerEvents="none"
      />
      <View pointerEvents="none" style={styles.artWrap}>
        <View style={{ opacity: level.svg }}>
          <BannerArt type={type} />
        </View>
      </View>
      <View style={styles.content}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    borderRadius: 26,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)'
  },
  artWrap: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    top: 0,
    width: 176,
    alignItems: 'flex-end',
    justifyContent: 'center',
    paddingRight: 8,
    overflow: 'hidden'
  },
  content: {
    // nội dung nằm trên cùng
  }
});
