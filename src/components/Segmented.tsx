import { Pressable, Text, View } from 'react-native';
import { colors } from '../theme';

// iOS segmented control from the design (Tracks / Saved, follower filters).
export function Segmented<K extends string>({
  options,
  value,
  onChange,
}: {
  options: { key: K; label: string; hint?: string }[];
  value: K;
  onChange: (k: K) => void;
}) {
  return (
    <View accessibilityRole="tablist" style={{ flexDirection: 'row', padding: 2, borderRadius: 9, backgroundColor: '#e9e5dc' }}>
      {options.map((o) => {
        const on = o.key === value;
        return (
          <Pressable
            key={o.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(o.key)}
            style={[
              { flex: 1, height: 32, borderRadius: 7, alignItems: 'center', justifyContent: 'center' },
              on && { backgroundColor: '#fff', shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 1.5, shadowOffset: { width: 0, height: 1 } },
            ]}
          >
            <Text style={{ fontSize: 13, fontWeight: on ? '600' : '500', color: colors.text }}>
              {o.label}
              {!!o.hint && <Text style={{ color: colors.muted }}> {o.hint}</Text>}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
