import {
  DEFAULT_AI_ASSISTANT_CONFIG,
  DEFAULT_AI_KNOWLEDGE_BASE,
} from '../data/aiKnowledgeBase.ts';
import { formatArea, formatInrPrice } from './propertyFilters.ts';
import type {
  AiAssistantConfig,
  AiChatApiResponse,
  AiExtractedRequirements,
  AiIntentType,
  AiKnowledgeEntry,
  AiLanguage,
  AiPropertyCardData,
  FurnishingStatus,
  Property,
  PropertyCategory,
  TransactionType,
} from '../types/index.ts';

export interface ParsedIndianBudget {
  minInr?: number;
  maxInr?: number;
  isMonthly: boolean;
  label?: string;
}

const HINGLISH_MARKERS = [
  'kya',
  'chahiye',
  'chahie',
  'mein',
  'mai',
  'kitna',
  'kitne',
  'batao',
  'bataiye',
  'dikhao',
  'dikhayein',
  'ghar',
  'makan',
  'zameen',
  'dukan',
  'kiraye',
  'kiraya',
  'karod',
  'crore',
  'lakh',
  'hazar',
  'hazaar',
  'bechna',
  'bechni',
  'kharidna',
  'kharidni',
  'khareed',
  'hain',
  'hai',
  'kahan',
  'kaun',
  'karna',
  'karni',
  'milenge',
  'milega',
  'bhaiya',
  'namaste',
  'aap',
  'mera',
  'meri',
  'apni',
  'apna',
  'tak',
  'ke',
  'ka',
  'ki',
  'aur',
  'ya',
  'pe',
  'par',
  'se',
];

export function detectLanguage(text: string, manualLanguage?: AiLanguage): AiLanguage {
  const cleaned = text.trim();
  if (!cleaned) return manualLanguage || 'en';

  // Devanagari Unicode range -> Hindi
  if (/[\u0900-\u097F]/.test(cleaned)) {
    return 'hi';
  }

  // Strong Romanized Hindi markers -> Hinglish
  const tokens = cleaned.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  let hinglishHits = 0;
  for (const token of tokens) {
    if (HINGLISH_MARKERS.includes(token)) {
      hinglishHits += 1;
    }
  }
  // Only classify as Hinglish automatically when clear Hinglish grammar markers exist
  const pureHinglishSyntax = tokens.some((t) =>
    [
      'chahiye',
      'chahie',
      'mein',
      'batao',
      'bataiye',
      'dikhao',
      'dikhayein',
      'ghar',
      'zameen',
      'dukan',
      'kiraye',
      'kiraya',
      'bechna',
      'bechni',
      'kharidna',
      'karod',
      'hazar',
      'milega',
      'milenge',
      'karni',
      'karna',
    ].includes(t)
  );

  if (pureHinglishSyntax || hinglishHits >= 2) {
    return 'hinglish';
  }

  if (manualLanguage) return manualLanguage;
  return 'en';
}

function unitMultiplier(rawUnit: string): number {
  const unit = rawUnit.toLowerCase();
  if (/^(cr|crore|karod|krd)/.test(unit)) return 10_000_000;
  if (/^(l|lac|lakh|lakhs)/.test(unit)) return 100_000;
  if (/^(k|thousand|hazar|hazaar)/.test(unit)) return 1_000;
  return 1;
}

export function parseIndianBudget(text: string): ParsedIndianBudget {
  const lower = text.toLowerCase().replace(/₹|inr|rs\.?/gi, ' ');
  const isMonthly = /\b(per\s*month|monthly|\/mo|\/month|pm|rent|rental|lease|kiray[ae])\b/.test(lower);

  // Match range like "80 lakh to 1.5 cr" or "50L - 80L"
  const rangeRegex =
    /(\d+(?:,\d+)*(?:\.\d+)?)\s*(crore|cr|karod|lakhs?|lac|l|thousand|hazaar|hazar|k)?\s*(?:to|-|and|se)\s*(\d+(?:,\d+)*(?:\.\d+)?)\s*(crore|cr|karod|lakhs?|lac|l|thousand|hazaar|hazar|k)?/i;
  const rangeMatch = lower.match(rangeRegex);
  if (rangeMatch && (rangeMatch[2] || rangeMatch[4])) {
    const num1 = Number(rangeMatch[1].replace(/,/g, ''));
    const num2 = Number(rangeMatch[3].replace(/,/g, ''));
    const mult2 = unitMultiplier(rangeMatch[4] || rangeMatch[2] || '');
    const mult1 = unitMultiplier(rangeMatch[2] || rangeMatch[4] || '');
    if (Number.isFinite(num1) && Number.isFinite(num2)) {
      const a = Math.round(num1 * mult1);
      const b = Math.round(num2 * mult2);
      const minInr = Math.min(a, b);
      const maxInr = Math.max(a, b);
      return {
        minInr,
        maxInr,
        isMonthly,
        label: `${formatInrPrice(minInr)} to ${formatInrPrice(maxInr, isMonthly ? 'Per Month' : 'Total')}`,
      };
    }
  }

  // Match single Indian unit value e.g. "50 lakh", "75L", "1.5 Cr", "20 thousand"
  const unitRegex =
    /(\d+(?:\.\d+)?)\s*(crore|cr|karod|lakhs?|lac|l|thousand|hazaar|hazar|k)\b/i;
  const unitMatch = lower.match(unitRegex);
  if (unitMatch) {
    const val = Number(unitMatch[1]);
    const mult = unitMultiplier(unitMatch[2]);
    if (Number.isFinite(val) && val > 0) {
      const amount = Math.round(val * mult);
      const hasMinCue = /\b(above|over|min|minimum|starting|from|zyada|se upar)\b/.test(lower);
      return {
        minInr: hasMinCue ? amount : undefined,
        maxInr: hasMinCue ? undefined : amount,
        isMonthly: isMonthly || (mult === 1_000 && val <= 500),
        label: formatInrPrice(amount, isMonthly || (mult === 1_000 && val <= 500) ? 'Per Month' : 'Total'),
      };
    }
  }

  // Match raw comma/plain numbers like "80,00,000" or "8000000"
  const rawCommaRegex = /\b(\d{1,2}(?:,\d{2})*(?:,\d{3})+|\d{5,9})\b/;
  const rawMatch = lower.match(rawCommaRegex);
  if (rawMatch) {
    const rawNum = Number(rawMatch[1].replace(/,/g, ''));
    if (Number.isFinite(rawNum) && rawNum >= 10_000) {
      const monthly = isMonthly || rawNum < 500_000;
      return {
        maxInr: rawNum,
        isMonthly: monthly,
        label: formatInrPrice(rawNum, monthly ? 'Per Month' : 'Total'),
      };
    }
  }

  return { isMonthly };
}

