import { CATEGORY_FAQS, LOCATION_FAQS } from './faqData.ts';
import { SEED_SITE_CONTENT } from './seedContent.ts';
import type {
  AiAssistantConfig,
  AiContextKey,
  AiKnowledgeEntry,
  AiLanguage,
  Property,
} from '../types/index.ts';

export const DEFAULT_AI_ASSISTANT_CONFIG: AiAssistantConfig = {
  enabled: true,
  assistantName: 'Gulihar AI',
  assistantTagline: 'Your Personal Property Advisor',
  showProactiveWelcome: true,
  welcomeDelayMs: 2800,
  defaultLanguage: 'en',
  enabledLanguages: ['en', 'hi', 'hinglish'],
  animationIntensity: 'standard',
  welcomeMessages: {
    general: {
      en: 'Namaste! Looking to buy, rent, lease, or list a property in Delhi NCR? I can guide you to verified options.',
      hi: 'नमस्ते! क्या आप दिल्ली एनसीआर में प्रॉपर्टी खरीदना, किराए पर लेना या बेचना चाहते हैं? मैं आपकी मदद कर सकता हूँ।',
      hinglish: 'Namaste! Delhi NCR mein ghar, commercial space ya land dekh rahe hain? Main verified options mein help kar sakta hoon.',
    },
    residential: {
      en: 'Exploring homes across Faridabad, Noida, or Delhi? Share your budget and size to see matching residences.',
      hi: 'फरीदाबाद, नोएडा या दिल्ली में घर तलाश रहे हैं? अपना बजट और जरूरत बताएं।',
      hinglish: 'Faridabad, Noida ya Delhi mein ghar chahiye? Apna budget aur BHK bataiye, main options check karta hoon.',
    },
    commercial: {
      en: 'Evaluating SCO spaces, retail shops, or commercial studios? Tell me your corridor and budget.',
      hi: 'SCO, रिटेल शॉप या कमर्शियल स्टूडियो देख रहे हैं? अपनी पसंदीदा लोकेशन और बजट साझा करें।',
      hinglish: 'Commercial SCO, shop ya studio dekh rahe hain? Location aur budget share kijiye.',
    },
    rental: {
      en: 'Looking for a rental home, office, or warehouse in NCR? Share your monthly budget and location.',
      hi: 'किराए के लिए घर, ऑफिस या वेयरहाउस देख रहे हैं? मासिक बजट और क्षेत्र बताएं।',
      hinglish: 'Rent ya lease ke liye property chahiye? Monthly budget aur area bataiye.',
    },
    investment: {
      en: 'Considering long-term plots, commercial assets, or landholdings in NCR? Let us review verified avenues together.',
      hi: 'एनसीआर में रियल एस्टेट निवेश पर विचार कर रहे हैं? आइए उपलब्ध विकल्प और जांच बिंदु देखें।',
      hinglish: 'NCR mein investment property dekh rahe hain? Aaiye verified options aur details review karein.',
    },
    industrial: {
      en: 'Searching for an industrial plot, factory bay, or warehouse in IMT Faridabad or Greater Noida? Ask away.',
      hi: 'आईएमटी फरीदाबाद या ग्रेटर नोएडा में इंडस्ट्रियल प्लॉट या वेयरहाउस तलाश रहे हैं? अपनी आवश्यकता बताएं।',
      hinglish: 'IMT Faridabad ya Greater Noida mein warehouse ya industrial plot chahiye? Details bataiye.',
    },
    agricultural: {
      en: 'Looking into peripheral agricultural landholdings across NCR? I can share current listings and due-diligence guidance.',
      hi: 'कृषि भूमि (Agricultural Land) विकल्प देख रहे हैं? मैं उपलब्ध जानकारी और जांच दिशानिर्देश साझा कर सकता हूँ।',
      hinglish: 'Agricultural land dekh rahe hain? Main available options aur verification basics share kar sakta hoon.',
    },
    sell_property: {
      en: 'Planning to sell or lease out your property? I can prepare your advisory intake cleanly without asking for sensitive documents here.',
      hi: 'अपनी प्रॉपर्टी बेचना या किराए पर देना चाहते हैं? मैं आपकी प्रारंभिक जानकारी हमारे सलाहकारों तक पहुंचा सकता हूँ।',
      hinglish: 'Property sell ya lease karni hai? Main aapka initial mandate detail advisory team ke liye ready kar sakta hoon.',
    },
    property_detail: {
      en: 'Would you like a site visit, layout breakdown, or neighbourhood context for this property?',
      hi: 'क्या आप इस प्रॉपर्टी के लिए साइट विजिट बुक करना चाहेंगे या अतिरिक्त जानकारी चाहते हैं?',
      hinglish: 'Kya aapko is property ka site visit schedule karna hai ya iski details samajhni hain?',
    },
    contact: {
      en: 'Prefer quick guidance before calling Sunil Gulihar or Satvik Gulihar? Ask me anything or schedule a callback.',
      hi: 'कॉल करने से पहले त्वरित जानकारी चाहिए? मुझसे पूछें या कॉलबैक शेड्यूल करें।',
      hinglish: 'Call se pehle quick help chahiye? Poochiye ya direct callback request bhejiye.',
    },
  },
  disclosureText: {
    en: 'Gulihar AI assists with published inventory and advisory guidance. Final pricing, availability, and legal checks are confirmed by our advisors.',
    hi: 'Gulihar AI प्रकाशित सूची और प्रारंभिक मार्गदर्शन में सहायता करता है। अंतिम मूल्य, उपलब्धता और कानूनी जांच हमारे सलाहकार सुनिश्चित करते हैं।',
    hinglish: 'Gulihar AI published properties aur basic guidance mein help karta hai. Final price, availability aur legal checks hamare advisors confirm karte hain.',
  },
  handoverLabel: {
    en: 'Connect Directly With Sunil & Satvik Gulihar',
    hi: 'सुनील और सात्विक गुलिहर से सीधे बात करें',
    hinglish: 'Sunil & Satvik Gulihar se direct connect karein',
  },
  handoverPhone: SEED_SITE_CONTENT.phoneDisplay,
  handoverWhatsapp: SEED_SITE_CONTENT.whatsappNumber,
  handoverEmail: SEED_SITE_CONTENT.email,
  qualificationPrompts: [
    'Preferred city or locality (Faridabad, Noida, Delhi, Wider NCR)',
    'Asset type (Home, Commercial SCO/Shop, Rental, Industrial, Land)',
    'Indicative budget range and timeline',
  ],
  quickActions: [
    {
      id: 'qa-buy-home',
      labelEn: 'Buy a Home',
      labelHi: 'घर खरीदें',
      labelHinglish: 'Ghar Khareedein',
      prompt: 'I am looking to buy a residential home in Delhi NCR',
      workflow: 'search',
      contextScopes: ['general', 'residential', 'contact'],
    },
    {
      id: 'qa-commercial',
      labelEn: 'Commercial Property',
      labelHi: 'कमर्शियल प्रॉपर्टी',
      labelHinglish: 'Commercial Space',
      prompt: 'Show me commercial SCO, shop, or studio apartment options',
      workflow: 'search',
      contextScopes: ['general', 'commercial', 'investment'],
    },
    {
      id: 'qa-rental',
      labelEn: 'Find a Rental',
      labelHi: 'किराए पर प्रॉपर्टी',
      labelHinglish: 'Rental Options',
      prompt: 'I want to find a rental or lease property in Delhi NCR',
      workflow: 'search',
      contextScopes: ['general', 'rental', 'residential', 'commercial'],
    },
    {
      id: 'qa-investment',
      labelEn: 'Investment Opportunities',
      labelHi: 'निवेश विकल्प',
      labelHinglish: 'Investment Options',
      prompt: 'What real estate investment options and guidance do you offer?',
      workflow: 'search',
      contextScopes: ['general', 'investment', 'agricultural'],
    },
    {
      id: 'qa-industrial',
      labelEn: 'Industrial Property',
      labelHi: 'इंडस्ट्रियल प्रॉपर्टी',
      labelHinglish: 'Industrial / Warehouse',
      prompt: 'Show industrial plots or warehouses in Faridabad or Noida NCR',
      workflow: 'search',
      contextScopes: ['general', 'industrial'],
    },
    {
      id: 'qa-agri',
      labelEn: 'Agricultural Land',
      labelHi: 'कृषि भूमि',
      labelHinglish: 'Agricultural Land',
      prompt: 'Tell me about agricultural land listings and due diligence in NCR',
      workflow: 'search',
      contextScopes: ['general', 'agricultural', 'investment'],
    },
    {
      id: 'qa-sell',
      labelEn: 'Sell My Property',
      labelHi: 'प्रॉपर्टी बेचें',
      labelHinglish: 'Property Bechni Hai',
      prompt: 'I want to sell my property with Gulihar Estates',
      workflow: 'sell_property',
      contextScopes: ['general', 'sell_property', 'residential', 'commercial', 'agricultural', 'industrial'],
    },
    {
      id: 'qa-visit',
      labelEn: 'Schedule a Site Visit',
      labelHi: 'साइट विजिट बुक करें',
      labelHinglish: 'Site Visit Book Karein',
      prompt: 'I would like to schedule a property site visit',
      workflow: 'site_visit',
      contextScopes: ['property_detail', 'residential', 'commercial', 'rental', 'industrial', 'agricultural', 'general'],
    },
    {
      id: 'qa-advisor',
      labelEn: 'Talk to an Advisor',
      labelHi: 'सलाहकार से बात करें',
      labelHinglish: 'Advisor Se Baat Karein',
      prompt: 'Please connect me with Sunil or Satvik Gulihar',
      workflow: 'human_handover',
      contextScopes: ['general', 'contact', 'property_detail', 'sell_property', 'investment'],
    },
  ],
  dailyRequestLimit: 300,
  sessionRequestLimit: 20,
};

