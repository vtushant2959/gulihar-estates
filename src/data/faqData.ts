import type { PropertyCategory } from '../types/index.ts';

export interface FaqEntry {
  question: string;
  answer: string;
}

export const LOCATION_FAQS: Record<string, FaqEntry[]> = {
  faridabad: [
    {
      question: 'Which property formats does Gulihar Estates advise on in Faridabad?',
      answer:
        'Gulihar Estates advises on independent builder floors, freehold residential plots, gated flats, Shop-Cum-Office (SCO) bays, retail shops, industrial plots, warehouses, and peripheral agricultural land across Faridabad and Greater Faridabad.',
    },
    {
      question: 'How should buyers approach property verification in Faridabad?',
      answer:
        'Buyers should verify title chains, HSVP or municipal allotment records, sanctioned building plans, occupation certificates where applicable, and society transfer norms through qualified legal counsel before signing an agreement.',
    },
    {
      question: 'Can property owners in Faridabad list discreetly with Gulihar Estates?',
      answer:
        'Yes. Owners can submit property details confidentially through the Sell Your Property page or speak directly with Sunil Gulihar and Satvik Gulihar at +91 9220123800.',
    },
  ],
  noida: [
    {
      question: 'What types of real estate opportunities are covered in Noida?',
      answer:
        'Our Noida advisory covers residential flats, freehold plots, independent floors, commercial shops, studio apartments, and leasing opportunities across established sectors and Noida Expressway corridors.',
    },
    {
      question: 'What key checks apply when evaluating properties in Noida?',
      answer:
        'Depending on the sector and format, buyers typically review Noida Authority lease or allotment records, RERA registration details for developer projects, possession documentation, and transfer memorandum requirements with independent legal advisors.',
    },
    {
      question: 'Does Gulihar Estates assist with both buying and leasing in Noida?',
      answer:
        'Yes. We assist families, businesses, and property owners with residential purchases, commercial space acquisition, and structured residential or commercial leasing across Noida.',
    },
  ],
  delhi: [
    {
      question: 'What property segments does Gulihar Estates serve in Delhi?',
      answer:
        'We advise buyers, sellers, and tenants on independent builder floors, residential homes, commercial retail spaces, office floors, and leasing across South Delhi and wider Delhi locations.',
    },
    {
      question: 'What documentation should be reviewed for freehold builder floors in Delhi?',
      answer:
        'Key checks generally include the registered conveyance deed or sale deed chain, sanctioned municipal building plans, completion or regularization records where applicable, and mutation entries verified by independent legal counsel.',
    },
    {
      question: 'Can I compare Delhi options alongside Faridabad and Noida?',
      answer:
        'Yes. Because Gulihar Estates advises across Delhi NCR, our team helps clients evaluate space efficiency, commute corridors, and budget allocation across Delhi, Faridabad, and Noida side by side.',
    },
  ],
  'other-locations': [
    {
      question: 'Which wider Delhi NCR markets does Gulihar Estates cover beyond Faridabad, Noida, and Delhi?',
      answer:
        'We handle residential, commercial, industrial, warehousing, and land mandates across Greater Noida, Yamuna Expressway corridors, Gurugram border belts, and emerging NCR hubs.',
    },
    {
      question: 'How do I enquire about an off-market or custom NCR requirement?',
      answer:
        'Share your preferred corridor, asset category, size, and indicative budget via the consultation form or call +91 9220123800 so our principals can review relevant options.',
    },
  ],
};

