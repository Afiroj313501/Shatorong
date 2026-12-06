import { create } from 'zustand';
import type { AuthResponse, AuthUser, LanguageCode } from '@shatoronj/shared';
import i18n from '../i18n';

const GUEST_STORAGE_KEY = 'shatoronj_guest';

interface AuthState {
  user: AuthUser | null;
  accessToken: string | null;
  isGuest: boolean;
  isBootstrapping: boolean;
  setSession: (auth: AuthResponse) => void;
  setAccessToken: (token: string | null) => void;
  continueAsGuest: () => void;
  clearSession: () => void;
  bootstrap: () => Promise<void>;
  login: (identifier: string, password: string) => Promise<void>;
  register: (input: {
    username: string;
    email: string;
    password: string;
    preferredLanguage?: LanguageCode;
  }) => Promise<void>;
  logout: () => Promise<void>;
}

async function parseError(res: Response): Promise<string> {
  try {
    const data = (await res.json()) as { error?: string };
    return data.error || `Request failed (${res.status})`;
  } catch {
    return `Request failed (${res.status})`;
  }
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  accessToken: null,
  isGuest: false,
  isBootstrapping: true,

  setSession: (auth) => {
    localStorage.removeItem(GUEST_STORAGE_KEY);
    set({ user: auth.user, accessToken: auth.accessToken, isGuest: false });
  },

  setAccessToken: (accessToken) => set({ accessToken }),

  continueAsGuest: () => {
    localStorage.setItem(GUEST_STORAGE_KEY, '1');
    set({ user: null, accessToken: null, isGuest: true });
  },

  clearSession: () => {
    localStorage.removeItem(GUEST_STORAGE_KEY);
    set({ user: null, accessToken: null, isGuest: false });
  },

  bootstrap: async () => {
    try {
      const res = await fetch('/api/auth/refresh', {
        method: 'POST',
        credentials: 'include',
      });
      if (res.ok) {
        const data = (await res.json()) as AuthResponse;
        localStorage.removeItem(GUEST_STORAGE_KEY);
        void i18n.changeLanguage(data.user.preferredLanguage);
        set({
          user: data.user,
          accessToken: data.accessToken,
          isGuest: false,
          isBootstrapping: false,
        });
        return;
      }
    } catch {
      // Server may be offline or user has no refresh cookie
    }

    const wasGuest = localStorage.getItem(GUEST_STORAGE_KEY) === '1';
    set({ user: null, accessToken: null, isGuest: wasGuest, isBootstrapping: false });
  },

  login: async (identifier, password) => {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ identifier, password }),
    });
    if (!res.ok) throw new Error(await parseError(res));
    const data = (await res.json()) as AuthResponse;
    localStorage.removeItem(GUEST_STORAGE_KEY);
    void i18n.changeLanguage(data.user.preferredLanguage);
    set({ user: data.user, accessToken: data.accessToken, isGuest: false });
  },

  register: async (input) => {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(input),
    });
    if (!res.ok) throw new Error(await parseError(res));
    const data = (await res.json()) as AuthResponse;
    localStorage.removeItem(GUEST_STORAGE_KEY);
    void i18n.changeLanguage(data.user.preferredLanguage);
    set({ user: data.user, accessToken: data.accessToken, isGuest: false });
  },

  logout: async () => {
    await fetch('/api/auth/logout', {
      method: 'POST',
      credentials: 'include',
    }).catch(() => undefined);
    localStorage.removeItem(GUEST_STORAGE_KEY);
    set({ user: null, accessToken: null, isGuest: false });
  },
}));
