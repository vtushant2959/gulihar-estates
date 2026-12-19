import { DEFAULT_AI_ASSISTANT_CONFIG } from '../data/aiKnowledgeBase.ts';
import { buildAdminApiHeaders, buildApiUrl, buildPublicApiHeaders } from '../lib/api.ts';
import type {
  AiAssistantConfig,
  AiChatApiResponse,
  AiKnowledgeEntry,
  AiLanguage,
  AiTelemetrySummary,
  Property,
} from '../types/index.ts';

export interface PublicAiRuntimeResponse {
  config: AiAssistantConfig;
  mode: 'ai' | 'fallback';
  enabled: boolean;
}

export async function fetchPublicAiRuntime(): Promise<PublicAiRuntimeResponse> {
  try {
    const res = await fetch(buildApiUrl('/api/ai/chat'), { method: 'GET' });
    if (!res.ok) {
      return {
        config: DEFAULT_AI_ASSISTANT_CONFIG,
        mode: 'fallback',
        enabled: DEFAULT_AI_ASSISTANT_CONFIG.enabled,
      };
    }
    const data = (await res.json()) as {
      ok?: boolean;
      config?: AiAssistantConfig;
      runtime?: { enabled?: boolean; mode?: 'ai' | 'fallback' };
    };
    return {
      config: data.config ? { ...DEFAULT_AI_ASSISTANT_CONFIG, ...data.config } : DEFAULT_AI_ASSISTANT_CONFIG,
      mode: data.runtime?.mode === 'ai' ? 'ai' : 'fallback',
      enabled: data.runtime?.enabled ?? DEFAULT_AI_ASSISTANT_CONFIG.enabled,
    };
  } catch {
    return {
      config: DEFAULT_AI_ASSISTANT_CONFIG,
      mode: 'fallback',
      enabled: DEFAULT_AI_ASSISTANT_CONFIG.enabled,
    };
  }
}

export async function sendAiAdvisorMessage(params: {
  message: string;
  history: Array<{ role: 'user' | 'assistant'; text: string }>;
  language?: AiLanguage;
  sessionId: string;
  routePath: string;
  activeProperty?: Property | null;
  propertiesSnapshot: Property[];
  isNewConversation?: boolean;
  sandboxPreview?: boolean;
}): Promise<AiChatApiResponse> {
  try {
    const headers = await buildPublicApiHeaders();
    const publishedSnapshot = params.propertiesSnapshot
      .filter((p) => p.published === true && p.availability !== 'Draft' && p.availability !== 'Archived')
      .slice(0, 48)
      .map((p) => ({
        id: p.id,
        referenceId: p.referenceId,
        slug: p.slug,
        title: p.title,
        subtitle: p.subtitle,
        category: p.category,
        subType: p.subType,
        subCategorySlug: p.subCategorySlug,
        transactionType: p.transactionType,
        locationGroup: p.locationGroup,
        locationSlug: p.locationSlug,
        location: p.location,
        sector: p.sector,
        city: p.city,
        priceInr: p.priceInr,
        priceUnit: p.priceUnit,
        priceLabel: p.priceLabel,
        areaSqFt: p.areaSqFt,
        landAreaDisplay: p.specifications?.landAreaDisplay,
        bedrooms: p.bedrooms,
        bathrooms: p.bathrooms,
        furnishing: p.furnishing,
        propertyStatus: p.propertyStatus,
        availability: p.availability,
        published: true,
        featured: p.featured,
        isSampleInventory: p.isSampleInventory,
        coverImage: p.coverImage,
        description: p.description?.slice(0, 260),
      }));

    const res = await fetch(buildApiUrl('/api/ai/chat'), {
      method: 'POST',
      headers,
      body: JSON.stringify({
        message: params.message,
        history: params.history.slice(-8),
        language: params.language,
        sessionId: params.sessionId,
        routePath: params.routePath,
        activePropertyId: params.activeProperty?.id,
        isNewConversation: Boolean(params.isNewConversation),
        sandboxPreview: Boolean(params.sandboxPreview),
        publicPropertiesFallback: publishedSnapshot,
      }),
    });

    const data = (await res.json()) as Partial<AiChatApiResponse> & { error?: string };
    if (!res.ok) {
      if (res.status === 429) {
        return {
          ok: false,
          reply:
            data.error ||
            'You have reached the message limit for this session. Start a new chat or call +91 9220123800.',
          language: params.language || 'en',
          mode: 'fallback',
          modeLabel: 'Session Limit Reached',
          providerStatus: 'fallback_quota',
          intent: 'human_handover',
          extracted: {},
          recommendedProperties: [],
          suggestedPrompts: ['Connect with Sunil & Satvik Gulihar'],
          workflowTrigger: 'human_handover',
          error: data.error,
        };
      }
      throw new Error(data.error || 'AI endpoint error');
    }

    if (data.ok && data.reply) {
      return data as AiChatApiResponse;
    }
    throw new Error('Malformed AI response');
  } catch {
    // Graceful client deterministic fallback if network or API bridge is temporarily unreachable
    const { buildDeterministicAdvisorReply } = await import('../utils/aiAdvisorEngine.ts');
    const det = buildDeterministicAdvisorReply({
      message: params.message,
      manualLanguage: params.language,
      properties: params.propertiesSnapshot,
      activeProperty: params.activeProperty,
      routePath: params.routePath,
    });
    return {
      ok: true,
      ...det,
      providerStatus: 'fallback_error',
    };
  }
}

export interface AdminAiDashboardPayload {
  ok: boolean;
  config: AiAssistantConfig;
  customKnowledge: AiKnowledgeEntry[];
  builtInKnowledgeCount: number;
  telemetry: AiTelemetrySummary;
  health: {
    aiEnabledInEnv: boolean;
    aiEnabledInConfig: boolean;
    provider: string;
    geminiModel: string;
    geminiConfigured: boolean;
    firebaseAdminConfigured: boolean;
    fallbackModeActive: boolean;
    dailyRequestLimit: number;
    sessionRequestLimit: number;
  };
  error?: string;
}

export async function fetchAdminAiDashboard(): Promise<AdminAiDashboardPayload | { ok: false; error: string }> {
  try {
    const headers = await buildAdminApiHeaders();
    const res = await fetch(buildApiUrl('/api/admin/ai'), { method: 'GET', headers });
    const data = (await res.json()) as AdminAiDashboardPayload & { error?: string };
    if (!res.ok || !data.ok) {
      return { ok: false, error: data.error || 'Unable to load AI console metrics.' };
    }
    return data;
  } catch {
    return { ok: false, error: 'Unable to reach /api/admin/ai right now.' };
  }
}

export async function postAdminAiAction(
  payload: Record<string, unknown>
): Promise<{ ok: boolean; error?: string; [key: string]: unknown }> {
  try {
    const headers = await buildAdminApiHeaders();
    const res = await fetch(buildApiUrl('/api/admin/ai'), {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as { ok?: boolean; error?: string; [key: string]: unknown };
    if (!res.ok || !data.ok) {
      return { ok: false, error: data.error || 'AI admin action failed.' };
    }
    return { ...data, ok: true };
  } catch {
    return { ok: false, error: 'Network error communicating with /api/admin/ai.' };
  }
}
