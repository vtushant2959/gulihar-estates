import {
  browserLocalPersistence,
  onAuthStateChanged,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { auth, db } from './firebase';
import { COLLECTIONS, nowServerTimestamp, toIsoString } from './firestore';
import type { AdminAccountStatus, AdminRole, AdminUser } from '../types';

const VALID_ROLES: AdminRole[] = ['SUPER_ADMIN', 'ADMIN', 'CONTENT_MANAGER', 'SALES_MANAGER'];

function normalizeRole(value: unknown): AdminRole | null {
  if (typeof value === 'string' && VALID_ROLES.includes(value as AdminRole)) {
    return value as AdminRole;
  }
  return null;
}

function normalizeStatus(value: unknown): AdminAccountStatus {
  if (value === 'active' || value === 'disabled' || value === 'pending') {
    return value;
  }
  return 'disabled';
}

export interface AuthVerificationResult {
  user: AdminUser | null;
  reason?:
    | 'unauthenticated'
    | 'not_authorized'
    | 'account_disabled'
    | 'email_unverified'
    | 'token_expired'
    | 'network_error';
  message?: string;
}

/**
 * Verifies a Firebase authenticated user against BOTH:
 * 1) Server-signed Firebase ID token custom claims (when provisioned via Admin SDK)
 * 2) Firestore `admins/{uid}` record status and role
 *
 * The browser never decides privileges; Firestore & Storage security rules
 * independently re-verify role and account status on every operation.
 */
export async function verifyAdminAccount(
  firebaseUser: User | null,
  forceRefreshToken = false
): Promise<AuthVerificationResult> {
  if (!firebaseUser) {
    return { user: null, reason: 'unauthenticated' };
  }

  try {
    const tokenResult = await firebaseUser.getIdTokenResult(forceRefreshToken);
    const claimRole = normalizeRole(tokenResult.claims.role);

    const adminRef = doc(db, COLLECTIONS.admins, firebaseUser.uid);
    const snap = await getDoc(adminRef);

    if (!snap.exists()) {
      return {
        user: null,
        reason: 'not_authorized',
        message:
          'This account is authenticated but not provisioned as a Gulihar Estates administrator. Contact a Super Admin to provision your access.',
      };
    }

    const data = snap.data();
    const docRole = normalizeRole(data.role);
    // Firestore admins/{uid} is the real-time RBAC source of truth enforced by
    // firestore.rules and storage.rules; prefer docRole so role updates take effect immediately.
    const resolvedRole = docRole ?? claimRole;
    const status = normalizeStatus(data.status);

    if (!resolvedRole) {
      return {
        user: null,
        reason: 'not_authorized',
        message: 'No valid administrative role is assigned to this account.',
      };
    }

    if (status !== 'active') {
      return {
        user: null,
        reason: 'account_disabled',
        message: 'This administrator account is currently disabled or pending activation.',
      };
    }

    const adminUser: AdminUser = {
      uid: firebaseUser.uid,
      id: firebaseUser.uid,
      name:
        typeof data.name === 'string' && data.name.trim()
          ? data.name.trim()
          : firebaseUser.displayName || firebaseUser.email || 'Administrator',
      email: firebaseUser.email || String(data.email || ''),
      role: resolvedRole,
      status,
      emailVerified: firebaseUser.emailVerified,
      createdAt: toIsoString(data.createdAt),
      updatedAt: toIsoString(data.updatedAt),
      lastLogin: toIsoString(data.lastLogin),
    };

    return { user: adminUser };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    const isPermission = msg.toLowerCase().includes('permission');
    return {
      user: null,
      reason: isPermission ? 'not_authorized' : 'network_error',
      message: isPermission
        ? 'Your account does not have permission to access the Gulihar Estates Management Console.'
        : 'Unable to verify administrator privileges right now. Please check your connection and try again.',
    };
  }
}

export async function signInAdmin(
  email: string,
  password: string
): Promise<{ ok: boolean; user?: AdminUser; error?: string }> {
  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail || !password) {
    return { ok: false, error: 'Please enter both your email address and password.' };
  }

  try {
    await setPersistence(auth, browserLocalPersistence);
    const credential = await signInWithEmailAndPassword(auth, normalizedEmail, password);
    const verified = await verifyAdminAccount(credential.user, true);

    if (!verified.user) {
      await signOut(auth);
      return {
        ok: false,
        error: verified.message || 'Access denied. Administrator role verification failed.',
      };
    }

    // Record lastLogin timestamp (non-blocking)
    updateDoc(doc(db, COLLECTIONS.admins, credential.user.uid), {
      lastLogin: nowServerTimestamp(),
      updatedAt: nowServerTimestamp(),
    }).catch(() => {
      // Ignore non-critical audit timestamp update failures
    });

    return { ok: true, user: verified.user };
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code ?? '';
    return { ok: false, error: mapFirebaseAuthError(code) };
  }
}

export async function signOutAdmin(): Promise<void> {
  await signOut(auth);
}

export async function requestAdminPasswordReset(
  email: string
): Promise<{ ok: boolean; message: string }> {
  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normalizedEmail)) {
    return { ok: false, message: 'Please enter a valid administrator email address.' };
  }

  try {
    await sendPasswordResetEmail(auth, normalizedEmail);
    return {
      ok: true,
      message:
        'If an administrator account matches that email, a password reset link has been dispatched.',
    };
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code ?? '';
    if (code === 'auth/too-many-requests') {
      return {
        ok: false,
        message: 'Too many reset attempts. Please wait a few minutes and try again.',
      };
    }
    return {
      ok: true,
      message:
        'If an administrator account matches that email, a password reset link has been dispatched.',
    };
  }
}

export function subscribeToAuthState(callback: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, callback);
}

export function mapFirebaseAuthError(code: string): string {
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email address or password.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/user-disabled':
      return 'This administrator account has been disabled.';
    case 'auth/too-many-requests':
      return 'Too many failed sign-in attempts. Please wait a few minutes or reset your password.';
    case 'auth/network-request-failed':
      return 'Network error while contacting Firebase Authentication. Please check your connection.';
    case 'auth/operation-not-allowed':
      return 'Email/Password authentication is not yet enabled in Firebase Console for project gulihar-estates.';
    default:
      return 'Authentication failed. Please verify your credentials and try again.';
  }
}
