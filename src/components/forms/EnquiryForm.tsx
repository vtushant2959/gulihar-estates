import React, { useId, useState } from 'react';
import { ArrowRight, Check, MessageCircle } from 'lucide-react';
import { useEstate } from '../../context/EstateContext';
import { trackEvent } from '../../lib/analytics';
import type { EnquiryType } from '../../types';
import {
  buildWhatsAppUrl,
  validateEnquiryInput,
  type ValidationErrors,
} from '../../utils/propertyFilters';

const ENQUIRY_TYPES: EnquiryType[] = [
  'General Enquiry',
  'Buy a Property',
  'SELL PROPERTY LEAD',
  'Rent a Property',
  'Commercial Property Enquiry',
  'Agricultural Land Enquiry',
  'Investment Enquiry',
  'Property Consultation',
];

interface EnquiryFormProps {
  mode?: 'general' | 'property' | 'agricultural';
  defaultEnquiryType?: EnquiryType;
  interestedProperty?: string;
  propertyId?: string;
  propertyRefId?: string;
  defaultLocation?: string;
  ctaLabel?: string;
  dark?: boolean;
}

export function EnquiryForm({
  mode = 'general',
  defaultEnquiryType = 'General Enquiry',
  interestedProperty,
  propertyId,
  propertyRefId,
  defaultLocation = '',
  ctaLabel = 'Start a Conversation',
  dark = false,
}: EnquiryFormProps) {
  const idPrefix = useId();
  const { submitLead, siteContent } = useEstate();

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [enquiryType, setEnquiryType] = useState<EnquiryType>(
    mode === 'agricultural' ? 'Agricultural Land Enquiry' : defaultEnquiryType
  );
  const [location, setLocation] = useState(defaultLocation);
  const [budget, setBudget] = useState('');
  const [ownershipContext, setOwnershipContext] = useState('Individual Buyer / Direct Family Holding');
  const [documentationNote, setDocumentationNote] = useState('Requesting site inspection & revenue record review');
  const [message, setMessage] = useState('');
  const [websiteHoneypot, setWebsiteHoneypot] = useState('');

  const [errors, setErrors] = useState<ValidationErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const validation = validateEnquiryInput({
      fullName,
      phone,
      email,
      location,
      requireLocation: mode === 'agricultural',
    });

    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      setSubmitError('Please review the highlighted fields before submitting.');
      return;
    }

    setErrors({});
    setSubmitError(null);
    setSubmitting(true);

    const composedMessage =
      mode === 'agricultural'
        ? [
            `Ownership Context: ${ownershipContext}`,
            `Documentation Interest: ${documentationNote}`,
            message.trim() ? `Notes: ${message.trim()}` : '',
          ]
            .filter(Boolean)
            .join(' | ')
        : message.trim() ||
          (interestedProperty
            ? `Enquiry regarding ${interestedProperty}`
            : 'Requested advisory callback');

    const result = await submitLead({
      fullName: fullName.trim(),
      phone: phone.trim(),
      email: email.trim(),
      enquiryType,
      interestedProperty,
      propertyId,
      propertyRefId,
      propertyType: mode === 'agricultural' ? 'Agricultural Land' : undefined,
      location: location.trim() || 'Delhi NCR',
      budget: budget.trim() || 'To be discussed',
      message: composedMessage,
      source: typeof window !== 'undefined' ? window.location.pathname : 'website',
      website: websiteHoneypot,
    });

    setSubmitting(false);

    if (!result.ok || !result.lead) {
      setSubmitError(
        result.error ||
          'Unable to save your enquiry right now. Please connect directly by phone or WhatsApp.'
      );
      return;
    }

    trackEvent('enquiry_submitted', {
      enquiry_type: enquiryType,
      mode,
      has_property_ref: Boolean(propertyRefId),
    });

    setSubmittedRef(result.referenceNumber || result.lead.id);
  };

  const resetForm = () => {
    setFullName('');
    setPhone('');
    setEmail('');
    setLocation(defaultLocation);
    setBudget('');
    setMessage('');
    setErrors({});
    setSubmitError(null);
    setSubmittedRef(null);
  };

  const labelClass = dark
    ? 'block text-xs font-medium tracking-wide text-[#A7A49B]'
    : 'block text-xs font-medium tracking-wide text-[#5A5952]';

  const inputClass = (hasError?: boolean) =>
    `mt-2 block min-h-11 w-full border-b bg-transparent py-2.5 text-sm transition-colors focus:outline-none ${
      dark
        ? `text-[#F5F2EA] placeholder:text-[#A7A49B]/60 ${
            hasError
              ? 'border-red-400 focus:border-red-300'
              : 'border-[#F5F2EA]/25 focus:border-[#B79A69]'
          }`
        : `text-[#171917] placeholder:text-[#7A7870] ${
            hasError
              ? 'border-red-600 focus:border-red-700'
              : 'border-[#171917]/25 focus:border-[#171917]'
          }`
    }`;

  const selectOptionClass = dark ? 'bg-[#171917] text-[#F5F2EA]' : 'bg-[#F5F2EA] text-[#171917]';

  if (submittedRef) {
    const waText = interestedProperty
      ? `Hello Gulihar Estates, I just submitted enquiry ${submittedRef} regarding ${interestedProperty} (${propertyRefId ?? ''}).`
      : `Hello Gulihar Estates, I just submitted enquiry ${submittedRef} regarding ${enquiryType}.`;

    return (
      <div
        role="status"
        aria-live="polite"
        className={`border p-8 ${
          dark
            ? 'border-[#B79A69]/40 bg-[#1F221F] text-[#F5F2EA]'
            : 'border-[#171917]/15 bg-white text-[#171917]'
        }`}
      >
        <div className="flex items-start gap-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center border border-[#B79A69] text-[#B79A69]">
            <Check className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h3 className="font-serif text-2xl font-medium">Enquiry Received</h3>
            <p
              className={`mt-2 text-sm leading-relaxed ${
                dark ? 'text-[#A7A49B]' : 'text-[#5A5952]'
              }`}
            >
              Thank you, {fullName}. Your enquiry (Reference{' '}
              <span className="font-mono text-[#B79A69] tabular-nums">{submittedRef}</span>) has
              been recorded securely for our advisory team. Sunil Gulihar or Satvik Gulihar will
              review your brief and connect shortly.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-4">
              <a
                href={buildWhatsAppUrl(siteContent.whatsappNumber, waText)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackEvent('whatsapp_clicked', { placement: 'enquiry_confirmation' })}
                className="inline-flex items-center gap-2 bg-[#B79A69] px-5 py-2.5 text-xs font-medium tracking-[0.08em] text-[#171917] transition-opacity hover:opacity-90"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                <span>Continue on WhatsApp</span>
              </a>
              <button
                type="button"
                onClick={resetForm}
                className={`text-xs font-medium underline underline-offset-4 ${
                  dark ? 'text-[#F5F2EA]/80 hover:text-white' : 'text-[#5A5952] hover:text-[#171917]'
                }`}
              >
                Submit another enquiry
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      {/* Honeypot bot-trap field ignored by assistive technology and human visitors */}
      <div className="sr-only" aria-hidden="true">
        <label htmlFor={`${idPrefix}-website`}>Website</label>
        <input
          id={`${idPrefix}-website`}
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={websiteHoneypot}
          onChange={(e) => setWebsiteHoneypot(e.target.value)}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <div>
          <label htmlFor={`${idPrefix}-name`} className={labelClass}>
            Full Name *
          </label>
          <input
            id={`${idPrefix}-name`}
            type="text"
            required
            autoComplete="name"
            placeholder="Your full name"
            value={fullName}
            onChange={(e) => {
              setFullName(e.target.value);
              if (errors.fullName) setErrors((prev) => ({ ...prev, fullName: undefined }));
            }}
            aria-invalid={Boolean(errors.fullName)}
            aria-describedby={errors.fullName ? `${idPrefix}-name-error` : undefined}
            className={inputClass(Boolean(errors.fullName))}
          />
          {errors.fullName && (
            <p id={`${idPrefix}-name-error`} className="mt-1.5 text-xs text-red-500" role="alert">
              {errors.fullName}
            </p>
          )}
        </div>

        <div>
          <label htmlFor={`${idPrefix}-phone`} className={labelClass}>
            Phone Number *
          </label>
          <input
            id={`${idPrefix}-phone`}
            type="tel"
            required
            autoComplete="tel"
            placeholder="+91 98XXX XXXXX"
            value={phone}
            onChange={(e) => {
              setPhone(e.target.value);
              if (errors.phone) setErrors((prev) => ({ ...prev, phone: undefined }));
            }}
            aria-invalid={Boolean(errors.phone)}
            aria-describedby={errors.phone ? `${idPrefix}-phone-error` : undefined}
            className={inputClass(Boolean(errors.phone))}
          />
          {errors.phone && (
            <p id={`${idPrefix}-phone-error`} className="mt-1.5 text-xs text-red-500" role="alert">
              {errors.phone}
            </p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <div>
          <label htmlFor={`${idPrefix}-email`} className={labelClass}>
            Email Address *
          </label>
          <input
            id={`${idPrefix}-email`}
            type="email"
            required
            autoComplete="email"
            placeholder="name@example.com"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
            }}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? `${idPrefix}-email-error` : undefined}
            className={inputClass(Boolean(errors.email))}
          />
          {errors.email && (
            <p id={`${idPrefix}-email-error`} className="mt-1.5 text-xs text-red-500" role="alert">
              {errors.email}
            </p>
          )}
        </div>

        <div>
          <label htmlFor={`${idPrefix}-type`} className={labelClass}>
            Interested In
          </label>
          <select
            id={`${idPrefix}-type`}
            value={enquiryType}
            onChange={(e) => setEnquiryType(e.target.value as EnquiryType)}
            className={inputClass()}
          >
            {ENQUIRY_TYPES.map((opt) => (
              <option key={opt} value={opt} className={selectOptionClass}>
                {opt === 'SELL PROPERTY LEAD' ? 'Sell a Property' : opt}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <div>
          <label htmlFor={`${idPrefix}-location`} className={labelClass}>
            {mode === 'agricultural' ? 'Preferred Corridor / Location *' : 'Preferred Location'}
          </label>
          <input
            id={`${idPrefix}-location`}
            type="text"
            placeholder="e.g. Faridabad, Noida, South Delhi, Yamuna Corridor"
            value={location}
            onChange={(e) => {
              setLocation(e.target.value);
              if (errors.location) setErrors((prev) => ({ ...prev, location: undefined }));
            }}
            aria-invalid={Boolean(errors.location)}
            className={inputClass(Boolean(errors.location))}
          />
          {errors.location && (
            <p className="mt-1.5 text-xs text-red-500" role="alert">
              {errors.location}
            </p>
          )}
        </div>

        <div>
          <label htmlFor={`${idPrefix}-budget`} className={labelClass}>
            {mode === 'agricultural' ? 'Target Acreage & Indicative Budget' : 'Indicative Budget'}
          </label>
          <input
            id={`${idPrefix}-budget`}
            type="text"
            placeholder={
              mode === 'agricultural' ? 'e.g. 2 - 5 Acres · INR 8 Cr+' : 'e.g. INR 3 Cr - 8 Cr'
            }
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
            className={inputClass()}
          />
        </div>
      </div>

      {mode === 'agricultural' && (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <div>
            <label htmlFor={`${idPrefix}-ownership`} className={labelClass}>
              Ownership Context
            </label>
            <select
              id={`${idPrefix}-ownership`}
              value={ownershipContext}
              onChange={(e) => setOwnershipContext(e.target.value)}
              className={inputClass()}
            >
              <option value="Individual Buyer / Direct Family Holding" className={selectOptionClass}>
                Individual / Family Holding
              </option>
              <option value="Joint Family / Co-Ownership" className={selectOptionClass}>
                Joint / Co-Ownership
              </option>
              <option value="Agricultural Enterprise / Cultivation" className={selectOptionClass}>
                Agricultural Cultivation
              </option>
              <option value="Landowner Exploring Sale" className={selectOptionClass}>
                Landowner Exploring Sale
              </option>
            </select>
          </div>
          <div>
            <label htmlFor={`${idPrefix}-docs`} className={labelClass}>
              Documentation &amp; Site Diligence Focus
            </label>
            <select
              id={`${idPrefix}-docs`}
              value={documentationNote}
              onChange={(e) => setDocumentationNote(e.target.value)}
              className={inputClass()}
            >
              <option
                value="Requesting site inspection & revenue record review"
                className={selectOptionClass}
              >
                Site inspection &amp; revenue record overview
              </option>
              <option
                value="Approach road, boundary & ownership chain discussion"
                className={selectOptionClass}
              >
                Approach road &amp; ownership chain discussion
              </option>
              <option
                value="General agricultural land consultation"
                className={selectOptionClass}
              >
                General agricultural land consultation
              </option>
            </select>
          </div>
        </div>
      )}

      <div>
        <label htmlFor={`${idPrefix}-message`} className={labelClass}>
          Message &amp; Requirements
        </label>
        <textarea
          id={`${idPrefix}-message`}
          rows={3}
          placeholder={
            mode === 'agricultural'
              ? 'Share preferred acreage, road access expectations, or questions for our advisory team...'
              : 'Share your space requirements, preferred cities or sectors, or questions...'
          }
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className={inputClass()}
        />
      </div>

      {submitError && (
        <p role="alert" className="text-xs font-medium text-red-500">
          {submitError}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
        <button
          type="submit"
          disabled={submitting}
          className={`inline-flex min-h-12 items-center gap-3 px-7 py-3 text-xs font-medium tracking-[0.08em] transition-colors disabled:opacity-60 ${
            dark
              ? 'bg-[#B79A69] text-[#171917] hover:bg-[#c9ae7f]'
              : 'bg-[#171917] text-[#F5F2EA] hover:bg-[#343A31]'
          }`}
        >
          <span>{submitting ? 'Submitting...' : ctaLabel}</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>

        <p className={`text-xs ${dark ? 'text-[#A7A49B]' : 'text-[#7A7870]'}`}>
          Direct Advisory ·{' '}
          <a
            href={siteContent.phoneHref}
            onClick={() => trackEvent('phone_clicked', { placement: 'enquiry_form' })}
            className="underline underline-offset-4 tabular-nums"
          >
            {siteContent.phoneDisplay}
          </a>
        </p>
      </div>
    </form>
  );
}
