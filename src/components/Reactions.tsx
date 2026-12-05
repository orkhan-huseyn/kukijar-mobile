import { Share, Pressable, Text, View } from 'react-native';
import type { Reactions } from '../api/types';
import { KINDS, colors, fonts, reactionTint } from '../theme';
import { SaveIcon, ShareIcon } from './icons';

// Top 3 emojis overlapped + "Mostly …". Never counts.
export function ReactionSummary({ r }: { r: Reactions }) {
  if (!r.top.length) return null;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }} accessible accessibilityLabel={r.summary}>
      <View style={{ flexDirection: 'row' }}>
        {r.top.map((k, i) => (
          <View
            key={k.id}
            style={{
              width: 26,
              height: 26,
              marginLeft: i ? -8 : 0,
              borderRadius: 13,
              backgroundColor: '#fff',
              borderWidth: 1,
              borderColor: colors.border,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text style={{ fontSize: 13 }}>{k.emoji}</Text>
          </View>
        ))}
      </View>
      <Text style={{ fontFamily: fonts.regular, fontSize: 13, color: colors.text2 }}>{r.summary}</Text>
    </View>
  );
}

export function MyReaction({ r, size = 38, onPress }: { r: Reactions; size?: number; onPress?: () => void }) {
  const kind = KINDS.find((k) => k.id === r.mine);
  const tint = reactionTint[r.mine ?? ''] ?? reactionTint.slop;
  const emoji = kind?.emoji ?? '';
  return (
    <Pressable
      disabled={!onPress}
      onPress={onPress}
      accessibilityLabel={`Your reaction: ${kind?.label ?? r.mine}${onPress ? '. Change reaction' : ''}`}
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: tint.bg,
        borderWidth: 1.5,
        borderColor: tint.ring,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text style={{ fontSize: size * 0.47 }}>{emoji}</Text>
    </Pressable>
  );
}

const iconBtn = { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' } as const;

export function SaveButton({ saved, onPress }: { saved: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityLabel={saved ? 'Saved' : 'Save'} accessibilityState={{ selected: saved }} onPress={onPress} style={iconBtn}>
      <SaveIcon filled={saved} color={saved ? colors.ink : colors.text2} />
    </Pressable>
  );
}

export function ShareButton({ url }: { url: string }) {
  return (
    <Pressable accessibilityLabel="Share" onPress={() => Share.share({ url })} style={iconBtn}>
      <ShareIcon />
    </Pressable>
  );
}
