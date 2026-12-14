import { Link } from 'react-router-dom';
import { usePageSeo } from '../../hooks/usePageSeo';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';

interface LegalDocProps {
  title: string;
  subtitle: string;
  seoDescription: string;
  sections: { heading: string; body: string[] }[];
}

function LegalDocument({ title, subtitle, seoDescription, sections }: LegalDocProps) {
  usePageSeo({
    title: `${title} | Gulihar Estates`,
    description: seoDescription,
  });

  return (
    <div className="bg-[#F5F2EA] pb-24 pt-28 lg:pt-36">
      <div className="mx-auto max-w-4xl px-6 lg:px-12">
        <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: title }]} />
        <header className="border-b border-[#171917]/12 pb-8">
          <p className="text-xs font-medium tracking-[0.16em] text-[#B79A69]">LEGAL &amp; GOVERNANCE</p>
          <h1 className="mt-3 font-serif text-4xl font-normal text-[#171917] sm:text-5xl">
            {title}
          </h1>
          <p className="mt-3 text-sm text-[#5A5952]">{subtitle}</p>
        </header>

        <div className="mt-10 space-y-10 text-sm leading-[1.85] text-[#3F413D]">
          {sections.map((sec) => (
            <section key={sec.heading}>
              <h2 className="font-serif text-2xl font-normal text-[#171917]">{sec.heading}</h2>
              <div className="mt-3 space-y-3">
                {sec.body.map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </div>
            </section>
          ))}
        </div>

        <div className="mt-14 border-t border-[#171917]/12 pt-8 text-xs text-[#5A5952]">
          Questions regarding these policies?{' '}
          <Link to="/contact" className="text-[#171917] underline underline-offset-4">
            Contact Gulihar Estates
          </Link>
          .
        </div>
      </div>
    </div>
  );
}

export function PrivacyPolicyPage() {
  return (
    <LegalDocument
      title="Privacy Policy"
      subtitle="How Gulihar Estates handles enquiry information shared through this website."
      seoDescription="Privacy Policy for Gulihar Estates explaining enquiry data collection, usage, and contact preferences."
      sections={[
        {
          heading: '1. Information You Provide',
          body: [
            'When you submit an enquiry, property consultation brief, or owner listing form on Gulihar Estates, you voluntarily provide details such as your full name, phone number, email address, preferred location, budget range, and message.',
            'We use this information solely to respond to your request, arrange requested property discussions, and coordinate advisory assistance.',
          ],
        },
        {
          heading: '2. Confidentiality & Third-Party Sharing',
          body: [
            'Gulihar Estates respects client discretion. We do not sell personal contact records to third-party telemarketers or data brokers.',
            'Information may be shared only where reasonably necessary to coordinate a property viewing or transaction with your awareness, or where required by applicable law.',
          ],
        },
        {
          heading: '3. Local Storage & Technical Preferences',
          body: [
            'This application may store interface and administrative configuration preferences locally in your browser to preserve continuity across sessions.',
            'You may contact us at +91 9220123800 to request deletion or updates to any enquiry details previously submitted.',
          ],
        },
      ]}
    />
  );
}

export function TermsConditionsPage() {
  return (
    <LegalDocument
      title="Terms & Conditions"
      subtitle="General terms governing use of the Gulihar Estates digital platform and advisory communications."
      seoDescription="Terms and Conditions for using the Gulihar Estates real estate discovery website."
      sections={[
        {
          heading: '1. Informational Purpose',
          body: [
            'All editorial content, neighborhood commentary, and property specifications presented on this website are provided for general informational purposes to assist prospective buyers, sellers, tenants, and investors in initiating a consultation with Gulihar Estates.',
            'Nothing on this website constitutes a binding offer, legal advice, financial advice, or an automatic representation of transaction terms.',
          ],
        },
        {
          heading: '2. Independent Verification',
          body: [
            'Before entering any sale agreement, lease deed, or financial commitment, all parties are advised to independently verify property titles, sanctioned building plans, municipal approvals, area measurements, and applicable statutory regulations through qualified legal and technical advisors.',
          ],
        },
        {
          heading: '3. Intellectual Property',
          body: [
            'The Gulihar Estates name, editorial copy, design structure, and presentation on this website may not be reproduced or redistributed for commercial use without prior written permission.',
          ],
        },
      ]}
    />
  );
}

export function PropertyDisclaimerPage() {
  return (
    <LegalDocument
      title="Property Disclaimer"
      subtitle="Important transparency notice regarding portfolio listings, indicative figures, and visual representations."
      seoDescription="Property Disclaimer for Gulihar Estates covering sample portfolio references, indicative pricing, and verification standards."
      sections={[
        {
          heading: '1. Illustrative Portfolio & Sample Inventory Notice',
          body: [
            'Property entries marked as illustrative or sample references within this platform are presented to illustrate residential, commercial, industrial, agricultural land, other land, and rental property archetypes across Faridabad, Noida, Delhi, and Delhi NCR. They do not represent confirmed active offers for sale or lease unless explicitly verified in writing by Gulihar Estates.',
            'Live market availability, pricing, floor configurations, and owner terms change frequently. Always contact Gulihar Estates directly at +91 9220123800 to confirm current verified options.',
          ],
        },
        {
          heading: '2. Agricultural Land, Zoning & Regulatory Verification',
          body: [
            'Information relating to agricultural land, land parcels, and plots is shared strictly for initial orientation. Gulihar Estates makes no guarantees regarding revenue title status, zoning regulations, land-use conversion (CLU), or future development permissions. Independent verification with qualified legal and revenue advisors is essential prior to any commitment.',
          ],
        },
        {
          heading: '3. No Guarantee of Sale, Pricing, or Investment Returns',
          body: [
            'Gulihar Estates does not guarantee a sale, specific sale price, fixed selling timeline, rental yields, or future capital appreciation. All real estate acquisition, sale, and leasing decisions involve market risk and should align with independent financial and legal evaluation.',
          ],
        },
      ]}
    />
  );
}

export function CookiePolicyPage() {
  return (
    <LegalDocument
      title="Cookie Policy"
      subtitle="How Gulihar Estates uses browser storage, technical cookies, and privacy-conscious analytics."
      seoDescription="Cookie Policy for Gulihar Estates explaining essential session storage, security protection tokens, and analytics preferences."
      sections={[
        {
          heading: '1. Essential Technical Storage & Security',
          body: [
            'Gulihar Estates uses essential browser storage and security mechanisms required for reliable navigation, form submission protection, and authenticated administration workflows.',
            'Security services such as Firebase Authentication (for authorized administrators only) and Firebase App Check may store short-lived tokens in your browser to protect public enquiry endpoints from automated abuse.',
          ],
        },
        {
          heading: '2. Privacy-Conscious Analytics',
          body: [
            'Where Firebase Analytics or Google Analytics measurement is enabled on production domains, aggregated usage events such as page views, location filter selections, and enquiry confirmation counts may be collected to improve property discovery.',
            'Gulihar Estates strips personal contact fields such as names, phone numbers, email addresses, and street addresses prior to recording analytics events.',
          ],
        },
        {
          heading: '3. Managing Browser Preferences',
          body: [
            'You can clear or restrict cookies and local browser storage at any time through your web browser privacy settings. Disabling essential browser storage will not prevent you from browsing public property pages or calling Gulihar Estates directly at +91 9220123800.',
          ],
        },
      ]}
    />
  );
}

