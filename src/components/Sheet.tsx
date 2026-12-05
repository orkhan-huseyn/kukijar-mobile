import type { ReactNode } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { colors } from '../theme';

// Floating iOS 26 bottom sheet from the design: inset 8, 36 radius, grabber, title and close/done.
export function Sheet({
  visible,
  title,
  onClose,
  done,
  children,
}: {
  visible: boolean;
  title: string;
  onClose: () => void;
  done?: boolean;
  children: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable accessibilityLabel="Close" onPress={onClose} style={{ flex: 1, backgroundColor: 'rgba(20,18,14,0.34)' }} />
      <View
        accessibilityViewIsModal
        style={{
          position: 'absolute',
          left: 8,
          right: 8,
          bottom: Math.max(insets.bottom - 26, 8),
          paddingTop: 6,
          paddingHorizontal: 16,
          paddingBottom: 22,
          borderRadius: 36,
          backgroundColor: colors.bg,
        }}
      >
        <View style={{ width: 36, height: 5, borderRadius: 3, backgroundColor: '#cfc9bd', alignSelf: 'center', marginBottom: 6 }} />
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 14, minHeight: 40 }}>
          <View style={{ width: 60 }} />
          <Text accessibilityRole="header" style={{ flex: 1, textAlign: 'center', fontSize: 17, fontWeight: '600', color: colors.text }}>
            {title}
          </Text>
          <View style={{ width: 60, alignItems: 'flex-end' }}>
            {done ? (
              <Pressable onPress={onClose} style={{ height: 40, justifyContent: 'center' }}>
                <Text style={{ fontSize: 17, fontWeight: '600', color: colors.ink }}>Done</Text>
              </Pressable>
            ) : (
              <Pressable
                accessibilityLabel="Close"
                onPress={onClose}
                style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: '#e9e5dc', alignItems: 'center', justifyContent: 'center' }}
              >
                <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke={colors.textStrong} strokeWidth={2.8} strokeLinecap="round">
                  <Path d="M6 6l12 12M18 6 6 18" />
                </Svg>
              </Pressable>
            )}
          </View>
        </View>
        {children}
      </View>
    </Modal>
  );
}
