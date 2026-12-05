import { Image, Text, View } from 'react-native';
import { authorColor, fonts } from '../theme';

type Person = { name?: string; color?: string; photo_url?: string | null };

export function initials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length > 1) return (parts[0][0] + parts[1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

export function Avatar({ person, size = 36 }: { person: Person; size?: number }) {
  const c = authorColor(person.color);
  const box = { width: size, height: size, borderRadius: size / 2 };
  if (person.photo_url) {
    return <Image source={{ uri: person.photo_url }} style={box} accessibilityIgnoresInvertColors />;
  }
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[box, { backgroundColor: c.bg, alignItems: 'center', justifyContent: 'center' }]}
    >
      <Text style={{ color: c.fg, fontFamily: fonts.bold, fontSize: size / 3 }}>{initials(person.name)}</Text>
    </View>
  );
}
