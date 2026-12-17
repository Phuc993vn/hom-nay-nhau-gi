/**
 * Hệ thống 3 VIBE quán nhậu (theo prototype thiết kế mới):
 *  - beer-charcoal: "Bia & Than Hồng" — nền than tối + cam amber
 *  - neon-street:   "Vỉa Hè Neon" — nền tím đêm + hồng neon
 *  - golden-lager:  "Bọt Bia Vàng" — nền kem sáng vàng nectar
 */

export type VibeId =
  | 'beer-charcoal'
  | 'neon-street'
  | 'golden-lager'
  | 'stout-copper'
  | 'fresh-lager';
export type WatermarkLevel = 'light' | 'medium' | 'strong';

export const VIBE_OPTIONS: { id: VibeId; label: string; icon: string }[] = [
  { id: 'beer-charcoal', label: 'Than Hồng', icon: '🔥' },
  { id: 'neon-street', label: 'Neon', icon: '🏮' },
  { id: 'golden-lager', label: 'Bọt Vàng', icon: '🍺' },
  { id: 'stout-copper', label: 'Đen Đồng', icon: '🥃' },
  { id: 'fresh-lager', label: 'SG Xanh', icon: '🌿' }
];

export const WATERMARK_LEVELS: { id: WatermarkLevel; label: string; imgOpacity: number; svgOpacity: number }[] = [
  { id: 'light', label: 'Nhẹ', imgOpacity: 0.22, svgOpacity: 0.2 },
  { id: 'medium', label: 'Vừa', imgOpacity: 0.42, svgOpacity: 0.34 },
  { id: 'strong', label: 'Đậm', imgOpacity: 0.62, svgOpacity: 0.48 }
];

/** Màu gradient banner theo từng màn hình × vibe (from → via → to) */
export const BANNER_GRADIENTS: Record<string, Record<VibeId, [string, string, string]>> = {
  home: {
    'beer-charcoal': ['#2A1105', '#9A3412', '#EA580C'],
    'neon-street': ['#180B29', '#9D174D', '#E11D48'],
    'golden-lager': ['#78350F', '#D97706', '#F59E0B'],
    'stout-copper': ['#140D06', '#5C3A1E', '#C87F32'],
    'fresh-lager': ['#2E4A12', '#6DA21E', '#A3CE4B']
  },
  cook: {
    'beer-charcoal': ['#1C1008', '#7C2D12', '#C2410C'],
    'neon-street': ['#160C24', '#7E22CE', '#DB2777'],
    'golden-lager': ['#713F12', '#B45309', '#D97706'],
    'stout-copper': ['#120B05', '#4A2F18', '#B47024'],
    'fresh-lager': ['#27400F', '#5C8F1A', '#8FBE3A']
  },
  bills: {
    'beer-charcoal': ['#1B120B', '#78350F', '#D97706'],
    'neon-street': ['#140B24', '#6D28D9', '#EC4899'],
    'golden-lager': ['#78350F', '#B45309', '#F59E0B'],
    'stout-copper': ['#120C06', '#54371C', '#D08A2E'],
    'fresh-lager': ['#243C10', '#5A8A18', '#9BC742']
  },
  sessionDetail: {
    'beer-charcoal': ['#1E1208', '#451A03', '#B45309'],
    'neon-street': ['#120A21', '#581C87', '#BE185D'],
    'golden-lager': ['#451A03', '#92400E', '#D97706'],
    'stout-copper': ['#100B05', '#3D2812', '#B87A28'],
    'fresh-lager': ['#20340E', '#4A7516', '#8FBE3A']
  },
  createSession: {
    'beer-charcoal': ['#221107', '#9A3412', '#EA580C'],
    'neon-street': ['#170A26', '#86198F', '#E11D48'],
    'golden-lager': ['#78350F', '#C2410C', '#F59E0B'],
    'stout-copper': ['#130C05', '#63401F', '#C87F32'],
    'fresh-lager': ['#2A440F', '#69A020', '#A9D44E']
  },
  places: {
    'beer-charcoal': ['#1C0F08', '#7F1D1D', '#EA580C'],
    'neon-street': ['#130A22', '#9D174D', '#F43F5E'],
    'golden-lager': ['#7C2D12', '#B45309', '#F59E0B'],
    'stout-copper': ['#110A05', '#4A2418', '#B47024'],
    'fresh-lager': ['#22380E', '#57841A', '#93C33E']
  },
  profile: {
    'beer-charcoal': ['#1A110A', '#451A03', '#92400E'],
    'neon-street': ['#140B24', '#4C1D95', '#9D174D'],
    'golden-lager': ['#451A03', '#92400E', '#D97706'],
    'stout-copper': ['#0F0A05', '#3D2A12', '#A8661F'],
    'fresh-lager': ['#1E320C', '#4E7A14', '#86B834']
  }
};

