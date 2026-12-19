import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertCircle,
  BookOpen,
  Calendar,
  CheckCircle2,
  Eye,
  Inbox,
  Loader2,
  Lock,
  MessageSquare,
  Plus,
  RefreshCw,
  Save,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { GuliharAIChatPanel } from '../../components/ai/GuliharAIChatPanel';
import { useEstate } from '../../context/EstateContext';
import {
  DEFAULT_AI_ASSISTANT_CONFIG,
  DEFAULT_AI_KNOWLEDGE_BASE,
} from '../../data/aiKnowledgeBase';
import { useAuth } from '../../hooks/useAuth';
import {
  fetchAdminAiDashboard,
  postAdminAiAction,
  type AdminAiDashboardPayload,
} from '../../services/aiAssistantService';
import type {
  AiAssistantConfig,
  AiChatMessage,
  AiContextKey,
  AiKnowledgeEntry,
  AiLanguage,
  AiMascotState,
  AiTelemetrySummary,
} from '../../types';
import { canConfigureAiLimits, canEditAiKnowledge } from '../../utils/rbac';

type AiAdminSubTab = 'overview' | 'settings' | 'knowledge' | 'leads' | 'health' | 'preview';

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

const CONTEXT_OPTIONS: { key: AiContextKey; label: string }[] = [
  { key: 'general', label: 'General / Homepage' },
  { key: 'residential', label: 'Residential' },
  { key: 'commercial', label: 'Commercial' },
  { key: 'rental', label: 'Rental & Lease' },
  { key: 'investment', label: 'Investment Advisory' },
  { key: 'industrial', label: 'Industrial' },
  { key: 'agricultural', label: 'Agricultural Land' },
  { key: 'sell_property', label: 'Sell Your Property' },
  { key: 'property_detail', label: 'Property Detail Page' },
  { key: 'contact', label: 'Contact & Consultation' },
];

const PREVIEW_ROUTES = [
  { path: '/', label: 'Homepage (/)' },
  { path: '/properties', label: 'Residential (/properties)' },
  { path: '/commercial', label: 'Commercial (/commercial)' },
  { path: '/rental', label: 'Rental (/rental)' },
  { path: '/sell-your-property', label: 'Sell Property (/sell-your-property)' },
  { path: '/investment-advisory', label: 'Investment (/investment-advisory)' },
];

interface AdminAiAssistantPanelProps {
  onOpenLeads?: () => void;
}

