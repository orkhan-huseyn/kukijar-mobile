import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Pressable, RefreshControl, SectionList, StyleSheet, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import Svg, { Circle, Path } from 'react-native-svg';
import { api, withCursor } from '../src/api/client';
import type { NotificationSettings, Person, Reactions, TrackRef } from '../src/api/types';
import { useSession } from '../src/auth/session';
import { Avatar } from '../src/components/Avatar';
import { BackIcon } from '../src/components/icons';
import { Sheet } from '../src/components/Sheet';
import { LockIcon } from '../src/components/Standing';
import { ago, plainText } from '../src/lib/format';
import { colors, fonts } from '../src/theme';

type Note = {
  id: string;
  kind: 'reaction' | 'follow' | 'new_track' | 'invite_accepted' | 'slop' | 'folded' | 'probation_ended';
  actors: (Person & { tracks?: string[] })[];
  has_more: boolean;
  post_id?: string;
  post_html?: string;
  track?: TrackRef & { handle: string };
  reason?: string;
  prompt?: 'open' | 'added' | 'dismissed';
  reactions?: Reactions;
  new: boolean;
  at: string;
};
type Page = { items: Note[]; next?: string; settings: NotificationSettings };

const B = ({ children }: { children: ReactNode }) => <Text style={{ fontWeight: '600' }}>{children}</Text>;
const names = (n: Note) => {
  const [a, b] = n.actors;
  if (!a) return <B>Someone</B>;
  return (
    <>
      <B>{a.name}</B>
      {b && (n.has_more ? ', ' : ' and ')}
      {b && <B>{b.name}</B>}
      {n.has_more && ' and others'}
    </>
  );
};
const excerpt = (n: Note, max = 40) => {
  const t = plainText(n.post_html ?? '');
  return t.length > max ? t.slice(0, max) + '…' : t;
};

const SWITCHES: { key: keyof NotificationSettings; label: string; help: string }[] = [
  { key: 'reactions', label: 'Reactions to my cookies', help: 'Grouped per cookie. Names, never counts.' },
  { key: 'follows', label: 'New followers', help: 'When someone follows one of your tracks.' },
  { key: 'new_tracks', label: 'New tracks from people I follow', help: 'So you can add them to your feed.' },
];

