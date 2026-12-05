import { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api } from '../../src/api/client';
import type { Activity, Person, TrackRef } from '../../src/api/types';
import { Avatar } from '../../src/components/Avatar';
import { ChunkHtml } from '../../src/components/ChunkHtml';
import { TAB_BAR_SPACE } from '../../src/components/TabBar';
import { colors, fonts } from '../../src/theme';

type ExploreTrack = TrackRef & { owner: Person; activity: Activity; following: boolean; latest_html: string; status: string };

const SORTS = [
  ['consistent', 'Most consistent'],
  ['saved', 'Most saved'],
  ['network', 'Your network'],
  ['new', 'Newest'],
] as const;

// GitHub-style strip: one square per week, last 12 weeks.
function ActivityStrip({ a }: { a: Activity }) {
  return (
    <View style={{ flexDirection: 'row', gap: 3 }} accessible accessibilityLabel={`Posted in ${a.active} of the last 12 weeks`}>
      {a.weeks.map((on, i) => (
        <View key={i} style={{ width: 10, height: 10, borderRadius: 2, backgroundColor: on ? colors.activity[3] : colors.activity[0] }} />
      ))}
    </View>
  );
}

export default function Explore() {
  const insets = useSafeAreaInsets();
  const [sort, setSort] = useState<(typeof SORTS)[number][0]>('consistent');
  const [tracks, setTracks] = useState<ExploreTrack[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setTracks((await api<{ tracks: ExploreTrack[] }>(`/api/v1/explore?sort=${sort}`)).tracks);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [sort]);
  useEffect(() => {
    load();
  }, [load]);

  const follow = async (t: ExploreTrack) => {
    const following = !t.following;
    const set = (f: boolean) => setTracks((xs) => xs.map((x) => (x.id === t.id ? { ...x, following: f } : x)));
    set(following);
    await api(`/api/v1/tracks/${t.id}/follow`, { method: following ? 'PUT' : 'DELETE' }).catch(() => set(!following));
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={[s.header, { paddingTop: insets.top + 8 }]}>
        <Text accessibilityRole="header" style={s.h1}>
          Explore
        </Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }}>
          {SORTS.map(([k, label]) => (
            <Pressable key={k} accessibilityState={{ selected: sort === k }} onPress={() => setSort(k)} style={[s.chip, sort === k && s.chipOn]}>
              <Text style={s.chipText}>{label}</Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>
      <FlatList
        data={tracks}
        keyExtractor={(t) => t.id!}
        contentContainerStyle={{ padding: 12, paddingBottom: TAB_BAR_SPACE, gap: 12 }}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}
        ListEmptyComponent={!loading ? <Text style={s.empty}>{error || 'No tracks to show yet.'}</Text> : undefined}
        renderItem={({ item: t }) => (
          <View style={s.card}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Avatar person={t.owner} />
              <View style={{ flex: 1 }}>
                <Text style={s.title} numberOfLines={2}>
                  {t.title}
                </Text>
                <Text style={s.muted}>{t.owner.name}</Text>
              </View>
              <Pressable onPress={() => follow(t)} style={[s.follow, t.following && { backgroundColor: colors.divider }]}>
                <Text style={[s.followText, t.following && { color: colors.text }]}>{t.following ? 'Following' : 'Follow'}</Text>
              </Pressable>
            </View>
            <ActivityStrip a={t.activity} />
            {!!t.latest_html && <ChunkHtml html={t.latest_html} size={14} />}
          </View>
        )}
      />
    </View>
  );
}

const s = StyleSheet.create({
  header: { backgroundColor: colors.bar, borderBottomWidth: 1, borderBottomColor: colors.border, paddingBottom: 12, gap: 10 },
  h1: { paddingHorizontal: 16, fontFamily: fonts.bold, fontSize: 30, letterSpacing: -0.6, color: colors.text },
  chip: { height: 34, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1, borderColor: colors.borderStrong, justifyContent: 'center' },
  chipOn: { backgroundColor: colors.surface, borderColor: colors.ink },
  chipText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.text },
  card: { padding: 14, gap: 10, borderRadius: 16, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  title: { fontFamily: fonts.semibold, fontSize: 15, color: colors.text },
  muted: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted },
  follow: { height: 32, paddingHorizontal: 12, borderRadius: 16, backgroundColor: colors.ink, justifyContent: 'center' },
  followText: { fontFamily: fonts.semibold, fontSize: 13, color: '#fff' },
  empty: { fontFamily: fonts.regular, fontSize: 14, color: colors.muted, textAlign: 'center', padding: 24 },
});
