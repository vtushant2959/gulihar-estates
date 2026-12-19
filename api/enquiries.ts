import { FieldValue, getAdminDb, isFirebaseAdminConfigured } from './_lib/firebaseAdmin.ts';
import {
  extractClientIp,
  handleCorsAndMethod,
  parseJsonBody,
  sendJson,
  type ApiRequest,
  type ApiResponse,
} from './_lib/http.ts';
import { dispatchLeadEmails } from './_lib/mailer.ts';
import {
  ALLOWED_ENQUIRY_TYPES,
  checkRateLimit,
  findIdempotentLead,
  generateReference,
  hasHeaderInjection,
  isServiceUnavailableError,
  isValidEmail,
  normalizePhoneNumber,
  sanitizeAttribution,
  sanitizeText,
  saveIdempotentLead,
  verifyAppCheckHeader,
} from './_lib/security.ts';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (!handleCorsAndMethod(req, res, ['POST'])) return;

  const appCheckResult = await verifyAppCheckHeader(req.headers['x-firebase-appcheck']);
  if (appCheckResult.ok === false) {
    sendJson(res, appCheckResult.status, { error: appCheckResult.error });
    return;
  }

  const parsedBody = await parseJsonBody(req);
  if (parsedBody.ok === false) {
    sendJson(res, parsedBody.status, { error: parsedBody.error });
    return;
  }
  const body = parsedBody.body;

  if (typeof body.website === 'string' && body.website.trim().length > 0) {
    sendJson(res, 400, { error: 'Invalid enquiry submission.' });
    return;
  }

  if (
    hasHeaderInjection(body.fullName) ||
    hasHeaderInjection(body.email) ||
    hasHeaderInjection(body.phone) ||
    hasHeaderInjection(body.location) ||
    hasHeaderInjection(body.interestedProperty)
  ) {
    sendJson(res, 400, { error: 'Invalid characters detected in enquiry input.' });
    return;
  }

  const fullName = sanitizeText(body.fullName, 120);
  const rawPhone = sanitizeText(body.phone, 24);
  const phoneCheck = normalizePhoneNumber(rawPhone);
  const email = sanitizeText(body.email, 160).toLowerCase();
  const rawType = sanitizeText(body.enquiryType, 80);
  const enquiryType = (ALLOWED_ENQUIRY_TYPES as readonly string[]).includes(rawType)
    ? rawType
    : 'General Enquiry';
  const location = sanitizeText(body.location, 160) || 'Delhi NCR';
  const budget = sanitizeText(body.budget, 120) || 'Not Decided';
  const message = sanitizeText(body.message, 2500);
  const interestedProperty = sanitizeText(body.interestedProperty, 200);
  const propertyId = sanitizeText(body.propertyId, 120);
  const propertyRefId = sanitizeText(body.propertyRefId, 60);
  const propertyType = sanitizeText(body.propertyType, 120);
  const source = sanitizeText(body.source, 160) || 'api-enquiries';
  const leadSourceChannel = sanitizeText(body.leadSourceChannel, 80);
  const preferredContactMethod = sanitizeText(body.preferredContactMethod, 60);
  const preferredContactTime = sanitizeText(body.preferredContactTime, 80);
  const timeline = sanitizeText(body.timeline, 80);
  const aiSummary = sanitizeText(body.aiSummary, 1200);
  const referencedPropertyIds = Array.isArray(body.referencedPropertyIds)
    ? body.referencedPropertyIds.map((id) => sanitizeText(id, 80)).filter(Boolean).slice(0, 6)
    : [];
  const rawSiteVisit =
    body.siteVisitDetails && typeof body.siteVisitDetails === 'object'
      ? (body.siteVisitDetails as Record<string, unknown>)
      : null;
  const siteVisitDetails = rawSiteVisit
    ? {
        propertyTitle: sanitizeText(rawSiteVisit.propertyTitle, 180),
        propertyId: sanitizeText(rawSiteVisit.propertyId, 80),
        propertyRefId: sanitizeText(rawSiteVisit.propertyRefId, 40),
        preferredDate: sanitizeText(rawSiteVisit.preferredDate, 40),
        preferredTime: sanitizeText(rawSiteVisit.preferredTime, 60),
        visitorCount: sanitizeText(rawSiteVisit.visitorCount, 24),
        confirmationStatus: 'Pending Advisory Confirmation',
      }
    : undefined;

  const idempotencyKey = sanitizeText(body.idempotencyKey, 120);
  const attribution = sanitizeAttribution(body.attribution);

  const rawConsent =
    body.consent && typeof body.consent === 'object'
      ? (body.consent as Record<string, unknown>)
      : {};
  const privacyAccepted = rawConsent.privacyAccepted === true;
  const marketingOptIn = Boolean(rawConsent.marketingOptIn);

  if (fullName.length < 2) {
    sendJson(res, 400, { error: 'Full name is required.' });
    return;
  }
  if (!phoneCheck.valid) {
    sendJson(res, 400, { error: 'Please enter a valid 10 to 15 digit phone number.' });
    return;
  }
  if (!isValidEmail(email, true)) {
    sendJson(res, 400, { error: 'A valid email address is required.' });
    return;
  }
  if (!privacyAccepted) {
    sendJson(res, 400, { error: 'Privacy policy acknowledgement is required.' });
    return;
  }

  const db = getAdminDb();
  if (!db || !isFirebaseAdminConfigured()) {
    sendJson(res, 503, {
      error:
        'Enquiry persistence service is not configured in this environment. Please contact us directly on +91 9220123800.',
    });
    return;
  }

  const clientIp = extractClientIp(req);
  const assignedTo =
    enquiryType === 'Commercial Property Enquiry' ||
    enquiryType === 'Industrial Property Enquiry' ||
    enquiryType === 'Investment Enquiry' ||
    enquiryType === 'Agricultural Land Enquiry'
      ? 'Sunil Gulihar'
      : 'Satvik Gulihar';

  try {
    const limitCheck = await checkRateLimit(db, `enq_${clientIp}`, 8, 15 * 60 * 1000);
    if (!limitCheck.allowed) {
      res.setHeader('Retry-After', String(limitCheck.retryAfterSec || 60));
      sendJson(res, 429, { error: 'Too many enquiries submitted. Please try again shortly.' });
      return;
    }

    if (idempotencyKey) {
      const existing = await findIdempotentLead(db, `enq_${idempotencyKey}`);
      if (existing) {
        sendJson(res, 200, {
          ok: true,
          duplicate: true,
          id: existing.leadId,
          referenceNumber: existing.referenceNumber,
          assignedTo: existing.assignedTo || 'Satvik Gulihar',
        });
        return;
      }
    }

    const referenceNumber = generateReference('ENQ');
    const nowIso = new Date().toISOString();
    const docRef = db.collection('enquiries').doc();
    const leadPayload: Record<string, unknown> = {
      id: docRef.id,
      referenceNumber,
      leadCollection: 'enquiries',
      fullName,
      phone: phoneCheck.normalized,
      email,
      enquiryType,
      interestedProperty,
      propertyId,
      propertyRefId,
      propertyType,
      location,
      budget,
      message,
      source,
      status: 'New',
      priority: siteVisitDetails ? 'High' : 'Normal',
      assignedTo,
      attribution,
      consent: {
        privacyAccepted: true,
        marketingOptIn,
        recordedAt: nowIso,
      },
      emailNotification: {
        overallStatus: 'pending',
        lastAttemptAt: nowIso,
      },
      notes: [],
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    };
    if (leadSourceChannel) leadPayload.leadSourceChannel = leadSourceChannel;
    if (preferredContactMethod) leadPayload.preferredContactMethod = preferredContactMethod;
    if (preferredContactTime) leadPayload.preferredContactTime = preferredContactTime;
    if (timeline) leadPayload.timeline = timeline;
    if (aiSummary) leadPayload.aiSummary = aiSummary;
    if (referencedPropertyIds.length > 0) leadPayload.referencedPropertyIds = referencedPropertyIds;
    if (siteVisitDetails) leadPayload.siteVisitDetails = siteVisitDetails;

    await docRef.set(leadPayload);

    if (leadSourceChannel === 'AI Assistant') {
      try {
        await db.collection('aiTelemetry').doc('summary').set(
          {
            aiLeadsSubmitted: FieldValue.increment(1),
            siteVisitRequests: FieldValue.increment(siteVisitDetails ? 1 : 0),
            updatedAt: FieldValue.serverTimestamp(),
          },
          { merge: true }
        );
      } catch {
        // Non-blocking AI lead telemetry
      }
    }

    if (idempotencyKey) {
      try {
        await saveIdempotentLead(db, `enq_${idempotencyKey}`, {
          leadId: docRef.id,
          referenceNumber,
          assignedTo,
        });
      } catch (idemErr) {
        console.warn('Idempotency record write skipped:', idemErr);
      }
    }

    const emailMessageLines = [
      message,
      siteVisitDetails
        ? `Requested Site Visit: ${siteVisitDetails.preferredDate || 'Flexible'} (${siteVisitDetails.preferredTime || 'Any slot'}), Visitors: ${siteVisitDetails.visitorCount || 'Unspecified'} [Status: Pending Advisory Confirmation]`
        : null,
      aiSummary ? `AI Requirement Summary: ${aiSummary}` : null,
      preferredContactMethod || preferredContactTime
        ? `Contact Preference: ${preferredContactMethod || 'Phone/WhatsApp'} (${preferredContactTime || 'Flexible'})`
        : null,
    ]
      .filter(Boolean)
      .join('\n');

    let emailStatus: 'sent' | 'partial' | 'failed' = 'failed';
    try {
      const emailOutcome = await dispatchLeadEmails(db, {
        referenceNumber,
        leadId: docRef.id,
        leadCollection: 'enquiries',
        fullName,
        phone: phoneCheck.normalized,
        email,
        enquiryType,
        interestedProperty: interestedProperty || undefined,
        propertyRefId: propertyRefId || undefined,
        location,
        budget,
        message: emailMessageLines,
        source,
        assignedTo,
        submittedAt: new Date(),
        attribution,
        consent: {
          privacyAccepted: true,
          marketingOptIn,
        },
      });
      emailStatus = emailOutcome.overallStatus;
    } catch (emailErr) {
      console.error('api/enquiries email dispatch error (lead saved safely):', emailErr);
    }

    sendJson(res, 201, {
      ok: true,
      id: docRef.id,
      referenceNumber,
      assignedTo,
      emailStatus,
    });
  } catch (err) {
    console.error('api/enquiries error:', err);
    if (isServiceUnavailableError(err)) {
      sendJson(res, 503, {
        error:
          'Enquiry persistence service is temporarily unavailable. Please contact us directly on +91 9220123800.',
      });
      return;
    }
    sendJson(res, 500, { error: 'Unable to submit enquiry right now.' });
  }
}