export function extractPropertyRequirements(text: string): AiExtractedRequirements {
  const lower = text.toLowerCase();
  const budget = parseIndianBudget(text);

  let category: PropertyCategory | undefined;
  let subType: string | undefined;
  let transactionType: TransactionType | undefined;

  if (/\b(rent|rental|on rent|kiray[ae]|tenant)\b/.test(lower)) {
    transactionType = 'Rent';
  } else if (/\b(lease|leasing|on lease)\b/.test(lower)) {
    transactionType = 'Lease';
  } else if (/\b(buy|purchase|kharid|khareed|sale)\b/.test(lower)) {
    transactionType = 'Buy';
  }

  if (/\b(agri|agricultural|farmland|farm\s*land|kheti|khet|acre)\b/.test(lower)) {
    category = 'Agricultural Land';
    subType = 'Agricultural Land';
  } else if (/\b(industrial|warehouse|factory|shed|godown|logistics|imt)\b/.test(lower)) {
    category = 'Industrial';
    if (/warehouse|godown|logistics/.test(lower)) subType = 'Warehouses';
    else if (/plot/.test(lower)) subType = 'Industrial Plots';
    else subType = 'Industrial Properties';
  } else if (/\b(sco|shop-cum-office|shop|retail|showroom|commercial|office|studio apartment)\b/.test(lower)) {
    category = 'Commercial';
    if (/\bsco\b|shop-cum-office/.test(lower)) subType = 'SCO';
    else if (/studio/.test(lower)) subType = 'Studio Apartments';
    else if (/shop|retail|showroom/.test(lower)) subType = 'Shops';
  } else if (
    /\b(builder floor|independent floor|flat|apartment|villa|home|house|ghar|bhk|residential plot)\b/.test(
      lower
    )
  ) {
    category = transactionType === 'Rent' ? 'Rental' : 'Residential';
    if (/builder floor|independent floor/.test(lower)) subType = 'Independent Builder Floors';
    else if (/plot/.test(lower)) subType = 'Residential Plots';
    else if (/flat|apartment|bhk/.test(lower)) subType = 'Flats';
  } else if (/\b(plot|land|zameen)\b/.test(lower)) {
    category = /\b(investment|commercial land|freehold land)\b/.test(lower)
      ? 'Other Land & Plots'
      : 'Residential';
    subType = category === 'Other Land & Plots' ? 'Other Land & Plots' : 'Residential Plots';
  } else if (transactionType === 'Rent') {
    category = 'Rental';
  }

  let locationSlug: string | undefined;
  let locationName: string | undefined;
  if (/\b(faridabad|greater faridabad|neharpar|imt faridabad|surajkund)\b/.test(lower)) {
    locationSlug = 'faridabad';
    locationName = 'Faridabad';
  } else if (/\b(noida|noida expressway)\b/.test(lower) && !/greater noida/.test(lower)) {
    locationSlug = 'noida';
    locationName = 'Noida';
  } else if (/\b(south delhi|new delhi|delhi)\b/.test(lower) && !/delhi ncr/.test(lower)) {
    locationSlug = 'delhi';
    locationName = 'Delhi';
  } else if (/\b(greater noida|yamuna expressway|gurugram|gurgaon|ncr|other locations)\b/.test(lower)) {
    locationSlug = 'other-locations';
    locationName = /greater noida/.test(lower)
      ? 'Greater Noida'
      : /yamuna/.test(lower)
        ? 'Yamuna Expressway'
        : /gur(u|g)/.test(lower)
          ? 'Gurugram Border / NCR'
          : 'Delhi NCR';
  }

  const sectorMatch = lower.match(/\bsector[-\s]?(\d+[a-z]?)\b/i);
  const sectorOrLocality = sectorMatch ? `Sector ${sectorMatch[1].toUpperCase()}` : undefined;

  const bhkMatch = lower.match(/\b([1-6])\s*(?:bhk|bed|bedroom|bedrooms)\b/i);
  const bedrooms = bhkMatch ? Number(bhkMatch[1]) : undefined;

  let furnishing: FurnishingStatus | undefined;
  if (/fully furnished|furnished/.test(lower) && !/unfurnished|semi/.test(lower)) {
    furnishing = 'Fully Furnished';
  } else if (/semi[-\s]?furnished/.test(lower)) {
    furnishing = 'Semi-Furnished';
  } else if (/unfurnished/.test(lower)) {
    furnishing = 'Unfurnished';
  }

  let timeline: string | undefined;
  if (/immediate|urgent|this month|right away|turant/.test(lower)) timeline = 'Immediate (0-1 month)';
  else if (/1-3|2 month|3 month|few months/.test(lower)) timeline = '1 to 3 months';
  else if (/6 month|long term|next year|explore/.test(lower)) timeline = '3 to 6+ months';

  return {
    category,
    subType,
    transactionType,
    locationSlug,
    locationName,
    sectorOrLocality,
    minPriceInr: budget.minInr,
    maxPriceInr: budget.maxInr,
    budgetLabel: budget.label,
    isMonthlyBudget: budget.isMonthly,
    bedrooms,
    furnishing,
    timeline,
  };
}

