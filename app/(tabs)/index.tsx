import { useCallback, useState } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api } from '../../src/api/client';
import type { Card, FeedPage } from '../../src/api/types';
import { router } from 'expo-router';
import { useSession } from '../../src/auth/session';
import { CookieCard } from '../../src/components/CookieCard';
import { BellIcon } from '../../src/components/icons';
import { Logo } from '../../src/components/Logo';
import { TAB_BAR_SPACE } from '../../src/components/TabBar';
import { usePaged } from '../../src/lib/usePaged';
import { authorColor, colors, fonts } from '../../src/theme';

const fetchFeed = (p: string) => api<FeedPage>(p);

export default function Feed() {
  const insets = useSafeAreaInsets();
  const { me } = useSession();
  const [track, setTrack] = useState('');
  const feed = usePaged<Card, FeedPage>(track ? `/api/v1/feed?track=${encodeURIComponent(track)}` : '/api/v1/feed', fetchFeed);
  const chips = feed.first?.following ?? [];

  const update = useCallback((c: Card) => feed.setItems((xs) => xs.map((x) => (x.id === c.id ? c : x))), [feed.setItems]);

  const answer = async (trackId: string, add: boolean) => {
    await api(`/api/v1/follow-prompts/${trackId}`, { method: 'POST', body: { add } }).catch(() => {});
    feed.reload();
  };

  const header = (
    <View style={{ gap: 12 }}>
      {feed.first?.prompts.map((p) => (
        <View key={p.track.id} style={s.prompt}>
          <Text style={s.promptText}>
            <Text style={{ fontFamily: fonts.semibold }}>{p.owner.name}</Text> started{' '}
            <Text style={{ fontFamily: fonts.semibold }}>{p.track.title}</Text>. Add it to your feed?
          </Text>
          <Pressable onPress={() => answer(p.track.id!, true)} style={s.add}>
            <Text style={s.addText}>Add</Text>
          </Pressable>
        </View>
      ))}
      {!!feed.error && <Text style={s.empty}>{feed.error}</Text>}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={[s.header, { paddingTop: insets.top }]}>
        <View style={s.bar}>
          <Logo />
          <Pressable
            accessibilityLabel={me?.unread ? 'Notifications, new since your last visit' : 'Notifications'}
            onPress={() => router.push('/notifications')}
            style={s.bell}
          >
            <BellIcon />
            {me?.unread && <View style={s.unread} />}
          </Pressable>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chips} accessibilityRole="tablist">
          {[{ id: '', title: 'All followed', color: '' }, ...chips.map((c) => ({ id: c.id!, title: c.title, color: c.owner.color }))].map((c) => {
            const on = track === c.id;
            return (
              <Pressable
                key={c.id}
                accessibilityRole="tab"
                accessibilityState={{ selected: on }}
                onPress={() => setTrack(c.id)}
                style={[s.chip, on && { backgroundColor: colors.surface, borderColor: colors.ink }]}
              >
                {!!c.color && <View style={[s.dot, { backgroundColor: authorColor(c.color).solid }]} />}
                <Text style={s.chipText}>{c.title}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>
      <FlatList
        data={feed.items}
        keyExtractor={(c) => c.id}
        renderItem={({ item }) => <CookieCard card={item} onChange={update} />}
        ListHeaderComponent={header}
        ListEmptyComponent={
          feed.loaded && !feed.error ? <Text style={s.empty}>Nothing here yet. Follow a few tracks from Explore and their cookies land here.</Text> : undefined
        }
        contentContainerStyle={{ padding: 12, paddingBottom: TAB_BAR_SPACE, gap: 12 }}
        onEndReached={feed.loadMore}
        refreshControl={<RefreshControl refreshing={feed.refreshing} onRefresh={feed.reload} />}
      />
    </View>
  );
}

const s = StyleSheet.create({
  header: { backgroundColor: colors.bar, borderBottomWidth: 1, borderBottomColor: colors.border },
  bar: { height: 48, paddingLeft: 16, paddingRight: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  bell: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  unread: { position: 'absolute', top: 11, right: 12, width: 9, height: 9, borderRadius: 5, backgroundColor: colors.ink, borderWidth: 2, borderColor: colors.bar },
  chips: { gap: 8, paddingTop: 4, paddingHorizontal: 16, paddingBottom: 12 },
  chip: {
    height: 34,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  chipText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.text },
  dot: { width: 8, height: 8, borderRadius: 3 },
  prompt: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    paddingLeft: 14,
    borderRadius: 14,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  promptText: { flex: 1, fontFamily: fonts.regular, fontSize: 13.5, lineHeight: 19, color: colors.text },
  add: { height: 36, paddingHorizontal: 14, borderRadius: 10, backgroundColor: colors.ink, justifyContent: 'center' },
  addText: { fontFamily: fonts.semibold, fontSize: 13, color: '#fff' },
  empty: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.muted, textAlign: 'center', padding: 24 },
});
