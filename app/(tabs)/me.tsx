import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSession } from '../../src/auth/session';
import { Avatar } from '../../src/components/Avatar';
import { TAB_BAR_SPACE } from '../../src/components/TabBar';
import { colors, fonts } from '../../src/theme';

const TRUST = ['Rebuilding', 'Steady', 'Trusted'];

// shortcut: profile header + compact "Your standing" only; tracks, Saved tab and editing come with the Profile design.
export default function MeScreen() {
  const { me, signOut } = useSession();
  const insets = useSafeAreaInsets();
  if (!me) return null;
  const st = me.standing;
  const level = TRUST.indexOf(st.trust);

  return (
    <ScrollView style={{ backgroundColor: colors.bg }} contentContainerStyle={{ paddingTop: insets.top + 20, paddingHorizontal: 20, paddingBottom: TAB_BAR_SPACE, gap: 16 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <Avatar person={me} size={64} />
        <View style={{ flex: 1 }}>
          <Text style={s.name}>{me.name}</Text>
          <Text style={s.muted}>@{me.handle}</Text>
          {me.invited_by && <Text style={s.muted}>Invited by {me.invited_by.name}</Text>}
        </View>
      </View>
      {!!me.bio && <Text style={s.body}>{me.bio}</Text>}

      <View style={s.standing} accessibilityLabel="Your standing. Only you see this.">
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Text style={s.label}>Your standing</Text>
          <Text style={s.muted}>Only you see this</Text>
        </View>
        <Text style={s.body}>
          {!st.can_post ? 'Reading only. Posting needs an invite from a member.' : st.probation ? 'On probation: your cookies reach only your followers.' : 'Full member'}
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Text style={s.body}>Trust: {st.trust}</Text>
          <View style={{ flexDirection: 'row', gap: 3 }}>
            {TRUST.map((t, i) => (
              <View key={t} style={[s.step, i <= level && { backgroundColor: colors.ink }]} />
            ))}
          </View>
        </View>
        {st.can_post && (
          <Text style={s.body}>
            Today: {st.posts_left} of {st.posts_limit} cookies left
          </Text>
        )}
        <Text style={s.body}>{st.probation ? 'Invites unlock when probation ends.' : `Invites: ${st.invites_left} left`}</Text>
      </View>

      <Pressable onPress={signOut} style={s.signOut}>
        <Text style={s.signOutText}>Sign out</Text>
      </Pressable>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  name: { fontFamily: fonts.bold, fontSize: 22, color: colors.text },
  muted: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted },
  body: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.textStrong },
  label: { fontFamily: fonts.semibold, fontSize: 13, color: colors.text },
  standing: { padding: 14, gap: 8, borderRadius: 14, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  step: { width: 18, height: 6, borderRadius: 3, backgroundColor: colors.border },
  signOut: { height: 48, borderRadius: 12, borderWidth: 1, borderColor: colors.borderStrong, alignItems: 'center', justifyContent: 'center' },
  signOutText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.text },
});