export const DEFAULT_AI_KNOWLEDGE_BASE: AiKnowledgeEntry[] = [
  {
    id: 'kb-company-overview',
    category: 'Services',
    title: 'About Gulihar Estates & Leadership',
    keywords: ['gulihar', 'company', 'sunil', 'satvik', 'about', 'who', 'contact', 'office', 'advisor', 'principals'],
    contentEn:
      'Gulihar Estates (tagline: Spaces That Define Living.) is a Delhi NCR real estate advisory led by Co-Founders & Principals Sunil Gulihar and Satvik Gulihar. We serve Faridabad, Noida, Delhi, and wider NCR across residential builder floors, plots, flats, commercial SCO plazas, retail shops, studio apartments, industrial facilities, warehouses, agricultural land, rentals, and owner representation. Reach us directly at +91 9220123800 or advisory@guliharestates.in.',
    contentHi:
      'गुलिहर एस्टेट्स (टैगलाइन: Spaces That Define Living.) दिल्ली एनसीआर की एक प्रतिष्ठित रियल एस्टेट एडवाइजरी है, जिसका नेतृत्व सह-संस्थापक सुनील गुलिहर और सात्विक गुलिहर करते हैं। हम फरीदाबाद, नोएडा, दिल्ली और एनसीआर में रेजिडेंशियल, कमर्शियल SCO, दुकानें, इंडस्ट्रियल वेयरहाउस, कृषि भूमि और रेंटल सेवाएं प्रदान करते हैं। सीधा संपर्क: +91 9220123800 या advisory@guliharestates.in।',
    contentHinglish:
      'Gulihar Estates ek Delhi NCR real estate advisory hai jise Co-Founders Sunil Gulihar aur Satvik Gulihar lead karte hain. Hum Faridabad, Noida, Delhi aur wider NCR mein builder floors, flats, plots, commercial SCO/shops, industrial warehouses, agricultural land aur rentals mein deal karte hain. Direct contact: +91 9220123800 ya advisory@guliharestates.in.',
    enabled: true,
  },
  {
    id: 'kb-verification-legal',
    category: 'Legal & Process',
    title: 'Due Diligence, RERA & Legal Verification Standards',
    keywords: ['rera', 'legal', 'clu', 'title', 'registry', 'verification', 'guarantee', 'return', 'roi', 'loan', 'conversion'],
    contentEn:
      'Gulihar Estates encourages disciplined due diligence. Buyers and landowners should verify title chains, HSVP/Noida Authority/municipal allotment or mutation records, RERA registration details where applicable, sanctioned plans, and occupation certificates through qualified independent legal counsel. Gulihar Estates makes no guarantees on future appreciation, rental yields, zoning changes, or CLU/agricultural land-use conversion.',
    contentHi:
      'गुलिहर एस्टेट्स पूर्ण पारदर्शिता और जांच की सलाह देता है। खरीदारों को स्वतंत्र कानूनी सलाहकार के माध्यम से टाइटल डीड, RERA विवरण, HSVP/नोएडा अथॉरिटी रिकॉर्ड और स्वीकृत नक्शे अवश्य जांचने चाहिए। हम भविष्य के रिटर्न, किराए की आय या CLU कन्वर्जन की कोई गारंटी नहीं देते।',
    contentHinglish:
      'Gulihar Estates independent legal verification recommend karta hai: title chain, HSVP/Noida Authority records, RERA registration aur sanctioned plans lawyer se verify zaroor karwayein. Hum future returns, rental yield ya CLU conversion par koi guarantee nahi dete.',
    enabled: true,
  },
  {
    id: 'kb-sell-process',
    category: 'Services',
    title: 'How to Sell or Lease Out Property Discreetly',
    keywords: ['sell', 'owner', 'list', 'mandate', 'commission', 'fees', 'brokerage', 'valuation', 'document', 'bechna'],
    contentEn:
      'Property owners can share property category, location, area, expected price, ownership type, and possession status through our Sell Your Property page (/sell-your-property) or initial AI intake. For your security, never upload or paste Aadhaar, PAN, passport, or bank account details inside chat; confidential property documents can be attached exclusively through the encrypted Sell Your Property submission flow.',
    contentHi:
      'प्रॉपर्टी मालिक /sell-your-property पेज या इस चैट में प्रारंभिक विवरण साझा करके अपनी प्रॉपर्टी लिस्ट कर सकते हैं। सुरक्षा के लिए, कृपया चैट में आधार, पैन या बैंक विवरण साझा न करें; आवश्यक दस्तावेज केवल सुरक्षित Sell Your Property फॉर्म से अपलोड करें।',
    contentHinglish:
      'Property owners /sell-your-property page ya yahan initial intake ke zariye apni property list kar sakte hain. Security ke liye chat mein Aadhaar, PAN ya bank details kabhi share na karein; confidential documents sirf Sell Your Property form par upload karein.',
    enabled: true,
  },
  ...Object.entries(LOCATION_FAQS).flatMap(([locSlug, entries]) =>
    entries.map((faq, idx) => ({
      id: `kb-loc-${locSlug}-${idx}`,
      category: 'Location Guide' as const,
      title: faq.question,
      keywords: [locSlug, 'faridabad', 'noida', 'delhi', 'ncr', ...faq.question.toLowerCase().split(/\W+/).filter((w) => w.length > 3)],
      contentEn: faq.answer,
      contentHi: `${faq.answer} (अधिक जानकारी के लिए +91 9220123800 पर संपर्क करें।)`,
      contentHinglish: `${faq.answer} (Zyada jaankari ke liye +91 9220123800 par baat karein.)`,
      enabled: true,
    }))
  ),
  ...Object.entries(CATEGORY_FAQS).flatMap(([category, entries]) =>
    entries.map((faq, idx) => ({
      id: `kb-cat-${category.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${idx}`,
      category: 'FAQ' as const,
      title: faq.question,
      keywords: [category.toLowerCase(), ...faq.question.toLowerCase().split(/\W+/).filter((w) => w.length > 3)],
      contentEn: faq.answer,
      contentHi: `${faq.answer} (सीधे परामर्श के लिए +91 9220123800 पर कॉल करें।)`,
      contentHinglish: `${faq.answer} (Direct guidance ke liye +91 9220123800 par call karein.)`,
      enabled: true,
    }))
  ),
];

