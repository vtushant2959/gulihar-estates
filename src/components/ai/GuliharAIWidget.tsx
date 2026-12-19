import React, { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { X } from 'lucide-react';
import {
  DEFAULT_AI_ASSISTANT_CONFIG,
  resolveContextKeyFromPath,
} from '../../data/aiKnowledgeBase';
import { useEstate } from '../../context/EstateContext';
import { trackEvent } from '../../lib/analytics';
import { fetchPublicAiRuntime } from '../../services/aiAssistantService';
import type {
  AiAssistantConfig,
  AiChatMessage,
  AiLanguage,
  AiMascotState,
} from '../../types';
import { GuliharMascot } from './GuliharMascot';

const LazyGuliharAIChatPanel = lazy(() => import('./GuliharAIChatPanel'));

const WELCOME_DISMISSED_KEY = 'ge_ai_welcome_dismissed_at';
const DISMISS_TTL_MS = 24 * 60 * 60 * 1000;

function createSessionId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `sess-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function GuliharAIWidget() {
  const { pathname } = useLocation();
  const { properties } = useEstate();

  // Safety guard: Public AI Assistant must NEVER appear on /admin routes
  const isAdminRoute = pathname.startsWith('/admin');

  const [config, setConfig] = useState<AiAssistantConfig>(DEFAULT_AI_ASSISTANT_CONFIG);
  const [aiEnabled, setAiEnabled] = useState(true);
  const [open, setOpen] = useState(false);
  const [showWelcomeBubble, setShowWelcomeBubble] = useState(false);
  const [mascotState, setMascotState] = useState<AiMascotState>('idle');
  const [language, setLanguage] = useState<AiLanguage>(DEFAULT_AI_ASSISTANT_CONFIG.defaultLanguage);
  const [sessionId, setSessionId] = useState<string>(() => createSessionId());

  const activeProperty = useMemo(() => {
    const match = pathname.match(/^\/properties\/([^/]+)$/);
    if (!match) return null;
    const slug = match[1].toLowerCase();
    return properties.find((p) => p.published && p.slug.toLowerCase() === slug) || null;
  }, [pathname, properties]);

  const contextKey = useMemo(
    () => resolveContextKeyFromPath(pathname, activeProperty),
    [pathname, activeProperty]
  );

  const buildInitialMessages = useCallback(
    (lang: AiLanguage): AiChatMessage[] => [
      {
        id: `welcome-${contextKey}`,
        role: 'assistant',
        text: config.welcomeMessages[contextKey]?.[lang] || config.welcomeMessages.general[lang],
        timestamp: new Date().toISOString(),
        language: lang,
      },
    ],
    [config.welcomeMessages, contextKey]
  );

  const [messages, setMessages] = useState<AiChatMessage[]>(() =>
    buildInitialMessages(DEFAULT_AI_ASSISTANT_CONFIG.defaultLanguage)
  );

  // Sync runtime config safely once on public mount
  useEffect(() => {
    if (isAdminRoute) return;
    let active = true;
    fetchPublicAiRuntime().then((runtime) => {
      if (!active) return;
      setConfig(runtime.config);
      setAiEnabled(runtime.enabled);
      setLanguage(runtime.config.defaultLanguage || 'en');
    });
    return () => {
      active = false;
    };
  }, [isAdminRoute]);

  // Reset contextual welcome greeting when route/language changes while conversation has zero user turns
  useEffect(() => {
    setMessages((prev) => {
      const hasUserTurn = prev.some((m) => m.role === 'user');
      if (hasUserTurn) return prev;
      return buildInitialMessages(language);
    });
  }, [buildInitialMessages, language]);

  // Context-aware dismissible proactive welcome bubble
  useEffect(() => {
    if (isAdminRoute || !aiEnabled || !config.showProactiveWelcome || open) {
      setShowWelcomeBubble(false);
      return;
    }

    try {
      const raw = window.localStorage.getItem(WELCOME_DISMISSED_KEY);
      if (raw && Date.now() - Number(raw) < DISMISS_TTL_MS) {
        return;
      }
      // On narrow mobile screens, avoid overlapping the active CookieConsentBanner before consent is chosen
      const cookieChoice = window.localStorage.getItem('ge_cookie_consent_v1');
      if (!cookieChoice && window.innerWidth < 640) {
        return;
      }
    } catch {
      // Ignore storage access errors
    }

    const timer = window.setTimeout(() => {
      setShowWelcomeBubble(true);
      setMascotState('welcome');
    }, Math.max(1200, config.welcomeDelayMs || 2800));

    return () => window.clearTimeout(timer);
  }, [isAdminRoute, aiEnabled, config.showProactiveWelcome, config.welcomeDelayMs, open, contextKey]);

  if (isAdminRoute || !aiEnabled) {
    return null;
  }

  const handleDismissBubble = (e: React.MouseEvent) => {
    e.stopPropagation();
    setShowWelcomeBubble(false);
    setMascotState('idle');
    try {
      window.localStorage.setItem(WELCOME_DISMISSED_KEY, String(Date.now()));
    } catch {
      // Ignore storage error
    }
  };

  const handleOpenAssistant = () => {
    setShowWelcomeBubble(false);
    setMascotState('opening');
    setOpen(true);
    trackEvent('ai_assistant_open', { context: contextKey, language });
  };

  const handleResetSession = () => {
    setSessionId(createSessionId());
    setMessages(buildInitialMessages(language));
    setMascotState('idle');
  };

  const welcomePreviewText =
    config.welcomeMessages[contextKey]?.[language] || config.welcomeMessages.general[language];

  return (
    <>
      {!open && (
        <div className="fixed bottom-[76px] right-4 sm:bottom-[78px] sm:right-5 z-40 flex flex-col items-end gap-2 pointer-events-none">
          {showWelcomeBubble && (
            <div
              role="status"
              data-testid="gulihar-ai-welcome-bubble"
              onClick={handleOpenAssistant}
              className="pointer-events-auto max-w-[270px] sm:max-w-[300px] cursor-pointer border border-[#B79A69]/45 bg-[#171917] p-3 text-[#F5F2EA] shadow-xl transition-transform duration-200 hover:-translate-y-0.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-[#B79A69]">
                    {config.assistantName}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#F5F2EA]">
                    {welcomePreviewText}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleDismissBubble}
                  aria-label="Dismiss AI welcome message"
                  className="p-0.5 text-[#A7A49B] hover:text-[#F5F2EA] shrink-0"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}

          <button
            type="button"
            data-testid="gulihar-ai-launcher"
            onClick={handleOpenAssistant}
            onMouseEnter={() => setMascotState('hover')}
            onMouseLeave={() => setMascotState(showWelcomeBubble ? 'welcome' : 'idle')}
            aria-label="Open Gulihar AI Personal Property Advisor"
            className="pointer-events-auto group flex items-center gap-2.5 border border-[#B79A69]/55 bg-[#171917] py-1.5 pl-2 pr-3.5 text-left text-[#F5F2EA] shadow-lg transition-all duration-200 hover:-translate-y-0.5 hover:border-[#B79A69] hover:bg-[#222522] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B79A69]"
          >
            <GuliharMascot
              state={mascotState}
              contextKey={contextKey}
              intensity={config.animationIntensity}
              size="sm"
            />
            <div className="leading-tight">
              <span className="block text-xs font-medium tracking-wide text-[#F5F2EA]">
                {config.assistantName}
              </span>
              <span className="block font-mono text-[9px] uppercase tracking-[0.14em] text-[#C9C2B3]">
                Property Advisor
              </span>
            </div>
          </button>
        </div>
      )}

      {open && (
        <Suspense fallback={null}>
          <LazyGuliharAIChatPanel
            open={open}
            onClose={() => {
              setOpen(false);
              setMascotState('idle');
            }}
            config={config}
            routePath={pathname}
            activeProperty={activeProperty}
            mascotState={mascotState}
            setMascotState={setMascotState}
            messages={messages}
            setMessages={setMessages}
            language={language}
            setLanguage={setLanguage}
            sessionId={sessionId}
            onResetSession={handleResetSession}
          />
        </Suspense>
      )}
    </>
  );
}
