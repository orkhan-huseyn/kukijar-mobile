import { useCallback, useRef, useState } from 'react';
import { ActionSheetIOS, Alert, FlatList, Pressable, Share, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import Svg, { Path } from 'react-native-svg';
import { API_URL, api } from '../../../src/api/client';
import type { Card, CardPage, Person, TrackDetail } from '../../../src/api/types';
import { Avatar } from '../../../src/components/Avatar';
import { CookieCard } from '../../../src/components/CookieCard';
import { BackIcon, ChevronDown, MoreIcon } from '../../../src/components/icons';
import { Sheet } from '../../../src/components/Sheet';
import { LockIcon } from '../../../src/components/Standing';
import { usePaged } from '../../../src/lib/usePaged';
import { STATUS, colors, type StatusKey } from '../../../src/theme';

type TrackPage = CardPage & { track: TrackDetail; owner: Person; is_owner: boolean; following: boolean; followers: number | null };
const fetchTrack = (p: string) => api<TrackPage>(p);

export default function TrackScreen() {
  const { handle, slug } = useLocalSearchParams<{ handle: string; slug: string }>();
  const insets = useSafeAreaInsets();
  const page = usePaged<Card, TrackPage>(`/api/v1/users/${handle}/tracks/${slug}`, fetchTrack);
  const [following, setFollowing] = useState<boolean | null>(null);
  const [status, setStatus] = useState<StatusKey | null>(null);
  const [sheet, setSheet] = useState(false);
  const [toast, setToast] = useState('');
  const update = useCallback((c: Card) => page.setItems((xs) => xs.map((x) => (x.id === c.id ? c : x))), [page.setItems]);
  // Reload when coming back from Edit or the composer (the first focus is the initial load).
  const seen = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (seen.current) page.reload();
      seen.current = true;
    }, [page.reload]),
  );

  const d = page.first;
  if (!d) return <View style={[s.root, { paddingTop: insets.top + 60, alignItems: 'center' }]}>{!!page.error && <Text style={s.muted}>{page.error}</Text>}</View>;

  const t = d.track;
  const isFollowing = following ?? d.following;
  const st = status ?? t.status;
  const url = `${API_URL}/@${d.owner.handle}/${t.slug}`;

  const toggleFollow = async () => {
    setFollowing(!isFollowing);
    await api(`/api/v1/tracks/${t.id}/follow`, { method: isFollowing ? 'DELETE' : 'PUT' }).catch(() => setFollowing(isFollowing));
  };

  const pickStatus = async (k: StatusKey) => {
    setSheet(false);
    try {
      await api(`/api/v1/tracks/${t.id}/status`, { method: 'PUT', body: { status: k } });
      setStatus(k);
      setToast(`Saved: ${STATUS[k].label}`);
      setTimeout(() => setToast(''), 2500);
    } catch (e: any) {
      Alert.alert("Couldn't change status", e.message);
    }
  };

  const menu = () => {
    const opts = ['Share track', 'Copy link', 'Copy RSS link', `${d.owner.name}’s profile`, 'Cancel'];
    ActionSheetIOS.showActionSheetWithOptions({ options: opts, cancelButtonIndex: 4 }, (i) => {
      if (i === 0) Share.share({ url });
      if (i === 1) Clipboard.setStringAsync(url);
      if (i === 2) Clipboard.setStringAsync(`${url}/rss.xml`);
      if (i === 3) router.push(`/user/${d.owner.handle}`);
    });
  };

  const header = (
    <View style={s.head}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <Pressable accessibilityRole="link" onPress={() => router.push(`/user/${d.owner.handle}`)} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Avatar person={d.owner} size={26} />
          <Text style={{ fontSize: 14, fontWeight: '600', color: colors.text }}>{d.owner.name}</Text>
        </Pressable>
        <Pressable
          disabled={!d.is_owner}
          accessibilityLabel={`Track status: ${STATUS[st].label}${d.is_owner ? '. Change' : ''}`}
          onPress={() => setSheet(true)}
          style={{ height: 44, flexDirection: 'row', alignItems: 'center', gap: 6 }}
        >
          <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: STATUS[st].dot }} />
          <Text style={{ fontSize: 13, color: colors.text2 }}>{STATUS[st].label}</Text>
          {d.is_owner && <ChevronDown size={13} color={colors.text2} />}
        </Pressable>
      </View>
      <Text accessibilityRole="header" style={s.h1}>
        {t.title}
      </Text>
      {!!t.description && <Text style={s.desc}>{t.description}</Text>}
      {t.topics.length > 0 && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {t.topics.map((x) => (
            <Text key={x} style={s.topic}>
              {x}
            </Text>
          ))}
        </View>
      )}
      {d.is_owner ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', marginHorizontal: -8 }}>
          <Pressable onPress={() => router.push({ pathname: '/compose', params: { track: t.id } })} style={s.action}>
            <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={colors.text2} strokeWidth={2} strokeLinejoin="round">
              <Path d="M4 20h4L19 9l-4-4L4 16z" />
            </Svg>
            <Text style={s.actionText}>Post a cookie</Text>
          </Pressable>
          <Pressable onPress={() => router.push({ pathname: '/track-form', params: { handle: d.owner.handle, slug: t.slug } })} style={s.action}>
            <Text style={s.actionText}>Edit</Text>
          </Pressable>
          <View style={{ flex: 1 }} />
          <Pressable
            accessibilityLabel={`${d.followers ?? 0} followers. Only you see this`}
            onPress={() => router.push({ pathname: '/track-followers/[id]', params: { id: t.id!, title: t.title } })}
            style={s.action}
          >
            <Text style={s.actionText}>
              <Text style={{ fontWeight: '600', color: colors.text }}>{d.followers ?? 0}</Text> followers
            </Text>
            <LockIcon size={12} color={colors.text2} />
          </Pressable>
        </View>
      ) : (
        <Pressable onPress={toggleFollow} style={[s.follow, isFollowing && { backgroundColor: colors.divider }]}>
          <Text style={[s.followText, isFollowing && { color: colors.text }]}>{isFollowing ? '✓ Following this track' : 'Follow this track'}</Text>
        </Pressable>
      )}
    </View>
  );

  return (
    <View style={s.root}>
      <View style={[s.bar, { paddingTop: insets.top }]}>
        <View style={{ height: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Pressable accessibilityLabel="Back" onPress={() => router.back()} style={{ height: 44, flexDirection: 'row', alignItems: 'center' }}>
            <BackIcon />
            <Text style={{ fontSize: 17, color: colors.ink }}>Back</Text>
          </Pressable>
          <Pressable accessibilityLabel="More track options" onPress={menu} style={s.more}>
            <MoreIcon size={20} color={colors.ink} />
          </Pressable>
        </View>
      </View>
      <FlatList
        data={page.items}
        keyExtractor={(c) => c.id}
        ListHeaderComponent={header}
        renderItem={({ item }) => (
          <View style={{ paddingHorizontal: 12, paddingTop: 12 }}>
            <CookieCard card={item} onChange={update} inTrack />
          </View>
        )}
        ListEmptyComponent={<Text style={[s.muted, { textAlign: 'center', padding: 24 }]}>No cookies on this track yet.</Text>}
        contentContainerStyle={{ paddingBottom: 40 + insets.bottom }}
        onEndReached={page.loadMore}
      />
      {!!toast && (
        <Text accessibilityLiveRegion="polite" style={[s.toast, { bottom: insets.bottom + 24 }]}>
          ✓ {toast}
        </Text>
      )}
      <Sheet visible={sheet} title="Track status" onClose={() => setSheet(false)}>
        <View accessibilityRole="radiogroup" style={{ borderRadius: 16, backgroundColor: '#fff', overflow: 'hidden' }}>
          {(Object.keys(STATUS) as StatusKey[]).map((k, i) => {
            const o = STATUS[k];
            return (
              <Pressable key={k} accessibilityRole="radio" accessibilityState={{ checked: st === k }} onPress={() => pickStatus(k)} style={[s.opt, i > 0 && { borderTopWidth: 1, borderTopColor: colors.divider }]}>
                <View style={[s.glyph, { backgroundColor: o.bg }]}>
                  <Text style={{ fontSize: 13, fontWeight: '700', color: o.fg }}>{o.glyph}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 17, color: colors.text }}>{o.label}</Text>
                  <Text style={s.muted}>{o.help}</Text>
                </View>
                {st === k && <Text style={{ fontSize: 18, fontWeight: '700', color: colors.ink }}>✓</Text>}
              </Pressable>
            );
          })}
        </View>
      </Sheet>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  bar: { backgroundColor: colors.bar, paddingLeft: 6, paddingRight: 8 },
  more: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#efebe3', alignItems: 'center', justifyContent: 'center' },
  head: { paddingTop: 8, paddingHorizontal: 16, paddingBottom: 18, backgroundColor: colors.bar, borderBottomWidth: 1, borderBottomColor: colors.border, gap: 10 },
  h1: { fontSize: 26, lineHeight: 31, fontWeight: '700', letterSpacing: -0.52, color: colors.text },
  desc: { fontSize: 15, lineHeight: 22, color: colors.textStrong },
  topic: { height: 28, lineHeight: 28, paddingHorizontal: 10, borderRadius: 8, overflow: 'hidden', backgroundColor: colors.divider, fontSize: 13, fontWeight: '600', color: colors.textStrong },
  action: { height: 44, paddingHorizontal: 8, flexDirection: 'row', alignItems: 'center', gap: 6 },
  actionText: { fontSize: 14, fontWeight: '500', color: colors.text2 },
  follow: { height: 46, marginTop: 4, borderRadius: 12, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' },
  followText: { fontSize: 15, fontWeight: '600', color: '#fff' },
  muted: { fontSize: 13, color: colors.muted },
  toast: { position: 'absolute', left: 16, right: 16, height: 48, lineHeight: 48, paddingHorizontal: 16, borderRadius: 24, overflow: 'hidden', backgroundColor: '#2b2a2e', color: '#fff', fontSize: 14, fontWeight: '500' },
  opt: { minHeight: 60, paddingVertical: 10, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 12 },
  glyph: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
});
