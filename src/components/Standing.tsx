import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import type { Standing } from '../api/types';
import { colors } from '../theme';

const TRUST = ['Rebuilding', 'Steady', 'Trusted'];

export const LockIcon = ({ size = 13, color = colors.muted }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.2}>
    <Rect x="5" y="11" width="14" height="9" rx="2" />
    <Path d="M8 11V8a4 4 0 0 1 8 0v3" />
  </Svg>
);

// The four probation checks, in the order the PRD lists them.
export function probationChecks(p: NonNullable<Standing['probation']>) {
  return [
    { ok: p.people >= 3, text: `${Math.min(p.people, 3)} of 3 members valued your cookies` },
    { ok: p.posts >= 2, text: `across ${Math.min(p.posts, 2)} of 2 cookies` },
    { ok: !p.folded, text: p.folded ? 'a cookie is folded' : 'nothing folded' },
    { ok: p.days_left <= 0, text: p.days_left <= 0 ? '7 days passed' : `${p.days_left} more days` },
  ];
}

// "Your standing" strip: only the signed-in person ever sees it.
export function StandingCard({ st }: { st: Standing }) {
  const level = TRUST.indexOf(st.trust);
  const checks = st.probation ? probationChecks(st.probation) : [];
  const member = !st.can_post
    ? { label: 'Reading only', a11y: 'Reading only. Posting needs an invite from a member.', bg: colors.bg, fg: colors.text }
    : st.probation
      ? { label: 'On probation', a11y: `On probation: your cookies reach only your followers. ${checks.map((c) => (c.ok ? '✓ ' : '') + c.text).join(', ')}.`, bg: '#fff3d6', fg: '#7a5a00' }
      : { label: 'Full member', a11y: 'Full member: your cookies show in feeds, on Explore and on topic pages.', bg: '#e3f4e8', fg: '#17663a' };

  return (
    <View style={s.card} accessibilityLabel="Your standing. Only you see this.">
      <View style={s.head}>
        <LockIcon />
        <Text style={s.headText}>Your standing · only you</Text>
      </View>
      <View style={s.grid}>
        <View style={[s.pill, { backgroundColor: member.bg }]} accessible accessibilityLabel={member.a11y}>
          {st.probation && (
            <View style={{ flexDirection: 'row', gap: 3 }}>
              {checks.map((c, i) => (
                <View key={i} style={[s.check, c.ok && { backgroundColor: member.fg }]} />
              ))}
            </View>
          )}
          <Text style={[s.pillText, { color: member.fg }]}>{member.label}</Text>
        </View>
        <View style={s.pill} accessible accessibilityLabel={`Trust: ${st.trust}.`}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 2, height: 13 }}>
            {[5, 9, 13].map((h, i) => (
              <View key={h} style={{ width: 3, height: h, borderRadius: 1, backgroundColor: i <= level ? colors.ink : colors.borderStrong }} />
            ))}
          </View>
          <Text style={s.pillText}>{st.trust}</Text>
        </View>
        {st.can_post && (
          <View style={s.pill} accessible accessibilityLabel={`${st.posts_left} of ${st.posts_limit} cookies left in the last 24 hours.`}>
            <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke={colors.text} strokeWidth={2} strokeLinejoin="round">
              <Path d="M4 20h4L19 9l-4-4L4 16z" />
            </Svg>
            <Text style={s.pillText}>
              {st.posts_left}/{st.posts_limit} <Text style={{ fontWeight: '500', color: colors.muted }}>today</Text>
            </Text>
          </View>
        )}
        <View style={[s.pill, { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.borderStrong }]}>
          <Svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke={colors.text} strokeWidth={2} strokeLinecap="round">
            <Circle cx="9" cy="9" r="3.5" />
            <Path d="M3 19c.9-3 3.1-4.5 6-4.5s5.1 1.5 6 4.5M18 8v6M15 11h6" />
          </Svg>
          <Text style={s.pillText}>{st.probation ? 'After probation' : `${st.invites_left} invites`}</Text>
        </View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 14, padding: 10, paddingBottom: 12, gap: 8 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingLeft: 4, minHeight: 24 },
  headText: { fontSize: 12, fontWeight: '600', color: colors.muted },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pill: { flexBasis: '48%', flexGrow: 1, height: 36, borderRadius: 999, backgroundColor: colors.bg, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  pillText: { fontSize: 13, fontWeight: '600', color: colors.text },
  check: { width: 6, height: 6, borderRadius: 3, borderWidth: 1, borderColor: '#7a5a00' },
});
