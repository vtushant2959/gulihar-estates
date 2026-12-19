import {
  DEFAULT_AI_ASSISTANT_CONFIG,
  DEFAULT_AI_KNOWLEDGE_BASE,
} from '../../src/data/aiKnowledgeBase.ts';
import type {
  AiAssistantConfig,
  AiKnowledgeEntry,
  AiTelemetrySummary,
} from '../../src/types/index.ts';
import { getAiAssistantEnv, getFirebaseAdminEnv } from '../_lib/env.ts';
import { FieldValue, getAdminDb, isFirebaseAdminConfigured } from '../_lib/firebaseAdmin.ts';
import { pingGeminiDiagnostic } from '../_lib/geminiProvider.ts';
import {
  handleCorsAndMethod,
  parseJsonBody,
  sendJson,
  type ApiRequest,
  type ApiResponse,
} from '../_lib/http.ts';
import {
  ADMIN_ROLES,
  sanitizeText,
  verifyAdminRequest,
} from '../_lib/security.ts';

const EMPTY_TELEMETRY: AiTelemetrySummary = {
  totalConversations: 0,
  totalMessages: 0,
  aiResponses: 0,
  fallbackResponses: 0,
  propertySearches: 0,
  aiLeadsSubmitted: 0,
  siteVisitRequests: 0,
  humanHandovers: 0,
  rateLimitedRequests: 0,
  providerErrors: 0,
};

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (!handleCorsAndMethod(req, res, ['GET', 'POST'])) return;

  const authCheck = await verifyAdminRequest(req.headers.authorization, ADMIN_ROLES);
  if (authCheck.ok === false) {
    sendJson(res, authCheck.status, { error: authCheck.error });
    return;
  }

  const db = getAdminDb();
  const adminEnv = getFirebaseAdminEnv();
  const aiEnv = getAiAssistantEnv();

  if (!db || !isFirebaseAdminConfigured()) {
    sendJson(res, 503, {
      error: 'Firebase Admin SDK is not configured on the server.',
    });
    return;
  }

  if (req.method === 'GET') {
    try {
      const [cfgSnap, kbSnap, telemetrySnap] = await Promise.all([
        db.collection('settings').doc('aiAssistant').get(),
        db.collection('aiKnowledge').limit(100).get(),
        db.collection('aiTelemetry').doc('summary').get(),
      ]);

      const config: AiAssistantConfig = cfgSnap.exists
        ? ({
            ...DEFAULT_AI_ASSISTANT_CONFIG,
            ...cfgSnap.data(),
          } as AiAssistantConfig)
        : DEFAULT_AI_ASSISTANT_CONFIG;

      const customKnowledge: AiKnowledgeEntry[] = kbSnap.docs.map((d) => ({
        ...(d.data() as AiKnowledgeEntry),
        id: d.id,
      }));

      const telemetry: AiTelemetrySummary = telemetrySnap.exists
        ? ({
            ...EMPTY_TELEMETRY,
            ...telemetrySnap.data(),
          } as AiTelemetrySummary)
        : EMPTY_TELEMETRY;

      sendJson(res, 200, {
        ok: true,
        config,
        customKnowledge,
        builtInKnowledgeCount: DEFAULT_AI_KNOWLEDGE_BASE.length,
        telemetry,
        health: {
          aiEnabledInEnv: aiEnv.enabled,
          aiEnabledInConfig: config.enabled,
          provider: aiEnv.provider,
          geminiModel: aiEnv.geminiModel,
          geminiConfigured: aiEnv.geminiConfigured,
          firebaseAdminConfigured: adminEnv.configured,
          fallbackModeActive: !aiEnv.geminiConfigured || !aiEnv.enabled || !config.enabled,
          dailyRequestLimit: aiEnv.dailyRequestLimit,
          sessionRequestLimit: aiEnv.sessionRequestLimit,
        },
      });
    } catch (err) {
      console.error('api/admin/ai GET error:', err);
      sendJson(res, 500, { error: 'Unable to load AI Assistant admin configuration.' });
    }
    return;
  }

  const parsed = await parseJsonBody(req, 65_536);
  if (parsed.ok === false) {
    sendJson(res, parsed.status, { error: parsed.error });
    return;
  }

  const body = parsed.body;
  const action = sanitizeText(body.action, 40);

  if (action === 'diagnostic_ping') {
    if (authCheck.role !== 'SUPER_ADMIN') {
      sendJson(res, 403, { error: 'Only SUPER_ADMIN may run server Gemini diagnostics.' });
      return;
    }
    if (!aiEnv.geminiConfigured) {
      sendJson(res, 200, {
        ok: true,
        diagnostic: {
          ok: false,
          status: aiEnv.enabled ? 'fallback_missing_key' : 'fallback_disabled',
          latencyMs: 0,
          detail: 'GEMINI_API_KEY is not configured in Vercel environment variables. Zero-cost fallback mode is active.',
        },
      });
      return;
    }
    const diag = await pingGeminiDiagnostic(aiEnv.geminiApiKey, aiEnv.geminiModel);
    await db.collection('aiTelemetry').doc('summary').set(
      {
        lastDiagnosticAt: new Date().toISOString(),
        lastDiagnosticStatus: diag.status,
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );
    sendJson(res, 200, { ok: true, diagnostic: diag });
    return;
  }

  if (action === 'save_config') {
    if (!['SUPER_ADMIN', 'ADMIN', 'CONTENT_MANAGER'].includes(authCheck.role)) {
      sendJson(res, 403, { error: 'Your role has read-only access to AI configuration.' });
      return;
    }

    const rawCfg =
      body.config && typeof body.config === 'object'
        ? (body.config as Record<string, unknown>)
        : null;
    if (!rawCfg) {
      sendJson(res, 400, { error: 'Invalid AI configuration payload.' });
      return;
    }

    const existingSnap = await db.collection('settings').doc('aiAssistant').get();
    const existing = existingSnap.exists
      ? ({ ...DEFAULT_AI_ASSISTANT_CONFIG, ...existingSnap.data() } as AiAssistantConfig)
      : DEFAULT_AI_ASSISTANT_CONFIG;

    // Only SUPER_ADMIN can change global enabled flag, safety rate limits, or animation bounds
    const isSuper = authCheck.role === 'SUPER_ADMIN';

    const nextConfig: AiAssistantConfig = {
      ...existing,
      assistantName: sanitizeText(rawCfg.assistantName, 40) || existing.assistantName,
      assistantTagline: sanitizeText(rawCfg.assistantTagline, 80) || existing.assistantTagline,
      showProactiveWelcome:
        typeof rawCfg.showProactiveWelcome === 'boolean'
          ? rawCfg.showProactiveWelcome
          : existing.showProactiveWelcome,
      defaultLanguage:
        rawCfg.defaultLanguage === 'hi' || rawCfg.defaultLanguage === 'hinglish'
          ? rawCfg.defaultLanguage
          : 'en',
      welcomeMessages:
        rawCfg.welcomeMessages && typeof rawCfg.welcomeMessages === 'object'
          ? (rawCfg.welcomeMessages as AiAssistantConfig['welcomeMessages'])
          : existing.welcomeMessages,
      disclosureText:
        rawCfg.disclosureText && typeof rawCfg.disclosureText === 'object'
          ? (rawCfg.disclosureText as AiAssistantConfig['disclosureText'])
          : existing.disclosureText,
      handoverPhone: sanitizeText(rawCfg.handoverPhone, 30) || existing.handoverPhone,
      handoverWhatsapp: sanitizeText(rawCfg.handoverWhatsapp, 30) || existing.handoverWhatsapp,
      handoverEmail: sanitizeText(rawCfg.handoverEmail, 120) || existing.handoverEmail,
      enabled: isSuper && typeof rawCfg.enabled === 'boolean' ? rawCfg.enabled : existing.enabled,
      animationIntensity:
        isSuper &&
        (rawCfg.animationIntensity === 'standard' ||
          rawCfg.animationIntensity === 'subtle' ||
          rawCfg.animationIntensity === 'minimal')
          ? rawCfg.animationIntensity
          : existing.animationIntensity,
      dailyRequestLimit: isSuper
        ? Math.min(5000, Math.max(10, Number(rawCfg.dailyRequestLimit || existing.dailyRequestLimit)))
        : existing.dailyRequestLimit,
      sessionRequestLimit: isSuper
        ? Math.min(50, Math.max(3, Number(rawCfg.sessionRequestLimit || existing.sessionRequestLimit)))
        : existing.sessionRequestLimit,
      updatedAt: new Date().toISOString(),
    };

    await db.collection('settings').doc('aiAssistant').set(nextConfig, { merge: true });
    sendJson(res, 200, { ok: true, config: nextConfig });
    return;
  }

  if (action === 'save_knowledge') {
    if (!['SUPER_ADMIN', 'ADMIN', 'CONTENT_MANAGER'].includes(authCheck.role)) {
      sendJson(res, 403, { error: 'Insufficient permissions to modify AI knowledge base.' });
      return;
    }

    const rawEntry =
      body.entry && typeof body.entry === 'object'
        ? (body.entry as Record<string, unknown>)
        : null;
    if (!rawEntry) {
      sendJson(res, 400, { error: 'Knowledge entry payload is required.' });
      return;
    }

    const title = sanitizeText(rawEntry.title, 160);
    const contentEn = sanitizeText(rawEntry.contentEn, 1500);
    if (title.length < 3 || contentEn.length < 10) {
      sendJson(res, 400, { error: 'Title and English guidance content are required.' });
      return;
    }

    const rawId = sanitizeText(rawEntry.id, 80).replace(/[^a-zA-Z0-9_-]/g, '');
    const docRef = rawId
      ? db.collection('aiKnowledge').doc(rawId)
      : db.collection('aiKnowledge').doc();

    const keywords = Array.isArray(rawEntry.keywords)
      ? rawEntry.keywords.map((k) => sanitizeText(k, 40).toLowerCase()).filter(Boolean).slice(0, 15)
      : sanitizeText(rawEntry.keywords, 300)
          .split(',')
          .map((k) => k.trim().toLowerCase())
          .filter(Boolean)
          .slice(0, 15);

    const entry: AiKnowledgeEntry = {
      id: docRef.id,
      category:
        rawEntry.category === 'Services' ||
        rawEntry.category === 'Location Guide' ||
        rawEntry.category === 'Legal & Process' ||
        rawEntry.category === 'Advisory Template'
          ? rawEntry.category
          : 'FAQ',
      title,
      keywords,
      contentEn,
      contentHi: sanitizeText(rawEntry.contentHi, 1500),
      contentHinglish: sanitizeText(rawEntry.contentHinglish, 1500),
      enabled: rawEntry.enabled !== false,
      updatedAt: new Date().toISOString(),
    };

    await docRef.set(entry, { merge: true });
    sendJson(res, 200, { ok: true, entry });
    return;
  }

  if (action === 'delete_knowledge') {
    if (!['SUPER_ADMIN', 'ADMIN', 'CONTENT_MANAGER'].includes(authCheck.role)) {
      sendJson(res, 403, { error: 'Insufficient permissions to delete AI knowledge entries.' });
      return;
    }
    const id = sanitizeText(body.id, 80).replace(/[^a-zA-Z0-9_-]/g, '');
    if (!id) {
      sendJson(res, 400, { error: 'Knowledge entry ID is required.' });
      return;
    }
    await db.collection('aiKnowledge').doc(id).delete();
    sendJson(res, 200, { ok: true, deletedId: id });
    return;
  }

  sendJson(res, 400, { error: 'Unsupported AI admin action.' });
}
