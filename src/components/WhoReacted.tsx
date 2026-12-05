import { useState } from 'react';
import { FlatList, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import Svg, { Path } from 'react-native-svg';
import type { Thread } from '../api/types';
import { ago, plainText } from '../lib/format';
import { KINDS, colors, reactionTint } from '../theme';
import { Avatar } from './Avatar';
import { LockIcon } from './Standing';

// "Who reacted": the author's private view of their cookie's reactions (iOS page sheet).
export function WhoReacted({ thread, visible, onClose }: { thread: Thread; visible: boolean; onClose: () => void }) {
  const [tab, setTab] = useState('all');
  const r = thread.reactors;
  if (!r) return null;

  const kinds = KINDS.filter((k) => k.id !== 'slop' && (r.counts[k.id] ?? 0) > 0);
  const people = r.people.filter((p) => p.kind !== 'slop' && (tab === 'all' || p.kind === tab));
  const slop = r.counts.slop ?? 0;
  const first = plainText(thread.chunks[0]?.html ?? '');
  const tabs = [{ id: 'all', label: 'All', aria: 'All reactions', count: r.total }, ...kinds.map((k) => ({ id: k.id, label: k.emoji, aria: k.label, count: r.counts[k.id] }))];
  const go = (open: () => void) => {
    onClose();
    open();
  };

  return (
    <Modal visible={visible} presentationStyle="pageSheet" animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <View style={s.head}>
          <View style={{ width: 44 }} />
          <View style={{ flex: 1, alignItems: 'center' }}>
            <Text accessibilityRole="header" style={{ fontSize: 17, fontWeight: '600', color: colors.text }}>
              Reactions
            </Text>
            <Text numberOfLines={1} style={s.sub}>
              to “{first.length > 36 ? first.slice(0, 36) + '…' : first}”
            </Text>
          </View>
          <Pressable accessibilityLabel="Close reactions" onPress={onClose} style={s.close}>
            <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke={colors.textStrong} strokeWidth={2.8} strokeLinecap="round">
              <Path d="M6 6l12 12M18 6 6 18" />
            </Svg>
          </Pressable>
        </View>

        <View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityRole="tablist" contentContainerStyle={{ gap: 8, paddingHorizontal: 16, paddingTop: 14, paddingBottom: 10 }}>
            {tabs.map((t) => {
              const on = tab === t.id;
              return (
                <Pressable
                  key={t.id}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: on }}
                  accessibilityLabel={`${t.aria}, ${t.count} ${t.count === 1 ? 'person' : 'people'}`}
                  onPress={() => setTab(t.id)}
                  style={[s.chip, on && { backgroundColor: '#fff', borderColor: colors.ink }]}
                >
                  <Text style={{ fontSize: t.id === 'all' ? 14 : 17, fontWeight: '600', color: colors.text }}>{t.label}</Text>
                  <Text style={{ fontSize: 14, fontWeight: '500', color: colors.text2 }}>{t.count}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        <FlatList
          data={people}
          keyExtractor={(p) => p.handle}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 32 }}
          ListHeaderComponent={
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 4, paddingTop: 10, paddingBottom: 8 }}>
              <LockIcon size={12} color={colors.text2} />
              <Text style={{ flex: 1, fontSize: 12, color: colors.text2 }}>
                Only you see who reacted and how many.{thread.reactions.summary ? ` Readers see the top 3 and “${thread.reactions.summary}”.` : ''}
              </Text>
            </View>
          }
          ListEmptyComponent={<Text style={[s.sub, { textAlign: 'center', padding: 24 }]}>No reactions yet.</Text>}
          renderItem={({ item: p, index }) => {
            const k = KINDS.find((x) => x.id === p.kind);
            return (
              <Pressable
                accessibilityRole="link"
                accessibilityLabel={`${p.name}, ${k?.label ?? p.kind}`}
                onPress={() => go(() => router.push(`/user/${p.handle}`))}
                style={[s.row, index === 0 && s.first, index === people.length - 1 && s.last, index > 0 && { borderTopWidth: 1, borderTopColor: colors.divider }]}
              >
                <View>
                  <Avatar person={p} size={44} />
                  <View style={[s.badge, { backgroundColor: reactionTint[p.kind]?.bg ?? colors.divider }]}>
                    <Text style={{ fontSize: 12, lineHeight: 15 }}>{k?.emoji}</Text>
                  </View>
                </View>
                <View style={{ flex: 1, gap: 1 }}>
                  <Text numberOfLines={1} style={{ fontSize: 15, fontWeight: '600', color: colors.text }}>
                    {p.name} <Text style={{ fontWeight: '400', color: colors.muted }}>@{p.handle}</Text>
                  </Text>
                  <Text numberOfLines={1} style={{ fontSize: 13, color: colors.text2 }}>
                    {k?.label}
                    {p.track_title ? ` · learning ${p.track_title}` : ''}
                  </Text>
                </View>
                <Text style={{ fontSize: 12, color: colors.muted }}>{ago(p.at)}</Text>
              </Pressable>
            );
          }}
          ListFooterComponent={
            slop > 0 ? (
              <View style={s.slop}>
                <View style={s.slopIcon}>
                  <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={colors.textStrong} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
                    <Path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
                  </Svg>
                </View>
                <Text style={{ flex: 1, fontSize: 13, lineHeight: 19, color: colors.textStrong }}>
                  {slop === 1 ? '1 reader' : `${slop} readers`} marked this as slop. Who stays anonymous.{' '}
                  <Text style={{ fontWeight: '600', textDecorationLine: 'underline' }} onPress={() => go(() => router.push('/notifications'))}>
                    Read the {slop === 1 ? 'reason' : 'reasons'}
                  </Text>
                </Text>
              </View>
            ) : undefined
          }
        />
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', paddingTop: 14, paddingHorizontal: 16 },
  sub: { fontSize: 13, color: colors.muted },
  close: { width: 36, height: 36, marginLeft: 8, borderRadius: 18, backgroundColor: '#e9e5dc', alignItems: 'center', justifyContent: 'center' },
  chip: { height: 34, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1, borderColor: colors.borderStrong, flexDirection: 'row', alignItems: 'center', gap: 5 },
  row: { minHeight: 64, paddingVertical: 8, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff' },
  first: { borderTopLeftRadius: 14, borderTopRightRadius: 14 },
  last: { borderBottomLeftRadius: 14, borderBottomRightRadius: 14 },
  badge: { position: 'absolute', right: -4, bottom: -4, width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  slop: { marginTop: 12, padding: 12, borderRadius: 14, backgroundColor: '#fff', flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  slopIcon: { width: 28, height: 28, borderRadius: 14, backgroundColor: '#efede8', alignItems: 'center', justifyContent: 'center' },
});
