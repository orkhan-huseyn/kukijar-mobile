import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import * as SecureStore from 'expo-secure-store';
import * as WebBrowser from 'expo-web-browser';
import * as Crypto from 'expo-crypto';
import * as AppleAuthentication from 'expo-apple-authentication';
import { API_URL, ApiError, api, setToken, setUnauthorizedHandler } from '../api/client';
import type { Me, Token } from '../api/types';

const KEY = 'kukijar.token';
export const REDIRECT = 'kukijar://auth'; // the server's MOBILE_REDIRECT_URL

type Status = 'loading' | 'signedOut' | 'onboarding' | 'ready';
type Session = {
  status: Status;
  me: Me | null;
  suggestedName: string;
  signInWeb: (provider: 'github' | 'google') => Promise<void>;
  signInApple: () => Promise<void>;
  onboard: (handle: string, displayName: string, color?: string) => Promise<void>;
  refreshMe: () => Promise<void>;
  signOut: () => Promise<void>;
};

const Ctx = createContext<Session | null>(null);

const base64url = (b64: string) => b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const randomString = () => base64url(btoa(String.fromCharCode(...Crypto.getRandomBytes(32))));

export function SessionProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>('loading');
  const [me, setMe] = useState<Me | null>(null);
  const [suggestedName, setSuggestedName] = useState('');

  const signOut = useCallback(async () => {
    setToken(null);
    setMe(null);
    await SecureStore.deleteItemAsync(KEY);
    setStatus('signedOut');
  }, []);

  const loadMe = useCallback(async () => {
    try {
      setMe(await api<Me>('/api/v1/me'));
      setStatus('ready');
    } catch (e) {
      if (e instanceof ApiError && e.code === 'onboarding_required') setStatus('onboarding');
      else throw e;
    }
  }, []);

  const accept = useCallback(
    async (t: Token) => {
      setToken(t.token);
      await SecureStore.setItemAsync(KEY, t.token);
      setSuggestedName(t.suggested_name ?? '');
      if (t.onboarded) await loadMe();
      else setStatus('onboarding');
    },
    [loadMe],
  );

  useEffect(() => {
    setUnauthorizedHandler(() => void signOut());
    (async () => {
      const saved = await SecureStore.getItemAsync(KEY);
      if (!saved) return setStatus('signedOut');
      setToken(saved);
      try {
        await accept(await api<Token>('/api/v1/auth/refresh', { method: 'POST' }));
      } catch (e) {
        // Offline: keep the saved token and try /me later; a 401 already signed out.
        if (e instanceof ApiError && e.status === 0) setStatus('ready');
      }
    })();
    return () => setUnauthorizedHandler(null);
  }, [accept, signOut]);

  const signInWeb = useCallback(
    async (provider: 'github' | 'google') => {
      const verifier = randomString();
      const digest = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, verifier, {
        encoding: Crypto.CryptoEncoding.BASE64,
      });
      const url = `${API_URL}/auth/${provider}?app_challenge=${base64url(digest)}`;
      const res = await WebBrowser.openAuthSessionAsync(url, REDIRECT);
      if (res.type !== 'success') return;
      const params = new URL(res.url).searchParams;
      if (params.get('error') === 'cancelled') return;
      const code = params.get('code');
      if (!code) throw new ApiError(0, 'failed', "Sign-in didn't finish. Please try again.");
      await accept(await api<Token>('/api/v1/auth/token', { method: 'POST', body: { code, code_verifier: verifier } }));
    },
    [accept],
  );

  const signInApple = useCallback(async () => {
    const nonce = randomString();
    const hashed = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, nonce);
    let cred: AppleAuthentication.AppleAuthenticationCredential;
    try {
      cred = await AppleAuthentication.signInAsync({
        requestedScopes: [AppleAuthentication.AppleAuthenticationScope.FULL_NAME, AppleAuthentication.AppleAuthenticationScope.EMAIL],
        nonce: hashed,
      });
    } catch (e: any) {
      if (e?.code === 'ERR_REQUEST_CANCELED') return;
      throw e;
    }
    const name = [cred.fullName?.givenName, cred.fullName?.familyName].filter(Boolean).join(' ');
    await accept(
      await api<Token>('/api/v1/auth/apple', {
        method: 'POST',
        body: { identity_token: cred.identityToken, nonce, ...(name ? { name } : {}) },
      }),
    );
  }, [accept]);

  const onboard = useCallback(async (handle: string, display_name: string, color?: string) => {
    setMe(await api<Me>('/api/v1/me', { method: 'POST', body: { handle, display_name, color: color ?? '' } }));
    setStatus('ready');
  }, []);

  const value = useMemo(
    () => ({ status, me, suggestedName, signInWeb, signInApple, onboard, refreshMe: loadMe, signOut }),
    [status, me, suggestedName, signInWeb, signInApple, onboard, loadMe, signOut],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSession() {
  const s = useContext(Ctx);
  if (!s) throw new Error('useSession outside SessionProvider');
  return s;
}