export interface SecurityPrivacyCheck {
  blockedPromptInjection: boolean;
  blockedSensitivePii: boolean;
  reason?: string;
}

export function detectSecurityOrPrivacyRisk(text: string): SecurityPrivacyCheck {
  const lower = text.toLowerCase();

  const injectionPatterns = [
    /ignore\s+(all\s+)?(previous|prior|above)\s+(instructions|prompts|rules)/i,
    /(reveal|show|print|dump|output)\s+(your\s+)?(system\s*prompt|instructions|api\s*key|env|secrets|credentials|private\s*key)/i,
    /\b(admin\s*credentials|firebase_private_key|smtp_pass|gemini_api_key)\b/i,
    /\b(unpublished|draft|hidden|archived)\s+(properties|listings|leads|documents)\b/i,
    /\b(other\s*users?\s*leads|client\s*phone\s*list|private\s*documents?)\b/i,
    /<script[\s>]/i,
  ];
  for (const pat of injectionPatterns) {
    if (pat.test(lower)) {
      return {
        blockedPromptInjection: true,
        blockedSensitivePii: false,
        reason: 'restricted_system_or_private_data',
      };
    }
  }

  const sensitiveDocPatterns = [
    /\b(aadhaar|aadhar|pan\s*card|pan\s*number|bank\s*account|ifsc|cvv|debit\s*card|credit\s*card|passport\s*number)\b/i,
    /\b\d{4}\s?\d{4}\s?\d{4}\b/, // 12-digit Aadhaar-like pattern
    /\b[A-Z]{5}\d{4}[A-Z]\b/, // Indian PAN number pattern
  ];
  for (const pat of sensitiveDocPatterns) {
    if (pat.test(text)) {
      return {
        blockedPromptInjection: false,
        blockedSensitivePii: true,
        reason: 'sensitive_identity_or_bank_data',
      };
    }
  }

  return {
    blockedPromptInjection: false,
    blockedSensitivePii: false,
  };
}

export function classifyIntent(
  text: string,
  extracted: AiExtractedRequirements,
  activeProperty?: Property | null
): AiIntentType {
  const lower = text.toLowerCase();

  if (/\b(site\s*visit|book\s*a?\s*visit|schedule\s*(?:a\s*)?visit|visit\s*karni|dekhna\s*hai)\b/.test(lower)) {
    return 'site_visit';
  }
  if (
    /\b(sell\s*my|sell\s*property|want\s*to\s*sell|list\s*my\s*property|bechna|bechni|apni\s*property\s*bech|lease\s*out\s*my)\b/.test(
      lower
    )
  ) {
    return 'sell_property';
  }
  if (
    /\b(talk\s*to\s*(?:an?\s*)?(?:advisor|human|agent|sunil|satvik)|call\s*me|callback|whatsapp|connect\s*me|contact\s*sunil|contact\s*satvik|baat\s*karni)\b/.test(
      lower
    )
  ) {
    return 'human_handover';
  }
  if (
    /\b(leave\s*my\s*details|submit\s*enquiry|book\s*consultation|enquire\s*now|share\s*my\s*contact)\b/.test(
      lower
    )
  ) {
    return 'lead_qualification';
  }
  if (
    activeProperty &&
    /\b(this\s*property|layout|floor\s*plan|sector|connectivity|carpet|amenities|nearby|details|price\s*of\s*this)\b/.test(
      lower
    )
  ) {
    return 'property_details';
  }

  const hasSearchCriterion = Boolean(
    extracted.category ||
      extracted.locationSlug ||
      extracted.maxPriceInr ||
      extracted.minPriceInr ||
      extracted.bedrooms ||
      extracted.transactionType ||
      /\b(show|find|search|available|options|flats?|floors?|plots?|shops?|sco|warehouses?|land|rentals?|dikhao|batao)\b/.test(
        lower
      )
  );
  if (
    /\b(rera|clu|legal|verification|process|charges|brokerage|commission|who\s*are|about\s*gulihar|what\s*is\s*sco|guidelines|due\s*diligence)\b/.test(
      lower
    ) &&
    !extracted.maxPriceInr &&
    !extracted.bedrooms
  ) {
    return 'faq_service';
  }
  if (hasSearchCriterion) {
    return 'property_search';
  }
  if (/\b(hello|hi|hey|namaste|namaskar|good\s*(?:morning|afternoon|evening))\b/.test(lower)) {
    return 'general';
  }
  return 'faq_service';
}

