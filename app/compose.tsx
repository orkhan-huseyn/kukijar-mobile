import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { ActionSheetIOS, Alert, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { api } from '../src/api/client';
import type { Profile } from '../src/api/types';
import { useSession } from '../src/auth/session';
import { Avatar } from '../src/components/Avatar';
import { ChevronDown, CodeBlockIcon, CodeIcon, LinkIcon, ListIcon, PlusCircle, QuoteIcon } from '../src/components/icons';
import { colors, fonts } from '../src/theme';

const MAX_CHUNKS = 10;

// Markdown each toolbar button wraps around the selection (before, after).
const TOOLS: { label: string; text?: string; Icon?: typeof CodeIcon; style?: object; wrap: [string, string] }[] = [
  { label: 'Bold', text: 'B', style: { fontFamily: fonts.bold }, wrap: ['**', '**'] },
  { label: 'Italic', text: 'I', style: { fontFamily: fonts.serif, fontStyle: 'italic' }, wrap: ['_', '_'] },
  { label: 'Inline code', Icon: CodeIcon, wrap: ['`', '`'] },
  { label: 'Code block', Icon: CodeBlockIcon, wrap: ['\n```\n', '\n```\n'] },
  { label: 'Math', text: '∑', style: { fontFamily: fonts.serif, fontSize: 19 }, wrap: ['$', '$'] },
  { label: 'Quote with source', Icon: QuoteIcon, wrap: ['\n> ', '\n>\n> — Source\n'] },
  { label: 'Link', Icon: LinkIcon, wrap: ['[', '](https://)'] },
  { label: 'Bulleted list', Icon: ListIcon, wrap: ['\n- ', ''] },
];

export default function Compose() {
  const { me, refreshMe } = useSession();
  const insets = useSafeAreaInsets();
  const [tracks, setTracks] = useState<Profile['tracks']>([]);
  const params = useLocalSearchParams<{ track?: string }>();
  const [trackId, setTrackId] = useState(params.track ?? '');
  const [chunks, setChunks] = useState(['']);
  const [active, setActive] = useState(0);
  const [busy, setBusy] = useState(false);
  const sel = useRef({ start: 0, end: 0 });
  const inputs = useRef<(ComponentRef<typeof TextInput> | null)[]>([]);

  useEffect(() => {
    if (!me) return;
    api<Profile>(`/api/v1/users/${me.handle}`).then((p) => {
      const open = p.tracks.filter((t) => t.status !== 'completed');
      setTracks(open);
      setTrackId((id) => id || open[0]?.id || '');
    });
  }, [me]);

  const standing = me?.standing;
  const track = tracks.find((t) => t.id === trackId);
  const ready = !!track && chunks.some((c) => c.trim()) && !!standing?.can_post && !busy;

  const pickTrack = () =>
    ActionSheetIOS.showActionSheetWithOptions({ options: [...tracks.map((t) => t.title), 'Cancel'], cancelButtonIndex: tracks.length, title: 'Post into track' }, (i) => {
      if (i < tracks.length) setTrackId(tracks[i].id!);
    });

  const setChunk = (i: number, v: string) => setChunks((cs) => cs.map((c, j) => (j === i ? v : c)));

  const tool = ([a, b]: [string, string]) => {
    const text = chunks[active];
    const { start, end } = sel.current;
    setChunk(active, text.slice(0, start) + a + text.slice(start, end) + b + text.slice(end));
    inputs.current[active]?.focus();
  };

  const addChunk = () => {
    setChunks((cs) => [...cs, '']);
    setActive(chunks.length);
    setTimeout(() => inputs.current[chunks.length]?.focus(), 50);
  };

  const post = async () => {
    setBusy(true);
    try {
      await api('/api/v1/posts', { method: 'POST', body: { track_id: trackId, chunks: chunks.map((c) => c.trim()).filter(Boolean) } });
      refreshMe().catch(() => {});
      router.back();
    } catch (e: any) {
      Alert.alert("Couldn't post", e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: colors.surface }}>
      <View style={s.head}>
        <Pressable onPress={() => router.back()} style={s.cancel}>
          <Text style={s.cancelText}>Cancel</Text>
        </Pressable>
        <Text style={s.h1} accessibilityRole="header">
          Post a cookie
        </Text>
        <Pressable disabled={!ready} onPress={post} style={[s.post, !ready && { opacity: 0.35 }]}>
          <Text style={s.postText}>Post</Text>
        </Pressable>
      </View>

      <View style={s.trackRow}>
        <Text style={s.trackLabel}>Track</Text>
        <Pressable accessibilityLabel={`Track: ${track?.title ?? 'none'}`} onPress={pickTrack} disabled={!tracks.length} style={s.trackBtn}>
          <Text style={s.trackText} numberOfLines={1}>
            {track?.title ?? 'No open tracks yet'}
          </Text>
          <ChevronDown />
        </Pressable>
      </View>
      {standing && !standing.can_post && <Text style={s.notice}>Posting needs an invite from a member.</Text>}

      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, paddingBottom: 24 }}>
        {chunks.map((c, i) => (
          <View key={i} style={{ flexDirection: 'row', gap: 10, opacity: i === active ? 1 : 0.55 }}>
            <View style={{ alignItems: 'center' }}>
              {me && <Avatar person={me} size={34} />}
              <View style={s.rail} />
            </View>
            <View style={{ flex: 1, paddingBottom: 14 }}>
              <TextInput
                ref={(r) => {
                  inputs.current[i] = r;
                }}
                accessibilityLabel={`Chunk ${i + 1}`}
                multiline
                autoFocus={i === 0}
                value={c}
                onChangeText={(v) => setChunk(i, v)}
                onFocus={() => setActive(i)}
                onSelectionChange={(e) => (sel.current = e.nativeEvent.selection)}
                placeholder={i === 0 ? 'What did you learn? Show the real work.' : 'Next chunk'}
                placeholderTextColor={colors.muted}
                style={s.input}
              />
              {i === active && <View style={s.underline} />}
            </View>
          </View>
        ))}
        {chunks.length < MAX_CHUNKS && (
          <Pressable onPress={addChunk} style={s.addChunk}>
            <PlusCircle />
            <Text style={s.addChunkText}>Add another chunk</Text>
          </Pressable>
        )}
      </ScrollView>

      <View style={[s.foot, { paddingBottom: Math.max(insets.bottom, 8) }]}>
        <View style={s.footInfo}>
          <Text style={s.small}>
            Chunk {active + 1} of {chunks.length}
          </Text>
          {standing && (
            <Text style={s.small}>
              {standing.posts_left} of {standing.posts_limit} cookies left today
            </Text>
          )}
        </View>
        <ScrollView horizontal keyboardShouldPersistTaps="always" showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 2, paddingHorizontal: 8 }}>
          {TOOLS.map((t) => (
            <Pressable key={t.label} accessibilityLabel={t.label} onPress={() => tool(t.wrap)} style={s.tool}>
              {t.Icon ? <t.Icon /> : <Text style={[{ fontSize: 17, color: colors.text }, t.style]}>{t.text}</Text>}
            </Pressable>
          ))}
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  head: { height: 56, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  cancel: { width: 90, height: 44, justifyContent: 'center', paddingHorizontal: 6 },
  cancelText: { fontSize: 17, color: colors.ink },
  h1: { fontSize: 17, fontWeight: '600', color: colors.text },
  post: { width: 90, alignItems: 'flex-end' },
  postText: { overflow: 'hidden', height: 36, lineHeight: 36, paddingHorizontal: 18, borderRadius: 18, backgroundColor: colors.ink, color: '#fff', fontSize: 16, fontWeight: '600' },
  trackRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingTop: 6, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: colors.divider },
  trackLabel: { fontFamily: fonts.semibold, fontSize: 13, color: colors.muted },
  trackBtn: { flexShrink: 1, height: 44, paddingLeft: 14, paddingRight: 12, borderWidth: 1, borderColor: colors.borderStrong, borderRadius: 10, flexDirection: 'row', alignItems: 'center', gap: 8 },
  trackText: { flexShrink: 1, fontFamily: fonts.semibold, fontSize: 14, color: colors.text },
  notice: { margin: 16, marginBottom: 0, fontFamily: fonts.regular, fontSize: 13, color: colors.textStrong },
  rail: { flex: 1, width: 2, backgroundColor: colors.border, marginVertical: 6 },
  input: { paddingVertical: 6, fontFamily: fonts.regular, fontSize: 16, lineHeight: 24, color: colors.text, minHeight: 60 },
  underline: { height: 2, borderRadius: 1, backgroundColor: colors.ink },
  addChunk: { marginLeft: 44, height: 44, flexDirection: 'row', alignItems: 'center', gap: 8 },
  addChunkText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.text2 },
  foot: { borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.bar },
  footInfo: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: 8, paddingHorizontal: 16, paddingBottom: 2 },
  small: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted },
  tool: { width: 44, height: 44, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
});
