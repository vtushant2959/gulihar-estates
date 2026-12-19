import { escapeHtml } from './security.ts';

const SITE_URL = 'https://www.guliharestates.in';
const ADMIN_URL = 'https://www.guliharestates.in/admin';
const LOGO_URL = `${SITE_URL}/images/brand/gulihar-logo-lockup.png?v=2`;
const CONTACT_DISPLAY = '+91 9220123800';
const CONTACT_TEL = 'tel:+919220123800';
const WHATSAPP_DIRECT = 'https://wa.me/919220123800';

export function formatIstTimestamp(date: Date = new Date()): string {
  try {
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(date) + ' IST';
  } catch {
    return date.toISOString();
  }
}

function renderEmailLayout({
  preheader,
  eyebrow,
  heading,
  referenceNumber,
  bodyHtml,
}: {
  preheader: string;
  eyebrow: string;
  heading: string;
  referenceNumber?: string;
  bodyHtml: string;
}): string {
  const safePreheader = escapeHtml(preheader);
  const safeEyebrow = escapeHtml(eyebrow);
  const safeHeading = escapeHtml(heading);
  const safeRef = referenceNumber ? escapeHtml(referenceNumber) : '';

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${safeHeading} | Gulihar Estates</title>
  </head>
  <body style="margin:0;padding:0;background-color:#F5F2EA;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#171917;">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${safePreheader}</div>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#F5F2EA;padding:28px 14px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:620px;background-color:#FFFFFF;border:1px solid #E5DFD2;">
            <tr>
              <td align="center" style="background-color:#002042;padding:28px 24px;border-bottom:2px solid #B79A69;">
                <a href="${SITE_URL}" target="_blank" rel="noopener noreferrer" style="display:inline-block;text-decoration:none;">
                  <img
                    src="${LOGO_URL}"
                    alt="Gulihar Estates"
                    width="186"
                    height="94"
                    style="display:block;border:0;outline:none;text-decoration:none;height:auto;max-width:186px;"
                  />
                </a>
              </td>
            </tr>
            <tr>
              <td style="padding:32px 28px 26px 28px;">
                <p style="margin:0 0 8px 0;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#B79A69;font-weight:600;">
                  ${safeEyebrow}
                </p>
                <h1 style="margin:0 0 18px 0;font-family:Georgia,'Times New Roman',serif;font-size:24px;line-height:1.25;font-weight:400;color:#171917;">
                  ${safeHeading}
                </h1>
                ${
                  safeRef
                    ? `<p style="margin:0 0 20px 0;font-size:12px;color:#5A5952;background-color:#F5F2EA;padding:10px 14px;border-left:3px solid #B79A69;">Reference ID: <strong style="color:#171917;font-family:monospace;">${safeRef}</strong></p>`
                    : ''
                }
                <div style="font-size:14px;line-height:1.65;color:#3E403B;">
                  ${bodyHtml}
                </div>
              </td>
            </tr>
            <tr>
              <td style="background-color:#171917;padding:24px 28px;color:#C9C2B3;font-size:12px;line-height:1.6;">
                <p style="margin:0 0 4px 0;color:#F5F2EA;font-weight:600;">Gulihar Estates</p>
                <p style="margin:0 0 6px 0;color:#B79A69;font-style:italic;">Spaces That Define Living.</p>
                <p style="margin:0 0 10px 0;">Faridabad, Noida, Delhi, and Delhi NCR | Advisory Desk: <a href="${CONTACT_TEL}" style="color:#F5F2EA;text-decoration:none;">${CONTACT_DISPLAY}</a></p>
                <p style="margin:0;font-size:11px;color:#8E8C84;">
                  <a href="${SITE_URL}" style="color:#C9C2B3;text-decoration:underline;">www.guliharestates.in</a>
                  &nbsp;|&nbsp;
                  <a href="${WHATSAPP_DIRECT}" style="color:#C9C2B3;text-decoration:underline;">WhatsApp Advisory</a>
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

function renderKeyValueRows(rows: Array<{ label: string; value?: string }>): string {
  const valid = rows.filter((r) => Boolean(r.value && r.value.trim().length > 0));
  if (valid.length === 0) return '';
  return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border-collapse:collapse;margin:16px 0 20px 0;border:1px solid #EAE5D9;">
    ${valid
      .map(
        (row, idx) => `<tr>
          <td style="padding:9px 12px;width:36%;font-size:12px;font-weight:600;color:#5A5952;background-color:${
            idx % 2 === 0 ? '#FAF8F3' : '#FFFFFF'
          };border-bottom:1px solid #EAE5D9;vertical-align:top;">${escapeHtml(row.label)}</td>
          <td style="padding:9px 12px;font-size:13px;color:#171917;background-color:${
            idx % 2 === 0 ? '#FAF8F3' : '#FFFFFF'
          };border-bottom:1px solid #EAE5D9;vertical-align:top;word-break:break-word;">${escapeHtml(
            row.value
          )}</td>
        </tr>`
      )
      .join('')}
  </table>`;
}

export interface LeadEmailPayload {
  referenceNumber: string;
  leadId: string;
  leadCollection: 'enquiries' | 'sellPropertyLeads';
  fullName: string;
  phone: string;
  email: string;
  enquiryType: string;
  interestedProperty?: string;
  propertyRefId?: string;
  location: string;
  budget: string;
  message: string;
  source: string;
  assignedTo: string;
  submittedAt?: Date;
  attribution?: Record<string, string>;
  consent?: {
    privacyAccepted?: boolean;
    marketingOptIn?: boolean;
  };
  sellDetails?: {
    whatsappNumber?: string;
    propertyCategory?: string;
    propertySubcategory?: string;
    locationGroup?: string;
    completeAddress?: string;
    areaValue?: string;
    areaUnit?: string;
    expectedPrice?: string;
    ownershipType?: string;
    currentStatus?: string;
    imageCount?: number;
    documentCount?: number;
  };
}

export function buildBusinessNotificationEmail(payload: LeadEmailPayload): {
  subject: string;
  html: string;
  text: string;
} {
  const istTime = formatIstTimestamp(payload.submittedAt || new Date());
  const isSellMandate = payload.leadCollection === 'sellPropertyLeads';
  const subjectPrefix = isSellMandate ? 'New Property Owner Mandate' : 'New Property Enquiry';
  const subject = `${subjectPrefix} | Gulihar Estates | ${payload.referenceNumber}`;

  const digitsPhone = payload.phone.replace(/\D/g, '');
  const waDigits =
    digitsPhone.length === 10 ? `91${digitsPhone}` : digitsPhone || '919220123800';

  const coreTable = renderKeyValueRows([
    { label: 'Submitted (IST)', value: istTime },
    { label: 'Category / Intent', value: payload.enquiryType },
    { label: 'Full Name', value: payload.fullName },
    { label: 'Phone Number', value: payload.phone },
    { label: 'Email Address', value: payload.email },
    { label: 'Preferred Location', value: payload.location },
    { label: isSellMandate ? 'Expected Price' : 'Indicative Budget', value: payload.budget },
    { label: 'Property Referenced', value: payload.interestedProperty || payload.propertyRefId || '' },
    { label: 'Assigned Principal', value: payload.assignedTo },
    { label: 'Source Page', value: payload.source },
    {
      label: 'Consent Recorded',
      value: `Privacy Policy: ${payload.consent?.privacyAccepted !== false ? 'Yes' : 'No'} | Marketing Updates: ${
        payload.consent?.marketingOptIn ? 'Yes' : 'No'
      }`,
    },
  ]);

  const sellTable = payload.sellDetails
    ? `<p style="margin:18px 0 6px 0;font-size:11px;letter-spacing:1.5px;text-transform:uppercase;color:#B79A69;font-weight:600;">Property Owner Details</p>` +
      renderKeyValueRows([
        { label: 'WhatsApp', value: payload.sellDetails.whatsappNumber },
        {
          label: 'Classification',
          value: [payload.sellDetails.propertyCategory, payload.sellDetails.propertySubcategory]
            .filter(Boolean)
            .join(' | '),
        },
        { label: 'City / Sector', value: payload.sellDetails.locationGroup },
        { label: 'Complete Address', value: payload.sellDetails.completeAddress },
        {
          label: 'Measured Area',
          value: [payload.sellDetails.areaValue, payload.sellDetails.areaUnit].filter(Boolean).join(' '),
        },
        { label: 'Ownership Type', value: payload.sellDetails.ownershipType },
        { label: 'Occupancy Status', value: payload.sellDetails.currentStatus },
        {
          label: 'Private Media',
          value: `Photos: ${payload.sellDetails.imageCount || 0} | Ownership Documents: ${
            payload.sellDetails.documentCount || 0
          } (Access securely inside Admin CRM)`,
        },
      ])
    : '';

  const attr = payload.attribution || {};
  const attrRows = renderKeyValueRows([
    { label: 'UTM Source', value: attr.utm_source || attr.firstTouchSource },
    { label: 'UTM Medium', value: attr.utm_medium || attr.firstTouchMedium },
    { label: 'UTM Campaign', value: attr.utm_campaign || attr.firstTouchCampaign },
    { label: 'Ad Click IDs', value: [attr.gclid ? 'Google GCLID' : '', attr.fbclid ? 'Meta FBCLID' : ''].filter(Boolean).join(', ') },
    { label: 'Landing URL', value: attr.landingUrl },
  ]);

  const messageBlock = payload.message
    ? `<div style="margin:14px 0 22px 0;padding:14px 16px;background-color:#FAF8F3;border:1px solid #EAE5D9;">
        <p style="margin:0 0 6px 0;font-size:11px;letter-spacing:1.4px;text-transform:uppercase;color:#7A7870;font-weight:600;">Client Message & Brief</p>
        <p style="margin:0;font-size:13px;color:#171917;white-space:pre-line;">${escapeHtml(payload.message)}</p>
      </div>`
    : '';

  const actionButtons = `
    <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:22px 0 6px 0;">
      <tr>
        <td style="padding:0 8px 8px 0;">
          <a href="tel:${escapeHtml(payload.phone.replace(/[^\d+]/g, ''))}" style="display:inline-block;background-color:#171917;color:#F5F2EA;padding:11px 16px;font-size:12px;font-weight:600;text-decoration:none;">Call Client</a>
        </td>
        <td style="padding:0 8px 8px 0;">
          <a href="https://wa.me/${escapeHtml(waDigits)}" style="display:inline-block;background-color:#B79A69;color:#171917;padding:11px 16px;font-size:12px;font-weight:600;text-decoration:none;">WhatsApp Client</a>
        </td>
        <td style="padding:0 8px 8px 0;">
          <a href="mailto:${escapeHtml(payload.email)}" style="display:inline-block;border:1px solid #171917;color:#171917;padding:10px 15px;font-size:12px;font-weight:600;text-decoration:none;">Reply by Email</a>
        </td>
        <td style="padding:0 0 8px 0;">
          <a href="${ADMIN_URL}" style="display:inline-block;border:1px solid #B79A69;color:#171917;padding:10px 15px;font-size:12px;font-weight:600;text-decoration:none;">Open Admin CRM</a>
        </td>
      </tr>
    </table>`;

  const bodyHtml = `
    <p style="margin:0 0 12px 0;">A new client ${
      isSellMandate ? 'property representation mandate' : 'property enquiry'
    } has been saved to the Gulihar Estates CRM.</p>
    ${coreTable}
    ${messageBlock}
    ${sellTable}
    ${attrRows ? `<p style="margin:14px 0 4px 0;font-size:11px;letter-spacing:1.4px;text-transform:uppercase;color:#7A7870;font-weight:600;">Campaign Attribution</p>${attrRows}` : ''}
    ${actionButtons}
  `;

  const text = [
    `${subjectPrefix}: ${payload.referenceNumber}`,
    `Submitted (IST): ${istTime}`,
    `Lead Type: ${payload.enquiryType}`,
    `Name: ${payload.fullName}`,
    `Phone: ${payload.phone}`,
    `Email: ${payload.email}`,
    `Preferred Location: ${payload.location}`,
    `Budget / Price: ${payload.budget}`,
    payload.interestedProperty ? `Property: ${payload.interestedProperty}` : '',
    `Assigned Principal: ${payload.assignedTo}`,
    `Source: ${payload.source}`,
    payload.message ? `Message: ${payload.message}` : '',
    `Open Admin Console: ${ADMIN_URL}`,
  ]
    .filter(Boolean)
    .join('\n');

  return {
    subject,
    html: renderEmailLayout({
      preheader: `${payload.fullName} (${payload.location}) submitted ${payload.referenceNumber}`,
      eyebrow: isSellMandate ? 'Owner Representation Lead' : 'New Advisory Lead',
      heading: isSellMandate ? 'New Sell Property Mandate Received' : 'New Property Enquiry Received',
      referenceNumber: payload.referenceNumber,
      bodyHtml,
    }),
    text,
  };
}

export function buildCustomerAcknowledgementEmail(payload: LeadEmailPayload): {
  subject: string;
  html: string;
  text: string;
} {
  const istTime = formatIstTimestamp(payload.submittedAt || new Date());
  const isSellMandate = payload.leadCollection === 'sellPropertyLeads';
  const subject = `Thank You for Contacting Gulihar Estates | ${payload.referenceNumber}`;

  const summaryTable = renderKeyValueRows([
    { label: 'Reference Number', value: payload.referenceNumber },
    { label: 'Requirement Category', value: payload.enquiryType },
    { label: 'Preferred Location', value: payload.location },
    { label: isSellMandate ? 'Expected Value' : 'Indicative Budget', value: payload.budget },
    { label: 'Submitted On (IST)', value: istTime },
  ]);

  const waMessage = encodeURIComponent(
    `Hello Gulihar Estates, I am following up on my reference ${payload.referenceNumber} regarding ${payload.enquiryType}.`
  );

  const bodyHtml = `
    <p style="margin:0 0 14px 0;">Dear ${escapeHtml(payload.fullName)},</p>
    <p style="margin:0 0 14px 0;">
      Thank you for reaching out to <strong>Gulihar Estates</strong>. Your ${
        isSellMandate ? 'property representation details have' : 'property enquiry has'
      } been recorded securely with our advisory desk.
    </p>
    ${summaryTable}
    <p style="margin:0 0 14px 0;">
      Our principal advisors, <strong>Sunil Gulihar</strong> and <strong>Satvik Gulihar</strong>, review every client brief personally to evaluate micro-market alignment, architectural fit, and shortlisted options before connecting with you directly.
    </p>
    <p style="margin:0 0 18px 0;">
      Should you wish to add further details or speak with our desk immediately, you may reach us directly using the options below:
    </p>
    <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 16px 0;">
      <tr>
        <td style="padding:0 8px 8px 0;">
          <a href="${CONTACT_TEL}" style="display:inline-block;background-color:#171917;color:#F5F2EA;padding:11px 16px;font-size:12px;font-weight:600;text-decoration:none;">Call ${CONTACT_DISPLAY}</a>
        </td>
        <td style="padding:0 8px 8px 0;">
          <a href="${WHATSAPP_DIRECT}?text=${waMessage}" style="display:inline-block;background-color:#B79A69;color:#171917;padding:11px 16px;font-size:12px;font-weight:600;text-decoration:none;">Continue on WhatsApp</a>
        </td>
        <td style="padding:0 0 8px 0;">
          <a href="${SITE_URL}/properties" style="display:inline-block;border:1px solid #171917;color:#171917;padding:10px 15px;font-size:12px;font-weight:600;text-decoration:none;">Explore Properties</a>
        </td>
      </tr>
    </table>
    <p style="margin:0;font-size:12px;color:#7A7870;">
      Warm regards,<br />
      Gulihar Estates Advisory Desk
    </p>
  `;

  const text = [
    `Dear ${payload.fullName},`,
    '',
    `Thank you for contacting Gulihar Estates. Your reference number is ${payload.referenceNumber}.`,
    `Requirement Category: ${payload.enquiryType}`,
    `Preferred Location: ${payload.location}`,
    `Submitted On (IST): ${istTime}`,
    '',
    'Our advisors Sunil Gulihar and Satvik Gulihar will review your requirements and connect with you directly.',
    `Direct Call: ${CONTACT_DISPLAY}`,
    `WhatsApp: ${WHATSAPP_DIRECT}`,
    `Website: ${SITE_URL}`,
  ].join('\n');

  return {
    subject,
    html: renderEmailLayout({
      preheader: `Thank you for contacting Gulihar Estates. Reference ${payload.referenceNumber}.`,
      eyebrow: 'Private Advisory Acknowledgement',
      heading: 'Thank You for Contacting Gulihar Estates',
      referenceNumber: payload.referenceNumber,
      bodyHtml,
    }),
    text,
  };
}

export function buildSmtpDiagnosticEmail(requestedByEmail: string): {
  subject: string;
  html: string;
  text: string;
} {
  const istTime = formatIstTimestamp(new Date());
  const subject = 'SMTP Diagnostics Verification | Gulihar Estates';
  const bodyHtml = `
    <p style="margin:0 0 14px 0;">This is an automated SMTP health verification message triggered from the Gulihar Estates Management Console.</p>
    ${renderKeyValueRows([
      { label: 'Verified At (IST)', value: istTime },
      { label: 'Requested By', value: requestedByEmail || 'SUPER_ADMIN' },
      { label: 'Primary Domain', value: SITE_URL },
      { label: 'Admin Console', value: ADMIN_URL },
    ])}
    <p style="margin:0;font-size:12px;color:#5A5952;">Gmail SMTP SSL/TLS transport delivered this verification message cleanly.</p>
  `;
  const text = `Gulihar Estates SMTP verification succeeded at ${istTime} (requested by ${
    requestedByEmail || 'SUPER_ADMIN'
  }).`;

  return {
    subject,
    html: renderEmailLayout({
      preheader: 'Gulihar Estates Gmail SMTP diagnostic test succeeded.',
      eyebrow: 'System Diagnostics',
      heading: 'SMTP Email Notification Test Verified',
      bodyHtml,
    }),
    text,
  };
}
