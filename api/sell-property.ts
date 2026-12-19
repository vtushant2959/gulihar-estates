import {
  FieldValue,
  getAdminDb,
  getAdminStorageBucket,
  isFirebaseAdminConfigured,
} from './_lib/firebaseAdmin.ts';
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
  validateUploadDescriptors,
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
    sendJson(res, 400, { error: 'Invalid submission.' });
    return;
  }

  if (
    hasHeaderInjection(body.fullName) ||
    hasHeaderInjection(body.email) ||
    hasHeaderInjection(body.phone) ||
    hasHeaderInjection(body.location)
  ) {
    sendJson(res, 400, { error: 'Invalid characters detected in owner mandate fields.' });
    return;
  }

  const fullName = sanitizeText(body.fullName, 120);
  const phoneCheck = normalizePhoneNumber(sanitizeText(body.phone, 24));
  const email = sanitizeText(body.email, 160).toLowerCase();
  const sellDetails =
    body.sellDetails && typeof body.sellDetails === 'object'
      ? (body.sellDetails as Record<string, unknown>)
      : {};

  if (fullName.length < 2 || !phoneCheck.valid || !isValidEmail(email, true)) {
    sendJson(res, 400, { error: 'Valid owner name, phone number, and email are required.' });
    return;
  }
  if (!sellDetails.consentAccepted) {
    sendJson(res, 400, { error: 'Owner consent is required.' });
    return;
  }

  const propertyCategory = sanitizeText(sellDetails.propertyCategory, 80);
  const locationGroup = sanitizeText(sellDetails.locationGroup, 80);
  const completeAddress = sanitizeText(sellDetails.completeAddress, 400);
  if (propertyCategory.length < 2 || locationGroup.length < 2 || completeAddress.length < 3) {
    sendJson(res, 400, { error: 'Property category, location, and address are required.' });
    return;
  }

  const imageCheck = validateUploadDescriptors(body.imageDescriptors, 'image');
  if (imageCheck.ok === false) {
    sendJson(res, 400, { error: imageCheck.error });
    return;
  }
  const docCheck = validateUploadDescriptors(body.documentDescriptors, 'document');
  if (docCheck.ok === false) {
    sendJson(res, 400, { error: docCheck.error });
    return;
  }

  const db = getAdminDb();
  if (!db || !isFirebaseAdminConfigured()) {
    sendJson(res, 503, {
      error:
        'Property submission service is not configured in this environment. Please contact +91 9220123800.',
    });
    return;
  }

  const clientIp = extractClientIp(req);
  const idempotencyKey = sanitizeText(body.idempotencyKey, 120);

  try {
    const limitCheck = await checkRateLimit(db, `sell_${clientIp}`, 5, 30 * 60 * 1000);
    if (!limitCheck.allowed) {
      res.setHeader('Retry-After', String(limitCheck.retryAfterSec || 120));
      sendJson(res, 429, { error: 'Rate limit exceeded. Please wait before submitting again.' });
      return;
    }

    if (idempotencyKey) {
      const existing = await findIdempotentLead(db, `sell_${idempotencyKey}`);
      if (existing) {
        sendJson(res, 200, {
          ok: true,
          duplicate: true,
          id: existing.leadId,
          referenceNumber: existing.referenceNumber,
          uploadedImages: [],
          privateDocuments: [],
          uploadTargets: [],
        });
        return;
      }
    }

    const referenceNumber = generateReference('SELL');
    const docRef = db.collection('sellPropertyLeads').doc();
    const nowIso = new Date().toISOString();
    const attribution = sanitizeAttribution(body.attribution);

    const uploadTargets: Array<{
      kind: 'image' | 'document';
      index: number;
      fileName: string;
      storagePath: string;
      contentType: string;
      uploadUrl: string;
    }> = [];

    const uploadedImages: Array<{
      id: string;
      name: string;
      storagePath: string;
      contentType: string;
      sizeBytes: number;
      uploadedAt: string;
    }> = [];

    const privateDocuments: Array<{
      id: string;
      name: string;
      storagePath: string;
      contentType: string;
      sizeBytes: number;
      uploadedAt: string;
    }> = [];

    const hasUploads = imageCheck.items.length > 0 || docCheck.items.length > 0;
    if (hasUploads) {
      try {
        const bucket = getAdminStorageBucket();
        if (bucket) {
          for (let i = 0; i < imageCheck.items.length; i += 1) {
            const item = imageCheck.items[i];
            const storagePath = `sell-property/${docRef.id}/documents/img_${Date.now()}_${i}_${item.fileName}`;
            const [uploadUrl] = await bucket.file(storagePath).getSignedUrl({
              version: 'v4',
              action: 'write',
              expires: Date.now() + 10 * 60 * 1000,
              contentType: item.contentType,
            });
            uploadedImages.push({
              id: `img-${Date.now()}-${i}`,
              name: item.fileName,
              storagePath,
              contentType: item.contentType,
              sizeBytes: item.sizeBytes,
              uploadedAt: nowIso,
            });
            uploadTargets.push({
              kind: 'image',
              index: i,
              fileName: item.fileName,
              storagePath,
              contentType: item.contentType,
              uploadUrl,
            });
          }

          for (let i = 0; i < docCheck.items.length; i += 1) {
            const item = docCheck.items[i];
            const storagePath = `sell-property/${docRef.id}/documents/doc_${Date.now()}_${i}_${item.fileName}`;
            const [uploadUrl] = await bucket.file(storagePath).getSignedUrl({
              version: 'v4',
              action: 'write',
              expires: Date.now() + 10 * 60 * 1000,
              contentType: item.contentType,
            });
            privateDocuments.push({
              id: `doc-${Date.now()}-${i}`,
              name: item.fileName,
              storagePath,
              contentType: item.contentType,
              sizeBytes: item.sizeBytes,
              uploadedAt: nowIso,
            });
            uploadTargets.push({
              kind: 'document',
              index: i,
              fileName: item.fileName,
              storagePath,
              contentType: item.contentType,
              uploadUrl,
            });
          }
        }
      } catch (storageErr) {
        // Storage signed URL generation degrades safely on Spark free tier without blocking mandate save or emails
        console.warn('Sell property optional Storage signed URL skipped:', storageErr);
      }
    }

    const propertySubcategory = sanitizeText(sellDetails.propertySubcategory, 100);
    const expectedPrice = sanitizeText(sellDetails.expectedPrice, 120) || 'To be discussed';
    const whatsappNormalized = normalizePhoneNumber(
      sanitizeText(sellDetails.whatsappNumber || phoneCheck.normalized, 24)
    ).normalized;
    const locationDisplay = sanitizeText(body.location || `${locationGroup}, ${completeAddress}`, 260);
    const message = sanitizeText(body.message, 3000);
    const areaValue = sanitizeText(sellDetails.areaValue, 40);
    const areaUnit = sanitizeText(sellDetails.areaUnit, 40);
    const ownershipType = sanitizeText(sellDetails.ownershipType, 80);
    const currentStatus = sanitizeText(sellDetails.currentStatus, 80);
    const leadSourceChannel = sanitizeText(body.leadSourceChannel, 80);
    const aiSummary = sanitizeText(body.aiSummary, 1000);

    const sellDocPayload: Record<string, unknown> = {
      id: docRef.id,
      referenceNumber,
      leadCollection: 'sellPropertyLeads',
      fullName,
      phone: phoneCheck.normalized,
      email,
      enquiryType: 'SELL PROPERTY LEAD',
      propertyType: sanitizeText(`${propertyCategory}: ${propertySubcategory}`, 140),
      location: locationDisplay,
      budget: expectedPrice,
      message,
      source: sanitizeText(body.source, 160) || 'api-sell-property',
      attribution,
      consent: {
        privacyAccepted: true,
        marketingOptIn: Boolean(sellDetails.marketingOptIn),
        recordedAt: nowIso,
      },
      sellDetails: {
        whatsappNumber: whatsappNormalized,
        propertyCategory,
        propertySubcategory,
        locationGroup,
        completeAddress,
        areaValue,
        areaUnit,
        expectedPrice,
        ownershipType,
        currentStatus,
        imageNames: imageCheck.items.map((f) => f.fileName),
        uploadedImages,
        documentNames: docCheck.items.map((f) => f.fileName),
        privateDocuments,
        consentAccepted: true,
      },
      status: 'New',
      priority: 'High',
      assignedTo: 'Sunil Gulihar',
      emailNotification: {
        overallStatus: 'pending',
        lastAttemptAt: nowIso,
      },
      notes: [],
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    };
    if (leadSourceChannel) sellDocPayload.leadSourceChannel = leadSourceChannel;
    if (aiSummary) sellDocPayload.aiSummary = aiSummary;

    await docRef.set(sellDocPayload);

    if (leadSourceChannel === 'AI Assistant') {
      try {
        await db.collection('aiTelemetry').doc('summary').set(
          {
            aiLeadsSubmitted: FieldValue.increment(1),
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
        await saveIdempotentLead(db, `sell_${idempotencyKey}`, {
          leadId: docRef.id,
          referenceNumber,
          assignedTo: 'Sunil Gulihar',
        });
      } catch (idemErr) {
        console.warn('Idempotency record write skipped:', idemErr);
      }
    }

    let emailStatus: 'sent' | 'partial' | 'failed' = 'failed';
    try {
      const emailOutcome = await dispatchLeadEmails(db, {
        referenceNumber,
        leadId: docRef.id,
        leadCollection: 'sellPropertyLeads',
        fullName,
        phone: phoneCheck.normalized,
        email,
        enquiryType: 'SELL PROPERTY LEAD',
        location: locationDisplay,
        budget: expectedPrice,
        message,
        source: sanitizeText(body.source, 160) || '/sell-your-property',
        assignedTo: 'Sunil Gulihar',
        submittedAt: new Date(),
        attribution,
        consent: {
          privacyAccepted: true,
          marketingOptIn: Boolean(sellDetails.marketingOptIn),
        },
        sellDetails: {
          whatsappNumber: whatsappNormalized,
          propertyCategory,
          propertySubcategory,
          locationGroup,
          completeAddress,
          areaValue,
          areaUnit,
          expectedPrice,
          ownershipType,
          currentStatus,
          imageCount: imageCheck.items.length,
          documentCount: docCheck.items.length,
        },
      });
      emailStatus = emailOutcome.overallStatus;
    } catch (emailErr) {
      console.error('api/sell-property email dispatch error (mandate saved safely):', emailErr);
    }

    sendJson(res, 201, {
      ok: true,
      id: docRef.id,
      referenceNumber,
      uploadedImages,
      privateDocuments,
      uploadTargets,
      emailStatus,
    });
  } catch (err) {
    console.error('api/sell-property error:', err);
    if (isServiceUnavailableError(err)) {
      sendJson(res, 503, {
        error:
          'Property submission service is temporarily unavailable. Please contact +91 9220123800.',
      });
      return;
    }
    sendJson(res, 500, { error: 'Unable to record sell property mandate.' });
  }
}
