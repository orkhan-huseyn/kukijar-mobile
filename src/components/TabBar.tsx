import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BlurView } from 'expo-blur';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { BottomTabBarProps } from 'expo-router/tabs';
import { router } from 'expo-router';
import { CompassIcon, HomeIcon, MeIcon, PostIcon, SaveIcon } from './icons';
import { colors } from '../theme';

const TABS: Record<string, { label: string; aria?: string; Icon: typeof HomeIcon }> = {
  index: { label: 'Feed', Icon: HomeIcon },
  explore: { label: 'Explore', Icon: CompassIcon },
  post: { label: 'Post', aria: 'Post a cookie', Icon: PostIcon },
  saved: { label: 'Saved', Icon: SaveIcon },
  me: { label: 'Me', Icon: MeIcon },
};

// iOS 26 style floating glass pill from the design's TabBar component.
export function TabBar({ state, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[s.wrap, { bottom: Math.max(insets.bottom - 10, 12) }]} accessibilityRole="tablist">
      <BlurView intensity={40} tint="light" style={StyleSheet.absoluteFill} />
      {state.routes.map((route, i) => {
        const tab = TABS[route.name];
        if (!tab) return null;
        const on = state.index === i;
        const isPost = route.name === 'post';
        const color = on || isPost ? colors.ink : colors.muted;
        const onPress = () => {
          if (isPost) return router.push('/compose');
          if (!on) navigateToTab(route.key);
        };
        return (
          <Pressable
            key={route.key}
            accessibilityRole={isPost ? 'button' : 'tab'}
            accessibilityLabel={tab.aria ?? tab.label}
            accessibilityState={isPost ? undefined : { selected: on }}
            onPress={onPress}
            style={[s.item, on && { backgroundColor: 'rgba(22,22,26,0.07)' }]}
          >
            <tab.Icon color={color} filled={on} size={isPost ? 28 : 24} />
            <Text style={[s.label, { color }]}>{tab.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 14,
    right: 14,
    height: 62,
    borderRadius: 31,
    overflow: 'hidden',
    backgroundColor: 'rgba(251,250,247,0.74)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.75)',
    flexDirection: 'row',
    alignItems: 'center',
    padding: 4,
    gap: 2,
    shadowColor: colors.ink,
    shadowOpacity: 0.14,
    shadowRadius: 15,
    shadowOffset: { width: 0, height: 10 },
  },
  item: { flex: 1, height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center', gap: 2 },
  label: { fontSize: 10, fontWeight: '600', letterSpacing: 0.1 },
});

// Room for scrolling content to clear the floating bar.
export const TAB_BAR_SPACE = 120;
