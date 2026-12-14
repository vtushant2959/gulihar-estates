import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  requestAdminPasswordReset,
  signInAdmin,
  signOutAdmin,
  subscribeToAuthState,
  verifyAdminAccount,
} from '../lib/auth';
import type { AdminUser } from '../types';

export interface AuthContextValue {
  firebaseUser: User | null;
  adminUser: AdminUser | null;
  authReady: boolean;
  authLoading: boolean;
  authError: string | null;
  login: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<{ ok: boolean; message: string }>;
  refreshAdminProfile: () => Promise<void>;
  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [adminUser, setAdminUser] = useState<AdminUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const verifyCurrentUser = useCallback(async (user: User | null, forceRefresh = false) => {
    setAuthLoading(true);
    if (!user) {
      setAdminUser(null);
      setAuthReady(true);
      setAuthLoading(false);
      return;
    }

    const result = await verifyAdminAccount(user, forceRefresh);
    if (result.user) {
      setAdminUser(result.user);
      setAuthError(null);
    } else {
      setAdminUser(null);
      if (result.message) {
        setAuthError(result.message);
      }
    }
    setAuthReady(true);
    setAuthLoading(false);
  }, []);

  useEffect(() => {
    const unsubscribe = subscribeToAuthState((user) => {
      setFirebaseUser(user);
      void verifyCurrentUser(user, false);
    });
    return () => unsubscribe();
  }, [verifyCurrentUser]);

  const login = useCallback(async (email: string, password: string) => {
    setAuthLoading(true);
    setAuthError(null);
    const result = await signInAdmin(email, password);
    if (result.ok && result.user) {
      setAdminUser(result.user);
      setAuthLoading(false);
      return { ok: true };
    }
    setAdminUser(null);
    setAuthError(result.error || 'Sign-in failed.');
    setAuthLoading(false);
    return { ok: false, error: result.error };
  }, []);

  const logout = useCallback(async () => {
    setAuthLoading(true);
    await signOutAdmin();
    setAdminUser(null);
    setFirebaseUser(null);
    setAuthError(null);
    setAuthLoading(false);
  }, []);

  const resetPassword = useCallback(async (email: string) => {
    return requestAdminPasswordReset(email);
  }, []);

  const refreshAdminProfile = useCallback(async () => {
    await verifyCurrentUser(firebaseUser, true);
  }, [firebaseUser, verifyCurrentUser]);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  const value = useMemo<AuthContextValue>(
    () => ({
      firebaseUser,
      adminUser,
      authReady,
      authLoading,
      authError,
      login,
      logout,
      resetPassword,
      refreshAdminProfile,
      clearAuthError,
    }),
    [
      firebaseUser,
      adminUser,
      authReady,
      authLoading,
      authError,
      login,
      logout,
      resetPassword,
      refreshAdminProfile,
      clearAuthError,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuthContext() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuthContext must be used inside AuthProvider');
  }
  return ctx;
}
