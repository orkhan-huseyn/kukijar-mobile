import { useCallback } from 'react';
import { FlatList, RefreshControl, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api } from '../../src/api/client';
import type { Card, CardPage } from '../../src/api/types';
import { CookieCard } from '../../src/components/CookieCard';
import { TAB_BAR_SPACE } from '../../src/components/TabBar';
import { usePaged } from '../../src/lib/usePaged';
import { colors, fonts } from '../../src/theme';

const fetchPage = (p: string) => api<CardPage>(p);

export default function Saved() {
  const insets = useSafeAreaInsets();
  const saved = usePaged<Card, CardPage>('/api/v1/me/saved', fetchPage);
  const update = useCallback((c: Card) => saved.setItems((xs) => xs.map((x) => (x.id === c.id ? c : x))), [saved.setItems]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <FlatList
        data={saved.items}
        keyExtractor={(c) => c.id}
        renderItem={({ item }) => <CookieCard card={item} onChange={update} />}
        ListHeaderComponent={
          <View style={{ gap: 4, paddingHorizontal: 4, paddingBottom: 4 }}>
            <Text accessibilityRole="header" style={{ fontFamily: fonts.bold, fontSize: 30, letterSpacing: -0.6, color: colors.text }}>
              Saved
            </Text>
            <Text style={{ fontFamily: fonts.regular, fontSize: 13, color: colors.muted }}>Only you see what you save.</Text>
            {!!saved.error && <Text style={{ color: colors.muted }}>{saved.error}</Text>}
          </View>
        }
        ListEmptyComponent={
          saved.loaded ? (
            <Text style={{ fontFamily: fonts.regular, fontSize: 14, color: colors.muted, textAlign: 'center', padding: 24 }}>
              Cookies you save show up here.
            </Text>
          ) : undefined
        }
        contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 12, paddingBottom: TAB_BAR_SPACE, gap: 12 }}
        onEndReached={saved.loadMore}
        refreshControl={<RefreshControl refreshing={saved.refreshing} onRefresh={saved.reload} />}
      />
    </View>
  );
}
