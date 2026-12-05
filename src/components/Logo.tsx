import { Text, View } from 'react-native';
import Svg, { Circle, Defs, Mask, Rect } from 'react-native-svg';
import { colors, fonts } from '../theme';

// The jar with a bitten cookie cut out of it (option A, "Cookie in the jar").
export function JarMark({ size = 26, color = colors.ink }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Defs>
        <Mask id="jar" x="0" y="0" width="100" height="100">
          <Rect width="100" height="100" fill="#000" />
          <Rect x="24" y="4" width="52" height="13" rx="4" fill="#fff" />
          <Rect x="31" y="15" width="38" height="10" fill="#fff" />
          <Rect x="12" y="22" width="76" height="74" rx="20" fill="#fff" />
          <Circle cx="50" cy="60" r="25" fill="#000" />
          <Circle cx="71" cy="41" r="9" fill="#fff" />
          <Circle cx="76" cy="52" r="6" fill="#fff" />
          <Rect x="36" y="52" width="11" height="11" rx="2" fill="#fff" />
          <Rect x="53" y="64" width="10" height="10" rx="2" fill="#fff" />
        </Mask>
      </Defs>
      <Rect width="100" height="100" fill={color} mask="url(#jar)" />
    </Svg>
  );
}

export function Logo({ size = 26, fontSize = 22 }: { size?: number; fontSize?: number }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
      <JarMark size={size} />
      <Text
        style={{
          fontFamily: fonts.extrabold,
          fontSize,
          letterSpacing: -0.045 * fontSize,
          color: colors.ink,
          lineHeight: fontSize * 1.15,
        }}
      >
        kukijar
      </Text>
    </View>
  );
}
