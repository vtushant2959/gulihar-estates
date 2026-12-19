const SITE_URL = 'https://www.guliharestates.in';
const OFFICIAL_LOGO_URL = `${SITE_URL}/images/brand/gulihar-logo-lockup.png?v=2`;

function escapeHtml(input: string): string {
  return String(input || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

interface EmailShellParams {
  preheader: string;
  eyebrow: string;
  heading: string;
  bodyHtml: string;
  referenceId?: string;
}

function renderBrandedEmailShell({
  preheader,
  eyebrow,
  heading,
  bodyHtml,
  referenceId,
}: EmailShellParams): string {
  const safePreheader = escapeHtml(preheader);
  const safeEyebrow = escapeHtml(eyebrow);
  const safeHeading = escapeHtml(heading);
  const safeRef = referenceId ? escapeHtml(referenceId) : '';

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${safeHeading} | Gulihar Estates</title>
  </head>
  <body style="margin:0;padding:0;background-color:#F5F2EA;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#171917;">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${safePreheader}</div>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#F5F2EA;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;background-color:#FFFFFF;border:1px solid #E5DFD2;">
            <tr>
              <td align="center" style="background-color:#002042;padding:28px 24px;border-bottom:2px solid #B79A69;">
                <a href="${SITE_URL}" target="_blank" rel="noopener noreferrer" style="display:inline-block;text-decoration:none;">
                  <img
                    src="${OFFICIAL_LOGO_URL}"
                    alt="Gulihar Estates"
                    width="186"
                    height="94"
                    style="display:block;border:0;outline:none;text-decoration:none;height:auto;max-width:186px;"
                  />
                </a>
              </td>
            </tr>
            <tr>
              <td style="padding:36px 32px 28px 32px;">
                <p style="margin:0 0 10px 0;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#B79A69;font-weight:600;">
                  ${safeEyebrow}
                </p>
                <h1 style="margin:0 0 18px 0;font-family:Georgia,'Times New Roman',serif;font-size:26px;line-height:1.25;font-weight:400;color:#171917;">
                  ${safeHeading}
                </h1>
                ${safeRef ? `<p style="margin:0 0 20px 0;font-size:12px;color:#5A5952;background-color:#F5F2EA;padding:10px 14px;border-left:3px solid #B79A69;">Reference ID: <strong style="color:#171917;">${safeRef}</strong></p>` : ''}
                <div style="font-size:14px;line-height:1.65;color:#3E403B;">
                  ${bodyHtml}
                </div>
              </td>
            </tr>
            <tr>
              <td style="background-color:#171917;padding:24px 32px;color:#C9C2B3;font-size:12px;line-height:1.6;">
                <p style="margin:0 0 6px 0;color:#F5F2EA;font-weight:600;">Gulihar Estates</p>
                <p style="margin:0 0 6px 0;color:#B79A69;font-style:italic;">Spaces That Define Living.</p>
                <p style="margin:0 0 10px 0;">Faridabad, Noida, Delhi, and Delhi NCR | Direct Advisory: +91 9220123800</p>
                <p style="margin:0;font-size:11px;color:#8E8C84;">
                  <a href="${SITE_URL}" style="color:#C9C2B3;text-decoration:underline;">www.guliharestates.in</a>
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

export interface EnquiryEmailPayload {
  referenceId: string;
  fullName: string;
  enquiryType: string;
  location?: string;
  propertyTitle?: string;
}

export function buildEnquiryConfirmationEmail(payload: EnquiryEmailPayload): {
  subject: string;
  html: string;
} {
  const safeName = escapeHtml(payload.fullName);
  const safeType = escapeHtml(payload.enquiryType);
  const safeLocation = payload.location ? escapeHtml(payload.location) : 'Delhi NCR';
  const safeProperty = payload.propertyTitle ? escapeHtml(payload.propertyTitle) : '';

  const bodyHtml = `
    <p style="margin:0 0 14px 0;">Dear ${safeName},</p>
    <p style="margin:0 0 14px 0;">
      Thank you for reaching out to Gulihar Estates. Your ${safeType.toLowerCase()} inquiry${safeProperty ? ` regarding <strong>${safeProperty}</strong>` : ''} for ${safeLocation} has been received by our advisory desk.
    </p>
    <p style="margin:0 0 14px 0;">
      A principal advisor will review your requirement and connect with you directly to discuss relevant opportunities and schedule a private consultation.
    </p>
    <p style="margin:20px 0 0 0;">
      For immediate assistance, please call or message us on WhatsApp at <strong>+91 9220123800</strong>.
    </p>
  `;

  return {
    subject: `Enquiry Received (${payload.referenceId}) | Gulihar Estates`,
    html: renderBrandedEmailShell({
      preheader: `Thank you for contacting Gulihar Estates. Reference ${payload.referenceId}.`,
      eyebrow: 'Private Advisory Acknowledgement',
      heading: 'We Have Received Your Enquiry',
      referenceId: payload.referenceId,
      bodyHtml,
    }),
  };
}

export interface SellMandateEmailPayload {
  referenceId: string;
  ownerName: string;
  propertyCategory: string;
  locationGroup: string;
  purpose: string;
}

export function buildSellPropertyMandateEmail(payload: SellMandateEmailPayload): {
  subject: string;
  html: string;
} {
  const safeName = escapeHtml(payload.ownerName);
  const safeCategory = escapeHtml(payload.propertyCategory);
  const safeLocation = escapeHtml(payload.locationGroup);
  const safePurpose = escapeHtml(payload.purpose);

  const bodyHtml = `
    <p style="margin:0 0 14px 0;">Dear ${safeName},</p>
    <p style="margin:0 0 14px 0;">
      Thank you for entrusting Gulihar Estates with your <strong>${safeCategory}</strong> (${safePurpose}) submission in <strong>${safeLocation}</strong>.
    </p>
    <p style="margin:0 0 14px 0;">
      All property details and uploaded supporting records are stored confidentially for internal review by our principals. We will contact you shortly to discuss positioning, valuation guidance, and next steps.
    </p>
    <p style="margin:20px 0 0 0;">
      Direct Advisory Desk: <strong>+91 9220123800</strong>
    </p>
  `;

  return {
    subject: `Property Representation Mandate Received (${payload.referenceId}) | Gulihar Estates`,
    html: renderBrandedEmailShell({
      preheader: `Your property submission (${payload.referenceId}) has been logged confidentially.`,
      eyebrow: 'Owner Representation Desk',
      heading: 'Your Property Submission Is Under Review',
      referenceId: payload.referenceId,
      bodyHtml,
    }),
  };
}