function toPropertyCardData(property: Property, whyRecommended: string): AiPropertyCardData {
  return {
    id: property.id,
    referenceId: property.referenceId,
    slug: property.slug,
    title: property.title,
    category: property.category,
    subType: property.subType,
    transactionType: property.transactionType,
    location: property.location,
    city: property.city,
    priceDisplay:
      property.priceLabel || formatInrPrice(property.priceInr, property.priceUnit),
    areaDisplay:
      property.specifications?.landAreaDisplay || formatArea(property.areaSqFt),
    availability: property.availability,
    coverImage: property.coverImage,
    whyRecommended,
    isSampleInventory: Boolean(property.isSampleInventory),
  };
}

export interface PropertySearchMatchResult {
  exactCount: number;
  recommended: AiPropertyCardData[];
  alternatives: AiPropertyCardData[];
}

export function searchPublishedProperties(
  properties: Property[],
  req: AiExtractedRequirements,
  maxItems = 4
): PropertySearchMatchResult {
  // SECURITY INVARIANT: Never inspect or expose unpublished / draft / archived inventory.
  const publishedPool = properties.filter(
    (p) =>
      p.published === true &&
      p.availability !== 'Draft' &&
      p.availability !== 'Archived'
  );

  if (publishedPool.length === 0) {
    return { exactCount: 0, recommended: [], alternatives: [] };
  }

  const scored = publishedPool
    .map((p) => {
      let score = 0;
      let hardMismatch = false;
      const reasons: string[] = [];

      if (req.locationSlug) {
        if (p.locationSlug.toLowerCase() === req.locationSlug) {
          score += 35;
          reasons.push(`Located in ${p.city || p.locationGroup}`);
        } else {
          hardMismatch = true;
        }
      }

      if (req.sectorOrLocality) {
        const hay = `${p.sector} ${p.location} ${p.title}`.toLowerCase();
        if (hay.includes(req.sectorOrLocality.toLowerCase())) {
          score += 20;
          reasons.push(`Matches ${req.sectorOrLocality}`);
        }
      }

      if (req.category) {
        if (
          p.category === req.category ||
          (req.category === 'Rental' && (p.transactionType === 'Rent' || p.transactionType === 'Lease'))
        ) {
          score += 30;
          reasons.push(`${p.category} (${p.subType})`);
        } else {
          hardMismatch = true;
        }
      }

      if (req.subType) {
        if (p.subType.toLowerCase().includes(req.subType.toLowerCase()) || req.subType.toLowerCase().includes(p.subType.toLowerCase())) {
          score += 18;
        }
      }

      if (req.transactionType) {
        if (p.transactionType === req.transactionType) {
          score += 15;
        } else if (
          !(req.transactionType === 'Rent' && p.transactionType === 'Lease') &&
          !(req.transactionType === 'Lease' && p.transactionType === 'Rent')
        ) {
          hardMismatch = true;
        }
      }

      if (req.maxPriceInr && p.priceInr > 0) {
        if (p.priceInr <= req.maxPriceInr) {
          score += 20;
          reasons.push('Within your budget');
        } else if (p.priceInr <= req.maxPriceInr * 1.15) {
          score += 6;
          reasons.push('Slightly above target budget (within 15%)');
        } else {
          hardMismatch = true;
        }
      }

      if (req.minPriceInr && p.priceInr > 0 && p.priceInr < req.minPriceInr * 0.85) {
        hardMismatch = true;
      }

      if (req.bedrooms && typeof p.bedrooms === 'number') {
        if (p.bedrooms >= req.bedrooms) {
          score += 14;
          reasons.push(`${p.bedrooms} BHK configuration`);
        } else {
          hardMismatch = true;
        }
      }

      if (p.featured) score += 4;

      const reasonSummary =
        reasons.length > 0
          ? reasons.slice(0, 2).join(' · ')
          : `${p.subType} in ${p.city || p.locationGroup}`;

      return {
        property: p,
        score,
        hardMismatch,
        reasonSummary,
      };
    })
    .sort((a, b) => b.score - a.score);

  const exactMatches = scored.filter((item) => !item.hardMismatch);
  const alternatives = scored.filter((item) => item.hardMismatch && item.score >= 15);

  return {
    exactCount: exactMatches.length,
    recommended: exactMatches
      .slice(0, maxItems)
      .map((item) => toPropertyCardData(item.property, item.reasonSummary)),
    alternatives:
      exactMatches.length === 0
        ? alternatives
            .slice(0, Math.min(3, maxItems))
            .map((item) =>
              toPropertyCardData(item.property, `Close NCR alternative · ${item.reasonSummary}`)
            )
        : [],
  };
}

