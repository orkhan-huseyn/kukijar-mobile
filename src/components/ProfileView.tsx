import { useCallback, useState } from 'react';
import { ActionSheetIOS, Alert, Image, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, useFocusEffect } from 'expo-router';
import { api } from '../api/client';
import type { Card, CardPage, Profile } from '../api/types';
import { useSession } from '../auth/session';
import { usePaged } from '../lib/usePaged';
import { STATUS, authorColor, colors, type StatusKey } from '../theme';
import { ActivityStrip } from './ActivityStrip';
import { initials } from './Avatar';
import { CookieCard } from './CookieCard';
import { BackIcon, GearIcon } from './icons';
import { Segmented } from './Segmented';
import { LockIcon, StandingCard } from './Standing';
import { TAB_BAR_SPACE } from './TabBar';

const fetchPage = (p: string) => api<CardPage>(p);

function SavedList() {
  const saved = usePaged<Card, CardPage>('/api/v1/me/saved', fetchPage);
  const update = useCallback((c: Card) => saved.setItems((xs) => xs.map((x) => (x.id === c.id ? c : x))), [saved.setItems]);
  return (
    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <LockIcon />
        <Text style={s.muted}>Only you can see what you save</Text>
      </View>
      {saved.items.map((c) => (
        <CookieCard key={c.id} card={c} onChange={update} />
      ))}
      {saved.loaded && !saved.items.length && <Text style={s.muted}>Cookies you save show up here.</Text>}
    </View>
  );
}

