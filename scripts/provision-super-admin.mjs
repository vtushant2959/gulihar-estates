#!/usr/bin/env node
/**
 * Trusted Super Admin Provisioning CLI Script - Gulihar Estates
 *
 * Usage (with Google Application Default Credentials or GOOGLE_APPLICATION_CREDENTIALS):
 *   ADMIN_EMAIL="sunil@guliharestates.in" \
 *   ADMIN_NAME="Sunil Gulihar" \
 *   ADMIN_PASSWORD="<strong-unique-password-12+-chars>" \
 *   ADMIN_ROLE="SUPER_ADMIN" \
 *   node scripts/provision-super-admin.mjs
 *
 * Security:
 * - Never hardcodes default passwords, tokens, or service-account keys.
 * - Never prints passwords or credentials to stdout/stderr.
 * - Resolves firebase-admin from functions/node_modules cleanly.
 * - Creates or updates the Firebase Auth user, assigns verified custom claims,
 *   revokes refresh tokens on role/password updates, and preserves createdAt on
 *   existing Firestore `admins/{uid}` documents.
 */
import { createRequire } from 'node:module';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const ALLOWED_ROLES = ['SUPER_ADMIN', 'ADMIN', 'CONTENT_MANAGER', 'SALES_MANAGER'];
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
const name = (process.env.ADMIN_NAME || '').trim();
const password = process.env.ADMIN_PASSWORD || '';
const role = (process.env.ADMIN_ROLE || 'SUPER_ADMIN').trim().toUpperCase();
const projectId = (process.env.FIREBASE_PROJECT_ID || 'gulihar-estates').trim();

if (!email || !EMAIL_REGEX.test(email)) {
  console.error('Error: Valid ADMIN_EMAIL environment variable is required.');
  process.exit(1);
}

if (!name || name.length < 2 || name.length > 120) {
  console.error('Error: ADMIN_NAME (2–120 characters) environment variable is required.');
  process.exit(1);
}

if (!ALLOWED_ROLES.includes(role)) {
  console.error(`Error: ADMIN_ROLE must be one of: ${ALLOWED_ROLES.join(', ')}`);
  process.exit(1);
}

if (password && password.length < 12) {
  console.error('Error: ADMIN_PASSWORD must be at least 12 characters when provided.');
  process.exit(1);
}

function loadFirebaseAdmin() {
  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  const functionsPkgPath = path.resolve(__dirname, '..', 'functions', 'package.json');
  try {
    const reqFromFunctions = createRequire(functionsPkgPath);
    return reqFromFunctions('firebase-admin');
  } catch {
    const reqFromRoot = createRequire(import.meta.url);
    return reqFromRoot('firebase-admin');
  }
}

async function run() {
  const admin = loadFirebaseAdmin();

  if (!admin.apps.length) {
    admin.initializeApp({ projectId });
  }

  const auth = admin.auth();
  const db = admin.firestore();

  let userRecord;
  let updatedSensitiveAuth = false;

  try {
    userRecord = await auth.getUserByEmail(email);
    console.log(`Found existing Firebase Auth user (${userRecord.uid}) for ${email}.`);
    if (password) {
      await auth.updateUser(userRecord.uid, { displayName: name, password, disabled: false });
      updatedSensitiveAuth = true;
      console.log('Updated display name and password (password value redacted).');
    } else {
      await auth.updateUser(userRecord.uid, { displayName: name, disabled: false });
    }
  } catch (err) {
    if (err?.code === 'auth/user-not-found') {
      if (!password) {
        console.error(
          'Error: Creating a new admin user requires ADMIN_PASSWORD (minimum 12 characters).'
        );
        process.exit(1);
      }
      userRecord = await auth.createUser({
        email,
        password,
        displayName: name,
        emailVerified: true,
        disabled: false,
      });
      console.log(`Created Firebase Auth user (${userRecord.uid}) for ${email}.`);
    } else {
      throw err;
    }
  }

  const adminRef = db.collection('admins').doc(userRecord.uid);
  const existingSnap = await adminRef.get();
  const previousRole = existingSnap.exists ? existingSnap.data()?.role : null;

  await auth.setCustomUserClaims(userRecord.uid, {
    role,
    admin: true,
  });

  if (updatedSensitiveAuth || (previousRole && previousRole !== role)) {
    await auth.revokeRefreshTokens(userRecord.uid);
  }

  const payload = {
    uid: userRecord.uid,
    name,
    email,
    role,
    status: 'active',
    emailVerified: Boolean(userRecord.emailVerified),
    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
  };

  if (!existingSnap.exists) {
    payload.createdAt = admin.firestore.FieldValue.serverTimestamp();
  }

  await adminRef.set(payload, { merge: true });

  console.log(
    `Provisioned ${role} (${email}, UID: ${userRecord.uid}) in Firebase Auth custom claims and Firestore admins/${userRecord.uid}.`
  );
}

run().catch((err) => {
  console.error('Provisioning failed:', err?.message || err);
  process.exit(1);
});