export const CATEGORY_FAQS: Record<PropertyCategory, FaqEntry[]> = {
  Residential: [
    {
      question: 'What residential categories does Gulihar Estates advise on?',
      answer:
        'Our residential portfolio is structured around Independent Builder Floors, freehold Residential Plots, and Flats across Faridabad, Noida, Delhi, and wider NCR.',
    },
    {
      question: 'Can I compare residential options across Faridabad, Noida, and Delhi together?',
      answer:
        'Yes. Use the location selector above to compare specifications across cities or speak directly with our team for a curated shortlist.',
    },
    {
      question: 'How are site visits coordinated for shortlisted residential properties?',
      answer:
        'Once your location, layout, and budget preferences are clear, our team schedules structured site inspections and shares practical orientation details for each shortlisted sector.',
    },
  ],
  Commercial: [
    {
      question: 'What commercial formats are covered under Gulihar Estates?',
      answer:
        'We advise on SCO (Shop-Cum-Office) developments, high-street retail Shops, and commercial Studio Apartments for buying, renting, and leasing across NCR.',
    },
    {
      question: 'Are commercial studio apartments available for both purchase and lease?',
      answer:
        'Yes. Use the Buy / Rent / Lease filter to narrow commercial studio apartments, shops, and SCO bays by your intended transaction type.',
    },
    {
      question: 'What practical factors matter when evaluating SCO and retail spaces?',
      answer:
        'Key factors include frontage visibility, parking provision, catchment density, floor-plate flexibility, power load, and verified commercial zoning permissions.',
    },
  ],
  Industrial: [
    {
      question: 'Which industrial asset formats do you cover?',
      answer:
        'We advise on operational Industrial Properties, approved Industrial Plots, and logistics Warehouses across Faridabad, Noida, and wider NCR corridors.',
    },
    {
      question: 'What practical factors are reviewed during industrial selection?',
      answer:
        'Clear eave height, floor loading grade, dock access, power infrastructure, approach road widths, statutory industrial zoning, and highway freight connectivity.',
    },
  ],
  'Agricultural Land': [
    {
      question: 'How does Gulihar Estates approach agricultural land consultations?',
      answer:
        'We coordinate site inspections and straightforward discussions on location, road approach, and acreage while recommending independent legal verification of all revenue and land-use records.',
    },
    {
      question: 'Does Gulihar Estates guarantee CLU or land-use conversion on agricultural land?',
      answer:
        'No. Gulihar Estates makes no legal, zoning, CLU, or agricultural conversion guarantees. Buyers and landowners must verify jamabandi or khatauni records, title chains, and state regulations through independent legal counsel.',
    },
    {
      question: 'Can landowners list agricultural acreage confidentially?',
      answer:
        'Yes. Landowners can submit acreage details privately via our Sell Your Property form or discuss their mandate directly with Sunil Gulihar and Satvik Gulihar.',
    },
  ],
  'Other Land & Plots': [
    {
      question: 'What types of land fall under Other Land & Plots?',
      answer:
        'Non-agricultural investment plots, commercial land parcels, and strategic freehold holdings across Faridabad, Noida, Delhi, and wider NCR corridors.',
    },
    {
      question: 'What due diligence is recommended before purchasing investment land?',
      answer:
        'Independent verification of title deeds, demarcation boundaries, master plan zoning, approach road rights, and encumbrance certificates through qualified legal counsel.',
    },
  ],
  Rental: [
    {
      question: 'Do you support residential, commercial, and industrial leasing?',
      answer:
        'Yes. We advise tenants and property owners across Residential Rentals, Commercial Rentals, and Industrial Rentals throughout Delhi NCR.',
    },
    {
      question: 'What lease terms are typically discussed during commercial or industrial rentals?',
      answer:
        'Lease tenure, lock-in period, fit-out window, security deposit, escalation clauses, maintenance responsibilities, and permitted usage terms.',
    },
  ],
};

/**
 * Generates a valid Schema.org FAQPage JSON-LD object for AEO and rich search answers.
 */
export function buildFaqPageJsonLd(entries: FaqEntry[]) {
  const validEntries = entries.filter(
    (item) => item.question.trim().length > 0 && item.answer.trim().length > 0
  );
  if (validEntries.length === 0) return null;

  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: validEntries.map((item) => ({
      '@type': 'Question',
      name: item.question.trim(),
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer.trim(),
      },
    })),
  };
}