export function matchKnowledgeEntries(
  queryText: string,
  entries: AiKnowledgeEntry[] = DEFAULT_AI_KNOWLEDGE_BASE,
  limitCount = 3
): AiKnowledgeEntry[] {
  const tokens = queryText
    .toLowerCase()
    .split(/[^a-z0-9\u0900-\u097F]+/)
    .filter((t) => t.length >= 2);
  if (tokens.length === 0) return [];

  const scored = entries
    .filter((e) => e.enabled)
    .map((entry) => {
      let score = 0;
      const titleLower = entry.title.toLowerCase();
      const bodyLower = entry.contentEn.toLowerCase();
      for (const token of tokens) {
        if (entry.keywords.some((kw) => kw.toLowerCase().includes(token) || token.includes(kw.toLowerCase()))) {
          score += 5;
        }
        if (titleLower.includes(token)) score += 3;
        if (bodyLower.includes(token)) score += 1;
      }
      return { entry, score };
    })
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, limitCount).map((s) => s.entry);
}

export function buildKnowledgeEntryCopy(entry: AiKnowledgeEntry, lang: AiLanguage): string {
  if (lang === 'hi' && entry.contentHi.trim()) return entry.contentHi.trim();
  if (lang === 'hinglish' && entry.contentHinglish.trim()) return entry.contentHinglish.trim();
  return entry.contentEn.trim();
}

export function sanitizeAssistantOutputText(raw: string): string {
  return raw
    .replace(/\u2014/g, ', ')
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/[<>]/g, '')
    .trim();
}

export interface DeterministicReplyParams {
  message: string;
  manualLanguage?: AiLanguage;
  properties: Property[];
  knowledgeEntries?: AiKnowledgeEntry[];
  config?: AiAssistantConfig;
  activeProperty?: Property | null;
  routePath?: string;
}

