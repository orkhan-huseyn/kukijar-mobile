import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { colors } from '../theme';

// Stroke icons copied from the design canvas (24×24 grid).
type P = { size?: number; color?: string; filled?: boolean };
const base = (size: number, color: string, sw = 1.8) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: color,
  strokeWidth: sw,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
});

export const SearchIcon = ({ size = 22, color = colors.text }: P) => (
  <Svg {...base(size, color, 2)}>
    <Circle cx="11" cy="11" r="7" />
    <Path d="m20 20-3.5-3.5" />
  </Svg>
);

export const BellIcon = ({ size = 22, color = colors.text }: P) => (
  <Svg {...base(size, color, 1.9)}>
    <Path d="M6 9a6 6 0 0 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9Z" />
    <Path d="M10 20a2.2 2.2 0 0 0 4 0" />
  </Svg>
);

export const BackIcon = ({ size = 22, color = colors.ink }: P) => (
  <Svg {...base(size, color, 2.4)}>
    <Path d="M15 5 8 12l7 7" />
  </Svg>
);

export const ChevronRight = ({ size = 14, color = colors.text2 }: P) => (
  <Svg {...base(size, color, 2.4)}>
    <Path d="m9 5 7 7-7 7" />
  </Svg>
);

export const ChevronDown =({ size = 16, color = colors.text }: P) => (
  <Svg {...base(size, color, 2)}>
    <Path d="m7 10 5 5 5-5" />
  </Svg>
);

export const SaveIcon = ({ size = 20, color = colors.text2, filled }: P) => (
  <Svg {...base(size, color)} fill={filled ? color : 'none'}>
    <Path d="M6.5 3.5h11v17l-5.5-4-5.5 4z" />
  </Svg>
);

export const ShareIcon = ({ size = 20, color = colors.text2 }: P) => (
  <Svg {...base(size, color)}>
    <Path d="M12 3v12M8 7l4-4 4 4" />
    <Path d="M6 11v8a1.5 1.5 0 0 0 1.5 1.5h9A1.5 1.5 0 0 0 18 19v-8" />
  </Svg>
);

export const SmileIcon = ({ size = 20, color = colors.text }: P) => (
  <Svg {...base(size, color)}>
    <Circle cx="12" cy="12" r="9" />
    <Path d="M8.5 14a4 4 0 0 0 7 0" />
    <Path d="M9 9.5h.01M15 9.5h.01" strokeWidth={2.6} />
  </Svg>
);

export const PlusCircle = ({ size = 20, color = colors.text2 }: P) => (
  <Svg {...base(size, color, 1.9)}>
    <Circle cx="12" cy="12" r="9" />
    <Path d="M12 8v8M8 12h8" />
  </Svg>
);

export const MoreIcon = ({ size = 22, color = colors.text }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Circle cx="5" cy="12" r="1.8" />
    <Circle cx="12" cy="12" r="1.8" />
    <Circle cx="19" cy="12" r="1.8" />
  </Svg>
);

export const HomeIcon = ({ size = 24, color = colors.text, filled }: P) => (
  <Svg {...base(size, color)} fill={filled ? color : 'none'}>
    <Path d="M4 10.5 12 4l8 6.5V20h-5v-5.5H9V20H4z" />
  </Svg>
);

export const CompassIcon = ({ size = 24, color = colors.text }: P) => (
  <Svg {...base(size, color)}>
    <Circle cx="12" cy="12" r="9" />
    <Path d="m15.6 8.4-2.1 5.1-5.1 2.1 2.1-5.1z" fill={color} />
  </Svg>
);

export const PostIcon = ({ size = 28 }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Circle cx="12" cy="12" r="10" fill={colors.ink} />
    <Path d="M12 7.5v9M7.5 12h9" stroke="#fff" strokeWidth={2} strokeLinecap="round" />
  </Svg>
);

export const MeIcon = ({ size = 24, color = colors.text, filled }: P) => (
  <Svg {...base(size, color)}>
    <Circle cx="12" cy="12" r="9" fill={filled ? colors.border : 'none'} />
    <Circle cx="12" cy="10" r="3.2" />
    <Path d="M6.6 18.2c1.3-2 3.1-3 5.4-3s4.1 1 5.4 3" />
  </Svg>
);

export const CodeIcon = ({ size = 20, color = colors.text }: P) => (
  <Svg {...base(size, color, 1.9)}>
    <Path d="m8 7-5 5 5 5M16 7l5 5-5 5" />
  </Svg>
);

export const CodeBlockIcon = ({ size = 20, color = colors.text }: P) => (
  <Svg {...base(size, color)}>
    <Rect x="3" y="4" width="18" height="16" rx="3" />
    <Path d="m9 10-2 2 2 2M15 10l2 2-2 2" />
  </Svg>
);

export const QuoteIcon = ({ size = 20, color = colors.text }: P) => (
  <Svg {...base(size, color, 1.9)}>
    <Path d="M5 5v14M10 8h9M10 12h9M10 16h6" />
  </Svg>
);

export const LinkIcon = ({ size = 20, color = colors.text }: P) => (
  <Svg {...base(size, color, 1.9)}>
    <Path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" />
    <Path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />
  </Svg>
);

export const ListIcon = ({ size = 20, color = colors.text }: P) => (
  <Svg {...base(size, color, 2.2)}>
    <Path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01" />
  </Svg>
);

export const GearIcon = ({ size = 23, color = colors.ink }: P) => (
  <Svg {...base(size, color)}>
    <Circle cx="12" cy="12" r="3" />
    <Path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
  </Svg>
);

export const ImageIcon = ({ size = 20, color = colors.text }: P) => (
  <Svg {...base(size, color)}>
    <Rect x="3" y="4" width="18" height="16" rx="3" />
    <Circle cx="9" cy="10" r="1.8" />
    <Path d="m4 18 5-5 4 4 3-3 4 4" />
  </Svg>
);