/** Ảnh nền banner (Unsplash) theo từng màn hình */
export const BANNER_IMAGES: Record<string, { url: string; alt: string }> = {
  home: { url: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=800&q=80', alt: 'Bia tươi và đồ nướng than hồng' },
  cook: { url: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=800&q=80', alt: 'Chảo lửa xào nấu' },
  bills: { url: 'https://images.unsplash.com/photo-1514933651103-005eec06c04b?auto=format&fit=crop&w=800&q=80', alt: 'Bàn tiệc nhậu cụng ly' },
  sessionDetail: { url: 'https://images.unsplash.com/photo-1575037614876-c38a4d44f5b8?auto=format&fit=crop&w=800&q=80', alt: 'Ly bia cụng nhau' },
  createSession: { url: 'https://images.unsplash.com/photo-1529543544282-ea669407fca3?auto=format&fit=crop&w=800&q=80', alt: 'Hội bạn nâng ly' },
  places: { url: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=80', alt: 'Đèn lồng quán nhậu' },
  profile: { url: 'https://images.unsplash.com/photo-1538488881038-e252a119ace7?auto=format&fit=crop&w=800&q=80', alt: 'Quầy bar ấm cúng' }
};

/** Nền gradient màn hình (xấp xỉ radial của prototype bằng linear 3 màu).
 *  Các vibe tối được pha đậm sắc màu riêng ở phần trên để đổi vibe là thấy ngay khác biệt. */
export const VIBE_BG_GRADIENT: Record<VibeId, [string, string, string]> = {
  'beer-charcoal': ['#2A1A0D', '#150D07', '#1D1209'],
  'neon-street': ['#1F0F3D', '#0D0618', '#180B2C'],
  'golden-lager': ['#FFFDF7', '#FEF3C7', '#FDE9A8'],
  'stout-copper': ['#301D0B', '#170E05', '#261607'],
  'fresh-lager': ['#F7FCF0', '#EAF5DA', '#DDF0C4']
};

export interface VibeTokens {
  id: VibeId;
  isDark: boolean;
  /** Nền màn hình & card */
  background: string;
  card: string;
  border: string;
  /** Chữ */
  text: string;
  textSecondary: string;
  textMuted: string;
  /** Nhãn hiệu & nhấn */
  primary: string;
  primaryDark: string;
  primarySoft: string;
  accent: string;
  accentSoft: string;
  /** Trạng thái */
  success: string;
  successSoft: string;
  danger: string;
  dangerSoft: string;
  info: string;
  infoSoft: string;
  warning: string;
  warningSoft: string;
  /** Tương thích chỗ cũ */
  backgroundElement: string;
  backgroundSelected: string;
  /** Màu bọt bia bay */
  bubbleColor: string;
  bubbleGlow: string;
  /** Màu hoạ tiết nền */
  patternColor: string;
}

export const VIBE_TOKENS: Record<VibeId, VibeTokens> = {
  'beer-charcoal': {
    id: 'beer-charcoal',
    isDark: true,
    background: '#0E0A08',
    card: '#1E1612',
    border: '#3A2C20',
    text: '#FFF8F0',
    textSecondary: '#B8A191',
    textMuted: '#8A7666',
    primary: '#FF8A00',
    primaryDark: '#FFB800',
    primarySoft: '#3A2410',
    accent: '#FFC453',
    accentSoft: '#2A1F0A',
    success: '#34D399',
    successSoft: '#143528',
    danger: '#F87171',
    dangerSoft: '#3F1A1A',
    info: '#38BDF8',
    infoSoft: '#12293D',
    warning: '#FBBF24',
    warningSoft: '#3B2A08',
    backgroundElement: '#2A1F19',
    backgroundSelected: '#33271B',
    bubbleColor: 'rgba(255,196,54,0.45)',
    bubbleGlow: 'rgba(255,184,0,0.45)',
    patternColor: '#FFB800'
  },
  'neon-street': {
    id: 'neon-street',
    isDark: true,
    background: '#0B0614',
    card: '#1A102B',
    border: '#3D1D4D',
    text: '#FFF5F9',
    textSecondary: '#C4A7C8',
    textMuted: '#8E6E96',
    primary: '#F43F5E',
    primaryDark: '#FB7185',
    primarySoft: '#3D1430',
    accent: '#F9A8D4',
    accentSoft: '#2A1035',
    success: '#34D399',
    successSoft: '#0F3527',
    danger: '#FB7185',
    dangerSoft: '#3D1226',
    info: '#C084FC',
    infoSoft: '#2A1245',
    warning: '#F9A8D4',
    warningSoft: '#33173B',
    backgroundElement: '#26173F',
    backgroundSelected: '#2E1B47',
    bubbleColor: 'rgba(244,114,182,0.5)',
    bubbleGlow: 'rgba(244,114,182,0.6)',
    patternColor: '#F9A8D4'
  },
  'golden-lager': {
    id: 'golden-lager',
    isDark: false,
    background: '#FFFDF7',
    card: '#FFFFFF',
    border: '#F0E4C8',
    text: '#271509',
    textSecondary: '#78533A',
    textMuted: '#A1876B',
    primary: '#EA580C',
    primaryDark: '#C2410C',
    primarySoft: '#FEF3C7',
    accent: '#D97706',
    accentSoft: '#FFFBEB',
    success: '#15803D',
    successSoft: '#DCFCE7',
    danger: '#DC2626',
    dangerSoft: '#FEE2E2',
    info: '#2563EB',
    infoSoft: '#DBEAFE',
    warning: '#B45309',
    warningSoft: '#FEF3C7',
    backgroundElement: '#FDF6E3',
    backgroundSelected: '#F9EDCE',
    bubbleColor: 'rgba(255,255,255,0.75)',
    bubbleGlow: 'rgba(251,191,36,0.35)',
    patternColor: '#B45309'
  },
  'stout-copper': {
    id: 'stout-copper',
    isDark: true,
    background: '#0D0A07',
    card: '#181209',
    border: '#3D2E1C',
    text: '#FBF3E4',
    textSecondary: '#BCA482',
    textMuted: '#8F7B5F',
    primary: '#E8A24B',
    primaryDark: '#D08A2E',
    primarySoft: '#2E2110',
    accent: '#F0B968',
    accentSoft: '#241A0C',
    success: '#34D399',
    successSoft: '#14301F',
    danger: '#F87171',
    dangerSoft: '#3D1A12',
    info: '#D3A55C',
    infoSoft: '#2B2110',
    warning: '#F0B968',
    warningSoft: '#332410',
    backgroundElement: '#241B10',
    backgroundSelected: '#2E2214',
    bubbleColor: 'rgba(232,162,75,0.4)',
    bubbleGlow: 'rgba(200,127,50,0.5)',
    patternColor: '#E8A24B'
  },
  'fresh-lager': {
    id: 'fresh-lager',
    isDark: false,
    background: '#FBFDF5',
    card: '#FFFFFF',
    border: '#DCEBD0',
    text: '#15280A',
    textSecondary: '#4E6B3A',
    textMuted: '#7E9970',
    primary: '#3E8E1F',
    primaryDark: '#2F7016',
    primarySoft: '#E4F3D7',
    accent: '#65A30D',
    accentSoft: '#F3FAEA',
    success: '#15803D',
    successSoft: '#DCFCE7',
    danger: '#DC2626',
    dangerSoft: '#FEE2E2',
    info: '#2563EB',
    infoSoft: '#DBEAFE',
    warning: '#A16207',
    warningSoft: '#FEF9C3',
    backgroundElement: '#EDF6E3',
    backgroundSelected: '#E0F0CE',
    bubbleColor: 'rgba(255,255,255,0.75)',
    bubbleGlow: 'rgba(134,220,80,0.4)',
    patternColor: '#3E8E1F'
  }
};
