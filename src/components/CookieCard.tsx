import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import type { Card } from '../api/types';
import { api } from '../api/client';
import { ago } from '../lib/format';
import { colors, fonts } from '../theme';
import { Avatar } from './Avatar';
import { ChunkHtml } from './ChunkHtml';
import { MyReaction, ReactionSummary, SaveButton, ShareButton } from './Reactions';

// A cookie in a list: first chunk only; tapping opens the full thread.
// On a track page the author and track are already on screen, so `inTrack` shows only the age.
export function CookieCard({ card, onChange, inTrack }: { card: Card; onChange: (c: Card) => void; inTrack?: boolean }) {
  const toggleSave = async () => {
    const saved = !card.saved;
    onChange({ ...card, saved });
    try {
      await api(`/api/v1/posts/${card.id}/save`, { method: saved ? 'PUT' : 'DELETE' });
    } catch {
      onChange(card);
    }
  };

  return (
    <View style={s.card}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Open the full cookie by ${card.author.name}`}
        onPress={() => router.push(`/cookie/${card.id}`)}
        style={s.body}
      >
        {inTrack ? (
          <Text style={[s.when, { fontSize: 13 }]}>{ago(card.created_at)}</Text>
        ) : (
          <View style={s.byline}>
            <Pressable accessibilityLabel={`${card.author.name}'s profile`} onPress={() => router.push(`/user/${card.author.handle}`)}>
              <Avatar person={card.author} />
            </Pressable>
            <View style={{ flex: 1 }}>
              <Text style={s.name} numberOfLines={1}>
                {card.author.name} <Text style={s.when}>· {ago(card.created_at)}</Text>
              </Text>
              <Text style={s.track} numberOfLines={1} onPress={() => router.push(`/track/${card.author.handle}/${card.track.slug}`)}>
                {card.track.title}
              </Text>
            </View>
          </View>
        )}
        {card.folded ? (
          <Text style={s.folded}>Folded by readers.</Text>
        ) : (
          <ChunkHtml html={card.html} size={15} />
        )}
      </Pressable>
      <View style={s.foot}>
        {card.reactions.mine && <MyReaction r={card.reactions} />}
        <ReactionSummary r={card.reactions} />
        <View style={{ flex: 1 }} />
        <SaveButton saved={card.saved} onPress={toggleSave} />
        <ShareButton url={card.share_url} />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 16 },
  body: { paddingTop: 14, paddingHorizontal: 16, paddingBottom: 12, gap: 10 },
  byline: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  name: { fontFamily: fonts.semibold, fontSize: 14, color: colors.text },
  when: { fontFamily: fonts.regular, color: colors.muted },
  track: { fontFamily: fonts.semibold, fontSize: 12, color: colors.text2 },
  folded: { fontFamily: fonts.regular, fontSize: 14, color: colors.muted, fontStyle: 'italic' },
  foot: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 6,
    paddingLeft: 12,
    paddingRight: 8,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
  },
});
