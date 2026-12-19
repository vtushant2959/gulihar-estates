import { getAdminDb } from '../_lib/firebaseAdmin.ts';
import {
  handleCorsAndMethod,
  parseJsonBody,
  sendJson,
  type ApiRequest,
  type ApiResponse,
} from '../_lib/http.ts';
import {
  dispatchLeadEmails,
  dispatchSmtpTestEmail,
  getSmtpConfigSummary,
} from '../_lib/mailer.ts';
import { isServiceUnavailableError, sanitizeText, verifyAdminRequest } from '../_lib/security.ts';

const VALID_LEAD_ID_REGEX = /^[a-zA-Z0-9_-]{4,128}$/;

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (!handleCorsAndMethod(req, res, ['GET', 'POST'])) return;

  const authCheck = await verifyAdminRequest(req.headers.authorization, [
    'SUPER_ADMIN',
    'ADMIN',
    'SALES_MANAGER',
  ]);
  if (authCheck.ok === false) {
    sendJson(res, authCheck.status, { error: authCheck.error });
    return;
  }

  const db = getAdminDb();
  if (!db) {
    sendJson(res, 503, { error: 'Firebase Admin service unavailable.' });
    return;
  }

  if ((req.method || 'GET').toUpperCase() === 'GET') {
    try {
      const snap = await db
        .collection('emailLogs')
        .orderBy('createdAt', 'desc')
        .limit(100)
        .get();

      const logs = snap.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));

      sendJson(res, 200, {
        ok: true,
        smtp: getSmtpConfigSummary(),
        logs,
      });
    } catch (err) {
      console.error('api/admin/notifications GET error:', err);
      if (isServiceUnavailableError(err)) {
        sendJson(res, 503, { error: 'Notification log service temporarily unavailable.' });
        return;
      }
      sendJson(res, 500, { error: 'Unable to load email notification logs.' });
    }
    return;
  }

  const parsed = await parseJsonBody(req);
  if (parsed.ok === false) {
    sendJson(res, parsed.status, { error: parsed.error });
    return;
  }
  const body = parsed.body;
  const action = sanitizeText(body.action, 40);

  if (action === 'test') {
    if (authCheck.role !== 'SUPER_ADMIN') {
      sendJson(res, 403, { error: 'Only SUPER_ADMIN may run SMTP diagnostic test emails.' });
      return;
    }

    try {
      const result = await dispatchSmtpTestEmail(db, authCheck.email);
      sendJson(res, result.ok ? 200 : 502, {
        ok: result.ok,
        recipientEmail: result.recipientEmail,
        messageId: result.messageId,
        error: result.errorSummary,
      });
    } catch (err) {
      console.error('api/admin/notifications test error:', err);
      if (isServiceUnavailableError(err)) {
        sendJson(res, 503, { error: 'SMTP test service temporarily unavailable.' });
        return;
      }
      sendJson(res, 500, { error: 'Unable to run SMTP diagnostic email test.' });
    }
    return;
  }

  if (action === 'retry') {
    const leadId = sanitizeText(body.leadId, 128);
    const leadCollection =
      body.leadCollection === 'sellPropertyLeads' ? 'sellPropertyLeads' : 'enquiries';

    if (!leadId || !VALID_LEAD_ID_REGEX.test(leadId)) {
      sendJson(res, 400, { error: 'Valid leadId is required to retry notification.' });
      return;
    }

    try {
      const snap = await db.collection(leadCollection).doc(leadId).get();
      if (!snap.exists) {
        sendJson(res, 404, { error: 'Lead record could not be found.' });
        return;
      }

      const data = snap.data() || {};
      const sellDetails =
        data.sellDetails && typeof data.sellDetails === 'object'
          ? (data.sellDetails as Record<string, unknown>)
          : undefined;

      const outcome = await dispatchLeadEmails(db, {
        referenceNumber: String(data.referenceNumber || leadId),
        leadId,
        leadCollection,
        fullName: String(data.fullName || 'Client'),
        phone: String(data.phone || ''),
        email: String(data.email || ''),
        enquiryType: String(data.enquiryType || 'General Enquiry'),
        interestedProperty:
          typeof data.interestedProperty === 'string' ? data.interestedProperty : undefined,
        propertyRefId: typeof data.propertyRefId === 'string' ? data.propertyRefId : undefined,
        location: String(data.location || 'Delhi NCR'),
        budget: String(data.budget || 'Not Decided'),
        message: String(data.message || ''),
        source: String(data.source || 'retry'),
        assignedTo: String(data.assignedTo || 'Satvik Gulihar'),
        attribution:
          data.attribution && typeof data.attribution === 'object'
            ? (data.attribution as Record<string, string>)
            : undefined,
        consent:
          data.consent && typeof data.consent === 'object'
            ? (data.consent as { privacyAccepted?: boolean; marketingOptIn?: boolean })
            : undefined,
        sellDetails: sellDetails
          ? {
              whatsappNumber: String(sellDetails.whatsappNumber || ''),
              propertyCategory: String(sellDetails.propertyCategory || ''),
              propertySubcategory: String(sellDetails.propertySubcategory || ''),
              locationGroup: String(sellDetails.locationGroup || ''),
              completeAddress: String(sellDetails.completeAddress || ''),
              areaValue: String(sellDetails.areaValue || ''),
              areaUnit: String(sellDetails.areaUnit || ''),
              expectedPrice: String(sellDetails.expectedPrice || ''),
              ownershipType: String(sellDetails.ownershipType || ''),
              currentStatus: String(sellDetails.currentStatus || ''),
              imageCount: Array.isArray(sellDetails.imageNames) ? sellDetails.imageNames.length : 0,
              documentCount: Array.isArray(sellDetails.documentNames)
                ? sellDetails.documentNames.length
                : 0,
            }
          : undefined,
      });

      sendJson(res, 200, {
        ok: outcome.overallStatus !== 'failed',
        overallStatus: outcome.overallStatus,
        businessStatus: outcome.businessStatus,
        customerStatus: outcome.customerStatus,
        error: outcome.errorSummary,
      });
    } catch (err) {
      console.error('api/admin/notifications retry error:', err);
      if (isServiceUnavailableError(err)) {
        sendJson(res, 503, { error: 'Notification retry service temporarily unavailable.' });
        return;
      }
      sendJson(res, 500, { error: 'Unable to retry email notification right now.' });
    }
    return;
  }

  sendJson(res, 400, { error: 'Unsupported notifications action. Use test or retry.' });
}
