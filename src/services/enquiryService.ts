import { buildApiUrl, buildPublicApiHeaders } from '../lib/api.ts';
import type { EnquiryType, Lead, LeadAttribution, LeadConsent } from '../types/index.ts';
import { getLeadAttribution } from '../utils/attribution.ts';
import { validateEnquiryInput } from '../utils/propertyFilters.ts';
import { sanitizePlainText } from '../utils/rbac.ts';

const COOLDOWN_MS = 8_000;
let lastEnquirySubmittedAt = 0;

export interface CreateEnquiryInput {
  fullName: string;
  phone: string;
  email: string;
  enquiryType: EnquiryType;
  interestedProperty?: string;
  propertyId?: string;
  propertyRefId?: string;
  propertyType?: string;
  location: string;
  budget: string;
  message: string;
  source?: string;
  leadSourceChannel?: string;
  preferredContactMethod?: string;
  preferredContactTime?: string;
  timeline?: string;
  referencedPropertyIds?: string[];
  aiSummary?: string;
  siteVisitDetails?: Lead['siteVisitDetails'];
  website?: string;
  idempotencyKey?: string;
  consent?: LeadConsent;
  attribution?: LeadAttribution;
}

export interface CreateEnquiryResult {
  ok: boolean;
  lead?: Lead;
  referenceNumber?: string;
  emailStatus?: string;
  duplicate?: boolean;
  error?: string;
}

function generateIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `enq-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Submits a validated public enquiry through the server-side `/api/enquiries`
 * endpoint (rate-limited, App Check verified, Admin SDK persisted, and Gmail SMTP notified).
 */
export async function submitPublicEnquiry(
  input: CreateEnquiryInput
): Promise<CreateEnquiryResult> {
  if (typeof input.website === 'string' && input.website.trim().length > 0) {
    return { ok: false, error: 'Unable to submit enquiry right now.' };
  }

  const nowMs = Date.now();
  if (nowMs - lastEnquirySubmittedAt < COOLDOWN_MS) {
    return {
      ok: false,
      error: 'Please wait a few seconds before submitting another enquiry.',
    };
  }

  const validationErrors = validateEnquiryInput({
    fullName: input.fullName,
    phone: input.phone,
    email: input.email,
    location: input.location,
  });

  if (Object.keys(validationErrors).length > 0) {
    const firstMsg = Object.values(validationErrors)[0];
    return { ok: false, error: firstMsg || 'Please check the required enquiry fields.' };
  }

  const idempotencyKey = input.idempotencyKey || generateIdempotencyKey();
  const attribution = input.attribution || getLeadAttribution();
  const consent: LeadConsent = input.consent || {
    privacyAccepted: true,
    marketingOptIn: false,
  };

  const sanitized = {
    fullName: sanitizePlainText(input.fullName, 120),
    phone: sanitizePlainText(input.phone, 24),
    email: sanitizePlainText(input.email, 160).toLowerCase(),
    enquiryType: input.enquiryType,
    interestedProperty: input.interestedProperty
      ? sanitizePlainText(input.interestedProperty, 180)
      : '',
    propertyId: input.propertyId ? sanitizePlainText(input.propertyId, 80) : '',
    propertyRefId: input.propertyRefId ? sanitizePlainText(input.propertyRefId, 40) : '',
    propertyType: input.propertyType ? sanitizePlainText(input.propertyType, 100) : '',
    location: sanitizePlainText(input.location || 'Delhi NCR', 160),
    budget: sanitizePlainText(input.budget || 'Not Decided', 100),
    message: sanitizePlainText(input.message || '', 2500),
    source: sanitizePlainText(input.source || 'website', 120),
    leadSourceChannel: input.leadSourceChannel
      ? sanitizePlainText(input.leadSourceChannel, 60)
      : undefined,
    preferredContactMethod: input.preferredContactMethod
      ? sanitizePlainText(input.preferredContactMethod, 60)
      : undefined,
    preferredContactTime: input.preferredContactTime
      ? sanitizePlainText(input.preferredContactTime, 60)
      : undefined,
    timeline: input.timeline ? sanitizePlainText(input.timeline, 60) : undefined,
    referencedPropertyIds: Array.isArray(input.referencedPropertyIds)
      ? input.referencedPropertyIds.map((id) => sanitizePlainText(id, 80)).filter(Boolean).slice(0, 6)
      : undefined,
    aiSummary: input.aiSummary ? sanitizePlainText(input.aiSummary, 1000) : undefined,
    siteVisitDetails: input.siteVisitDetails,
    website: '',
    idempotencyKey,
    attribution,
    consent,
  };

  try {
    const headers = await buildPublicApiHeaders();
    const response = await fetch(buildApiUrl('/api/enquiries'), {
      method: 'POST',
      headers,
      body: JSON.stringify(sanitized),
    });

    const contentType = response.headers.get('content-type') || '';
    const data = contentType.includes('application/json')
      ? ((await response.json()) as {
          ok?: boolean;
          duplicate?: boolean;
          id?: string;
          referenceNumber?: string;
          assignedTo?: string;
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
            'Too many enquiries submitted from your connection. Please wait briefly or call +91 9220123800.',
        };
      }
      if (response.status === 400 || response.status === 401) {
        return {
          ok: false,
          error: data?.error || 'Please check your enquiry details and try again.',
        };
      }
      return {
        ok: false,
        error:
          data?.error ||
          'Enquiry service is currently unavailable. Please try again shortly or reach us on +91 9220123800.',
      };
    }

    lastEnquirySubmittedAt = nowMs;
    const nowIso = new Date().toISOString();
    const assignedTo =
      data.assignedTo ||
      (input.enquiryType === 'Commercial Property Enquiry' ||
      input.enquiryType === 'Industrial Property Enquiry' ||
      input.enquiryType === 'Investment Enquiry' ||
      input.enquiryType === 'Agricultural Land Enquiry'
        ? 'Sunil Gulihar'
        : 'Satvik Gulihar');

    const lead: Lead = {
      id: data.id,
      referenceNumber: data.referenceNumber,
      leadCollection: 'enquiries',
      fullName: sanitized.fullName,
      phone: sanitized.phone,
      email: sanitized.email,
      enquiryType: sanitized.enquiryType,
      interestedProperty: sanitized.interestedProperty || undefined,
      propertyId: sanitized.propertyId || undefined,
      propertyRefId: sanitized.propertyRefId || undefined,
      propertyType: sanitized.propertyType || undefined,
      location: sanitized.location,
      budget: sanitized.budget,
      message: sanitized.message,
      source: sanitized.source,
      leadSourceChannel: sanitized.leadSourceChannel,
      preferredContactMethod: sanitized.preferredContactMethod,
      preferredContactTime: sanitized.preferredContactTime,
      timeline: sanitized.timeline,
      referencedPropertyIds: sanitized.referencedPropertyIds,
      aiSummary: sanitized.aiSummary,
      siteVisitDetails: sanitized.siteVisitDetails,
      status: 'New',
      priority: 'Normal',
      assignedTo,
      attribution,
      consent,
      notes: [],
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    return {
      ok: true,
      lead,
      referenceNumber: data.referenceNumber,
      emailStatus: data.emailStatus,
      duplicate: Boolean(data.duplicate),
    };
  } catch (err: unknown) {
    console.error('Enquiry API submission failed:', err);
    return {
      ok: false,
      error:
        'Unable to reach the enquiry service right now. Please try again or reach us directly on +91 9220123800.',
    };
  }
}
