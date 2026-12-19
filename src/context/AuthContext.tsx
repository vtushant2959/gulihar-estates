import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import { auth } from '../lib/firebase';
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

  const loginInProgressRef = useRef(false);
  const verificationSeqRef = useRef(0);

  const verifyCurrentUser = useCallback(async (user: User | null, forceRefresh = true) => {
    const seq = ++verificationSeqRef.current;
    setAuthLoading(true);
    if (!user) {
      if (seq === verificationSeqRef.current) {
        setAdminUser(null);
        setAuthReady(true);
        setAuthLoading(false);
      }
      return;
    }

    const result = await verifyAdminAccount(user, forceRefresh);
    if (seq !== verificationSeqRef.current) {
      return;
    }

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
      // Avoid racing with an active signInAdmin() flow, which already performs
      // force-refreshed token + Firestore admin verification atomically.
      if (loginInProgressRef.current) {
        return;
      }
      void verifyCurrentUser(user, true);
    });
    return () => unsubscribe();
  }, [verifyCurrentUser]);

  const login = useCallback(async (email: string, password: string) => {
    loginInProgressRef.current = true;
    verificationSeqRef.current += 1;
    setAuthLoading(true);
    setAuthError(null);

    try {
      const result = await signInAdmin(email, password);
      if (result.ok && result.user) {
        setFirebaseUser(auth.currentUser);
        setAdminUser(result.user);
        setAuthReady(true);
        setAuthLoading(false);
        return { ok: true };
      }
      setFirebaseUser(null);
      setAdminUser(null);
      setAuthError(result.error || 'Sign-in failed.');
      setAuthReady(true);
      setAuthLoading(false);
      return { ok: false, error: result.error };
    } finally {
      loginInProgressRef.current = false;
    }
  }, []);

  const logout = useCallback(async () => {
    verificationSeqRef.current += 1;
    setAuthLoading(true);
    await signOutAdmin();
    setAdminUser(null);
    setFirebaseUser(null);
    setAuthError(null);
    setAuthReady(true);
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
