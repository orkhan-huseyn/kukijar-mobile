import { useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as AppleAuthentication from 'expo-apple-authentication';
import Svg, { Path } from 'react-native-svg';
import { Logo } from '../src/components/Logo';
import { useSession } from '../src/auth/session';
import { colors, fonts } from '../src/theme';

const APPLE_SIGN_IN = false;

export default function SignIn() {
  const { signInWeb, signInApple } = useSession();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const run = (fn: () => Promise<void>) => async () => {
    setError('');
    setBusy(true);
    try {
      await fn();
    } catch (e: any) {
      setError(e?.message ?? 'Sign-in failed. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={s.root}>
      <View style={s.main}>
        <View style={{ marginBottom: 10 }}>
          <Logo size={28} fontSize={23} />
        </View>
        <Text style={s.h1} accessibilityRole="header">
          Sign in to kukijar
        </Text>
        <Text style={s.lead}>Follow the tracks you want, react and save. New here? Signing in creates your account.</Text>

        {/* shortcut: Apple sign-in is off until there's an Apple Developer account; to turn it back on, set APPLE_SIGN_IN to true and restore usesAppleSignIn + the expo-apple-authentication plugin in app.json. */}
        {APPLE_SIGN_IN && Platform.OS === 'ios' && (
          <AppleAuthentication.AppleAuthenticationButton
            buttonType={AppleAuthentication.AppleAuthenticationButtonType.SIGN_IN}
            buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
            cornerRadius={12}
            style={{ height: 52 }}
            onPress={run(signInApple)}
          />
        )}
        <Pressable disabled={busy} onPress={run(() => signInWeb('github'))} style={[s.btn, { backgroundColor: '#17151f' }]}>
          <Svg width={20} height={20} viewBox="0 0 16 16" fill="#fff">
            <Path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38v-1.49c-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.6 7.6 0 0 1 4 0c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48v2.2c0 .21.15.46.55.38A8 8 0 0 0 16 8c0-4.42-3.58-8-8-8z" />
          </Svg>
          <Text style={[s.btnText, { color: '#fff' }]}>Continue with GitHub</Text>
        </Pressable>
        <Pressable
          disabled={busy}
          onPress={run(() => signInWeb('google'))}
          style={[s.btn, { backgroundColor: '#fff', borderWidth: 1, borderColor: '#747775' }]}
        >
          <Svg width={20} height={20} viewBox="0 0 18 18">
            <Path fill="#4285F4" d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.62z" />
            <Path fill="#34A853" d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.8.54-1.83.86-3.04.86-2.34 0-4.32-1.58-5.03-3.7H.96v2.33A9 9 0 0 0 9 18z" />
            <Path fill="#FBBC05" d="M3.97 10.72A5.4 5.4 0 0 1 3.68 9c0-.6.1-1.18.29-1.72V4.95H.96A9 9 0 0 0 0 9c0 1.45.35 2.83.96 4.05l3.01-2.33z" />
            <Path fill="#EA4335" d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.58A9 9 0 0 0 .96 4.95l3.01 2.33C4.68 5.16 6.66 3.58 9 3.58z" />
          </Svg>
          <Text style={[s.btnText, { color: '#1f1f1f' }]}>Continue with Google</Text>
        </Pressable>

        {busy && <ActivityIndicator color={colors.ink} />}
        {!!error && (
          <Text style={s.error} accessibilityLiveRegion="polite">
            {error}
          </Text>
        )}

        <Text style={s.note}>
          Want to post? Posting opens with an invite from a member. No invite yet? You can still read, follow, react and save.
        </Text>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  main: { flex: 1, paddingTop: 88, paddingHorizontal: 24, gap: 12 },
  h1: { fontFamily: fonts.bold, fontSize: 28, lineHeight: 34, letterSpacing: -0.56, color: colors.text },
  lead: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22, color: colors.textStrong, marginBottom: 12 },
  btn: { height: 52, borderRadius: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  btnText: { fontFamily: fonts.semibold, fontSize: 15 },
  error: { fontFamily: fonts.regular, fontSize: 14, color: '#9a3f14' },
  note: {
    marginTop: 10,
    padding: 14,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.borderStrong,
    borderRadius: 12,
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 19,
    color: colors.textStrong,
  },
});