export function AdminAiAssistantPanel({ onOpenLeads }: AdminAiAssistantPanelProps) {
  const { adminUser } = useAuth();
  const { leads } = useEstate();

  const isSuperAdmin = canConfigureAiLimits(adminUser?.role);
  const canEditKb = canEditAiKnowledge(adminUser?.role);

  const [subTab, setSubTab] = useState<AiAdminSubTab>('overview');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [diagnosticRunning, setDiagnosticRunning] = useState(false);
  const [banner, setBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [config, setConfig] = useState<AiAssistantConfig>(DEFAULT_AI_ASSISTANT_CONFIG);
  const [telemetry, setTelemetry] = useState<AiTelemetrySummary>(EMPTY_TELEMETRY);
  const [customKnowledge, setCustomKnowledge] = useState<AiKnowledgeEntry[]>([]);
  const [health, setHealth] = useState<AdminAiDashboardPayload['health']>({
    aiEnabledInEnv: true,
    aiEnabledInConfig: true,
    provider: 'gemini',
    geminiModel: 'gemini-4-hydrogen',
    geminiConfigured: false,
    firebaseAdminConfigured: false,
    fallbackModeActive: true,
    dailyRequestLimit: 250,
    sessionRequestLimit: 18,
  });
  const [apiNotice, setApiNotice] = useState<string | null>(null);

  // Welcome message editor context selection
  const [editingContext, setEditingContext] = useState<AiContextKey>('general');

  // Knowledge base state
  const [kbSearch, setKbSearch] = useState('');
  const [kbFormOpen, setKbFormOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<AiKnowledgeEntry>({
    id: '',
    category: 'FAQ',
    title: '',
    keywords: [],
    contentEn: '',
    contentHi: '',
    contentHinglish: '',
    enabled: true,
  });
  const [keywordsInput, setKeywordsInput] = useState('');

  // Diagnostic ping result
  const [diagnosticResult, setDiagnosticResult] = useState<{
    ok: boolean;
    status: string;
    latencyMs: number;
    detail: string;
  } | null>(null);

  // Sandbox Preview state
  const [previewRoute, setPreviewRoute] = useState('/');
  const [previewLang, setPreviewLang] = useState<AiLanguage>('en');
  const [previewMascotState, setPreviewMascotState] = useState<AiMascotState>('idle');
  const [previewSessionId, setPreviewSessionId] = useState(
    () => `admin-sandbox-${Date.now()}`
  );
  const [previewMessages, setPreviewMessages] = useState<AiChatMessage[]>([]);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setApiNotice(null);
    const res = await fetchAdminAiDashboard();
    if (res.ok) {
      setConfig({ ...DEFAULT_AI_ASSISTANT_CONFIG, ...res.config });
      setTelemetry({ ...EMPTY_TELEMETRY, ...res.telemetry });
      setCustomKnowledge(res.customKnowledge || []);
      setHealth(res.health);
    } else {
      setApiNotice(
        res.error ||
          'Server AI endpoint metrics unavailable in local client preview. Default runtime settings are shown.'
      );
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const aiLeads = useMemo(
    () =>
      leads.filter(
        (l) =>
          l.leadSourceChannel === 'AI Assistant' ||
          (l.source || '').toLowerCase().startsWith('ai-assistant')
      ),
    [leads]
  );

  const aiSiteVisitLeads = useMemo(
    () => aiLeads.filter((l) => Boolean(l.siteVisitDetails) || l.status === 'Site Visit Scheduled'),
    [aiLeads]
  );

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEditKb) {
      setBanner({ type: 'err', text: 'Your role has read-only access to AI settings.' });
      return;
    }
    setSaving(true);
    setBanner(null);
    const res = await postAdminAiAction({
      action: 'save_config',
      config,
    });
    setSaving(false);
    if (res.ok) {
      if (res.config && typeof res.config === 'object') {
        setConfig({ ...DEFAULT_AI_ASSISTANT_CONFIG, ...(res.config as AiAssistantConfig) });
      }
      setBanner({ type: 'ok', text: 'AI Assistant configuration saved to Firestore.' });
    } else {
      setBanner({ type: 'err', text: res.error || 'Unable to save AI configuration.' });
    }
  };

  const openNewKbForm = () => {
    setEditingEntry({
      id: '',
      category: 'FAQ',
      title: '',
      keywords: [],
      contentEn: '',
      contentHi: '',
      contentHinglish: '',
      enabled: true,
    });
    setKeywordsInput('');
    setKbFormOpen(true);
  };

  const openEditKbForm = (entry: AiKnowledgeEntry) => {
    setEditingEntry({ ...entry });
    setKeywordsInput(entry.keywords.join(', '));
    setKbFormOpen(true);
  };

  const handleSaveKnowledge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEditKb) return;
    setSaving(true);
    setBanner(null);
    const keywords = keywordsInput
      .split(',')
      .map((k) => k.trim().toLowerCase())
      .filter(Boolean);

    const res = await postAdminAiAction({
      action: 'save_knowledge',
      entry: {
        ...editingEntry,
        keywords,
      },
    });
    setSaving(false);
    if (res.ok) {
      setKbFormOpen(false);
      setBanner({ type: 'ok', text: 'Custom AI knowledge entry saved to Firestore.' });
      await loadDashboard();
    } else {
      setBanner({ type: 'err', text: res.error || 'Failed to save knowledge entry.' });
    }
  };

  const handleToggleKnowledgeEnabled = async (entry: AiKnowledgeEntry) => {
    if (!canEditKb) return;
    setSaving(true);
    const res = await postAdminAiAction({
      action: 'save_knowledge',
      entry: { ...entry, enabled: !entry.enabled },
    });
    setSaving(false);
    if (res.ok) {
      await loadDashboard();
    } else {
      setBanner({ type: 'err', text: res.error || 'Unable to update entry visibility.' });
    }
  };

  const handleDeleteKnowledge = async (id: string) => {
    if (!canEditKb) return;
    setSaving(true);
    setBanner(null);
    const res = await postAdminAiAction({
      action: 'delete_knowledge',
      id,
    });
    setSaving(false);
    if (res.ok) {
      setBanner({ type: 'ok', text: 'Custom knowledge entry removed.' });
      await loadDashboard();
    } else {
      setBanner({ type: 'err', text: res.error || 'Unable to delete knowledge entry.' });
    }
  };

  const handleRunDiagnostic = async () => {
    if (!isSuperAdmin) return;
    setDiagnosticRunning(true);
    setDiagnosticResult(null);
    const res = await postAdminAiAction({ action: 'diagnostic_ping' });
    setDiagnosticRunning(false);
    if (res.ok && res.diagnostic && typeof res.diagnostic === 'object') {
      const diag = res.diagnostic as {
        ok: boolean;
        status: string;
        latencyMs: number;
        detail: string;
      };
      setDiagnosticResult(diag);
      await loadDashboard();
    } else {
      setBanner({ type: 'err', text: res.error || 'Diagnostic ping failed.' });
    }
  };

  const filteredBuiltInKb = useMemo(() => {
    const q = kbSearch.trim().toLowerCase();
    if (!q) return DEFAULT_AI_KNOWLEDGE_BASE;
    return DEFAULT_AI_KNOWLEDGE_BASE.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.contentEn.toLowerCase().includes(q) ||
        item.keywords.some((k) => k.toLowerCase().includes(q))
    );
  }, [kbSearch]);

  const filteredCustomKb = useMemo(() => {
    const q = kbSearch.trim().toLowerCase();
    if (!q) return customKnowledge;
    return customKnowledge.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.contentEn.toLowerCase().includes(q) ||
        item.keywords.some((k) => k.toLowerCase().includes(q))
    );
  }, [customKnowledge, kbSearch]);

  const resetSandboxPreview = () => {
    setPreviewSessionId(`admin-sandbox-${Date.now()}`);
    setPreviewMessages([]);
    setPreviewMascotState('idle');
  };

  const subTabs: { id: AiAdminSubTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'overview', label: 'Overview', icon: Sparkles },
    { id: 'settings', label: 'Assistant Settings', icon: Settings },
    { id: 'knowledge', label: 'Knowledge Base', icon: BookOpen },
    { id: 'leads', label: `AI Leads (${aiLeads.length})`, icon: Inbox },
    { id: 'health', label: 'System Health', icon: Activity },
    { id: 'preview', label: 'Sandbox Preview', icon: Eye },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="font-mono text-[10px] tracking-[0.26em] uppercase text-[#B79A69]">
            Intelligent Advisory &amp; Lead Qualification
          </span>
          <h2 className="mt-2 font-serif text-3xl text-[#171917] font-light">
            Gulihar AI Assistant Control
          </h2>
          <p className="mt-1 text-sm text-[#4A4E48]">
            Manage multilingual prompts, safe rate limits, verified knowledge guidance, AI-qualified leads, and Gemini API health.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadDashboard()}
          disabled={loading}
          className="inline-flex items-center gap-2 border border-[#171917]/20 bg-white px-4 py-2.5 text-xs uppercase tracking-[0.18em] text-[#171917] hover:border-[#171917] disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh Metrics
        </button>
      </div>

      {/* Sub-navigation tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#171917]/12 pb-3">
        {subTabs.map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs uppercase tracking-[0.16em] border transition-colors ${
                active
                  ? 'bg-[#171917] text-[#F5F2EA] border-[#171917]'
                  : 'bg-white text-[#4A4E48] border-[#171917]/15 hover:text-[#171917]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {apiNotice && (
        <div className="border border-amber-700/25 bg-amber-50 px-4 py-3 text-xs text-amber-950 flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
          <span>{apiNotice}</span>
        </div>
      )}

      {banner && (
        <div
          className={`border px-4 py-3 text-sm flex items-center justify-between gap-3 ${
            banner.type === 'ok'
              ? 'border-emerald-700/25 bg-emerald-50 text-emerald-900'
              : 'border-red-700/25 bg-red-50 text-red-900'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {banner.type === 'ok' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{banner.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setBanner(null)}
            className="text-xs uppercase tracking-[0.14em] opacity-70 hover:opacity-100"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* TAB 1: OVERVIEW */}
      {subTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="border border-[#171917]/12 bg-white p-5">
              <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#7A7E75]">
                Conversations &amp; Turns
              </p>
              <p className="mt-2 font-serif text-3xl text-[#171917] tabular-nums">
                {telemetry.totalConversations}
                <span className="text-base text-[#7A7E75]"> ({telemetry.totalMessages} msgs)</span>
              </p>
              <p className="mt-1.5 text-xs text-[#4A4E48]">
                {telemetry.propertySearches} verified catalog searches
              </p>
            </div>

            <div className="border border-[#171917]/12 bg-white p-5">
              <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#7A7E75]">
                Response Routing
              </p>
              <p className="mt-2 font-serif text-3xl text-[#171917] tabular-nums">
                {telemetry.aiResponses}
                <span className="text-base text-[#7A7E75]"> Gemini</span>
              </p>
              <p className="mt-1.5 text-xs text-[#4A4E48] tabular-nums">
                {telemetry.fallbackResponses} zero-cost guided fallback replies
              </p>
            </div>

            <div className="border border-[#171917]/12 bg-white p-5">
              <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#7A7E75]">
                AI-Qualified CRM Leads
              </p>
              <p className="mt-2 font-serif text-3xl text-[#171917] tabular-nums">
                {Math.max(telemetry.aiLeadsSubmitted, aiLeads.length)}
              </p>
              <p className="mt-1.5 text-xs text-[#4A4E48] tabular-nums">
                {Math.max(telemetry.siteVisitRequests, aiSiteVisitLeads.length)} site visit requests
              </p>
            </div>

            <div className="border border-[#171917]/12 bg-white p-5">
              <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#7A7E75]">
                Runtime Mode &amp; Safety
              </p>
              <p className="mt-2 font-serif text-2xl text-[#171917]">
                {health.fallbackModeActive ? 'Fallback Active' : 'Gemini Live'}
              </p>
              <p className="mt-1.5 text-xs text-[#4A4E48] tabular-nums">
                {telemetry.humanHandovers} handovers · {telemetry.rateLimitedRequests} rate-limited
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="border border-[#171917]/12 bg-white p-6 space-y-4">
              <h3 className="font-serif text-2xl text-[#171917]">Active Assistant Profile</h3>
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <dt className="font-mono uppercase text-[10px] text-[#7A7E75]">Assistant Status</dt>
                  <dd className="mt-0.5 font-medium text-[#171917]">
                    {config.enabled ? 'Enabled on Public Website' : 'Paused / Hidden'}
                  </dd>
                </div>
                <div>
                  <dt className="font-mono uppercase text-[10px] text-[#7A7E75]">Display Title</dt>
                  <dd className="mt-0.5 font-medium text-[#171917]">{config.assistantName}</dd>
                </div>
                <div>
                  <dt className="font-mono uppercase text-[10px] text-[#7A7E75]">Configured Model</dt>
                  <dd className="mt-0.5 font-mono text-[#171917]">{health.geminiModel}</dd>
                </div>
                <div>
                  <dt className="font-mono uppercase text-[10px] text-[#7A7E75]">Rate Protection</dt>
                  <dd className="mt-0.5 text-[#171917] tabular-nums">
                    {config.sessionRequestLimit}/session · {config.dailyRequestLimit}/day
                  </dd>
                </div>
              </dl>
              <div className="pt-2 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setSubTab('settings')}
                  className="border border-[#171917]/20 px-3.5 py-2 text-[11px] uppercase tracking-[0.16em] text-[#171917] hover:bg-[#171917] hover:text-[#F5F2EA]"
                >
                  Configure Settings
                </button>
                <button
                  type="button"
                  onClick={() => setSubTab('preview')}
                  className="border border-[#B79A69] bg-[#B79A69]/10 px-3.5 py-2 text-[11px] uppercase tracking-[0.16em] text-[#171917] hover:bg-[#B79A69]/20"
                >
                  Open Sandbox Preview
                </button>
              </div>
            </div>

            <div className="border border-[#171917]/12 bg-white p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-serif text-2xl text-[#171917]">Recent AI-Qualified Leads</h3>
                <button
                  type="button"
                  onClick={() => setSubTab('leads')}
                  className="text-xs uppercase tracking-[0.16em] text-[#B79A69] hover:text-[#171917]"
                >
                  View All
                </button>
              </div>
              {aiLeads.length === 0 ? (
                <p className="text-sm text-[#4A4E48]">
                  No AI-qualified leads or site visit requests submitted yet. Once visitors request callbacks or site visits via Gulihar AI, they appear here in real time.
                </p>
              ) : (
                <div className="divide-y divide-[#171917]/10">
                  {aiLeads.slice(0, 4).map((lead) => (
                    <div key={lead.id} className="py-2.5 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#171917] truncate">
                          {lead.fullName}
                        </p>
                        <p className="text-xs text-[#7A7E75] truncate">
                          {lead.enquiryType} · {lead.location || 'Delhi NCR'}
                        </p>
                      </div>
                      <span className="font-mono text-[10px] uppercase tracking-[0.14em] px-2 py-0.5 bg-[#F5F2EA] text-[#171917]">
                        {lead.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: SETTINGS */}
      {subTab === 'settings' && (
        <form onSubmit={handleSaveConfig} className="space-y-6">
          {!canEditKb && (
            <div className="border border-[#171917]/15 bg-[#F5F2EA] px-4 py-3 text-xs text-[#4A4E48] flex items-center gap-2">
              <Lock className="w-4 h-4 text-[#B79A69]" />
              <span>
                Sales Managers have read-only access to AI Assistant configuration. Contact a Super Admin or Content Manager to modify settings.
              </span>
            </div>
          )}

          <div className="border border-[#171917]/12 bg-white p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#171917]/10 pb-4">
              <div>
                <h3 className="font-serif text-2xl text-[#171917]">Visibility &amp; Safety Limits</h3>
                <p className="text-xs text-[#4A4E48]">
                  Global activation switch, animation intensity, and server quota guards (SUPER_ADMIN controlled).
                </p>
              </div>
              {!isSuperAdmin && (
                <span className="inline-flex items-center gap-1.5 border border-[#171917]/15 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.16em] text-[#7A7E75]">
                  <Lock className="w-3 h-3" />
                  SUPER_ADMIN Only
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <label className="flex items-start gap-3 border border-[#171917]/12 p-3.5 cursor-pointer">
                <input
                  type="checkbox"
                  disabled={!isSuperAdmin}
                  checked={config.enabled}
                  onChange={(e) => setConfig((p) => ({ ...p, enabled: e.target.checked }))}
                  className="mt-1 h-4 w-4 accent-[#171917]"
                />
                <span>
                  <span className="block text-sm font-medium text-[#171917]">Enable Public Widget</span>
                  <span className="block text-xs text-[#7A7E75]">Show Gulihar AI on public routes</span>
                </span>
              </label>

              <label className="flex items-start gap-3 border border-[#171917]/12 p-3.5 cursor-pointer">
                <input
                  type="checkbox"
                  disabled={!canEditKb}
                  checked={config.showProactiveWelcome}
                  onChange={(e) =>
                    setConfig((p) => ({ ...p, showProactiveWelcome: e.target.checked }))
                  }
                  className="mt-1 h-4 w-4 accent-[#171917]"
                />
                <span>
                  <span className="block text-sm font-medium text-[#171917]">Proactive Welcome</span>
                  <span className="block text-xs text-[#7A7E75]">Dismissible greeting bubble</span>
                </span>
              </label>

              <div>
                <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1">
                  Animation Intensity
                </label>
                <select
                  disabled={!isSuperAdmin}
                  value={config.animationIntensity}
                  onChange={(e) =>
                    setConfig((p) => ({
                      ...p,
                      animationIntensity: e.target.value as AiAssistantConfig['animationIntensity'],
                    }))
                  }
                  className="w-full border border-[#171917]/15 bg-white px-3 py-2 text-sm text-[#171917] disabled:bg-[#F5F2EA]"
                >
                  <option value="standard">Standard (GSAP Architectural)</option>
                  <option value="subtle">Subtle (Gentle Float)</option>
                  <option value="minimal">Minimal (Static Reduced Motion)</option>
                </select>
              </div>

              <div>
                <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1">
                  Default Language
                </label>
                <select
                  disabled={!canEditKb}
                  value={config.defaultLanguage}
                  onChange={(e) =>
                    setConfig((p) => ({
                      ...p,
                      defaultLanguage: e.target.value as AiLanguage,
                    }))
                  }
                  className="w-full border border-[#171917]/15 bg-white px-3 py-2 text-sm text-[#171917]"
                >
                  <option value="en">English (EN)</option>
                  <option value="hi">Hindi (Devanagari)</option>
                  <option value="hinglish">Hinglish (Conversational)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1">
                  Daily Global Request Cap (10 to 5000)
                </label>
                <input
                  type="number"
                  min={10}
                  max={5000}
                  disabled={!isSuperAdmin}
                  value={config.dailyRequestLimit}
                  onChange={(e) =>
                    setConfig((p) => ({
                      ...p,
                      dailyRequestLimit: Number(e.target.value) || 250,
                    }))
                  }
                  className="w-full border border-[#171917]/15 px-3 py-2 text-sm text-[#171917] tabular-nums disabled:bg-[#F5F2EA]"
                />
              </div>

              <div>
                <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1">
                  Per-Session Message Cap (3 to 50)
                </label>
                <input
                  type="number"
                  min={3}
                  max={50}
                  disabled={!isSuperAdmin}
                  value={config.sessionRequestLimit}
                  onChange={(e) =>
                    setConfig((p) => ({
                      ...p,
                      sessionRequestLimit: Number(e.target.value) || 18,
                    }))
                  }
                  className="w-full border border-[#171917]/15 px-3 py-2 text-sm text-[#171917] tabular-nums disabled:bg-[#F5F2EA]"
                />
              </div>
            </div>
          </div>

          <div className="border border-[#171917]/12 bg-white p-6 space-y-5">
            <h3 className="font-serif text-2xl text-[#171917]">Brand Persona &amp; Advisor Handover</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1">
                  Assistant Name
                </label>
                <input
                  type="text"
                  disabled={!canEditKb}
                  value={config.assistantName}
                  onChange={(e) => setConfig((p) => ({ ...p, assistantName: e.target.value }))}
                  className="w-full border border-[#171917]/15 px-3 py-2 text-sm text-[#171917]"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1">
                  Assistant Subtitle
                </label>
                <input
                  type="text"
                  disabled={!canEditKb}
                  value={config.assistantTagline}
                  onChange={(e) => setConfig((p) => ({ ...p, assistantTagline: e.target.value }))}
                  className="w-full border border-[#171917]/15 px-3 py-2 text-sm text-[#171917]"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1">
                  Handover Phone Number
                </label>
                <input
                  type="text"
                  disabled={!canEditKb}
                  value={config.handoverPhone}
                  onChange={(e) => setConfig((p) => ({ ...p, handoverPhone: e.target.value }))}
                  className="w-full border border-[#171917]/15 px-3 py-2 text-sm text-[#171917]"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1">
                  Handover WhatsApp Number (digits only, e.g. 919220123800)
                </label>
                <input
                  type="text"
                  disabled={!canEditKb}
                  value={config.handoverWhatsapp}
                  onChange={(e) => setConfig((p) => ({ ...p, handoverWhatsapp: e.target.value }))}
                  className="w-full border border-[#171917]/15 px-3 py-2 text-sm text-[#171917]"
                />
              </div>
            </div>
          </div>

          <div className="border border-[#171917]/12 bg-white p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-serif text-2xl text-[#171917]">Context Welcome Messages</h3>
                <p className="text-xs text-[#4A4E48]">
                  Customize greetings per website section in English, Hindi, and Hinglish.
                </p>
              </div>
              <select
                aria-label="Select route context to edit"
                value={editingContext}
                onChange={(e) => setEditingContext(e.target.value as AiContextKey)}
                className="border border-[#171917]/15 bg-[#F5F2EA]/50 px-3 py-2 text-sm text-[#171917]"
              >
                {CONTEXT_OPTIONS.map((ctx) => (
                  <option key={ctx.key} value={ctx.key}>
                    {ctx.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 gap-4">
              {(['en', 'hi', 'hinglish'] as const).map((langKey) => (
                <div key={langKey}>
                  <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1">
                    {langKey === 'en' ? 'English' : langKey === 'hi' ? 'Hindi (Devanagari)' : 'Hinglish'}
                  </label>
                  <textarea
                    rows={2}
                    disabled={!canEditKb}
                    value={config.welcomeMessages[editingContext]?.[langKey] || ''}
                    onChange={(e) =>
                      setConfig((p) => ({
                        ...p,
                        welcomeMessages: {
                          ...p.welcomeMessages,
                          [editingContext]: {
                            ...(p.welcomeMessages[editingContext] || {
                              en: '',
                              hi: '',
                              hinglish: '',
                            }),
                            [langKey]: e.target.value,
                          },
                        },
                      }))
                    }
                    className="w-full border border-[#171917]/15 px-3 py-2 text-sm text-[#171917] focus:border-[#171917] focus:outline-none"
                  />
                </div>
              ))}
            </div>
          </div>

          {canEditKb && (
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 bg-[#171917] text-[#F5F2EA] px-6 py-3 text-xs uppercase tracking-[0.2em] hover:bg-[#343A31] disabled:opacity-50"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                Save Assistant Settings
              </button>
            </div>
          )}
        </form>
      )}

      {/* TAB 3: KNOWLEDGE BASE */}
      {subTab === 'knowledge' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-[#171917]/12 p-4">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 text-[#7A7E75] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={kbSearch}
                onChange={(e) => setKbSearch(e.target.value)}
                placeholder="Search FAQ, RERA, Faridabad, Noida, seller process..."
                className="w-full border border-[#171917]/15 pl-9 pr-3 py-2 text-sm text-[#171917] focus:border-[#171917] focus:outline-none"
              />
            </div>
            {canEditKb && (
              <button
                type="button"
                onClick={openNewKbForm}
                className="inline-flex items-center gap-2 bg-[#171917] text-[#F5F2EA] px-4 py-2 text-xs uppercase tracking-[0.18em] hover:bg-[#343A31]"
              >
                <Plus className="w-4 h-4" />
                Add Custom Guidance
              </button>
            )}
          </div>

          {kbFormOpen && canEditKb && (
            <form
              onSubmit={handleSaveKnowledge}
              className="border border-[#B79A69]/45 bg-white p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-serif text-2xl text-[#171917]">
                  {editingEntry.id ? 'Edit Custom Knowledge Entry' : 'New Custom Knowledge Entry'}
                </h3>
                <button
                  type="button"
                  onClick={() => setKbFormOpen(false)}
                  className="text-xs uppercase tracking-[0.16em] text-[#7A7E75] hover:text-[#171917]"
                >
                  Cancel
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1">
                    Title
                  </label>
                  <input
                    type="text"
                    required
                    value={editingEntry.title}
                    onChange={(e) => setEditingEntry((p) => ({ ...p, title: e.target.value }))}
                    placeholder="e.g. Greater Faridabad Sector 75 to 89 Guidance"
                    className="w-full border border-[#171917]/15 px-3 py-2 text-sm text-[#171917]"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1">
                    Category
                  </label>
                  <select
                    value={editingEntry.category}
                    onChange={(e) =>
                      setEditingEntry((p) => ({
                        ...p,
                        category: e.target.value as AiKnowledgeEntry['category'],
                      }))
                    }
                    className="w-full border border-[#171917]/15 bg-white px-3 py-2 text-sm text-[#171917]"
                  >
                    <option value="FAQ">FAQ</option>
                    <option value="Services">Services</option>
                    <option value="Location Guide">Location Guide</option>
                    <option value="Legal & Process">Legal &amp; Process</option>
                    <option value="Advisory Template">Advisory Template</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1">
                  Trigger Keywords (comma-separated)
                </label>
                <input
                  type="text"
                  value={keywordsInput}
                  onChange={(e) => setKeywordsInput(e.target.value)}
                  placeholder="faridabad, neharpar, rera, lease, registry"
                  className="w-full border border-[#171917]/15 px-3 py-2 text-sm text-[#171917]"
                />
              </div>

              <div className="grid grid-cols-1 gap-3">
                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1">
                    English Response (Required)
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={editingEntry.contentEn}
                    onChange={(e) =>
                      setEditingEntry((p) => ({ ...p, contentEn: e.target.value }))
                    }
                    className="w-full border border-[#171917]/15 px-3 py-2 text-sm text-[#171917]"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1">
                    Hindi Response (Optional)
                  </label>
                  <textarea
                    rows={2}
                    value={editingEntry.contentHi}
                    onChange={(e) =>
                      setEditingEntry((p) => ({ ...p, contentHi: e.target.value }))
                    }
                    className="w-full border border-[#171917]/15 px-3 py-2 text-sm text-[#171917]"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1">
                    Hinglish Response (Optional)
                  </label>
                  <textarea
                    rows={2}
                    value={editingEntry.contentHinglish}
                    onChange={(e) =>
                      setEditingEntry((p) => ({ ...p, contentHinglish: e.target.value }))
                    }
                    className="w-full border border-[#171917]/15 px-3 py-2 text-sm text-[#171917]"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3">
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 bg-[#171917] text-[#F5F2EA] px-5 py-2.5 text-xs uppercase tracking-[0.18em] disabled:opacity-50"
                >
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  Save Entry
                </button>
              </div>
            </form>
          )}

          {/* Custom Firestore Entries */}
          <div className="border border-[#171917]/12 bg-white p-6 space-y-4">
            <h3 className="font-serif text-xl text-[#171917]">
              Custom Advisory Guidance ({filteredCustomKb.length})
            </h3>
            {filteredCustomKb.length === 0 ? (
              <p className="text-sm text-[#4A4E48]">
                No custom Firestore entries added yet. Built-in verified FAQ and NCR advisory records below remain active.
              </p>
            ) : (
              <div className="divide-y divide-[#171917]/10">
                {filteredCustomKb.map((entry) => (
                  <div key={entry.id} className="py-4 flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-1 max-w-2xl">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#B79A69]">
                          {entry.category}
                        </span>
                        <span className="font-medium text-sm text-[#171917]">{entry.title}</span>
                        {!entry.enabled && (
                          <span className="font-mono text-[10px] uppercase bg-[#F5F2EA] px-1.5 py-0.5 text-[#7A7E75]">
                            Disabled
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#4A4E48] leading-relaxed">{entry.contentEn}</p>
                      <p className="font-mono text-[10px] text-[#7A7E75]">
                        Keywords: {entry.keywords.join(', ') || 'none'}
                      </p>
                    </div>
                    {canEditKb && (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void handleToggleKnowledgeEnabled(entry)}
                          className="border border-[#171917]/15 px-3 py-1.5 text-[11px] uppercase tracking-[0.14em] text-[#171917]"
                        >
                          {entry.enabled ? 'Disable' : 'Enable'}
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditKbForm(entry)}
                          className="border border-[#171917]/15 px-3 py-1.5 text-[11px] uppercase tracking-[0.14em] text-[#171917]"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete ${entry.title}`}
                          onClick={() => void handleDeleteKnowledge(entry.id)}
                          className="border border-red-700/25 p-1.5 text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Built-in Grounded Reference */}
          <div className="border border-[#171917]/12 bg-white p-6 space-y-4">
            <div>
              <h3 className="font-serif text-xl text-[#171917]">
                Built-In Verified Advisory Grounding ({filteredBuiltInKb.length})
              </h3>
              <p className="text-xs text-[#4A4E48]">
                Grounded directly from verified Gulihar Estates website FAQs, service mandates, and NCR legal disclaimers.
              </p>
            </div>
            <div className="divide-y divide-[#171917]/10">
              {filteredBuiltInKb.map((entry) => (
                <div key={entry.id} className="py-3.5 space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#B79A69]">
                      {entry.category}
                    </span>
                    <span className="text-sm font-medium text-[#171917]">{entry.title}</span>
                  </div>
                  <p className="text-xs text-[#4A4E48] leading-relaxed">{entry.contentEn}</p>
                  <p className="font-mono text-[10px] text-[#7A7E75]">
                    Keywords: {entry.keywords.join(', ')}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: AI-GENERATED LEADS */}
      {subTab === 'leads' && (
        <div className="border border-[#171917]/12 bg-white p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#171917]/10 pb-4">
            <div>
              <h3 className="font-serif text-2xl text-[#171917]">
                AI-Qualified Leads &amp; Site Visit Requests ({aiLeads.length})
              </h3>
              <p className="text-xs text-[#4A4E48]">
                Leads submitted through Gulihar AI carry conversation summaries and pending site visit slots inside CRM.
              </p>
            </div>
            {onOpenLeads && (
              <button
                type="button"
                onClick={onOpenLeads}
                className="border border-[#171917]/20 px-4 py-2 text-xs uppercase tracking-[0.16em] text-[#171917] hover:bg-[#171917] hover:text-[#F5F2EA]"
              >
                Open Full CRM Pipeline
              </button>
            )}
          </div>

          {aiLeads.length === 0 ? (
            <p className="py-6 text-sm text-[#4A4E48]">
              No AI-qualified leads recorded in Firestore yet. Sandbox previews do not write CRM leads.
            </p>
          ) : (
            <div className="divide-y divide-[#171917]/10">
              {aiLeads.map((lead) => (
                <div key={lead.id} className="py-4 space-y-2">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#B79A69]">
                        {lead.referenceNumber || lead.id} · {lead.enquiryType}
                      </p>
                      <h4 className="mt-0.5 font-medium text-base text-[#171917]">
                        {lead.fullName}
                      </h4>
                      <p className="text-xs text-[#4A4E48]">
                        {lead.phone} · {lead.email || 'No email'} · {lead.location || 'Delhi NCR'} ·{' '}
                        {lead.budget || 'Budget not specified'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[10px] uppercase tracking-[0.14em] px-2.5 py-1 bg-[#F5F2EA] text-[#171917]">
                        {lead.status}
                      </span>
                      <span className="text-xs text-[#7A7E75]">
                        {new Date(lead.createdAt).toLocaleDateString('en-IN')}
                      </span>
                    </div>
                  </div>

                  {lead.siteVisitDetails && (
                    <div className="border border-[#B79A69]/35 bg-[#F5F2EA]/60 px-3 py-2 text-xs text-[#171917] flex flex-wrap items-center gap-3">
                      <Calendar className="w-3.5 h-3.5 text-[#B79A69]" />
                      <span>
                        Site Visit: {lead.siteVisitDetails.preferredDate || 'Flexible date'} (
                        {lead.siteVisitDetails.preferredTime || 'Flexible slot'}) ·{' '}
                        {lead.siteVisitDetails.visitorCount || '2 Visitors'} ·{' '}
                        <strong>
                          {lead.siteVisitDetails.confirmationStatus || 'Pending Advisory Confirmation'}
                        </strong>
                      </span>
                    </div>
                  )}

                  {lead.aiSummary && (
                    <p className="text-xs text-[#4A4E48] bg-[#F5F2EA]/40 border border-[#171917]/10 px-3 py-2">
                      <strong className="text-[#171917]">AI Qualification Summary:</strong>{' '}
                      {lead.aiSummary}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 5: SYSTEM HEALTH */}
      {subTab === 'health' && (
        <div className="space-y-6">
          <div className="border border-[#171917]/12 bg-white p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#171917]/10 pb-4">
              <div>
                <h3 className="font-serif text-2xl text-[#171917]">
                  Server Provider &amp; Quota Health
                </h3>
                <p className="text-xs text-[#4A4E48]">
                  Only server-side configuration booleans are displayed. Private API keys are never transmitted to browser consoles.
                </p>
              </div>
              {isSuperAdmin && (
                <button
                  type="button"
                  onClick={() => void handleRunDiagnostic()}
                  disabled={diagnosticRunning}
                  className="inline-flex items-center gap-2 bg-[#171917] text-[#F5F2EA] px-4 py-2.5 text-xs uppercase tracking-[0.18em] hover:bg-[#343A31] disabled:opacity-50"
                >
                  {diagnosticRunning ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <ShieldCheck className="w-3.5 h-3.5 text-[#B79A69]" />
                  )}
                  Run Diagnostic Ping
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
              <div className="border border-[#171917]/10 p-4">
                <p className="font-mono uppercase text-[10px] text-[#7A7E75]">GEMINI_API_KEY</p>
                <p className="mt-1 text-sm font-medium text-[#171917]">
                  {health.geminiConfigured ? 'Configured on Server' : 'Not Configured (Fallback Active)'}
                </p>
              </div>
              <div className="border border-[#171917]/10 p-4">
                <p className="font-mono uppercase text-[10px] text-[#7A7E75]">GEMINI_MODEL</p>
                <p className="mt-1 font-mono text-sm text-[#171917]">{health.geminiModel}</p>
              </div>
              <div className="border border-[#171917]/10 p-4">
                <p className="font-mono uppercase text-[10px] text-[#7A7E75]">Firebase Admin SDK</p>
                <p className="mt-1 text-sm font-medium text-[#171917]">
                  {health.firebaseAdminConfigured ? 'Connected' : 'Pending Server Credentials'}
                </p>
              </div>
              <div className="border border-[#171917]/10 p-4">
                <p className="font-mono uppercase text-[10px] text-[#7A7E75]">Environment Flag</p>
                <p className="mt-1 text-sm font-medium text-[#171917]">
                  AI_AGENT_ENABLED = {health.aiEnabledInEnv ? 'true' : 'false'}
                </p>
              </div>
              <div className="border border-[#171917]/10 p-4">
                <p className="font-mono uppercase text-[10px] text-[#7A7E75]">Safety Guards</p>
                <p className="mt-1 text-sm font-medium text-[#171917] tabular-nums">
                  {health.sessionRequestLimit}/session · {health.dailyRequestLimit}/day
                </p>
              </div>
              <div className="border border-[#171917]/10 p-4">
                <p className="font-mono uppercase text-[10px] text-[#7A7E75]">Last Diagnostic</p>
                <p className="mt-1 text-sm font-medium text-[#171917]">
                  {telemetry.lastDiagnosticStatus || 'Not run yet'}
                </p>
                {telemetry.lastDiagnosticAt && (
                  <p className="mt-0.5 text-[11px] text-[#7A7E75]">
                    {new Date(telemetry.lastDiagnosticAt).toLocaleString('en-IN')}
                  </p>
                )}
              </div>
            </div>

            {diagnosticResult && (
              <div
                className={`border px-4 py-3 text-xs flex items-start gap-2.5 ${
                  diagnosticResult.ok
                    ? 'border-emerald-700/25 bg-emerald-50 text-emerald-950'
                    : 'border-amber-700/25 bg-amber-50 text-amber-950'
                }`}
              >
                {diagnosticResult.ok ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <div>
                  <p className="font-medium">
                    Status: {diagnosticResult.status} ({diagnosticResult.latencyMs} ms)
                  </p>
                  <p className="mt-0.5">{diagnosticResult.detail}</p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 6: SANDBOX PREVIEW */}
      {subTab === 'preview' && (
        <div className="space-y-4">
          <div className="border border-[#171917]/12 bg-white p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <MessageSquare className="w-4 h-4 text-[#B79A69]" />
              <span className="text-xs font-medium text-[#171917]">
                Admin Sandbox Mode (no CRM writes or customer emails sent)
              </span>
              <select
                aria-label="Preview Route Context"
                value={previewRoute}
                onChange={(e) => setPreviewRoute(e.target.value)}
                className="border border-[#171917]/15 bg-[#F5F2EA]/40 px-3 py-1.5 text-xs text-[#171917]"
              >
                {PREVIEW_ROUTES.map((r) => (
                  <option key={r.path} value={r.path}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={resetSandboxPreview}
              className="border border-[#171917]/20 px-3.5 py-1.5 text-[11px] uppercase tracking-[0.16em] text-[#171917]"
            >
              Reset Sandbox Chat
            </button>
          </div>

          <div className="max-w-lg mx-auto">
            <GuliharAIChatPanel
              open
              embedded
              sandboxMode
              onClose={() => setSubTab('overview')}
              config={config}
              routePath={previewRoute}
              mascotState={previewMascotState}
              setMascotState={setPreviewMascotState}
              messages={previewMessages}
              setMessages={setPreviewMessages}
              language={previewLang}
              setLanguage={setPreviewLang}
              sessionId={previewSessionId}
              onResetSession={resetSandboxPreview}
            />
          </div>
        </div>
      )}
    </div>
  );
}
