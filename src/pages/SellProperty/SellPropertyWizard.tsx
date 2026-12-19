import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  FileText,
  MessageCircle,
  Upload,
  X,
} from 'lucide-react';
import { useEstate } from '../../context/EstateContext';
import { trackEvent } from '../../lib/analytics';
import { validateUploadFile } from '../../lib/storage';
import {
  saveConfirmationSession,
  type ThankYouConfirmationPayload,
} from '../../utils/attribution';
import {
  buildWhatsAppUrl,
  validateSellWizardStep,
  type SellWizardFormState,
} from '../../utils/propertyFilters';

const SELL_CATEGORY_SUBTYPES: Record<string, string[]> = {
  Residential: ['Independent Builder Floors', 'Flats', 'Residential Plots'],
  Commercial: ['SCO', 'Shops', 'Studio Apartments', 'Offices', 'Showrooms', 'Commercial Spaces'],
  Industrial: ['Industrial Plots', 'Warehouses', 'Industrial Buildings'],
  Land: ['Agricultural Land', 'Other Land & Plots'],
};

const AREA_UNITS = ['sq. ft.', 'sq. yd.', 'Acres', 'Bigha', 'sq. m.'];
const OWNERSHIP_TYPES = ['Freehold', 'Leasehold', 'Power of Attorney / Co-Owned', 'Society / Authority Allotted'];
const STATUS_OPTIONS = [
  'Ready to Move / Vacant',
  'Currently Occupied by Owner',
  'Currently Rented / Leased',
  'Under Construction',
  'Open Land / Plot',
];

const STEPS = [
  { step: 1 as const, label: 'Owner Details' },
  { step: 2 as const, label: 'Property Info' },
  { step: 3 as const, label: 'Selling Info' },
  { step: 4 as const, label: 'Uploads' },
  { step: 5 as const, label: 'Confirm' },
];

interface SelectedImageFile {
  file: File;
  name: string;
  previewUrl: string;
}

function createSellIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `sell-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function SellPropertyWizard() {
  const navigate = useNavigate();
  const { locations, categories, submitSellLead, siteContent } = useEstate();
  const activeLocations = useMemo(() => locations.filter((l) => l.enabled), [locations]);

  // Merge any admin-added subcategories into the sell form options seamlessly
  const categoryMap = useMemo(() => {
    const merged: Record<string, string[]> = {
      Residential: [...SELL_CATEGORY_SUBTYPES.Residential],
      Commercial: [...SELL_CATEGORY_SUBTYPES.Commercial],
      Industrial: [...SELL_CATEGORY_SUBTYPES.Industrial],
      Land: [...SELL_CATEGORY_SUBTYPES.Land],
    };
    categories.forEach((cat) => {
      const targetKey =
        cat.category === 'Agricultural Land' || cat.category === 'Other Land & Plots'
          ? 'Land'
          : cat.category in merged
            ? cat.category
            : null;
      if (!targetKey) return;
      cat.subcategories.forEach((s) => {
        if (!merged[targetKey].includes(s.name)) {
          merged[targetKey].push(s.name);
        }
      });
    });
    return merged;
  }, [categories]);

  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [form, setForm] = useState<SellWizardFormState>({
    fullName: '',
    mobile: '',
    whatsapp: '',
    email: '',
    propertyCategory: 'Residential',
    propertySubcategory: 'Independent Builder Floors',
    locationGroup: activeLocations[0]?.name ?? 'Faridabad',
    completeAddress: '',
    areaValue: '',
    areaUnit: 'sq. ft.',
    expectedPrice: '',
    propertyDescription: '',
    ownershipType: 'Freehold',
    currentStatus: 'Ready to Move / Vacant',
    consentAccepted: false,
  });

  const [images, setImages] = useState<SelectedImageFile[]>([]);
  const [documents, setDocuments] = useState<File[]>([]);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<{ percent: number; label: string } | null>(
    null
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const [websiteHoneypot, setWebsiteHoneypot] = useState('');
  const [idempotencyKey, setIdempotencyKey] = useState<string>(() => createSellIdempotencyKey());
  const startedTrackedRef = useRef(false);

  // Clean up object URLs on unmount
  useEffect(() => {
    return () => {
      images.forEach((img) => URL.revokeObjectURL(img.previewUrl));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const subOptions = categoryMap[form.propertyCategory] ?? [];

  const updateField = <K extends keyof SellWizardFormState>(
    key: K,
    value: SellWizardFormState[K]
  ) => {
    if (!startedTrackedRef.current) {
      startedTrackedRef.current = true;
      trackEvent('sell_property_started', { step: 1 });
    }
    setForm((prev) => {
      const next = { ...prev, [key]: value };
      if (key === 'propertyCategory') {
        const nextSubs = categoryMap[String(value)] ?? [];
        next.propertySubcategory = nextSubs[0] ?? '';
      }
      return next;
    });
    if (errors[key]) {
      setErrors((prev) => {
        const copy = { ...prev };
        delete copy[key];
        return copy;
      });
    }
  };

  const handleNext = () => {
    const stepErrors = validateSellWizardStep(step, form);
    if (Object.keys(stepErrors).length > 0) {
      setErrors(stepErrors);
      return;
    }
    setErrors({});
    setStep((prev) => (prev < 5 ? ((prev + 1) as 1 | 2 | 3 | 4 | 5) : prev));
  };

  const handlePrev = () => {
    setErrors({});
    setStep((prev) => (prev > 1 ? ((prev - 1) as 1 | 2 | 3 | 4 | 5) : prev));
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    setUploadNotice(null);
    const files = Array.from(e.target.files ?? []);
    const accepted: SelectedImageFile[] = [];

    for (const file of files) {
      if (images.length + accepted.length >= 6) {
        setUploadNotice('You can attach up to 6 property photographs.');
        break;
      }
      const check = validateUploadFile(file, 'image');
      if (!check.valid) {
        setUploadNotice(check.error || 'Unsupported image file.');
        continue;
      }
      accepted.push({
        file,
        name: file.name,
        previewUrl: URL.createObjectURL(file),
      });
    }

    if (accepted.length > 0) {
      setImages((prev) => [...prev, ...accepted].slice(0, 6));
    }
    e.target.value = '';
  };

  const handleRemoveImage = (index: number) => {
    setImages((prev) => {
      const target = prev[index];
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((_, i) => i !== index);
    });
  };

  const handleDocUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    setUploadNotice(null);
    const files = Array.from(e.target.files ?? []);
    const accepted: File[] = [];

    for (const file of files) {
      if (documents.length + accepted.length >= 5) {
        setUploadNotice('You can attach up to 5 supporting documents.');
        break;
      }
      const check = validateUploadFile(file, 'document');
      if (!check.valid) {
        setUploadNotice(check.error || 'Unsupported document file.');
        continue;
      }
      accepted.push(file);
    }

    if (accepted.length > 0) {
      setDocuments((prev) => [...prev, ...accepted].slice(0, 5));
    }
    e.target.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const step5Errors = validateSellWizardStep(5, form);
    if (Object.keys(step5Errors).length > 0) {
      setErrors(step5Errors);
      return;
    }

    setErrors({});
    setSubmitError(null);
    setSubmitting(true);
    setUploadProgress({ percent: 5, label: 'Preparing confidential submission...' });

    const result = await submitSellLead({
      form,
      imageFiles: images.map((i) => i.file),
      documentFiles: documents,
      website: websiteHoneypot,
      idempotencyKey,
      onUploadProgress: (percent, label) => setUploadProgress({ percent, label }),
    });

    setSubmitting(false);
    setUploadProgress(null);

    if (!result.ok || !result.lead) {
      setSubmitError(
        result.error ||
          'We could not record your property submission right now. Please connect directly by phone or WhatsApp.'
      );
      return;
    }

    const refNumber = result.referenceNumber || result.lead.id;
    trackEvent('form_submit', {
      enquiry_type: 'SELL PROPERTY LEAD',
      reference_id: refNumber,
    });
    trackEvent('sell_property_submit', {
      property_category: form.propertyCategory,
      location_group: form.locationGroup,
      attachment_count: images.length + documents.length,
    });

    const confirmationPayload: ThankYouConfirmationPayload = {
      referenceNumber: refNumber,
      enquiryType: 'SELL PROPERTY LEAD',
      location: `${form.locationGroup}, ${form.completeAddress}`,
      budget: form.expectedPrice,
      leadCollection: 'sellPropertyLeads',
      submittedAt: new Date().toISOString(),
      emailStatus: result.emailStatus,
    };
    saveConfirmationSession(confirmationPayload);
    navigate('/thank-you', { state: confirmationPayload });
  };

  const resetWizard = () => {
    images.forEach((img) => URL.revokeObjectURL(img.previewUrl));
    setStep(1);
    setForm({
      fullName: '',
      mobile: '',
      whatsapp: '',
      email: '',
      propertyCategory: 'Residential',
      propertySubcategory: 'Independent Builder Floors',
      locationGroup: activeLocations[0]?.name ?? 'Faridabad',
      completeAddress: '',
      areaValue: '',
      areaUnit: 'sq. ft.',
      expectedPrice: '',
      propertyDescription: '',
      ownershipType: 'Freehold',
      currentStatus: 'Ready to Move / Vacant',
      consentAccepted: false,
    });
    setImages([]);
    setDocuments([]);
    setUploadNotice(null);
    setUploadProgress(null);
    setErrors({});
    setSubmitError(null);
    setSubmittedRef(null);
    setIdempotencyKey(createSellIdempotencyKey());
    startedTrackedRef.current = false;
  };

  const inputClass = (hasError?: boolean) =>
    `mt-1.5 block min-h-11 w-full border-b bg-transparent py-2.5 text-sm text-[#171917] placeholder:text-[#7A7870] focus:outline-none ${
      hasError
        ? 'border-red-600 focus:border-red-700'
        : 'border-[#171917]/25 focus:border-[#171917]'
    }`;

  if (submittedRef) {
    const waText = `Hello Gulihar Estates, I just submitted my property details to sell (Reference ${submittedRef}, ${form.propertySubcategory} in ${form.locationGroup}).`;
    return (
      <div
        role="status"
        aria-live="polite"
        data-testid="sell-wizard-success"
        className="border border-[#B79A69]/50 bg-[#F5F2EA] p-8"
      >
        <div className="flex items-start gap-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center border border-[#B79A69] bg-white text-[#B79A69]">
            <Check className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <p className="font-mono text-xs text-[#B79A69] tabular-nums">
              SELL PROPERTY LEAD · {submittedRef}
            </p>
            <h3 className="mt-1 font-serif text-3xl text-[#171917]">
              Property Details Received
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-[#46453F]">
              Thank you, {form.fullName}. Your submission for your{' '}
              <strong>{form.propertySubcategory}</strong> in <strong>{form.locationGroup}</strong>{' '}
              has been privately recorded for our advisory team. Owner contact details are kept
              strictly confidential and are never published publicly.
            </p>
            <p className="mt-2 text-xs text-[#5A5952]">
              Next Step: Sunil Gulihar or Satvik Gulihar will review your property brief and reach
              out to discuss requirements and potential buyer connections.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-4">
              <a
                href={buildWhatsAppUrl(siteContent.whatsappNumber, waText)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-2 bg-[#171917] px-5 py-2.5 text-xs font-medium tracking-[0.08em] text-[#F5F2EA] hover:bg-[#343A31]"
              >
                <MessageCircle className="h-4 w-4 text-[#B79A69]" aria-hidden="true" />
                <span>Discuss on WhatsApp</span>
              </a>
              <button
                type="button"
                onClick={resetWizard}
                className="text-xs font-medium text-[#5A5952] underline underline-offset-4 hover:text-[#171917]"
              >
                Submit another property
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div data-testid="sell-property-wizard">
      {/* Progress Indicator */}
      <nav aria-label="Property Submission Steps" className="mb-8 border-b border-[#171917]/12 pb-6">
        <div className="flex items-center justify-between text-xs text-[#5A5952]">
          <span className="font-mono text-[#B79A69] tabular-nums">STEP 0{step} OF 05</span>
          <span className="font-medium text-[#171917]">{STEPS[step - 1].label}</span>
        </div>
        <div className="mt-3 grid grid-cols-5 gap-2">
          {STEPS.map((s) => {
            const done = s.step < step;
            const current = s.step === step;
            return (
              <div key={s.step}>
                <div
                  className={`h-1 transition-colors ${
                    done || current ? 'bg-[#B79A69]' : 'bg-[#171917]/12'
                  }`}
                />
                <p
                  className={`mt-1.5 hidden text-[11px] sm:block ${
                    current ? 'font-medium text-[#171917]' : 'text-[#7A7870]'
                  }`}
                >
                  {s.step}. {s.label}
                </p>
              </div>
            );
          })}
        </div>
      </nav>

      <form onSubmit={handleSubmit} noValidate className="space-y-6">
        {/* Honeypot bot-trap field ignored by assistive technology and human visitors */}
        <div className="sr-only" aria-hidden="true">
          <label htmlFor="sell-website">Website</label>
          <input
            id="sell-website"
            name="website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={websiteHoneypot}
            onChange={(e) => setWebsiteHoneypot(e.target.value)}
          />
        </div>

        {/* STEP 1: OWNER DETAILS */}
        {step === 1 && (
          <div className="space-y-6">
            <div>
              <h3 className="font-serif text-2xl text-[#171917]">Owner Contact Details</h3>
              <p className="mt-1 text-xs text-[#5A5952]">
                Used strictly for private advisor communication and never displayed publicly.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div>
                <label htmlFor="sell-fullname" className="block text-xs font-medium text-[#5A5952]">
                  Full Name *
                </label>
                <input
                  id="sell-fullname"
                  type="text"
                  required
                  placeholder="Your full name"
                  value={form.fullName}
                  onChange={(e) => updateField('fullName', e.target.value)}
                  className={inputClass(Boolean(errors.fullName))}
                />
                {errors.fullName && (
                  <p role="alert" className="mt-1.5 text-xs text-red-700">
                    {errors.fullName}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="sell-email" className="block text-xs font-medium text-[#5A5952]">
                  Email Address *
                </label>
                <input
                  id="sell-email"
                  type="email"
                  required
                  placeholder="name@example.com"
                  value={form.email}
                  onChange={(e) => updateField('email', e.target.value)}
                  className={inputClass(Boolean(errors.email))}
                />
                {errors.email && (
                  <p role="alert" className="mt-1.5 text-xs text-red-700">
                    {errors.email}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="sell-mobile" className="block text-xs font-medium text-[#5A5952]">
                  Mobile Number *
                </label>
                <input
                  id="sell-mobile"
                  type="tel"
                  required
                  placeholder="+91 98XXX XXXXX"
                  value={form.mobile}
                  onChange={(e) => updateField('mobile', e.target.value)}
                  className={inputClass(Boolean(errors.mobile))}
                />
                {errors.mobile && (
                  <p role="alert" className="mt-1.5 text-xs text-red-700">
                    {errors.mobile}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="sell-whatsapp" className="block text-xs font-medium text-[#5A5952]">
                  WhatsApp Number (optional if same as mobile)
                </label>
                <input
                  id="sell-whatsapp"
                  type="tel"
                  placeholder="+91 98XXX XXXXX"
                  value={form.whatsapp}
                  onChange={(e) => updateField('whatsapp', e.target.value)}
                  className={inputClass(Boolean(errors.whatsapp))}
                />
                {errors.whatsapp && (
                  <p role="alert" className="mt-1.5 text-xs text-red-700">
                    {errors.whatsapp}
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* STEP 2: PROPERTY INFORMATION */}
        {step === 2 && (
          <div className="space-y-6">
            <div>
              <h3 className="font-serif text-2xl text-[#171917]">Property Information</h3>
              <p className="mt-1 text-xs text-[#5A5952]">
                Specify category, subcategory, NCR location, address, and dimensions.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div>
                <label htmlFor="sell-cat" className="block text-xs font-medium text-[#5A5952]">
                  Property Category *
                </label>
                <select
                  id="sell-cat"
                  value={form.propertyCategory}
                  onChange={(e) => updateField('propertyCategory', e.target.value)}
                  className={inputClass(Boolean(errors.propertyCategory))}
                >
                  {Object.keys(categoryMap).map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="sell-subcat" className="block text-xs font-medium text-[#5A5952]">
                  Property Subcategory *
                </label>
                <select
                  id="sell-subcat"
                  value={form.propertySubcategory}
                  onChange={(e) => updateField('propertySubcategory', e.target.value)}
                  className={inputClass(Boolean(errors.propertySubcategory))}
                >
                  {subOptions.map((sub) => (
                    <option key={sub} value={sub}>
                      {sub}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="sell-location" className="block text-xs font-medium text-[#5A5952]">
                  Property Location *
                </label>
                <select
                  id="sell-location"
                  value={form.locationGroup}
                  onChange={(e) => updateField('locationGroup', e.target.value)}
                  className={inputClass(Boolean(errors.locationGroup))}
                >
                  {activeLocations.map((loc) => (
                    <option key={loc.id} value={loc.name}>
                      {loc.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="sell-address" className="block text-xs font-medium text-[#5A5952]">
                  Complete Address / Sector *
                </label>
                <input
                  id="sell-address"
                  type="text"
                  placeholder="e.g. Sector 15, Faridabad or Sector 150, Noida"
                  value={form.completeAddress}
                  onChange={(e) => updateField('completeAddress', e.target.value)}
                  className={inputClass(Boolean(errors.completeAddress))}
                />
                {errors.completeAddress && (
                  <p role="alert" className="mt-1.5 text-xs text-red-700">
                    {errors.completeAddress}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="sell-area" className="block text-xs font-medium text-[#5A5952]">
                  Property Size / Area *
                </label>
                <input
                  id="sell-area"
                  type="number"
                  min={1}
                  placeholder="e.g. 3200"
                  value={form.areaValue}
                  onChange={(e) => updateField('areaValue', e.target.value)}
                  className={`${inputClass(Boolean(errors.areaValue))} tabular-nums`}
                />
                {errors.areaValue && (
                  <p role="alert" className="mt-1.5 text-xs text-red-700">
                    {errors.areaValue}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="sell-unit" className="block text-xs font-medium text-[#5A5952]">
                  Unit of Measurement *
                </label>
                <select
                  id="sell-unit"
                  value={form.areaUnit}
                  onChange={(e) => updateField('areaUnit', e.target.value)}
                  className={inputClass()}
                >
                  {AREA_UNITS.map((unit) => (
                    <option key={unit} value={unit}>
                      {unit}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: SELLING INFORMATION */}
        {step === 3 && (
          <div className="space-y-6">
            <div>
              <h3 className="font-serif text-2xl text-[#171917]">Selling Information</h3>
              <p className="mt-1 text-xs text-[#5A5952]">
                Share your indicative price expectations, ownership nature, and property highlights.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div>
                <label htmlFor="sell-price" className="block text-xs font-medium text-[#5A5952]">
                  Expected Selling Price *
                </label>
                <input
                  id="sell-price"
                  type="text"
                  placeholder="e.g. INR 4.8 Cr"
                  value={form.expectedPrice}
                  onChange={(e) => updateField('expectedPrice', e.target.value)}
                  className={inputClass(Boolean(errors.expectedPrice))}
                />
                {errors.expectedPrice && (
                  <p role="alert" className="mt-1.5 text-xs text-red-700">
                    {errors.expectedPrice}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="sell-ownership" className="block text-xs font-medium text-[#5A5952]">
                  Ownership Type *
                </label>
                <select
                  id="sell-ownership"
                  value={form.ownershipType}
                  onChange={(e) => updateField('ownershipType', e.target.value)}
                  className={inputClass(Boolean(errors.ownershipType))}
                >
                  {OWNERSHIP_TYPES.map((own) => (
                    <option key={own} value={own}>
                      {own}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="sell-status" className="block text-xs font-medium text-[#5A5952]">
                  Current Property Status *
                </label>
                <select
                  id="sell-status"
                  value={form.currentStatus}
                  onChange={(e) => updateField('currentStatus', e.target.value)}
                  className={inputClass(Boolean(errors.currentStatus))}
                >
                  {STATUS_OPTIONS.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="sell-desc" className="block text-xs font-medium text-[#5A5952]">
                  Property Description *
                </label>
                <textarea
                  id="sell-desc"
                  rows={4}
                  placeholder="Describe layout, facing, road width, parking, renovations, or tenancy details..."
                  value={form.propertyDescription}
                  onChange={(e) => updateField('propertyDescription', e.target.value)}
                  className={inputClass(Boolean(errors.propertyDescription))}
                />
                {errors.propertyDescription && (
                  <p role="alert" className="mt-1.5 text-xs text-red-700">
                    {errors.propertyDescription}
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* STEP 4: UPLOADS */}
        {step === 4 && (
          <div className="space-y-6">
            <div>
              <h3 className="font-serif text-2xl text-[#171917]">
                Property Images &amp; Optional Documents
              </h3>
              <p className="mt-1 text-xs text-[#5A5952]">
                Optional: attach reference photographs or floor plans to help our team understand
                your property before calling.
              </p>
            </div>

            <div className="space-y-5">
              <div>
                <label
                  htmlFor="sell-images-input"
                  className="block text-xs font-medium text-[#5A5952]"
                >
                  Property Images (Optional, up to 6 images)
                </label>
                <label
                  htmlFor="sell-images-input"
                  className="mt-2 flex cursor-pointer items-center justify-center gap-3 border border-dashed border-[#171917]/30 bg-[#F5F2EA]/60 px-6 py-8 text-xs text-[#5A5952] transition-colors hover:border-[#B79A69]"
                >
                  <Upload className="h-4 w-4 text-[#B79A69]" aria-hidden="true" />
                  <span>Select property photographs (JPG, PNG, WebP)</span>
                  <input
                    id="sell-images-input"
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleImageUpload}
                    className="sr-only"
                  />
                </label>

                {uploadNotice && (
                  <p role="alert" className="mt-2 text-xs font-medium text-amber-800">
                    {uploadNotice}
                  </p>
                )}

                {images.length > 0 && (
                  <div className="mt-4 grid grid-cols-3 gap-3">
                    {images.map((img, idx) => (
                      <div key={`${img.name}-${idx}`} className="relative border border-[#171917]/15">
                        <img
                          src={img.previewUrl}
                          alt={img.name}
                          className="h-24 w-full object-cover"
                        />
                        <button
                          type="button"
                          aria-label={`Remove ${img.name}`}
                          onClick={() => handleRemoveImage(idx)}
                          className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center bg-[#171917]/85 text-[#F5F2EA]"
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label
                  htmlFor="sell-docs-input"
                  className="block text-xs font-medium text-[#5A5952]"
                >
                  Optional Documents (Floor Plan, Brochure, Layout PDF, stored privately)
                </label>
                <label
                  htmlFor="sell-docs-input"
                  className="mt-2 flex cursor-pointer items-center justify-center gap-3 border border-dashed border-[#171917]/25 px-6 py-6 text-xs text-[#5A5952] transition-colors hover:border-[#B79A69]"
                >
                  <FileText className="h-4 w-4 text-[#B79A69]" aria-hidden="true" />
                  <span>Attach optional supporting documents (PDF, DOC, JPG, max 15 MB)</span>
                  <input
                    id="sell-docs-input"
                    type="file"
                    multiple
                    accept=".pdf,.doc,.docx,image/jpeg,image/png,image/webp"
                    onChange={handleDocUpload}
                    className="sr-only"
                  />
                </label>

                {documents.length > 0 && (
                  <ul className="mt-3 space-y-2 text-xs">
                    {documents.map((docFile, idx) => (
                      <li
                        key={`${docFile.name}-${idx}`}
                        className="flex items-center justify-between border border-[#171917]/12 bg-[#F5F2EA] px-3 py-2"
                      >
                        <span className="truncate text-[#171917]">
                          {docFile.name}{' '}
                          <span className="text-[#7A7870]">
                            ({(docFile.size / (1024 * 1024)).toFixed(2)} MB)
                          </span>
                        </span>
                        <button
                          type="button"
                          aria-label={`Remove document ${docFile.name}`}
                          onClick={() => setDocuments((prev) => prev.filter((_, i) => i !== idx))}
                          className="text-[#5A5952] hover:text-red-700"
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        )}

        {/* STEP 5: CONFIRMATION */}
        {step === 5 && (
          <div className="space-y-6">
            <div>
              <h3 className="font-serif text-2xl text-[#171917]">Review &amp; Confirm</h3>
              <p className="mt-1 text-xs text-[#5A5952]">
                Verify your details before submitting privately to Gulihar Estates. Uploaded files
                are encrypted in private storage accessible only to authorized advisors.
              </p>
            </div>

            <dl className="grid grid-cols-1 gap-4 border border-[#171917]/12 bg-[#F5F2EA] p-5 text-xs sm:grid-cols-2">
              <div>
                <dt className="text-[#7A7870]">Owner Name</dt>
                <dd className="mt-0.5 font-medium text-[#171917]">{form.fullName}</dd>
              </div>
              <div>
                <dt className="text-[#7A7870]">Mobile / WhatsApp</dt>
                <dd className="mt-0.5 font-medium text-[#171917] tabular-nums">
                  {form.mobile}
                  {form.whatsapp ? ` · WA: ${form.whatsapp}` : ''}
                </dd>
              </div>
              <div>
                <dt className="text-[#7A7870]">Email</dt>
                <dd className="mt-0.5 font-medium text-[#171917]">{form.email}</dd>
              </div>
              <div>
                <dt className="text-[#7A7870]">Property Type</dt>
                <dd className="mt-0.5 font-medium text-[#171917]">
                  {form.propertyCategory} · {form.propertySubcategory}
                </dd>
              </div>
              <div>
                <dt className="text-[#7A7870]">Location &amp; Address</dt>
                <dd className="mt-0.5 font-medium text-[#171917]">
                  {form.locationGroup}, {form.completeAddress}
                </dd>
              </div>
              <div>
                <dt className="text-[#7A7870]">Size &amp; Expected Price</dt>
                <dd className="mt-0.5 font-medium text-[#171917] tabular-nums">
                  {form.areaValue} {form.areaUnit} · {form.expectedPrice}
                </dd>
              </div>
              <div>
                <dt className="text-[#7A7870]">Ownership &amp; Status</dt>
                <dd className="mt-0.5 font-medium text-[#171917]">
                  {form.ownershipType} · {form.currentStatus}
                </dd>
              </div>
              <div>
                <dt className="text-[#7A7870]">Private Attachments</dt>
                <dd className="mt-0.5 font-medium text-[#171917] tabular-nums">
                  {images.length} image(s), {documents.length} document(s)
                </dd>
              </div>
            </dl>

            <label className="flex cursor-pointer items-start gap-3 text-xs leading-relaxed text-[#46453F]">
              <input
                id="sell-consent"
                type="checkbox"
                checked={form.consentAccepted}
                onChange={(e) => updateField('consentAccepted', e.target.checked)}
                className="mt-1 h-4 w-4 accent-[#171917]"
              />
              <span>
                I confirm that I am authorized to share these property details and consent to
                Gulihar Estates contacting me via phone, WhatsApp, or email to discuss this
                property. I understand that submitting this form does not guarantee a sale, fixed
                timeline, or specific selling price, and my contact details will not be published
                publicly.
              </span>
            </label>
            {errors.consentAccepted && (
              <p role="alert" className="text-xs font-medium text-red-700">
                {errors.consentAccepted}
              </p>
            )}
          </div>
        )}

        {uploadProgress && (
          <div className="border border-[#B79A69]/40 bg-[#F5F2EA] p-4">
            <div className="flex items-center justify-between text-xs text-[#171917]">
              <span>{uploadProgress.label}</span>
              <span className="font-mono tabular-nums">{uploadProgress.percent}%</span>
            </div>
            <div className="mt-2 h-1.5 w-full bg-[#171917]/12">
              <div
                className="h-full bg-[#B79A69] transition-all duration-200"
                style={{ width: `${uploadProgress.percent}%` }}
              />
            </div>
          </div>
        )}

        {submitError && (
          <p role="alert" className="text-xs font-medium text-red-700">
            {submitError}
          </p>
        )}

        {/* Wizard Controls */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#171917]/12 pt-6">
          {step > 1 ? (
            <button
              type="button"
              disabled={submitting}
              onClick={handlePrev}
              className="inline-flex min-h-11 items-center gap-2 border border-[#171917]/25 px-5 py-2.5 text-xs font-medium text-[#171917] hover:bg-[#171917]/5 disabled:opacity-50"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Previous Step</span>
            </button>
          ) : (
            <span className="text-xs text-[#7A7870]">Private &amp; confidential submission</span>
          )}

          {step < 5 ? (
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex min-h-12 items-center gap-2 bg-[#171917] px-7 py-3 text-xs font-medium tracking-[0.08em] text-[#F5F2EA] hover:bg-[#343A31]"
            >
              <span>Continue to {STEPS[step].label}</span>
              <ArrowRight className="h-4 w-4 text-[#B79A69]" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex min-h-12 items-center gap-2 bg-[#171917] px-8 py-3 text-xs font-medium tracking-[0.08em] text-[#F5F2EA] hover:bg-[#343A31] disabled:opacity-60"
            >
              <span>{submitting ? 'Submitting Property...' : 'Submit Property'}</span>
              <ArrowRight className="h-4 w-4 text-[#B79A69]" aria-hidden="true" />
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
