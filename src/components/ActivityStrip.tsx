import { View } from 'react-native';
import type { Activity } from '../api/types';
import { colors } from '../theme';

// GitHub-style strip: one square per week, last 12 weeks, oldest first.
export function ActivityStrip({ a, size = 11 }: { a: Activity; size?: number }) {
  return (
    <View
      style={{ flexDirection: 'row', gap: size > 12 ? 4 : 3 }}
      accessible
      accessibilityRole="image"
      accessibilityLabel={`Posted in ${a.active} of the last 12 weeks`}
    >
      {a.weeks.map((on, i) => (
        <View
          key={i}
          style={{ width: size, height: size, borderRadius: size > 12 ? 3 : 2, backgroundColor: on ? colors.activity[3] : colors.activity[0] }}
        />
      ))}
    </View>
  );
}