export function ProfileView({ handle }: { handle: string }) {
  const { me, signOut } = useSession();
  const insets = useSafeAreaInsets();
  const [p, setP] = useState<Profile | null>(null);
  const [error, setError] = useState('');
  const [tab, setTab] = useState<'tracks' | 'saved'>('tracks');
  const isMe = me?.handle === handle;

  const load = useCallback(() => api<Profile>(`/api/v1/users/${handle}`).then(setP, (e) => setError(e.message)), [handle]);
  // Load on every focus, so a new or edited track shows when you come back.
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const followAll = !!p?.follow.all;
  const followed = new Set(p?.follow.tracks ?? []);
  const setFollow = async (body: { all?: boolean; tracks?: string[] }) => {
    try {
      const follow = await api<Profile['follow']>(`/api/v1/users/${handle}/follows`, { method: 'PUT', body });
      setP((x) => (x ? { ...x, follow } : x));
    } catch (e: any) {
      Alert.alert("Couldn't update", e.message);
    }
  };
  // Follow picker: all tracks (the main option) or one track at a time.
  const pickFollow = () => {
    if (!p) return;
    const opts = [followAll ? '✓ All tracks' : 'All tracks, now and future', ...p.tracks.map((t) => (followAll || followed.has(t.id!) ? '✓ ' : '') + t.title)];
    const unfollow = followAll || followed.size > 0;
    ActionSheetIOS.showActionSheetWithOptions(
      { title: `Follow ${p.name}`, options: [...opts, ...(unfollow ? ['Unfollow'] : []), 'Cancel'], cancelButtonIndex: opts.length + (unfollow ? 1 : 0), destructiveButtonIndex: unfollow ? opts.length : undefined },
      (i) => {
        if (i === 0) return setFollow(followAll ? {} : { all: true });
        if (i <= p.tracks.length) {
          const id = p.tracks[i - 1].id!;
          const cur = followAll ? new Set(p.tracks.map((t) => t.id!)) : new Set(followed);
          cur.has(id) ? cur.delete(id) : cur.add(id);
          return setFollow({ tracks: [...cur] });
        }
        if (unfollow && i === opts.length) setFollow({});
      },
    );
  };

  const settings = () =>
    ActionSheetIOS.showActionSheetWithOptions({ options: ['Notifications', 'Sign out', 'Cancel'], destructiveButtonIndex: 1, cancelButtonIndex: 2 }, (i) => {
      if (i === 0) router.push('/notifications');
      if (i === 1) signOut();
    });

  if (!p) return <View style={[s.root, { paddingTop: insets.top + 60, alignItems: 'center' }]}>{!!error && <Text style={s.muted}>{error}</Text>}</View>;
  const c = authorColor(p.color);
  const following = followAll || followed.size > 0;

  return (
    <ScrollView style={s.root} contentContainerStyle={{ paddingTop: insets.top, paddingBottom: TAB_BAR_SPACE }} refreshControl={<RefreshControl refreshing={false} onRefresh={load} />}>
      <View style={s.bar}>
        {!isMe && (
          <Pressable accessibilityLabel="Back" onPress={() => router.back()} style={s.iconBtn}>
            <BackIcon />
          </Pressable>
        )}
        <View style={{ flex: 1 }} />
        {isMe && (
          <Pressable accessibilityLabel="Account and settings" onPress={settings} style={s.iconBtn}>
            <GearIcon />
          </Pressable>
        )}
      </View>
      <Text accessibilityRole="header" style={s.h1}>
        {p.name}
      </Text>
      <View style={{ paddingHorizontal: 16, gap: 14 }}>
        <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
          {p.photo_url ? (
            <Image source={{ uri: p.photo_url }} style={s.avatar} />
          ) : (
            <View style={[s.avatar, { backgroundColor: c.bg }]}>
              <Text style={{ fontSize: 22, fontWeight: '700', color: c.fg }}>{initials(p.name)}</Text>
            </View>
          )}
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={s.muted}>@{p.handle}</Text>
            {!!p.bio && <Text style={s.bio}>{p.bio}</Text>}
            {p.invited_by && (
              <Text style={[s.muted, { fontSize: 13 }]}>
                Invited by{' '}
                <Text style={{ textDecorationLine: 'underline', color: colors.text }} onPress={() => router.push(`/user/${p.invited_by!.handle}`)}>
                  {p.invited_by.name}
                </Text>
              </Text>
            )}
          </View>
        </View>

        {!isMe && (
          <Pressable onPress={pickFollow} style={[s.btn, following ? { backgroundColor: colors.divider, borderColor: colors.divider } : { backgroundColor: colors.ink }]}>
            <Text style={[s.btnText, !following && { color: '#fff' }]}>{followAll ? 'Following all tracks' : following ? `Following ${followed.size} track${followed.size > 1 ? 's' : ''}` : 'Follow'}</Text>
          </Pressable>
        )}
        {isMe && me && <StandingCard st={me.standing} />}
        {isMe && <Segmented options={[{ key: 'tracks', label: 'Tracks' }, { key: 'saved', label: 'Saved' }]} value={tab} onChange={setTab} />}

        {tab === 'saved' && isMe ? (
          <SavedList />
        ) : (
          <View style={{ gap: 10 }}>
            {isMe && (
              <Pressable onPress={() => router.push('/track-form')} style={[s.btn, { borderStyle: 'dashed', borderColor: '#b9b2a5' }]}>
                <Text style={s.btnText}>New track</Text>
              </Pressable>
            )}
            {p.tracks.map((t) => {
              const st = STATUS[t.status as StatusKey] ?? STATUS.active;
              return (
                <Pressable key={t.id} accessibilityRole="link" onPress={() => router.push(`/track/${p.handle}/${t.slug}`)} style={s.track}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Text style={s.trackMeta}>{t.topics[0] ?? ''}</Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                      <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: st.dot }} />
                      <Text style={s.trackMeta}>{st.label}</Text>
                    </View>
                  </View>
                  <Text style={s.trackTitle}>{t.title}</Text>
                  <Text style={[s.muted, { fontSize: 13 }]}>Posted in {t.activity.active} of the last 12 weeks</Text>
                  {t.status !== 'paused' && <ActivityStrip a={t.activity} size={14} />}
                </Pressable>
              );
            })}
            {!p.tracks.length && <Text style={s.muted}>{isMe ? 'No tracks yet. Start one for what you are learning.' : 'No tracks yet.'}</Text>}
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  bar: { height: 44, paddingHorizontal: 8, flexDirection: 'row', alignItems: 'center' },
  iconBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  h1: { paddingHorizontal: 16, paddingBottom: 8, fontSize: 34, fontWeight: '700', color: colors.text },
  avatar: { width: 64, height: 64, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  muted: { fontSize: 14, color: colors.muted },
  bio: { fontSize: 14, lineHeight: 20, color: colors.text },
  btn: { height: 44, borderRadius: 11, borderWidth: 1, borderColor: colors.ink, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  btnText: { fontSize: 15, fontWeight: '600', color: colors.ink },
  track: { padding: 14, paddingHorizontal: 16, borderRadius: 16, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, gap: 8 },
  trackMeta: { fontSize: 12, fontWeight: '600', color: colors.text2 },
  trackTitle: { fontSize: 17, fontWeight: '700', letterSpacing: -0.17, color: colors.text },
});
