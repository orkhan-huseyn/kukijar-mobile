import { useEffect, useState } from 'react';
import { Alert, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { api } from '../src/api/client';
import type { TrackDetail } from '../src/api/types';
import { useSession } from '../src/auth/session';
import { LockIcon } from '../src/components/Standing';
import { STATUS, colors, fonts, type StatusKey } from '../src/theme';

const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

export default function TrackForm() {
  const { handle, slug: editSlug } = useLocalSearchParams<{ handle?: string; slug?: string }>();
  const { me } = useSession();
  const edit = !!editSlug;
  const [track, setTrack] = useState<TrackDetail | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [topics, setTopics] = useState<string[]>([]);
  const [suggested, setSuggested] = useState<string[]>([]);
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [slugCheck, setSlugCheck] = useState<{ available: boolean; message?: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api<{ topics: { name: string }[] }>('/api/v1/topics?limit=12').then((r) => setSuggested(r.topics.map((t) => t.name)), () => {});
    if (!edit) return;
    api<{ track: TrackDetail }>(`/api/v1/users/${handle}/tracks/${editSlug}`).then(({ track: t }) => {
      setTrack(t);
      setTitle(t.title);
      setDescription(t.description);
      setTopics(t.topics);
      setSlug(t.slug);
    });
  }, [edit, handle, editSlug]);

  // New tracks: the link follows the name until the person edits it.
  useEffect(() => {
    if (!edit && !slugTouched) setSlug(slugify(title));
  }, [title, edit, slugTouched]);

  useEffect(() => {
    setSlugCheck(null);
    if (edit || !slug) return;
    const t = setTimeout(() => api<{ available: boolean; message?: string }>(`/api/v1/slugs/${slug}`).then(setSlugCheck, () => {}), 300);
    return () => clearTimeout(t);
  }, [slug, edit]);

  const addTopic = (name: string) => {
    const n = name.trim();
    if (n && topics.length < 3 && !topics.some((t) => t.toLowerCase() === n.toLowerCase())) setTopics([...topics, n]);
  };

  const ready = !!title.trim() && !busy && (edit ? !!track : slugCheck?.available !== false);

  const submit = async () => {
    setBusy(true);
    try {
      const body = { title: title.trim(), description: description.trim(), topics, slug };
      const t = await api<TrackDetail>(edit ? `/api/v1/tracks/${track!.id}` : '/api/v1/tracks', { method: edit ? 'PUT' : 'POST', body });
      if (edit) router.back();
      else router.replace(`/track/${me!.handle}/${t.slug}`);
    } catch (e: any) {
      Alert.alert(edit ? "Couldn't save" : "Couldn't create the track", e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={s.head}>
        <Pressable onPress={() => router.back()} style={{ width: 90, height: 44, justifyContent: 'center' }}>
          <Text style={{ fontSize: 17, color: colors.ink }}>Cancel</Text>
        </Pressable>
        <Text accessibilityRole="header" style={{ fontSize: 17, fontWeight: '600', color: colors.text }}>
          {edit ? 'Edit track' : 'New track'}
        </Text>
        <View style={{ width: 90, alignItems: 'flex-end' }}>
          <Pressable disabled={!ready} onPress={submit} style={[s.primary, !ready && { opacity: 0.35 }]}>
            <Text style={{ fontSize: 16, fontWeight: '600', color: '#fff' }}>{edit ? 'Save' : 'Create'}</Text>
          </Pressable>
        </View>
      </View>

      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, paddingBottom: 40, gap: 18 }}>
        <Text style={s.intro}>
          {edit
            ? 'Change the name, description or topics. Its cookies and followers stay as they are, and followers aren’t notified.'
            : 'A track is one thing you’re learning. Every cookie you post goes in a track, and people can follow just this one.'}
        </Text>

        <View style={s.field}>
          <Text style={s.label} nativeID="tf-title">
            Name
          </Text>
          <TextInput accessibilityLabelledBy="tf-title" value={title} onChangeText={setTitle} maxLength={80} placeholder="e.g. Learning measure theory" placeholderTextColor={colors.muted} style={s.input} />
          <Text style={s.help}>What you’re learning, in a few words.</Text>
        </View>

        <View style={s.field}>
          <Text style={s.label} nativeID="tf-desc">
            Description <Text style={{ fontWeight: '400', color: colors.muted }}>(optional)</Text>
          </Text>
          <TextInput
            accessibilityLabelledBy="tf-desc"
            value={description}
            onChangeText={setDescription}
            maxLength={200}
            multiline
            placeholder="What it covers, in a sentence or two"
            placeholderTextColor={colors.muted}
            style={[s.input, { height: 88, paddingTop: 12, textAlignVertical: 'top' }]}
          />
        </View>

        <View style={s.field}>
          <Text style={s.label}>
            Topics <Text style={{ fontWeight: '400', color: colors.muted }}>· up to 3, used in Explore</Text>
          </Text>
          <View style={s.chips}>
            {topics.map((t) => (
              <View key={t} style={s.chip}>
                <Text style={s.chipText}>{t}</Text>
                <Pressable accessibilityLabel={`Remove ${t}`} onPress={() => setTopics(topics.filter((x) => x !== t))} style={s.remove}>
                  <Text style={{ fontSize: 16, color: colors.text2 }}>×</Text>
                </Pressable>
              </View>
            ))}
            {topics.length < 3 && (
              <Pressable onPress={() => Alert.prompt('Add topic', 'A shared tag, like “History” or “Inference Engineering”.', addTopic)} style={[s.chip, s.addChip]}>
                <Text style={s.chipText}>+ Add topic</Text>
              </Pressable>
            )}
          </View>
          {topics.length < 3 && (
            <View style={s.chips}>
              {suggested
                .filter((n) => !topics.includes(n))
                .slice(0, 8)
                .map((n) => (
                  <Pressable key={n} onPress={() => addTopic(n)} style={[s.chip, s.suggest]}>
                    <Text style={[s.chipText, { color: colors.text2 }]}>{n}</Text>
                  </Pressable>
                ))}
            </View>
          )}
        </View>

        <View style={s.field}>
          <Text style={s.label} nativeID="tf-link">
            Link
          </Text>
          <View style={[s.input, s.link, edit && { backgroundColor: colors.bg, borderColor: colors.border }]}>
            <Text style={s.mono}>kukijar/@{me?.handle}/</Text>
            <TextInput
              accessibilityLabelledBy="tf-link"
              editable={!edit}
              value={slug}
              onChangeText={(v) => {
                setSlugTouched(true);
                setSlug(slugify(v));
              }}
              autoCapitalize="none"
              autoCorrect={false}
              style={[s.mono, { flex: 1, color: colors.text, padding: 0 }]}
            />
            {edit && <LockIcon size={15} />}
          </View>
          <Text style={[s.help, slugCheck?.available === false && { color: '#9a3f14' }]}>
            {slugCheck?.available === false
              ? slugCheck.message || 'You already have a track with this link.'
              : edit
                ? 'The link stays the same when you rename, so shared links and RSS keep working.'
                : 'Made from the name. You can’t change it later, so shared links and RSS keep working.'}
          </Text>
        </View>

        {edit && track && (
          <Text style={s.note}>
            <Text style={{ fontWeight: '600' }}>Status: {STATUS[track.status as StatusKey]?.label}.</Text> Pause or complete it from the track page.
          </Text>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  head: { height: 56, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.bar, borderBottomWidth: 1, borderBottomColor: colors.border },
  primary: { height: 36, paddingHorizontal: 16, borderRadius: 18, backgroundColor: colors.ink, justifyContent: 'center' },
  intro: { fontSize: 14, lineHeight: 21, color: colors.textStrong },
  field: { gap: 6 },
  label: { fontSize: 14, fontWeight: '600', color: colors.text },
  input: { height: 48, paddingHorizontal: 14, borderWidth: 1, borderColor: colors.borderStrong, borderRadius: 10, backgroundColor: colors.surface, fontFamily: fonts.regular, fontSize: 16, color: colors.text },
  help: { fontSize: 12, lineHeight: 17, color: colors.muted },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { height: 36, paddingLeft: 12, paddingRight: 4, borderRadius: 999, backgroundColor: colors.divider, flexDirection: 'row', alignItems: 'center', gap: 2 },
  chipText: { fontSize: 14, fontWeight: '600', color: colors.textStrong },
  remove: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  addChip: { paddingRight: 12, backgroundColor: 'transparent', borderWidth: 1, borderStyle: 'dashed', borderColor: '#b9b2a5' },
  suggest: { paddingRight: 12, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  link: { flexDirection: 'row', alignItems: 'center', gap: 2, paddingRight: 12 },
  mono: { fontFamily: fonts.mono, fontSize: 14, color: colors.muted },
  note: { padding: 12, paddingHorizontal: 14, borderRadius: 12, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, fontSize: 13, lineHeight: 20, color: colors.textStrong },
});
