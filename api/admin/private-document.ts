import { getAdminStorageBucket } from '../_lib/firebaseAdmin.ts';
import {
  handleCorsAndMethod,
  parseJsonBody,
  sendJson,
  type ApiRequest,
  type ApiResponse,
} from '../_lib/http.ts';
import { isServiceUnavailableError, sanitizeText, verifyAdminRequest } from '../_lib/security.ts';

const PRIVATE_DOCUMENT_PATH_REGEX =
  /^sell-property\/[a-zA-Z0-9_-]{4,128}\/documents\/[a-zA-Z0-9._-]{1,160}$/;

export function isValidPrivateDocumentPath(rawPath: unknown): string | null {
  const storagePath = sanitizeText(rawPath, 400);
  if (!storagePath || storagePath.includes('\\') || storagePath.includes('..')) {
    return null;
  }
  if (/%2e/i.test(storagePath) || /%2f/i.test(storagePath) || /%5c/i.test(storagePath)) {
    return null;
  }
  let decoded = storagePath;
  try {
    decoded = decodeURIComponent(storagePath);
  } catch {
    return null;
  }
  if (decoded.includes('..') || decoded.includes('\\')) {
    return null;
  }
  if (!PRIVATE_DOCUMENT_PATH_REGEX.test(decoded)) {
    return null;
  }
  return decoded;
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (!handleCorsAndMethod(req, res, ['POST'])) return;

  const authCheck = await verifyAdminRequest(req.headers.authorization, [
    'SUPER_ADMIN',
    'ADMIN',
    'SALES_MANAGER',
  ]);
  if (authCheck.ok === false) {
    sendJson(res, authCheck.status, { error: authCheck.error });
    return;
  }

  const parsed = await parseJsonBody(req);
  if (parsed.ok === false) {
    sendJson(res, parsed.status, { error: parsed.error });
    return;
  }

  const storagePath = isValidPrivateDocumentPath(parsed.body.storagePath);
  if (!storagePath) {
    sendJson(res, 400, { error: 'Valid private document storagePath is required.' });
    return;
  }

  const bucket = getAdminStorageBucket();
  if (!bucket) {
    sendJson(res, 503, { error: 'Cloud Storage bucket is unavailable in this environment.' });
    return;
  }

  try {
    const file = bucket.file(storagePath);
    const [exists] = await file.exists();
    if (!exists) {
      sendJson(res, 404, { error: 'Private document no longer exists in storage.' });
      return;
    }

    const expiresAtMs = Date.now() + 120 * 1000;
    const [signedUrl] = await file.getSignedUrl({
      version: 'v4',
      action: 'read',
      expires: expiresAtMs,
    });

    sendJson(res, 200, {
      ok: true,
      signedUrl,
      url: signedUrl,
      expiresInSeconds: 120,
    });
  } catch (err) {
    console.error('api/admin/private-document error:', err);
    if (isServiceUnavailableError(err)) {
      sendJson(res, 503, { error: 'Cloud Storage signing service is temporarily unavailable.' });
      return;
    }
    sendJson(res, 500, { error: 'Unable to authorize private document retrieval.' });
  }
}
