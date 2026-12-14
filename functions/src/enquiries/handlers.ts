import * as admin from 'firebase-admin';
import { onRequest } from 'firebase-functions/v2/https';
import {
  ALLOWED_ORIGINS,
  checkRateLimit,
  generateReference,
  isValidEmail,
  isValidPhone,
  sanitizeText,
  validateUploadDescriptors,
  verifyAppCheckHeader,
} from '../validation/schemas';

function extractClientIp(req: { headers: Record<string, string | string[] | undefined>; ip?: string }): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || 'unknown';
}

export const submitEnquiryApi = onRequest(
  {
    region: 'asia-south1',
    cors: ALLOWED_ORIGINS,
    maxInstances: 20,
  },
  async (req, res) => {
    if (req.method !== 'POST') {
      res.status(405).json({ error: 'Method not allowed.' });
      return;
    }

    const appCheckResult = await verifyAppCheckHeader(req.headers['x-firebase-appcheck']);
    if (!appCheckResult.ok) {
      res.status(appCheckResult.status).json({ error: appCheckResult.error });
      return;
    }

    const db = admin.firestore();
    const clientIp = extractClientIp(req);
    const limitCheck = await checkRateLimit(db, `enq_${clientIp}`, 8, 15 * 60 * 1000);
    if (!limitCheck.allowed) {
      res.setHeader('Retry-After', String(limitCheck.retryAfterSec || 60));
      res.status(429).json({ error: 'Too many enquiries submitted. Please try again shortly.' });
      return;
    }

    const body = req.body || {};
    if (typeof body.website === 'string' && body.website.trim().length > 0) {
      res.status(400).json({ error: 'Invalid enquiry submission.' });
      return;
    }
    const fullName = sanitizeText(body.fullName, 120);
    const phone = sanitizeText(body.phone, 24);
    const email = sanitizeText(body.email, 160).toLowerCase();
    const enquiryType = sanitizeText(body.enquiryType, 80) || 'General Enquiry';
    const location = sanitizeText(body.location, 160) || 'Delhi NCR';
    const budget = sanitizeText(body.budget, 120) || 'Not specified';
    const message = sanitizeText(body.message, 2000);

    if (fullName.length < 2) {
      res.status(400).json({ error: 'Full name is required.' });
      return;
    }
    if (!isValidPhone(phone)) {
      res.status(400).json({ error: 'Valid phone number is required.' });
      return;
    }
    if (!isValidEmail(email, true)) {
      res.status(400).json({ error: 'Valid email address is required.' });
      return;
    }

    const assignedTo =
      enquiryType === 'Commercial Property Enquiry' ||
      enquiryType === 'Investment Enquiry' ||
      enquiryType === 'Agricultural Land Enquiry'
        ? 'Sunil Gulihar'
        : 'Satvik Gulihar';

    const referenceNumber = generateReference('ENQ');
    try {
      const docRef = db.collection('enquiries').doc();
      await docRef.set({
        id: docRef.id,
        referenceNumber,
        leadCollection: 'enquiries',
        fullName,
        phone,
        email,
        enquiryType,
        interestedProperty: sanitizeText(body.interestedProperty, 200) || '',
        propertyId: sanitizeText(body.propertyId, 120) || '',
        propertyRefId: sanitizeText(body.propertyRefId, 60) || '',
        propertyType: sanitizeText(body.propertyType, 120) || '',
        location,
        budget,
        message,
        source: sanitizeText(body.source, 160) || 'api-enquiries',
        status: 'New',
        assignedTo,
        notes: [],
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      });

      res.status(201).json({
        ok: true,
        id: docRef.id,
        referenceNumber,
        assignedTo,
      });
    } catch (err) {
      console.error('submitEnquiryApi error:', err);
      res.status(500).json({ error: 'Unable to submit enquiry right now.' });
    }
  }
);

