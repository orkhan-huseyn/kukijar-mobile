import { useEffect, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import Svg, { Path } from 'react-native-svg';
import { api } from '../../src/api/client';
import type { Person } from '../../src/api/types';
import { Avatar } from '../../src/components/Avatar';
import { BackIcon, SearchIcon } from '../../src/components/icons';
import { Segmented } from '../../src/components/Segmented';
import { LockIcon } from '../../src/components/Standing';
import { colors } from '../../src/theme';

type Follower = Person & { all_tracks: boolean; followed_at: string };
type Followers = { total: number; all_tracks: number; people: Follower[] };

const since = (iso: string) => new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

export default function TrackFollowers() {
  const { id, title } = useLocalSearchParams<{ id: string; title?: string }>();
  const insets = useSafeAreaInsets();
  const [data, setData] = useState<Followers | null>(null);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<'all' | 'tracks' | 'this'>('all');

  useEffect(() => {
    api<Followers>(`/api/v1/tracks/${id}/followers`).then(setData, (e) => setError(e.message));
  }, [id]);

  const needle = q.trim().toLowerCase();
  const rows = (data?.people ?? []).filter(
    (p) =>
      (filter === 'all' || (filter === 'tracks') === p.all_tracks) &&
      (!needle || p.name.toLowerCase().includes(needle) || p.handle.toLowerCase().includes(needle)),
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={[s.header, { paddingTop: insets.top }]}>
        <View style={s.bar}>
          <Pressable accessibilityLabel="Back to track" onPress={() => router.back()} style={s.back}>
            <BackIcon />
            <Text style={{ fontSize: 17, color: colors.ink }}>Track</Text>
          </Pressable>
          <View style={{ flex: 1, alignItems: 'center' }}>
            <Text accessibilityRole="header" style={{ fontSize: 16, fontWeight: '600', color: colors.text }}>
              {data ? `${data.total} followers` : 'Followers'}
            </Text>
            {!!title && (
              <Text numberOfLines={1} style={s.muted}>
                {title}
              </Text>
            )}
          </View>
          <View style={{ width: 90 }} />
        </View>
        <View style={s.search}>
          <SearchIcon size={17} color={colors.muted} />
          <TextInput value={q} onChangeText={setQ} placeholder="Search followers" placeholderTextColor={colors.muted} accessibilityLabel="Search followers" style={{ flex: 1, fontSize: 17, color: colors.text }} />
        </View>
      </View>
      <FlatList
        data={rows}
        keyExtractor={(p) => p.handle}
        contentContainerStyle={{ padding: 16, paddingBottom: 40 + insets.bottom }}
        ListHeaderComponent={
          <View style={{ gap: 12, marginBottom: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <LockIcon />
              <Text style={[s.muted, { fontSize: 13 }]}>Only you see this list and the number.</Text>
            </View>
            {data && (
              <Segmented
                value={filter}
                onChange={setFilter}
                options={[
                  { key: 'all', label: 'All', hint: String(data.total) },
                  { key: 'tracks', label: 'All tracks', hint: String(data.all_tracks) },
                  { key: 'this', label: 'This track', hint: String(data.total - data.all_tracks) },
                ]}
              />
            )}
            {!!error && <Text style={s.muted}>{error}</Text>}
          </View>
        }
        ListEmptyComponent={data ? <Text style={[s.muted, { textAlign: 'center', padding: 24 }]}>No followers to show.</Text> : undefined}
        renderItem={({ item: p, index }) => (
          <Pressable
            accessibilityRole="link"
            onPress={() => router.push(`/user/${p.handle}`)}
            style={[s.row, index === 0 && s.first, index === rows.length - 1 && s.last, index > 0 && { borderTopWidth: 1, borderTopColor: colors.divider }]}
          >
            <Avatar person={p} size={44} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ fontSize: 15, fontWeight: '600', color: colors.text }}>
                {p.name} <Text style={{ fontWeight: '400', color: colors.muted }}>@{p.handle}</Text>
              </Text>
              <Text style={[s.muted, { fontSize: 13 }]}>
                {p.all_tracks ? 'Follows all your tracks' : 'Follows only this track'} · since {since(p.followed_at)}
              </Text>
            </View>
            <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#b9b2a5" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round">
              <Path d="m9 5 7 7-7 7" />
            </Svg>
          </Pressable>
        )}
      />
    </View>
  );
}

const s = StyleSheet.create({
  header: { backgroundColor: colors.bar, borderBottomWidth: 1, borderBottomColor: colors.border },
  bar: { height: 44, paddingLeft: 6, paddingRight: 12, flexDirection: 'row', alignItems: 'center' },
  back: { width: 90, height: 44, flexDirection: 'row', alignItems: 'center', gap: 2 },
  muted: { fontSize: 12, color: colors.muted },
  search: { height: 36, marginHorizontal: 16, marginTop: 6, marginBottom: 10, paddingHorizontal: 10, borderRadius: 10, backgroundColor: '#ebe7df', flexDirection: 'row', alignItems: 'center', gap: 6 },
  row: { minHeight: 68, paddingVertical: 10, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.surface, borderLeftWidth: 1, borderRightWidth: 1, borderColor: colors.border },
  first: { borderTopWidth: 1, borderTopLeftRadius: 16, borderTopRightRadius: 16 },
  last: { borderBottomWidth: 1, borderBottomLeftRadius: 16, borderBottomRightRadius: 16 },
});