export default function Notifications() {
  const insets = useSafeAreaInsets();
  const { refreshMe } = useSession();
  const [items, setItems] = useState<Note[]>([]);
  const [next, setNext] = useState<string>();
  const [settings, setSettings] = useState<NotificationSettings | null>(null);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const p = await api<Page>('/api/v1/notifications'); // the first page clears the unread dot
      setItems(p.items);
      setNext(p.next);
      setSettings(p.settings);
      refreshMe().catch(() => {});
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [refreshMe]);
  useEffect(() => {
    load();
  }, [load]);

  const more = async () => {
    if (!next) return;
    const p = await api<Page>(withCursor('/api/v1/notifications', next));
    setNext(p.next);
    setItems((xs) => [...xs, ...p.items]);
  };

  const answer = async (n: Note, add: boolean) => {
    setItems((xs) => xs.map((x) => (x.id === n.id ? { ...x, prompt: add ? 'added' : 'dismissed' } : x)));
    await api(`/api/v1/follow-prompts/${n.track!.id}`, { method: 'POST', body: { add } }).catch(() => {});
  };

  const toggle = async (key: keyof NotificationSettings, on: boolean) => {
    if (!settings) return;
    const prev = settings;
    setSettings({ ...settings, [key]: on });
    await api<NotificationSettings>('/api/v1/notifications/settings', { method: 'PUT', body: { ...settings, [key]: on } }).then(setSettings, () => setSettings(prev));
  };

  const row = (n: Note) => {
    const go = () => {
      if (n.post_id) router.push(`/cookie/${n.post_id}`);
      else if (n.track) router.push(`/track/${n.track.handle}/${n.track.slug}`);
      else if (n.actors[0]) router.push(`/user/${n.actors[0].handle}`);
    };
    let body: ReactNode;
    switch (n.kind) {
      case 'reaction':
        body = (
          <>
            <Text style={s.line}>{names(n)} reacted to your cookie</Text>
            {!!n.post_html && <Text numberOfLines={1} style={s.quote}>{excerpt(n, 80)}</Text>}
            {!!n.reactions?.top.length && (
              <Text style={s.meta}>
                {n.reactions.top.map((k) => k.emoji).join(' ')} {n.reactions.summary}
              </Text>
            )}
          </>
        );
        break;
      case 'follow':
        body = (
          <>
            <Text style={s.line}>
              {names(n)} started following {n.track ? <B>{n.track.title}</B> : 'all your tracks'}
            </Text>
            {!!n.actors[0]?.tracks?.length && <Text style={s.meta}>{n.actors[0].tracks.join(' · ')}</Text>}
          </>
        );
        break;
      case 'new_track':
        body = (
          <>
            <Text style={s.line}>
              {names(n)} started a new track: <B>{n.track?.title}</B>
            </Text>
            {n.prompt === 'open' && (
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Pressable onPress={() => answer(n, true)} style={s.add}>
                  <Text style={s.addText}>Add to my feed</Text>
                </Pressable>
                <Pressable onPress={() => answer(n, false)} style={[s.add, { backgroundColor: 'transparent' }]}>
                  <Text style={[s.addText, { color: colors.text2 }]}>Not now</Text>
                </Pressable>
              </View>
            )}
            {n.prompt === 'added' && <Text style={[s.meta, { fontWeight: '600', color: '#17663a' }]}>✓ Added to your feed</Text>}
            {n.prompt === 'dismissed' && <Text style={s.meta}>Dismissed</Text>}
          </>
        );
        break;
      case 'invite_accepted':
        body = <Text style={s.line}>{names(n)} accepted your invite and joined kukijar</Text>;
        break;
      case 'slop':
        body = (
          <>
            <Text style={s.line}>A reader marked your cookie “{excerpt(n)}” as slop</Text>
            {!!n.reason && <Text style={s.reason}>“{n.reason}”</Text>}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <LockIcon size={12} />
              <Text style={[s.meta, { fontSize: 12 }]}>Only you and moderators see this.</Text>
            </View>
          </>
        );
        break;
      case 'folded':
        body = <Text style={s.line}>Readers folded your cookie “{excerpt(n)}”. See the reasons and edit it.</Text>;
        break;
      case 'probation_ended':
        body = <Text style={s.line}>Your probation is over. Your cookies now reach Explore and topic pages, and you have invites to give.</Text>;
        break;
    }
    const system = n.kind === 'slop' || n.kind === 'folded' || n.kind === 'probation_ended';
    return (
      <Pressable onPress={go} style={s.row}>
        {n.new && <View style={s.dot} />}
        {system ? (
          <View style={s.sysIcon}>
            <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={colors.textStrong} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
              {n.kind === 'probation_ended' ? <Path d="m5 12.5 4.5 4.5L19 7" /> : <Path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />}
            </Svg>
          </View>
        ) : n.actors.length > 1 ? (
          <View style={{ width: 44, height: 36 }}>
            <View style={{ position: 'absolute', left: 0, top: 0 }}>
              <Avatar person={n.actors[0]} size={28} />
            </View>
            <View style={{ position: 'absolute', left: 14, top: 8, borderRadius: 16, borderWidth: 2, borderColor: '#fff' }}>
              <Avatar person={n.actors[1]} size={28} />
            </View>
          </View>
        ) : (
          n.actors[0] && <Avatar person={n.actors[0]} />
        )}
        <View style={{ flex: 1, gap: 6 }}>{body}</View>
        <Text style={[s.meta, { fontSize: 12 }]}>{ago(n.at)}</Text>
      </Pressable>
    );
  };

  const sections = [
    { title: 'New since your last visit', data: items.filter((n) => n.new) },
    { title: 'Earlier', data: items.filter((n) => !n.new) },
  ].filter((x) => x.data.length);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={[s.header, { paddingTop: insets.top }]}>
        <Pressable accessibilityLabel="Back" onPress={() => router.back()} style={s.back}>
          <BackIcon />
          <Text style={{ fontSize: 17, color: colors.ink }}>Back</Text>
        </Pressable>
        <Text accessibilityRole="header" style={{ flex: 1, textAlign: 'center', fontSize: 17, fontWeight: '600', color: colors.text }}>
          Notifications
        </Text>
        <View style={{ width: 90, alignItems: 'flex-end' }}>
          <Pressable accessibilityLabel="Notification settings" disabled={!settings} onPress={() => setOpen(true)} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
            <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={colors.ink} strokeWidth={1.9} strokeLinecap="round">
              <Path d="M4 7h10M18 7h2M4 17h4M12 17h8" />
              <Circle cx="16" cy="7" r="2" />
              <Circle cx="10" cy="17" r="2" />
            </Svg>
          </Pressable>
        </View>
      </View>
      <SectionList
        sections={sections}
        keyExtractor={(n) => n.id}
        stickySectionHeadersEnabled={false}
        contentContainerStyle={{ padding: 12, paddingBottom: 40 + insets.bottom }}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}
        onEndReached={more}
        ListHeaderComponent={<Text style={[s.meta, { marginHorizontal: 4, marginBottom: 4 }]}>{error || 'Reactions, follows and invites. Grouped, never counted.'}</Text>}
        ListEmptyComponent={!loading && !error ? <Text style={[s.meta, { textAlign: 'center', padding: 24 }]}>Nothing yet. It’s quiet here by design.</Text> : undefined}
        renderSectionHeader={({ section }) => <Text style={s.section}>{section.title}</Text>}
        renderItem={({ item, index, section }) => (
          <View style={[s.group, index === 0 && s.first, index === section.data.length - 1 && s.last, index > 0 && { borderTopWidth: 1, borderTopColor: colors.divider }]}>{row(item)}</View>
        )}
      />
      <Sheet visible={open} title="Notify me about" done onClose={() => setOpen(false)}>
        <View style={{ borderRadius: 16, backgroundColor: '#fff', borderWidth: 1, borderColor: colors.border, overflow: 'hidden' }}>
          {SWITCHES.map((w, i) => (
            <View key={w.key} style={[{ padding: 12, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }, i > 0 && { borderTopWidth: 1, borderTopColor: colors.divider }]}>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={{ fontSize: 15, color: colors.text }}>{w.label}</Text>
                <Text style={s.meta}>{w.help}</Text>
              </View>
              <Switch accessibilityLabel={w.label} value={!!settings?.[w.key]} onValueChange={(v) => toggle(w.key, v)} trackColor={{ true: colors.ink, false: '#e2ddd3' }} />
            </View>
          ))}
        </View>
        <Text style={[s.meta, { marginTop: 12, marginHorizontal: 4, lineHeight: 19 }]}>Invites, access and moderation: always on. New cookies from tracks you follow are in your feed, not here.</Text>
      </Sheet>
    </View>
  );
}