export const submitSellPropertyApi = onRequest(
  {
    region: 'asia-south1',
    cors: ALLOWED_ORIGINS,
    maxInstances: 20,
  },
  async (req, res) => {
    if (req.method !== 'POST') {
      res.status(405).json({ error: 'Method not allowed.' });
      return;
    }

    const appCheckResult = await verifyAppCheckHeader(req.headers['x-firebase-appcheck']);
    if (!appCheckResult.ok) {
      res.status(appCheckResult.status).json({ error: appCheckResult.error });
      return;
    }

    const db = admin.firestore();
    const clientIp = extractClientIp(req);
    const limitCheck = await checkRateLimit(db, `sell_${clientIp}`, 5, 30 * 60 * 1000);
    if (!limitCheck.allowed) {
      res.setHeader('Retry-After', String(limitCheck.retryAfterSec || 120));
      res.status(429).json({ error: 'Rate limit exceeded. Please wait before submitting again.' });
      return;
    }

    const body = req.body || {};
    if (typeof body.website === 'string' && body.website.trim().length > 0) {
      res.status(400).json({ error: 'Invalid submission.' });
      return;
    }
    const fullName = sanitizeText(body.fullName, 120);
    const phone = sanitizeText(body.phone, 24);
    const email = sanitizeText(body.email, 160).toLowerCase();
    const sellDetails = body.sellDetails || {};

    if (fullName.length < 2 || !isValidPhone(phone) || !isValidEmail(email, true)) {
      res.status(400).json({ error: 'Valid owner name, phone number, and email are required.' });
      return;
    }
    if (!sellDetails.consentAccepted) {
      res.status(400).json({ error: 'Owner consent is required.' });
      return;
    }

    const propertyCategory = sanitizeText(sellDetails.propertyCategory, 80);
    const locationGroup = sanitizeText(sellDetails.locationGroup, 80);
    const completeAddress = sanitizeText(sellDetails.completeAddress, 400);
    if (propertyCategory.length < 2 || locationGroup.length < 2 || completeAddress.length < 3) {
      res.status(400).json({ error: 'Property category, location, and address are required.' });
      return;
    }

    const imageCheck = validateUploadDescriptors(body.imageDescriptors, 'image');
    if (!imageCheck.ok) {
      res.status(400).json({ error: imageCheck.error });
      return;
    }
    const docCheck = validateUploadDescriptors(body.documentDescriptors, 'document');
    if (!docCheck.ok) {
      res.status(400).json({ error: docCheck.error });
      return;
    }

    const referenceNumber = generateReference('SELL');
    const docRef = db.collection('sellPropertyLeads').doc();
    const nowIso = new Date().toISOString();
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

    try {
      const hasUploads = imageCheck.items.length > 0 || docCheck.items.length > 0;
      const bucket = hasUploads ? admin.storage().bucket() : null;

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

      const propertySubcategory = sanitizeText(sellDetails.propertySubcategory, 100);
      await docRef.set({
        id: docRef.id,
        referenceNumber,
        leadCollection: 'sellPropertyLeads',
        fullName,
        phone,
        email,
        enquiryType: 'SELL PROPERTY LEAD',
        propertyType: sanitizeText(`${propertyCategory}: ${propertySubcategory}`, 140),
        location: sanitizeText(body.location || `${locationGroup}, ${completeAddress}`, 260),
        budget: sanitizeText(sellDetails.expectedPrice, 120),
        message: sanitizeText(body.message, 3000),
        source: 'api-sell-property',
        sellDetails: {
          whatsappNumber: sanitizeText(sellDetails.whatsappNumber || phone, 24),
          propertyCategory,
          propertySubcategory,
          locationGroup,
          completeAddress,
          areaValue: sanitizeText(sellDetails.areaValue, 40),
          areaUnit: sanitizeText(sellDetails.areaUnit, 40),
          expectedPrice: sanitizeText(sellDetails.expectedPrice, 120),
          ownershipType: sanitizeText(sellDetails.ownershipType, 80),
          currentStatus: sanitizeText(sellDetails.currentStatus, 80),
          imageNames: uploadedImages.map((f) => f.name),
          uploadedImages,
          documentNames: privateDocuments.map((f) => f.name),
          privateDocuments,
          consentAccepted: true,
        },
        status: 'New',
        assignedTo: 'Sunil Gulihar',
        notes: [],
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      });

      res.status(201).json({
        ok: true,
        id: docRef.id,
        referenceNumber,
        uploadedImages,
        privateDocuments,
        uploadTargets,
      });
    } catch (err) {
      console.error('submitSellPropertyApi error:', err);
      res.status(500).json({ error: 'Unable to record sell property mandate.' });
    }
  }
);