export function resolveContextKeyFromPath(
  pathname: string,
  activeProperty?: Property | null
): AiContextKey {
  const path = pathname.toLowerCase();
  if (activeProperty) return 'property_detail';
  if (path.includes('/sell-your-property')) return 'sell_property';
  if (path.includes('/contact')) return 'contact';
  if (path.includes('/investment')) return 'investment';
  if (path.includes('/agricultural')) return 'agricultural';
  if (path.includes('/industrial')) return 'industrial';
  if (path.includes('/commercial')) return 'commercial';
  if (path.includes('/rental')) return 'rental';
  if (path.includes('/residential')) return 'residential';
  return 'general';
}

export function getSuggestedQuestionsForContext(
  contextKey: AiContextKey,
  lang: AiLanguage,
  activeProperty?: Property | null
): string[] {
  if (contextKey === 'property_detail' && activeProperty) {
    if (lang === 'hi') {
      return [
        `${activeProperty.title} के लिए साइट विजिट शेड्यूल करें`,
        'इस लोकेशन और कनेक्टिविटी के बारे में बताएं',
        'समान बजट के अन्य विकल्प दिखाएं',
      ];
    }
    if (lang === 'hinglish') {
      return [
        `${activeProperty.title} ka site visit schedule karein`,
        'Is sector aur connectivity ke baare mein batayein',
        'Similar budget mein aur options dikhayein',
      ];
    }
    return [
      `Schedule a site visit for ${activeProperty.title}`,
      'Tell me about this sector and connectivity',
      'Show similar properties in NCR',
    ];
  }

  switch (contextKey) {
    case 'residential':
      return lang === 'hi'
        ? ['फरीदाबाद में 2 करोड़ तक बिल्डर फ्लोर', 'नोएडा में 3 BHK फ्लैट दिखाएं', 'साइट विजिट शेड्यूल करें']
        : lang === 'hinglish'
          ? ['Faridabad mein 1.5 Cr tak builder floor', 'Noida mein 3 BHK flat dikhao', 'Site visit book karni hai']
          : ['3 BHK flats in Faridabad under 1.5 Cr', 'Builder floors in South Delhi', 'Schedule a residential site visit'];
    case 'commercial':
      return lang === 'hi'
        ? ['फरीदाबाद में SCO स्पेस विकल्प', 'नोएडा में कमर्शियल शॉप या स्टूडियो', 'लीज के नियम क्या होते हैं?']
        : lang === 'hinglish'
          ? ['Faridabad mein SCO space options', 'Noida mein shop ya studio dikhao', 'Commercial lease terms kya hoti hain?']
          : ['SCO plazas in Faridabad', 'Commercial studio apartments in Noida', 'Retail shops for lease in NCR'];
    case 'rental':
      return lang === 'hi'
        ? ['फरीदाबाद में 35 हजार तक रेंटल घर', 'कमर्शियल ऑफिस रेंटल दिखाएं', 'सलाहकार से बात करें']
        : lang === 'hinglish'
          ? ['30k per month mein rental flat chahiye', 'Commercial shop rent par chahiye', 'Advisor se baat karni hai']
          : ['Residential rentals under 40 thousand/month', 'Commercial office or shop for rent', 'Warehouse for lease in NCR'];
    case 'industrial':
      return lang === 'hi'
        ? ['आईएमटी फरीदाबाद में इंडस्ट्रियल प्लॉट', 'वेयरहाउस लीज विकल्प दिखाएं', 'इंडस्ट्रियल जांच के मुख्य बिंदु']
        : lang === 'hinglish'
          ? ['IMT Faridabad mein warehouse ya plot', 'Greater Noida industrial options', 'Industrial visit schedule karein']
          : ['Warehouses in Faridabad or Greater Noida', 'Approved industrial plots in NCR', 'Speak with Sunil Gulihar'];
    case 'agricultural':
      return lang === 'hi'
        ? ['कृषि भूमि के वर्तमान विकल्प', 'खतौनी और कानूनी जांच दिशानिर्देश', 'प्रॉपर्टी बेचने के लिए संपर्क करें']
        : lang === 'hinglish'
          ? ['Agricultural land options dikhao', 'CLU aur legal verification rules kya hain?', 'Apni zameen bechni hai']
          : ['Show agricultural land listings', 'What due diligence applies to agricultural land?', 'Connect with Sunil Gulihar'];
    case 'sell_property':
      return lang === 'hi'
        ? ['अपनी प्रॉपर्टी की जानकारी साझा करें', 'दस्तावेज अपलोड कैसे करें?', 'सलाहकार से सीधे बात करें']
        : lang === 'hinglish'
          ? ['Apni property bechne ki enquiry start karein', 'Documents upload karne ka safe process kya hai?', 'Sunil Gulihar se baat karein']
          : ['Start my property sale intake', 'How are confidential property documents handled?', 'Speak directly with an advisor'];
    case 'investment':
      return lang === 'hi'
        ? ['कमर्शियल बनाम प्लॉट निवेश विकल्प', 'फरीदाबाद और नोएडा ग्रोथ कॉरिडोर', 'निवेश परामर्श बुक करें']
        : lang === 'hinglish'
          ? ['Freehold plot vs SCO options dikhao', 'Noida aur Faridabad comparison', 'Investment consultation schedule karein']
          : ['Show commercial SCO and freehold plot options', 'Compare Noida vs Faridabad', 'Schedule an investment consultation'];
    default:
      return lang === 'hi'
        ? ['फरीदाबाद में प्रॉपर्टी खोजें', 'नोएडा और दिल्ली विकल्प देखें', 'प्रॉपर्टी बेचने के लिए बात करें']
        : lang === 'hinglish'
          ? ['Faridabad mein ghar ya plot chahiye', 'Commercial ya rental options dikhao', 'Advisor se baat karni hai']
          : ['3 BHK home in Faridabad under 2 Cr', 'Commercial SCO or retail shops', 'Sell or lease my property'];
  }
}
