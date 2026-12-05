import { useEffect, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api } from '../src/api/client';
import { useSession } from '../src/auth/session';
import { Logo } from '../src/components/Logo';
import { authorColor, colors, fonts } from '../src/theme';

export default function Onboarding() {
  const { onboard, suggestedName, signOut } = useSession();
  const [name, setName] = useState(suggestedName);
  const [handle, setHandle] = useState('');
  const [check, setCheck] = useState<{ available: boolean; message?: string } | null>(null);
  const [palette, setPalette] = useState<string[]>([]);
  const [color, setColor] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api<{ colors: string[] }>('/api/v1/colors').then((r) => setPalette(r.colors), () => {});
  }, []);

  useEffect(() => {
    setCheck(null);
    if (handle.length < 3) return;
    const t = setTimeout(() => {
      api<{ available: boolean; message?: string }>(`/api/v1/handles/${encodeURIComponent(handle)}`).then(setCheck, () => {});
    }, 300);
    return () => clearTimeout(t);
  }, [handle]);

  const submit = async () => {
    setBusy(true);
    setError('');
    try {
      await onboard(handle, name.trim(), color);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={s.root}>
      <KeyboardAvoidingView behavior="padding" style={s.main}>
        <Logo size={28} fontSize={23} />
        <Text style={s.h1} accessibilityRole="header">
          Set up your profile
        </Text>

        <Text style={s.label} nativeID="name">
          Name
        </Text>
        <TextInput accessibilityLabelledBy="name" value={name} onChangeText={setName} maxLength={50} style={s.input} />

        <Text style={s.label} nativeID="handle">
          Handle
        </Text>
        <TextInput
          accessibilityLabelledBy="handle"
          value={handle}
          onChangeText={(v) => setHandle(v.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
          autoCapitalize="none"
          autoCorrect={false}
          maxLength={20}
          placeholder="3–20 letters, digits or _"
          placeholderTextColor={colors.muted}
          style={s.input}
        />
        {check && (
          <Text style={[s.hint, !check.available && { color: '#9a3f14' }]}>
            {check.available ? `@${handle} is free` : check.message || 'That handle is taken'}
          </Text>
        )}

        {palette.length > 0 && (
          <>
            <Text style={s.label}>Your color</Text>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              {palette.map((c) => (
                <Pressable
                  key={c}
                  accessibilityRole="radio"
                  accessibilityLabel={c}
                  accessibilityState={{ checked: color === c }}
                  onPress={() => setColor(c)}
                  style={[s.swatch, { backgroundColor: authorColor(c).solid }, color === c && s.swatchOn]}
                />
              ))}
            </View>
          </>
        )}

        {!!error && <Text style={[s.hint, { color: '#9a3f14' }]}>{error}</Text>}
        <Pressable
          disabled={busy || !check?.available || !name.trim()}
          onPress={submit}
          style={({ pressed }) => [s.btn, (busy || !check?.available || !name.trim()) && { opacity: 0.4 }, pressed && { opacity: 0.8 }]}
        >
          {busy ? <ActivityIndicator color="#fff" /> : <Text style={s.btnText}>Continue</Text>}
        </Pressable>
        <Pressable onPress={signOut} style={{ alignSelf: 'center', padding: 12 }}>
          <Text style={[s.hint, { color: colors.text2 }]}>Use another account</Text>
        </Pressable>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  main: { flex: 1, paddingTop: 48, paddingHorizontal: 24, gap: 10 },
  h1: { fontFamily: fonts.bold, fontSize: 28, letterSpacing: -0.56, color: colors.text, marginVertical: 12 },
  label: { fontFamily: fonts.semibold, fontSize: 13, color: colors.textStrong, marginTop: 6 },
  input: {
    height: 48,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: 10,
    backgroundColor: colors.surface,
    fontFamily: fonts.regular,
    fontSize: 16,
    color: colors.text,
  },
  hint: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted },
  swatch: { width: 36, height: 36, borderRadius: 18 },
  swatchOn: { borderWidth: 3, borderColor: colors.ink },
  btn: { marginTop: 14, height: 50, borderRadius: 12, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' },
  btnText: { fontFamily: fonts.semibold, fontSize: 16, color: '#fff' },
});
