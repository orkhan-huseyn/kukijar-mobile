// Tokens from the "Kukijar mobile app (iOS + Android)" design canvas and the web app's CSS.
export const colors = {
  ink: '#16161A', // logo, every brand action, unread dot, focus ring
  text: '#1a1a1a',
  textStrong: '#3d3a35',
  text2: '#5f5b53',
  muted: '#6b665c',
  bg: '#f6f4ef',
  bar: '#fbfaf7',
  surface: '#ffffff',
  border: '#e6e1d6',
  divider: '#f0ece4',
  borderStrong: '#d6d0c4',
  chipOn: '#ebe6dc',
  code: {
    bg: '#1f1d2b',
    head: '#a9a6b8',
    rule: '#2e2b3e',
    text: '#e8e6f0',
    kw: '#c9b8ff',
    fn: '#7fd1e6',
    str: '#8fd6a8',
    num: '#ffb38a',
  },
  activity: ['#ebedf0', '#9be9a8', '#40c463', '#30a14e', '#216e39'],
} as const;

export const fonts = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  extrabold: 'Inter_800ExtraBold',
  mono: 'JetBrainsMono_400Regular',
  serif: 'Georgia', // STIX Two Text on the web; Georgia ships with iOS
} as const;

// Author colors by the names the server stores (solid, avatar bg, avatar fg).
export const authorColors: Record<string, { solid: string; bg: string; fg: string }> = {
  violet: { solid: '#6d5bd0', bg: '#efecfb', fg: '#4b3bb0' },
  teal: { solid: '#0e8a7e', bg: '#e2f4f1', fg: '#0a5f57' },
  orange: { solid: '#e0662d', bg: '#fcebe1', fg: '#9a3f14' },
  blue: { solid: '#3b6fd4', bg: '#e6eefb', fg: '#234ea0' },
  pink: { solid: '#c2417a', bg: '#fae6ef', fg: '#8c2b59' },
  green: { solid: '#3f7d20', bg: '#e8f3e0', fg: '#2d5a17' },
};

export const authorColor = (name?: string) => authorColors[name ?? ''] ?? authorColors.violet;

export const STATUS = {
  active: { label: 'Active', help: 'Still learning and posting', dot: '#17663a', glyph: '●', bg: '#e3f4e8', fg: '#17663a' },
  paused: { label: 'Paused', help: 'Taking a break, back later', dot: '#8a8478', glyph: 'II', bg: '#f0ece4', fg: '#3d3a35' },
  completed: { label: 'Completed', help: 'Finished; stays readable', dot: '#234ea0', glyph: '✓', bg: '#e6eefb', fg: '#234ea0' },
} as const;
export type StatusKey = keyof typeof STATUS;

// The reaction tray, in order; matches the API's reaction kind enum (Slop set apart, last).
export const KINDS = [
  { id: 'sweet', emoji: '🍪', label: 'Sweet' },
  { id: 'insight', emoji: '💡', label: 'Insightful' },
  { id: 'dope', emoji: '🔥', label: 'Dope' },
  { id: 'curious', emoji: '👀', label: 'Interesting' },
  { id: 'learned', emoji: '🧠', label: 'Learned this' },
  { id: 'slop', emoji: '🗑️', label: 'Slop' },
];

// Tinted circle behind your own reaction.
export const reactionTint: Record<string, { bg: string; ring: string }> = {
  sweet: { bg: '#f7ecdf', ring: '#c9965f' },
  insight: { bg: '#fff3d6', ring: '#e8b93a' },
  dope: { bg: '#fde6dc', ring: '#e88a5c' },
  curious: { bg: '#efecfb', ring: '#9d8fe6' },
  learned: { bg: '#e6eefb', ring: '#7fa2e0' },
  slop: { bg: '#f0ece4', ring: '#d6d0c4' },
};
