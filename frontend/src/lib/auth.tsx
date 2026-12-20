import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { apiFetch, refreshSession, setAccessToken, setSessionExpiredHandler } from '@/lib/api';
import type { AuthResponse, LoginInput, RegisterInput, UserPublic } from '@/features/auth/types';

export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated' | 'error';

interface SessionState {
  status: AuthStatus;
  user: UserPublic | null;
}

export interface AuthContextValue extends SessionState {
  login: (input: LoginInput) => Promise<UserPublic>;
  register: (input: RegisterInput) => Promise<UserPublic>;
  logout: () => Promise<void>;
  retrySession: () => void;
  updateUser: (user: UserPublic) => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

const SIGNED_OUT: SessionState = { status: 'unauthenticated', user: null };

async function loadSession(): Promise<SessionState> {
  try {
    const data = await refreshSession();
    return data ? { status: 'authenticated', user: data.user } : SIGNED_OUT;
  } catch {
    return { status: 'error', user: null };
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [session, setSession] = useState<SessionState>({ status: 'loading', user: null });

  useEffect(() => {
    setSessionExpiredHandler(() => setSession(SIGNED_OUT));
    let active = true;
    void loadSession().then((next) => {
      if (active) setSession(next);
    });
    return () => {
      active = false;
      setSessionExpiredHandler(null);
    };
  }, []);

  const establish = useCallback(
    (data: AuthResponse) => {
      setAccessToken(data.accessToken);
      queryClient.clear();
      setSession({ status: 'authenticated', user: data.user });
      return data.user;
    },
    [queryClient],
  );

  const login = useCallback(
    async (input: LoginInput) =>
      establish(await apiFetch<AuthResponse>('/auth/login', { method: 'POST', body: JSON.stringify(input) })),
    [establish],
  );

  const register = useCallback(
    async (input: RegisterInput) =>
      establish(await apiFetch<AuthResponse>('/auth/register', { method: 'POST', body: JSON.stringify(input) })),
    [establish],
  );

  const logout = useCallback(async () => {
    await apiFetch('/auth/logout', { method: 'POST' }).catch(() => undefined);
    setAccessToken(null);
    queryClient.clear();
    setSession(SIGNED_OUT);
  }, [queryClient]);

  const retrySession = useCallback(() => {
    setSession({ status: 'loading', user: null });
    void loadSession().then(setSession);
  }, []);

  const updateUser = useCallback((user: UserPublic) => {
    setSession({ status: 'authenticated', user });
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ ...session, login, register, logout, retrySession, updateUser }),
    [session, login, register, logout, retrySession, updateUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
