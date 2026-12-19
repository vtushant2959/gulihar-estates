import type { Firestore } from 'firebase-admin/firestore';
import {
  DEFAULT_AI_ASSISTANT_CONFIG,
  DEFAULT_AI_KNOWLEDGE_BASE,
} from '../../src/data/aiKnowledgeBase.ts';
import {
  buildDeterministicAdvisorReply,
  detectSecurityOrPrivacyRisk,
  matchKnowledgeEntries,
  searchPublishedProperties,
} from '../../src/utils/aiAdvisorEngine.ts';
import { formatArea, formatInrPrice } from '../../src/utils/propertyFilters.ts';
import type {
  AiAssistantConfig,
  AiKnowledgeEntry,
  AiLanguage,
  AiPropertyCardData,
  AiProviderStatus,
  Property,
} from '../../src/types/index.ts';
import { getAiAssistantEnv } from '../_lib/env.ts';
import { FieldValue, getAdminDb, isFirebaseAdminConfigured } from '../_lib/firebaseAdmin.ts';
import { generateGroundedGeminiAdvice, type GeminiProviderInput } from '../_lib/geminiProvider.ts';
import {
  extractClientIp,
  handleCorsAndMethod,
  parseJsonBody,
  sendJson,
  type ApiRequest,
  type ApiResponse,
} from '../_lib/http.ts';
import {
  checkRateLimit,
  sanitizeText,
  verifyAppCheckHeader,
} from '../_lib/security.ts';

const memorySessionCounts = new Map<string, { count: number; date: string }>();

function getUtcDateKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function checkMemorySessionQuota(sessionId: string, limitPerSession: number): {
  allowed: boolean;
  count: number;
} {
  const today = getUtcDateKey();
  const key = `${today}_${sessionId}`;
  const current = memorySessionCounts.get(key);
  if (!current || current.date !== today) {
    memorySessionCounts.set(key, { count: 1, date: today });
    return { allowed: true, count: 1 };
  }
  if (current.count >= limitPerSession) {
    return { allowed: false, count: current.count };
  }
  current.count += 1;
  return { allowed: true, count: current.count };
}

