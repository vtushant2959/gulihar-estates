import { getFirebaseAdminEnv, shouldEnforceAppCheck } from './_lib/env.ts';
import { handleCorsAndMethod, sendJson, type ApiRequest, type ApiResponse } from './_lib/http.ts';
import { getSmtpConfigSummary } from './_lib/mailer.ts';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (!handleCorsAndMethod(req, res, ['GET'])) return;

  const adminEnv = getFirebaseAdminEnv();
  const smtp = getSmtpConfigSummary();

  sendJson(res, 200, {
    ok: true,
    service: 'gulihar-estates-api',
    timestamp: new Date().toISOString(),
    readiness: {
      firebaseAdminConfigured: adminEnv.configured,
      smtpConfigured: smtp.configured,
      appCheckEnforced: shouldEnforceAppCheck(),
    },
  });
}
