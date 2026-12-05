import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { api } from '../../src/api/client';
import type { Reactions, Thread } from '../../src/api/types';
import { Avatar } from '../../src/components/Avatar';
import { ChunkHtml } from '../../src/components/ChunkHtml';
import { BackIcon, ChevronRight, SmileIcon } from '../../src/components/icons';
import { MyReaction, ReactionSummary, SaveButton, ShareButton } from '../../src/components/Reactions';
import { WhoReacted } from '../../src/components/WhoReacted';
import { ago } from '../../src/lib/format';
import { KINDS, colors, fonts } from '../../src/theme';

export default function CookieThread() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const [t, setT] = useState<Thread | null>(null);
  const [error, setError] = useState('');
  const [tray, setTray] = useState(false);
  const [who, setWho] = useState(false);

  useEffect(() => {
    api<Thread>(`/api/v1/posts/${id}`).then(setT, (e) => setError(e.message));
  }, [id]);

  if (!t) {
    return (
      <View style={[s.center, { paddingTop: insets.top }]}>
        {error ? <Text style={s.muted}>{error}</Text> : <ActivityIndicator color={colors.ink} />}
      </View>
    );
  }

  const patch = (p: Partial<Thread>) => setT((x) => (x ? { ...x, ...p } : x));

  const react = async (kind: string, reason?: string) => {
    setTray(false);
    try {
      const same = t.reactions.mine === kind;
      const r = await api<Reactions>(`/api/v1/posts/${t.id}/reaction`, same ? { method: 'DELETE' } : { method: 'PUT', body: { kind, reason } });
      patch({ reactions: r });
    } catch (e: any) {
      Alert.alert("Couldn't react", e.message);
    }
  };

  const slop = () =>
    Alert.prompt('Why is this slop?', 'Only the author and moderators see your reason.', (reason) => reason?.trim() && react('slop', reason.trim()));

  const toggle = async (key: 'saved' | 'following') => {
    const on = !t[key];
    patch({ [key]: on });
    const path = key === 'saved' ? `/api/v1/posts/${t.id}/save` : `/api/v1/tracks/${t.track.id}/follow`;
    await api(path, { method: on ? 'PUT' : 'DELETE' }).catch(() => patch({ [key]: !on }));
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <View style={[s.header, { paddingTop: insets.top }]}>
        <View style={s.bar}>
          <Pressable accessibilityLabel="Back" onPress={() => router.back()} style={s.back}>
            <BackIcon />
            <Text style={s.backText}>Back</Text>
          </Pressable>
          <Pressable accessibilityRole="link" onPress={() => router.push(`/track/${t.author.handle}/${t.track.slug}`)} style={{ flex: 1, alignItems: 'center' }}>
            <Text style={s.title} numberOfLines={1}>
              {t.track.title}
            </Text>
            <Text style={s.muted}>{t.own ? 'You' : t.author.name}</Text>
          </Pressable>
          <View style={{ width: 96, alignItems: 'flex-end' }}>
            {!t.own && (
              <Pressable onPress={() => toggle('following')} style={[s.follow, t.following && { backgroundColor: colors.divider }]}>
                <Text style={[s.followText, t.following && { color: colors.text }]}>{t.following ? 'Following' : 'Follow'}</Text>
              </Pressable>
            )}
          </View>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ paddingVertical: 16, paddingHorizontal: 20, paddingBottom: 140, gap: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Pressable accessibilityLabel={`${t.author.name}'s profile`} onPress={() => router.push(`/user/${t.author.handle}`)}>
            <Avatar person={t.author} size={40} />
          </Pressable>
          <View>
            <Text style={s.name}>
              {t.author.name} <Text style={s.handle}>@{t.author.handle} · {ago(t.created_at)}</Text>
            </Text>
            <Text style={[s.muted, { fontSize: 13 }]}>cookie {t.number} on this track</Text>
          </View>
        </View>
        {t.folded && <Text style={s.muted}>Readers folded this cookie.</Text>}
        {t.chunks.map((c, i) => (
          <View key={c.position} style={{ flexDirection: 'row', gap: 12 }}>
            <View style={{ alignItems: 'center', paddingTop: 4 }} accessibilityElementsHidden>
              <View style={s.num}>
                <Text style={s.numText}>{i + 1}</Text>
              </View>
              {i < t.chunks.length - 1 && <View style={s.rail} />}
            </View>
            <View style={{ flex: 1, paddingBottom: 16 }}>
              <ChunkHtml html={c.html} />
            </View>
          </View>
        ))}
      </ScrollView>

      {tray && (
        <View style={[s.tray, { bottom: 72 + insets.bottom }]} accessibilityRole="menu">
          {KINDS.filter((k) => k.id !== 'slop').map((k) => (
            <Pressable key={k.id} accessibilityLabel={k.label} onPress={() => react(k.id)} style={s.trayBtn}>
              <Text style={{ fontSize: 26 }}>{k.emoji}</Text>
            </Pressable>
          ))}
          <View style={s.traySep} />
          <Pressable accessibilityLabel="Slop" onPress={slop} style={s.trayBtn}>
            <Text style={{ fontSize: 24 }}>🗑️</Text>
          </Pressable>
        </View>
      )}

      <View style={[s.actions, { paddingBottom: insets.bottom, height: 60 + insets.bottom }]}>
        {t.reactions.mine ? (
          <MyReaction r={t.reactions} size={44} onPress={() => setTray(!tray)} />
        ) : (
          !t.own && (
            <Pressable onPress={() => setTray(!tray)} accessibilityState={{ expanded: tray }} style={[s.react, tray && { borderColor: colors.ink }]}>
              <SmileIcon />
              <Text style={s.reactText}>React</Text>
            </Pressable>
          )
        )}
        {t.own && t.reactors ? (
          <Pressable
            accessibilityLabel={`${t.reactions.summary || 'No reactions yet'}. See who reacted`}
            onPress={() => setWho(true)}
            style={{ height: 44, paddingLeft: 4, paddingRight: 8, flexDirection: 'row', alignItems: 'center', gap: 4 }}
          >
            {t.reactions.top.length ? <ReactionSummary r={t.reactions} /> : <Text style={s.muted}>No reactions yet</Text>}
            <ChevronRight />
          </Pressable>
        ) : (
          <ReactionSummary r={t.reactions} />
        )}
        <View style={{ flex: 1 }} />
        <SaveButton saved={t.saved} onPress={() => toggle('saved')} />
        <ShareButton url={t.share_url} />
      </View>
      <WhoReacted thread={t} visible={who} onClose={() => setWho(false)} />
    </View>
  );
}