async function consumeDailyGlobalQuota(
  db: Firestore,
  dailyLimit: number
): Promise<{ allowed: boolean; count: number }> {
  const today = getUtcDateKey();
  const docRef = db.collection('_aiUsage').doc(today);
  return db.runTransaction(async (tx) => {
    const snap = await tx.get(docRef);
    const currentCount = Number(snap.data()?.count || 0);
    if (currentCount >= dailyLimit) {
      return { allowed: false, count: currentCount };
    }
    tx.set(
      docRef,
      {
        date: today,
        count: currentCount + 1,
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );
    return { allowed: true, count: currentCount + 1 };
  });
}

async function incrementTelemetryMetric(
  db: Firestore | null,
  increments: Record<string, number>
): Promise<void> {
  if (!db || !isFirebaseAdminConfigured()) return;
  try {
    const payload: Record<string, unknown> = {
      updatedAt: FieldValue.serverTimestamp(),
    };
    for (const [k, v] of Object.entries(increments)) {
      if (v > 0) payload[k] = FieldValue.increment(v);
    }
    await db.collection('aiTelemetry').doc('summary').set(payload, { merge: true });
  } catch {
    // Non-blocking telemetry update
  }
}

async function loadPublicAiResources(db: Firestore | null): Promise<{
  config: AiAssistantConfig;
  knowledge: AiKnowledgeEntry[];
  properties: Property[];
}> {
  let config: AiAssistantConfig = DEFAULT_AI_ASSISTANT_CONFIG;
  let knowledge: AiKnowledgeEntry[] = DEFAULT_AI_KNOWLEDGE_BASE;
  let properties: Property[] = [];

  if (!db || !isFirebaseAdminConfigured()) {
    return { config, knowledge, properties };
  }

  try {
    const [cfgSnap, kbSnap, propSnap] = await Promise.all([
      db.collection('settings').doc('aiAssistant').get(),
      db.collection('aiKnowledge').where('enabled', '==', true).limit(40).get(),
      db.collection('properties').where('published', '==', true).limit(60).get(),
    ]);

    if (cfgSnap.exists) {
      const d = cfgSnap.data() || {};
      config = {
        ...DEFAULT_AI_ASSISTANT_CONFIG,
        ...d,
        welcomeMessages: {
          ...DEFAULT_AI_ASSISTANT_CONFIG.welcomeMessages,
          ...(d.welcomeMessages && typeof d.welcomeMessages === 'object' ? d.welcomeMessages : {}),
        },
        disclosureText: {
          ...DEFAULT_AI_ASSISTANT_CONFIG.disclosureText,
          ...(d.disclosureText && typeof d.disclosureText === 'object' ? d.disclosureText : {}),
        },
        handoverLabel: {
          ...DEFAULT_AI_ASSISTANT_CONFIG.handoverLabel,
          ...(d.handoverLabel && typeof d.handoverLabel === 'object' ? d.handoverLabel : {}),
        },
      } as AiAssistantConfig;
    }

    if (!kbSnap.empty) {
      const remoteEntries = kbSnap.docs.map((doc) => ({
        ...(doc.data() as AiKnowledgeEntry),
        id: doc.id,
      }));
      knowledge = [...remoteEntries, ...DEFAULT_AI_KNOWLEDGE_BASE];
    }

    properties = propSnap.docs.map((doc) => ({
      ...(doc.data() as Property),
      id: doc.id,
      published: true,
    }));
  } catch (err) {
    console.warn('AI resource load fallback:', err);
  }

  return { config, knowledge, properties };
}

function sanitizeClientFallbackCatalog(raw: unknown): Property[] {
  if (!Array.isArray(raw)) return [];
  const clean: Property[] = [];
  for (const item of raw.slice(0, 48)) {
    if (!item || typeof item !== 'object') continue;
    const p = item as Record<string, unknown>;
    if (p.published !== true) continue;
    if (p.availability === 'Draft' || p.availability === 'Archived') continue;
    const id = sanitizeText(p.id, 80);
    const slug = sanitizeText(p.slug, 140);
    const title = sanitizeText(p.title, 180);
    if (!id || !slug || !title) continue;
    clean.push({
      id,
      referenceId: sanitizeText(p.referenceId, 40) || id,
      slug,
      title,
      subtitle: sanitizeText(p.subtitle, 200),
      category: (sanitizeText(p.category, 60) || 'Residential') as Property['category'],
      subType: sanitizeText(p.subType, 80) || 'Property',
      subCategorySlug: sanitizeText(p.subCategorySlug, 80),
      transactionType: (sanitizeText(p.transactionType, 20) || 'Buy') as Property['transactionType'],
      locationGroup: sanitizeText(p.locationGroup, 80) || 'Delhi NCR',
      locationSlug: sanitizeText(p.locationSlug, 80) || 'faridabad',
      location: sanitizeText(p.location, 160) || 'Delhi NCR',
      sector: sanitizeText(p.sector, 80),
      city: sanitizeText(p.city, 80) || 'Faridabad',
      priceInr: Number(p.priceInr) || 0,
      priceUnit: p.priceUnit === 'Per Month' ? 'Per Month' : 'Total',
      priceLabel: p.priceLabel ? sanitizeText(p.priceLabel, 80) : undefined,
      areaSqFt: Number(p.areaSqFt) || 0,
      bedrooms: typeof p.bedrooms === 'number' ? p.bedrooms : undefined,
      bathrooms: typeof p.bathrooms === 'number' ? p.bathrooms : undefined,
      furnishing: (sanitizeText(p.furnishing, 40) || 'Not Applicable') as Property['furnishing'],
      propertyStatus: (sanitizeText(p.propertyStatus, 40) || 'Ready to Move') as Property['propertyStatus'],
      availability: (sanitizeText(p.availability, 40) || 'Available') as Property['availability'],
      published: true,
      featured: Boolean(p.featured),
      isSampleInventory: Boolean(p.isSampleInventory),
      createdAt: '',
      updatedAt: '',
      coverImage: typeof p.coverImage === 'string' && p.coverImage.startsWith('http') ? p.coverImage : '/images/hero-architectural.jpg',
      gallery: [],
      description: sanitizeText(p.description, 500),
      architecturalNotes: '',
      highlights: [],
      amenities: [],
      specifications: {
        builtUpAreaSqFt: Number(p.areaSqFt) || 0,
        landAreaDisplay: p.landAreaDisplay ? sanitizeText(p.landAreaDisplay, 80) : undefined,
      },
      nearbyLandmarks: [],
    });
  }
  return clean;
}

function mapPropertyToCard(p: Property, whyRecommended: string): AiPropertyCardData {
  return {
    id: p.id,
    referenceId: p.referenceId,
    slug: p.slug,
    title: p.title,
    category: p.category,
    subType: p.subType,
    transactionType: p.transactionType,
    location: p.location,
    city: p.city,
    priceDisplay: p.priceLabel || formatInrPrice(p.priceInr, p.priceUnit),
    areaDisplay: p.specifications?.landAreaDisplay || formatArea(p.areaSqFt),
    availability: p.availability,
    coverImage: p.coverImage,
    whyRecommended,
    isSampleInventory: Boolean(p.isSampleInventory),
  };
}

export interface ChatHandlerDeps {
  geminiFactory?: GeminiProviderInput['clientFactory'];
}

export async function handleAiChatRequest(
  req: ApiRequest,
  res: ApiResponse,
  deps: ChatHandlerDeps = {}
) {
  if (!handleCorsAndMethod(req, res, ['GET', 'POST'])) return;

  const db = getAdminDb();
  const aiEnv = getAiAssistantEnv();

  if (req.method === 'GET') {
    const resources = await loadPublicAiResources(db);
    sendJson(res, 200, {
      ok: true,
      config: resources.config,
      runtime: {
        enabled: aiEnv.enabled && resources.config.enabled,
        mode: aiEnv.geminiConfigured ? 'ai' : 'fallback',
        providerStatus: !aiEnv.enabled || !resources.config.enabled
          ? 'fallback_disabled'
          : aiEnv.geminiConfigured
            ? 'live'
            : 'fallback_missing_key',
      },
    });
    return;
  }

  const appCheckResult = await verifyAppCheckHeader(req.headers['x-firebase-appcheck']);
  if (appCheckResult.ok === false) {
    sendJson(res, appCheckResult.status, { error: appCheckResult.error });
    return;
  }

  const parsed = await parseJsonBody(req, 32_768);
  if (parsed.ok === false) {
    sendJson(res, parsed.status, { error: parsed.error });
    return;
  }

  const body = parsed.body;
  const userMessage = sanitizeText(body.message, 800);
  if (!userMessage) {
    sendJson(res, 400, { error: 'Please enter a message to ask Gulihar AI.' });
    return;
  }

  const rawLang = sanitizeText(body.language, 16);
  const manualLanguage: AiLanguage | undefined =
    rawLang === 'en' || rawLang === 'hi' || rawLang === 'hinglish' ? rawLang : undefined;

  const sessionId =
    sanitizeText(body.sessionId, 80).replace(/[^a-zA-Z0-9_-]/g, '') || 'anon_session';
  const routePath = sanitizeText(body.routePath, 160) || '/';
  const activePropertyId = sanitizeText(body.activePropertyId, 80);
  const isNewConversation = Boolean(body.isNewConversation);
  const isSandboxPreview = Boolean(body.sandboxPreview);

  const history: Array<{ role: 'user' | 'assistant'; text: string }> = Array.isArray(body.history)
    ? body.history
        .slice(-8)
        .filter((h): h is Record<string, unknown> => Boolean(h && typeof h === 'object'))
        .map((h) => ({
          role: (h.role === 'assistant' ? 'assistant' : 'user') as 'assistant' | 'user',
          text: sanitizeText(h.text, 400),
        }))
        .filter((h) => h.text.length > 0)
    : [];

  const resources = await loadPublicAiResources(db);
  const properties =
    resources.properties.length > 0
      ? resources.properties
      : sanitizeClientFallbackCatalog(body.publicPropertiesFallback);

  const activeProperty = activePropertyId
    ? properties.find((p) => p.id === activePropertyId || p.slug === activePropertyId) || null
    : null;

  // Check if disabled in config or env
  if (!aiEnv.enabled || !resources.config.enabled) {
    const det = buildDeterministicAdvisorReply({
      message: userMessage,
      manualLanguage,
      properties,
      knowledgeEntries: resources.knowledge,
      config: resources.config,
      activeProperty,
      routePath,
    });
    sendJson(res, 200, {
      ok: true,
      ...det,
      mode: 'fallback',
      providerStatus: 'fallback_disabled' satisfies AiProviderStatus,
    });
    return;
  }

  // Enforce per-IP & per-session & global daily quota (never break if Firestore Admin missing)
  const effectiveSessionLimit = Math.min(
    resources.config.sessionRequestLimit || aiEnv.sessionRequestLimit,
    aiEnv.sessionRequestLimit
  );
  const effectiveDailyLimit = Math.min(
    resources.config.dailyRequestLimit || aiEnv.dailyRequestLimit,
    aiEnv.dailyRequestLimit
  );

  const clientIp = extractClientIp(req);
  let sessionCount = 1;

  if (db && isFirebaseAdminConfigured() && !isSandboxPreview) {
    try {
      const ipLimit = await checkRateLimit(db, `ai_ip_${clientIp}`, 35, 15 * 60 * 1000);
      if (!ipLimit.allowed) {
        await incrementTelemetryMetric(db, { rateLimitedRequests: 1 });
        res.setHeader('Retry-After', String(ipLimit.retryAfterSec || 60));
        sendJson(res, 429, {
          ok: false,
          error:
            'Too many messages sent briefly. Please wait a moment or call Sunil & Satvik Gulihar directly on +91 9220123800.',
        });
        return;
      }

      const sessionLimitCheck = await checkRateLimit(
        db,
        `ai_sess_${sessionId}`,
        effectiveSessionLimit,
        24 * 60 * 60 * 1000
      );
      if (!sessionLimitCheck.allowed) {
        await incrementTelemetryMetric(db, { rateLimitedRequests: 1 });
        sendJson(res, 429, {
          ok: false,
          error:
            'This chat session reached its message limit. Start a new conversation or connect directly with our team at +91 9220123800.',
        });
        return;
      }
    } catch (rlErr) {
      console.warn('AI Firestore rate limit skipped:', rlErr);
    }
  } else {
    const memSess = checkMemorySessionQuota(sessionId, effectiveSessionLimit);
    sessionCount = memSess.count;
    if (!memSess.allowed) {
      sendJson(res, 429, {
        ok: false,
        error:
          'Session message limit reached. Please start a new conversation or contact +91 9220123800.',
      });
      return;
    }
  }

  // Always compute grounded deterministic baseline first (zero-cost NLU + security + property match)
  const deterministic = buildDeterministicAdvisorReply({
    message: userMessage,
    manualLanguage,
    properties,
    knowledgeEntries: resources.knowledge,
    config: resources.config,
    activeProperty,
    routePath,
  });

  // Security or PII deflection NEVER gets sent to LLM
  const risk = detectSecurityOrPrivacyRisk(userMessage);
  if (risk.blockedPromptInjection || risk.blockedSensitivePii) {
    if (!isSandboxPreview) {
      await incrementTelemetryMetric(db, {
        totalConversations: isNewConversation ? 1 : 0,
        totalMessages: 1,
        fallbackResponses: 1,
      });
    }
    sendJson(res, 200, {
      ok: true,
      ...deterministic,
      mode: 'fallback',
      providerStatus: aiEnv.geminiConfigured ? 'live' : 'fallback_missing_key',
      sessionCount,
      sessionLimit: effectiveSessionLimit,
    });
    return;
  }

  // If Gemini API Key is missing -> transparent deterministic fallback mode
  if (!aiEnv.geminiConfigured) {
    if (!isSandboxPreview) {
      await incrementTelemetryMetric(db, {
        totalConversations: isNewConversation ? 1 : 0,
        totalMessages: 1,
        fallbackResponses: 1,
        propertySearches: deterministic.intent === 'property_search' ? 1 : 0,
      });
    }
    sendJson(res, 200, {
      ok: true,
      ...deterministic,
      mode: 'fallback',
      providerStatus: 'fallback_missing_key',
      sessionCount,
      sessionLimit: effectiveSessionLimit,
    });
    return;
  }

  // Enforce global daily LLM budget before invoking Gemini API
  let dailyAllowed = true;
  if (db && isFirebaseAdminConfigured()) {
    try {
      const dailyQuota = await consumeDailyGlobalQuota(db, effectiveDailyLimit);
      dailyAllowed = dailyQuota.allowed;
    } catch {
      dailyAllowed = true;
    }
  }

  if (!dailyAllowed) {
    if (!isSandboxPreview) {
      await incrementTelemetryMetric(db, {
        totalConversations: isNewConversation ? 1 : 0,
        totalMessages: 1,
        fallbackResponses: 1,
        rateLimitedRequests: 1,
      });
    }
    sendJson(res, 200, {
      ok: true,
      ...deterministic,
      mode: 'fallback',
      providerStatus: 'fallback_quota',
      sessionCount,
      sessionLimit: effectiveSessionLimit,
    });
    return;
  }

  // Call @google/genai Interactions API
  const kbMatches = matchKnowledgeEntries(userMessage, resources.knowledge, 3);
  const geminiResult = await generateGroundedGeminiAdvice({
    userMessage,
    history,
    language: deterministic.language,
    intentHint: deterministic.intent,
    extractedHint: deterministic.extracted,
    publishedProperties: properties,
    knowledgeMatches: kbMatches,
    activeProperty,
    routePath,
    apiKey: aiEnv.geminiApiKey,
    model: aiEnv.geminiModel,
    maxOutputTokens: aiEnv.maxOutputTokens,
    clientFactory: deps.geminiFactory,
  });

  if (geminiResult.ok === false) {
    if (!isSandboxPreview) {
      await incrementTelemetryMetric(db, {
        totalConversations: isNewConversation ? 1 : 0,
        totalMessages: 1,
        fallbackResponses: 1,
        providerErrors: 1,
        propertySearches: deterministic.intent === 'property_search' ? 1 : 0,
      });
    }
    sendJson(res, 200, {
      ok: true,
      ...deterministic,
      mode: 'fallback',
      providerStatus: geminiResult.providerStatus,
      sessionCount,
      sessionLimit: effectiveSessionLimit,
    });
    return;
  }

  // Map strictly validated property IDs back to verified property cards
  const propMap = new Map(properties.map((p) => [p.id, p]));
  let recommendedCards: AiPropertyCardData[] = geminiResult.matchedPropertyIds
    .map((id) => propMap.get(id))
    .filter((p): p is Property => Boolean(p && p.published === true))
    .map((p) => mapPropertyToCard(p, `Matched for ${p.subType} in ${p.city || p.locationGroup}`));

  if (recommendedCards.length === 0 && deterministic.recommendedProperties.length > 0) {
    const searchRes = searchPublishedProperties(properties, deterministic.extracted, 4);
    recommendedCards = searchRes.recommended;
  }

  if (!isSandboxPreview) {
    await incrementTelemetryMetric(db, {
      totalConversations: isNewConversation ? 1 : 0,
      totalMessages: 1,
      aiResponses: 1,
      propertySearches: geminiResult.intent === 'property_search' ? 1 : 0,
    });
  }

  sendJson(res, 200, {
    ok: true,
    reply: geminiResult.reply,
    language: geminiResult.language,
    mode: 'ai',
    modeLabel: 'Gulihar AI Advisor',
    providerStatus: 'live',
    intent: geminiResult.intent,
    extracted: deterministic.extracted,
    recommendedProperties: recommendedCards,
    alternativeProperties: deterministic.alternativeProperties,
    suggestedPrompts:
      geminiResult.suggestedPrompts.length > 0
        ? geminiResult.suggestedPrompts
        : deterministic.suggestedPrompts,
    workflowTrigger: geminiResult.workflowTrigger || deterministic.workflowTrigger,
    handoverSummaryText: deterministic.handoverSummaryText,
    sessionCount,
    sessionLimit: effectiveSessionLimit,
  });
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  return handleAiChatRequest(req, res);
}
