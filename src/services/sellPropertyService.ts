import { buildApiUrl, buildPublicApiHeaders } from '../lib/api.ts';
import { validateUploadFile } from '../lib/storage.ts';
import type { Lead, PrivateDocumentAsset } from '../types/index.ts';
import { getLeadAttribution } from '../utils/attribution.ts';
import { validateSellWizardStep, type SellWizardFormState } from '../utils/propertyFilters.ts';
import { sanitizePlainText } from '../utils/rbac.ts';

const SELL_COOLDOWN_MS = 10_000;
let lastSellSubmissionAt = 0;

export interface SubmitSellPropertyOptions {
  form: SellWizardFormState;
  imageFiles: File[];
  documentFiles: File[];
  website?: string;
  idempotencyKey?: string;
  onUploadProgress?: (percent: number, currentLabel: string) => void;
}

export interface SubmitSellPropertyResult {
  ok: boolean;
  lead?: Lead;
  referenceNumber?: string;
  emailStatus?: string;
  error?: string;
}

interface SignedUploadTarget {
  kind: 'image' | 'document';
  index: number;
  fileName: string;
  storagePath: string;
  contentType: string;
  uploadUrl: string;
}

function uploadFileToSignedUrl(
  uploadUrl: string,
  file: File,
  contentType: string,
  onProgress?: (percent: number) => void
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', uploadUrl, true);
    xhr.setRequestHeader('Content-Type', contentType);
    xhr.upload.onprogress = (evt) => {
      if (evt.lengthComputable && onProgress) {
        onProgress(Math.round((evt.loaded / evt.total) * 100));
      }
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress?.(100);
        resolve();
      } else {
        reject(new Error(`Private file upload failed with status ${xhr.status}.`));
      }
    };
    xhr.onerror = () => reject(new Error('Network error during private file upload.'));
    xhr.send(file);
  });
}

function generateSellIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `sell-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Validates and submits a property owner mandate through `/api/sell-property`,
 * triggers optional signed uploads when Cloud Storage is enabled, and logs CRM/SMTP notifications.
 */
export async function submitSellPropertyLead(
  options: SubmitSellPropertyOptions
): Promise<SubmitSellPropertyResult> {
  if (typeof options.website === 'string' && options.website.trim().length > 0) {
    return { ok: false, error: 'Unable to submit your property details right now.' };
  }

  const nowMs = Date.now();
  if (nowMs - lastSellSubmissionAt < SELL_COOLDOWN_MS) {
    return {
      ok: false,
      error: 'Please wait a moment before submitting another property mandate.',
    };
  }

  const { form, imageFiles, documentFiles, onUploadProgress } = options;

  for (const step of [1, 2, 3, 5] as const) {
    const stepErrors = validateSellWizardStep(step, form);
    if (Object.keys(stepErrors).length > 0) {
      return {
        ok: false,
        error: Object.values(stepErrors)[0] || 'Please review all required fields.',
      };
    }
  }

  if (imageFiles.length > 8) {
    return { ok: false, error: 'You may upload up to 8 property photographs.' };
  }
  if (documentFiles.length > 5) {
    return { ok: false, error: 'You may upload up to 5 ownership documents.' };
  }

  for (const file of imageFiles) {
    const check = validateUploadFile(file, 'image');
    if (!check.valid) return { ok: false, error: check.error };
  }
  for (const file of documentFiles) {
    const check = validateUploadFile(file, 'document');
    if (!check.valid) return { ok: false, error: check.error };
  }

  const locationSummary = sanitizePlainText(
    `${form.locationGroup}, ${form.completeAddress}`,
    260
  );
  const attribution = getLeadAttribution();
  const idempotencyKey = options.idempotencyKey || generateSellIdempotencyKey();

  const requestBody = {
    fullName: sanitizePlainText(form.fullName, 120),
    phone: sanitizePlainText(form.mobile, 24),
    email: sanitizePlainText(form.email, 160).toLowerCase(),
    location: locationSummary,
    message: sanitizePlainText(form.propertyDescription, 3000),
    source: typeof window !== 'undefined' ? window.location.pathname : '/sell-your-property',
    idempotencyKey,
    attribution,
    sellDetails: {
      whatsappNumber: sanitizePlainText(form.whatsapp || form.mobile, 24),
      propertyCategory: sanitizePlainText(form.propertyCategory, 80),
      propertySubcategory: sanitizePlainText(form.propertySubcategory, 100),
      locationGroup: sanitizePlainText(form.locationGroup, 80),
      completeAddress: sanitizePlainText(form.completeAddress, 260),
      areaValue: sanitizePlainText(form.areaValue, 40),
      areaUnit: sanitizePlainText(form.areaUnit, 40),
      expectedPrice: sanitizePlainText(form.expectedPrice, 100),
      ownershipType: sanitizePlainText(form.ownershipType, 80),
      currentStatus: sanitizePlainText(form.currentStatus, 80),
      consentAccepted: true,
    },
    imageDescriptors: imageFiles.map((file) => ({
      fileName: file.name,
      contentType: file.type || 'image/jpeg',
      sizeBytes: file.size,
    })),
    documentDescriptors: documentFiles.map((file) => ({
      fileName: file.name,
      contentType: file.type || 'application/pdf',
      sizeBytes: file.size,
    })),
  };

  try {
    onUploadProgress?.(10, 'Validating & registering confidential mandate...');
    const headers = await buildPublicApiHeaders();
    const response = await fetch(buildApiUrl('/api/sell-property'), {
      method: 'POST',
      headers,
      body: JSON.stringify(requestBody),
    });

    const contentType = response.headers.get('content-type') || '';
    const data = contentType.includes('application/json')
      ? ((await response.json()) as {
          ok?: boolean;
          duplicate?: boolean;
          id?: string;
          referenceNumber?: string;
          uploadedImages?: PrivateDocumentAsset[];
          privateDocuments?: PrivateDocumentAsset[];
          uploadTargets?: SignedUploadTarget[];
          emailStatus?: string;
          error?: string;
        })
      : null;

    if (!response.ok || !data?.ok || !data.id || !data.referenceNumber) {
      if (response.status === 429) {
        return {
          ok: false,
          error:
            data?.error ||
            'Submission rate limit reached. Please wait briefly or call +91 9220123800.',
        };
      }
      return {
        ok: false,
        error:
          data?.error ||
          'Sell property submission service is currently unavailable. Please try again or call +91 9220123800.',
      };
    }

    const targets = Array.isArray(data.uploadTargets) ? data.uploadTargets : [];
    const totalFiles = targets.length;
    let completed = 0;

    for (const target of targets) {
      const sourceFile =
        target.kind === 'image' ? imageFiles[target.index] : documentFiles[target.index];
      if (!sourceFile) continue;
      const labelPrefix =
        target.kind === 'image' ? 'Uploading photo' : 'Uploading private document';
      const idx = completed;
      onUploadProgress?.(
        15 + Math.round((idx / Math.max(totalFiles, 1)) * 80),
        `${labelPrefix}: ${sourceFile.name}`
      );
      try {
        await uploadFileToSignedUrl(
          target.uploadUrl,
          sourceFile,
          target.contentType,
          (pct) => {
            const overall = 15 + Math.round(((idx + pct / 100) / Math.max(totalFiles, 1)) * 80);
            onUploadProgress?.(overall, `${labelPrefix}: ${sourceFile.name}`);
          }
        );
      } catch (uploadErr) {
        // Non-blocking fallback so mandate record & SMTP email remain intact even if storage bucket is unconfigured
        console.warn('Optional upload skipped:', uploadErr);
      }
      completed += 1;
    }

    lastSellSubmissionAt = nowMs;
    onUploadProgress?.(100, 'Submission recorded');

    const nowIso = new Date().toISOString();
    const uploadedImages = data.uploadedImages || [];
    const privateDocuments = data.privateDocuments || [];

    const lead: Lead = {
      id: data.id,
      referenceNumber: data.referenceNumber,
      leadCollection: 'sellPropertyLeads',
      fullName: requestBody.fullName,
      phone: requestBody.phone,
      email: requestBody.email,
      enquiryType: 'SELL PROPERTY LEAD',
      propertyType: sanitizePlainText(
        `${form.propertyCategory}: ${form.propertySubcategory}`,
        140
      ),
      location: locationSummary,
      budget: requestBody.sellDetails.expectedPrice,
      message: requestBody.message,
      source: 'api-sell-property',
      status: 'New',
      priority: 'High',
      assignedTo: 'Sunil Gulihar',
      attribution,
      notes: [],
      sellDetails: {
        ...requestBody.sellDetails,
        imageNames: imageFiles.map((f) => f.name),
        uploadedImages,
        documentNames: documentFiles.map((f) => f.name),
        privateDocuments,
      },
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    return {
      ok: true,
      lead,
      referenceNumber: data.referenceNumber,
      emailStatus: data.emailStatus,
    };
  } catch (err: unknown) {
    console.error('Sell property API submission failed:', err);
    return {
      ok: false,
      error:
        'Unable to submit your property details right now. Please try again or call +91 9220123800.',
    };
  }
}