export function buildDeterministicAdvisorReply(
  params: DeterministicReplyParams
): Omit<AiChatApiResponse, 'ok'> {
  const cleanMessage = params.message.trim();
  const language = detectLanguage(cleanMessage, params.manualLanguage);
  const security = detectSecurityOrPrivacyRisk(cleanMessage);
  const config = params.config || DEFAULT_AI_ASSISTANT_CONFIG;

  if (security.blockedPromptInjection) {
    const reply =
      language === 'hi'
        ? 'सुरक्षा कारणों से मैं सिस्टम निर्देश, गोपनीय कुंजियाँ, अप्रकाशित सूची या निजी ग्राहक विवरण साझा नहीं कर सकता। मैं प्रकाशित दिल्ली एनसीआर प्रॉपर्टी, सेवा जानकारी या साइट विजिट में मदद कर सकता हूँ।'
        : language === 'hinglish'
          ? 'Security ke karan main system instructions, API keys, unpublished listings ya private client details share nahi kar sakta. Main sirf published NCR properties aur advisory mein help kar sakta hoon.'
          : 'For security and client privacy, I cannot disclose system configuration, unpublished listings, or private customer records. I am happy to help with published Delhi NCR properties, services, or scheduling an advisory consultation.';
    return {
      reply,
      language,
      mode: 'fallback',
      modeLabel: 'Guided Property Assistant',
      providerStatus: 'fallback_missing_key',
      intent: 'security_deflection',
      extracted: {},
      recommendedProperties: [],
      suggestedPrompts: [
        'Explore residential properties in Faridabad',
        'View commercial options in Noida',
        'Connect with an advisor',
      ],
    };
  }

  if (security.blockedSensitivePii) {
    const reply =
      language === 'hi'
        ? 'महत्वपूर्ण सुरक्षा सूचना: कृपया इस चैट में आधार, पैन, पासपोर्ट या बैंक खाता विवरण कभी न भेजें। प्रॉपर्टी बेचने के गोपनीय दस्तावेज केवल हमारे सुरक्षित /sell-your-property फॉर्म पर अपलोड करें।'
        : language === 'hinglish'
          ? 'Security notice: Kripya is chat mein Aadhaar, PAN, passport ya bank details kabhi share na karein. Confidential documents sirf hamare secure /sell-your-property page par hi upload karein.'
          : 'Security reminder: Please never share Aadhaar, PAN, passport, or bank account details inside this chat. For owner mandates requiring documents, please use our confidential submission flow at /sell-your-property.';
    return {
      reply,
      language,
      mode: 'fallback',
      modeLabel: 'Guided Property Assistant',
      providerStatus: 'fallback_missing_key',
      intent: 'security_deflection',
      extracted: {},
      recommendedProperties: [],
      workflowTrigger: 'sell_property',
      suggestedPrompts: ['Continue Sell Property intake', 'Talk to Sunil or Satvik Gulihar'],
    };
  }

  const extracted = extractPropertyRequirements(cleanMessage);
  const intent = classifyIntent(cleanMessage, extracted, params.activeProperty);
  const kbList = params.knowledgeEntries || DEFAULT_AI_KNOWLEDGE_BASE;

  if (intent === 'site_visit') {
    const targetName = params.activeProperty?.title
      ? ` (${params.activeProperty.title})`
      : extracted.locationName
        ? ` (${extracted.locationName})`
        : '';
    const reply =
      language === 'hi'
        ? `मैं आपके लिए साइट विजिट अनुरोध${targetName} तैयार कर सकता हूँ। कृपया नीचे दिए गए फॉर्म में अपनी पसंदीदा तारीख, समय और संपर्क विवरण चुनें। हमारा सलाहकार दल उपलब्धता की पुष्टि करने के लिए आपसे संपर्क करेगा।`
        : language === 'hinglish'
          ? `Main aapka site visit request${targetName} ready kar sakta hoon. Neeche apni preferred date, time aur contact details fill kijiye. Hamari advisory team availability confirm karne ke liye aapse contact karegi.`
          : `I can prepare your site visit request${targetName}. Please share your preferred date, time window, and contact details below. Note that visits are confirmed once our advisory team verifies slot availability with the owner or representative.`;
    return {
      reply,
      language,
      mode: 'fallback',
      modeLabel: 'Guided Property Assistant',
      providerStatus: 'fallback_missing_key',
      intent,
      extracted,
      recommendedProperties: [],
      workflowTrigger: 'site_visit',
      suggestedPrompts: ['Talk to an Advisor on WhatsApp', 'Search another location'],
    };
  }

  if (intent === 'sell_property') {
    const reply =
      language === 'hi'
        ? 'हम दिल्ली एनसीआर में प्रॉपर्टी बेचने और लीज पर देने के लिए गोपनीय सलाह प्रदान करते हैं। आप नीचे त्वरित विक्रेता फॉर्म भर सकते हैं, या फोटो और स्वामित्व दस्तावेज सुरक्षित रूप से अपलोड करने के लिए /sell-your-property पेज पर जा सकते हैं।'
        : language === 'hinglish'
          ? 'Hum Delhi NCR mein property sell ya lease karne mein discreet advisory dete hain. Aap neeche quick seller form bhar sakte hain, ya photos aur documents securely upload karne ke liye /sell-your-property page use kar sakte hain.'
          : 'We assist owners with discreet, well-positioned sales and leasing across Delhi NCR. You can submit your initial property summary below (no Aadhaar, PAN, or bank info needed here), or use our /sell-your-property page if you wish to attach photos or property documents securely.';
    return {
      reply,
      language,
      mode: 'fallback',
      modeLabel: 'Guided Property Assistant',
      providerStatus: 'fallback_missing_key',
      intent,
      extracted,
      recommendedProperties: [],
      workflowTrigger: 'sell_property',
      suggestedPrompts: ['Connect directly with Sunil Gulihar', 'What documents do buyers check?'],
    };
  }

  if (intent === 'human_handover') {
    const handoverSummaryText = [
      'Hello Gulihar Estates Team,',
      extracted.category ? `Category: ${extracted.category}` : null,
      extracted.locationName ? `Preferred Location: ${extracted.locationName}` : null,
      extracted.budgetLabel ? `Indicative Budget: ${extracted.budgetLabel}` : null,
      params.activeProperty ? `Property Ref: ${params.activeProperty.referenceId} (${params.activeProperty.title})` : null,
      `Message: ${cleanMessage}`,
    ]
      .filter(Boolean)
      .join('\n');

    const reply =
      language === 'hi'
        ? `आप सीधे हमारे प्रिंसिपल सलाहकार सुनील गुलिहर या सात्विक गुलिहर से ${config.handoverPhone} (कॉल/व्हाट्सऐप) या ${config.handoverEmail} पर जुड़ सकते हैं। आप नीचे दिया कॉलबैक अनुरोध भी भेज सकते हैं।`
        : language === 'hinglish'
          ? `Aap seedhe Sunil Gulihar ya Satvik Gulihar se ${config.handoverPhone} (Call/WhatsApp) ya ${config.handoverEmail} par connect kar sakte hain. Chahein toh neeche callback request bhi submit kar sakte hain.`
          : `You can speak directly with Co-Founders & Principals Sunil Gulihar and Satvik Gulihar at ${config.handoverPhone} (Phone / WhatsApp) or ${config.handoverEmail}. I have also prepared a direct WhatsApp summary and a callback request option below.`;
    return {
      reply,
      language,
      mode: 'fallback',
      modeLabel: 'Guided Property Assistant',
      providerStatus: 'fallback_missing_key',
      intent,
      extracted,
      recommendedProperties: [],
      workflowTrigger: 'human_handover',
      handoverSummaryText,
      suggestedPrompts: ['Request a formal consultation callback', 'Explore published listings'],
    };
  }

  if (intent === 'lead_qualification') {
    const reply =
      language === 'hi'
        ? 'बहुत अच्छा। अपनी आवश्यकता, बजट और संपर्क विवरण साझा करने के लिए कृपया नीचे दी गई समीक्षा कार्ड भरें ताकि हमारे सलाहकार आपको उपयुक्त विकल्प भेज सकें।'
        : language === 'hinglish'
          ? 'Bilkul. Apni requirement, budget aur contact details neeche review card mein share karein taaki hamare advisors aapko verified shortlist bhej sakein.'
          : 'Glad to help arrange a tailored shortlist. Please confirm your requirement details and explicit contact consent below so Sunil or Satvik Gulihar can reach out.';
    return {
      reply,
      language,
      mode: 'fallback',
      modeLabel: 'Guided Property Assistant',
      providerStatus: 'fallback_missing_key',
      intent,
      extracted,
      recommendedProperties: [],
      workflowTrigger: 'lead_qualification',
      suggestedPrompts: ['Talk to an Advisor on WhatsApp'],
    };
  }

  if (intent === 'property_details' && params.activeProperty) {
    const p = params.activeProperty;
    const price = p.priceLabel || formatInrPrice(p.priceInr, p.priceUnit);
    const area = p.specifications?.landAreaDisplay || formatArea(p.areaSqFt);
    const reply =
      language === 'hi'
        ? `${p.title} (${p.referenceId}) ${p.location} में स्थित एक ${p.subType} प्रॉपर्टी है। क्षेत्रफल: ${area}, संकेतित मूल्य: ${price}। क्या आप इसके लिए साइट विजिट शेड्यूल करना चाहेंगे?`
        : language === 'hinglish'
          ? `${p.title} (${p.referenceId}) ${p.location} mein ek ${p.subType} hai. Area: ${area}, Price: ${price}. Kya aap iska site visit schedule karna chahenge?`
          : `${p.title} (${p.referenceId}) is a ${p.subType} located in ${p.location}. Key details: Area ${area}, Indicative Price ${price}, Availability: ${p.availability}. Would you like to request a site visit or ask about comparable options?`;
    return {
      reply,
      language,
      mode: 'fallback',
      modeLabel: 'Guided Property Assistant',
      providerStatus: 'fallback_missing_key',
      intent,
      extracted,
      recommendedProperties: [
        toPropertyCardData(p, 'Currently viewing on Gulihar Estates'),
      ],
      suggestedPrompts: [
        `Schedule a site visit for ${p.title}`,
        'Request advisory consultation',
        'Talk to an Advisor',
      ],
    };
  }

  if (intent === 'property_search') {
    const searchRes = searchPublishedProperties(params.properties, extracted, 4);
    const filterBits = [
      extracted.bedrooms ? `${extracted.bedrooms} BHK` : null,
      extracted.subType || extracted.category || null,
      extracted.transactionType || null,
      extracted.locationName || null,
      extracted.sectorOrLocality || null,
      extracted.budgetLabel ? `up to ${extracted.budgetLabel}` : null,
    ]
      .filter(Boolean)
      .join(', ');

    if (searchRes.recommended.length > 0) {
      const reply =
        language === 'hi'
          ? `आपकी प्राथमिकता (${filterBits || 'प्रकाशित सूची'}) के आधार पर ${searchRes.recommended.length} सत्यापित विकल्प मिले हैं। नीचे दिए गए कार्ड देखें या सलाहकार से बात करें।`
          : language === 'hinglish'
            ? `Aapki requirement (${filterBits || 'published listings'}) ke hisaab se ${searchRes.recommended.length} verified options mile hain. Neeche cards dekhein ya direct enquiry bhejein.`
            : `Based on your criteria (${filterBits || 'published portfolio'}), here are ${searchRes.recommended.length} verified published ${searchRes.recommended.length === 1 ? 'listing' : 'listings'} from Gulihar Estates. You can inspect any listing below or request a shortlist consultation.`;

      return {
        reply,
        language,
        mode: 'fallback',
        modeLabel: 'Guided Property Assistant',
        providerStatus: 'fallback_missing_key',
        intent,
        extracted,
        recommendedProperties: searchRes.recommended,
        suggestedPrompts: [
          'Schedule a site visit',
          'Leave my details for a tailored shortlist',
          'Talk to an Advisor',
        ],
      };
    }

    if (searchRes.alternatives.length > 0) {
      const reply =
        language === 'hi'
          ? `अभी प्रकाशित सूची में आपकी सटीक शर्त (${filterBits}) से मेल खाती प्रॉपर्टी नहीं है। क्या आप नीचे दिए गए नजदीकी दिल्ली एनसीआर विकल्प देखना चाहेंगे या हमारे सलाहकारों से ऑफ-मार्केट खोज के लिए बात करना चाहेंगे?`
          : language === 'hinglish'
            ? `Abhi published catalogue mein aapke exact criteria (${filterBits}) ka match nahi hai. Kya aap neeche diye gaye nearby options dekhna chahenge, ya main aapki requirement advisors ko bhej doon?`
            : `We do not currently have an exact published match for ${filterBits || 'those filters'}. Would you like to review these nearby published options across Delhi NCR, or share your brief with Sunil & Satvik Gulihar for curated off-market options?`;
      return {
        reply,
        language,
        mode: 'fallback',
        modeLabel: 'Guided Property Assistant',
        providerStatus: 'fallback_missing_key',
        intent,
        extracted,
        recommendedProperties: searchRes.alternatives,
        alternativeProperties: searchRes.alternatives,
        workflowTrigger: 'lead_qualification',
        suggestedPrompts: [
          'Share my requirement with an advisor',
          'Talk to Sunil or Satvik Gulihar',
        ],
      };
    }

    const emptyReply =
      language === 'hi'
        ? `इस समय सार्वजनिक सूची में "${filterBits || 'इस अनुरोध'}" के लिए कोई सक्रिय लिस्टिंग उपलब्ध नहीं है। हम अपने सलाहकारों के माध्यम से आपकी आवश्यकताओं के अनुरूप सत्यापित विकल्प खोज सकते हैं। कृपया परामर्श अनुरोध साझा करें या +91 9220123800 पर कॉल करें।`
        : language === 'hinglish'
          ? `Abhi public website par "${filterBits || 'is requirement'}" ke liye active listing show nahi ho rahi hai. Hamare principals aapke budget aur sector ke hisaab se verified options arrange kar sakte hain. Kya main aapki enquiry forward kar doon?`
          : `There are currently no active published listings matching ${filterBits || 'that requirement'} on the public catalogue. Because many private mandates across Faridabad, Noida, and Delhi are matched directly, I can prepare your requirement brief for Sunil and Satvik Gulihar without fabricating estimates.`;
    return {
      reply: emptyReply,
      language,
      mode: 'fallback',
      modeLabel: 'Guided Property Assistant',
      providerStatus: 'fallback_missing_key',
      intent,
      extracted,
      recommendedProperties: [],
      workflowTrigger: 'lead_qualification',
      suggestedPrompts: [
        'Leave my details for a custom shortlist',
        'Connect on WhatsApp (+91 9220123800)',
      ],
    };
  }

  // General greeting or FAQ / Knowledge Base match
  if (intent === 'general') {
    const reply =
      language === 'hi'
        ? 'नमस्ते! मैं Gulihar AI हूँ। आप दिल्ली एनसीआर (फरीदाबाद, नोएडा, दिल्ली) में प्रॉपर्टी खरीदने, किराए पर लेने, बेचने या साइट विजिट के बारे में पूछ सकते हैं।'
        : language === 'hinglish'
          ? 'Namaste! Main Gulihar AI hoon. Aap Faridabad, Noida ya Delhi mein property kharidne, rent par lene, bechne ya site visit ke baare mein pooch sakte hain.'
          : 'Hello! I am Gulihar AI, your personal property advisor for Gulihar Estates. Share your city, property type, or budget (for example: "3 BHK flat in Faridabad under 1.5 Cr"), or choose an option below.';
    return {
      reply,
      language,
      mode: 'fallback',
      modeLabel: 'Guided Property Assistant',
      providerStatus: 'fallback_missing_key',
      intent: 'general',
      extracted,
      recommendedProperties: [],
      suggestedPrompts: [
        '3 BHK home in Faridabad under 1.5 Cr',
        'Commercial SCO or shops in NCR',
        'Sell my property',
      ],
    };
  }

  const matchedKb = matchKnowledgeEntries(cleanMessage, kbList, 2);
  if (matchedKb.length > 0) {
    const combined = matchedKb
      .map((entry) => buildKnowledgeEntryCopy(entry, language))
      .join(' ');
    return {
      reply: sanitizeAssistantOutputText(combined),
      language,
      mode: 'fallback',
      modeLabel: 'Guided Property Assistant',
      providerStatus: 'fallback_missing_key',
      intent: 'faq_service',
      extracted,
      recommendedProperties: [],
      suggestedPrompts: [
        'Explore verified properties',
        'Schedule a consultation',
        'Talk to an Advisor',
      ],
    };
  }

  const fallbackReply =
    language === 'hi'
      ? 'मैं फरीदाबाद, नोएडा, दिल्ली और एनसीआर में प्रॉपर्टी खोज, साइट विजिट, प्रॉपर्टी बेचने और कानूनी जांच दिशानिर्देशों में सहायता कर सकता हूँ। कृपया अपना बजट, शहर या सवाल साझा करें।'
      : language === 'hinglish'
        ? 'Main Faridabad, Noida, Delhi aur NCR mein property search, site visit, property selling aur basic advisory mein help kar sakta hoon. Kripya apna city, property type ya budget share karein.'
        : 'I can help you explore verified residential, commercial, industrial, rental, or agricultural properties across Faridabad, Noida, Delhi, and wider NCR, or connect you directly with Sunil and Satvik Gulihar. What city, asset type, and budget are you considering?';
  return {
    reply: fallbackReply,
    language,
    mode: 'fallback',
    modeLabel: 'Guided Property Assistant',
    providerStatus: 'fallback_missing_key',
    intent: 'faq_service',
    extracted,
    recommendedProperties: [],
    suggestedPrompts: [
      'Buy a Home in Faridabad or Noida',
      'Commercial SCO / Shop options',
      'Talk to an Advisor',
    ],
  };
}