const s = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', paddingLeft: 6, paddingRight: 8, backgroundColor: colors.bar, borderBottomWidth: 1, borderBottomColor: colors.border },
  back: { width: 90, height: 44, flexDirection: 'row', alignItems: 'center', gap: 2 },
  section: { marginTop: 14, marginBottom: 8, marginHorizontal: 4, fontSize: 12, fontWeight: '600', letterSpacing: 0.7, textTransform: 'uppercase', color: colors.muted },
  group: { backgroundColor: colors.surface, borderLeftWidth: 1, borderRightWidth: 1, borderColor: colors.border },
  first: { borderTopWidth: 1, borderTopLeftRadius: 16, borderTopRightRadius: 16 },
  last: { borderBottomWidth: 1, borderBottomLeftRadius: 16, borderBottomRightRadius: 16 },
  row: { paddingVertical: 14, paddingRight: 14, paddingLeft: 18, flexDirection: 'row', gap: 12 },
  dot: { position: 'absolute', left: 6, top: 26, width: 6, height: 6, borderRadius: 3, backgroundColor: colors.ink },
  sysIcon: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#efede8', alignItems: 'center', justifyContent: 'center' },
  line: { fontSize: 14.5, lineHeight: 20, color: colors.text },
  quote: { paddingVertical: 6, paddingHorizontal: 10, borderRadius: 10, backgroundColor: colors.bar, borderWidth: 1, borderColor: colors.divider, fontSize: 13, color: colors.textStrong },
  meta: { fontSize: 13, color: colors.text2 },
  reason: { fontFamily: fonts.serif, fontStyle: 'italic', fontSize: 15, lineHeight: 22, color: colors.textStrong },
  add: { height: 40, paddingHorizontal: 14, borderRadius: 10, backgroundColor: colors.ink, justifyContent: 'center' },
  addText: { fontSize: 13, fontWeight: '600', color: '#fff' },
});