const s = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface },
  header: { backgroundColor: colors.bar, borderBottomWidth: 1, borderBottomColor: colors.border },
  bar: { height: 52, paddingLeft: 6, paddingRight: 12, flexDirection: 'row', alignItems: 'center' },
  back: { width: 96, height: 44, flexDirection: 'row', alignItems: 'center', gap: 2 },
  backText: { fontSize: 17, color: colors.ink },
  title: { fontSize: 15, fontWeight: '600', color: colors.text },
  muted: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted },
  follow: { height: 32, paddingHorizontal: 12, borderRadius: 16, backgroundColor: colors.ink, justifyContent: 'center' },
  followText: { fontSize: 14, fontWeight: '600', color: '#fff' },
  name: { fontFamily: fonts.semibold, fontSize: 15, color: colors.text },
  handle: { fontFamily: fonts.regular, color: colors.muted },
  num: { width: 18, height: 18, borderRadius: 9, backgroundColor: colors.divider, alignItems: 'center', justifyContent: 'center' },
  numText: { fontFamily: fonts.bold, fontSize: 10, color: colors.text2 },
  rail: { flex: 1, width: 2, backgroundColor: colors.border, marginTop: 4 },
  tray: {
    position: 'absolute',
    left: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    padding: 6,
    borderRadius: 30,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: colors.text,
    shadowOpacity: 0.18,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 12 },
  },
  trayBtn: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  traySep: { width: 1, height: 28, backgroundColor: colors.border, marginHorizontal: 4 },
  actions: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 12,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  react: {
    height: 44,
    paddingHorizontal: 14,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  reactText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.text },
});
