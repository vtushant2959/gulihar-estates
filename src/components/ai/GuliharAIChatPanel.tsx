import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import gsap from 'gsap';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Mail,
  MessageCircle,
  Minimize2,
  Phone,
  RotateCcw,
  Send,
  Share2,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react';
import {
  DEFAULT_AI_ASSISTANT_CONFIG,
  getSuggestedQuestionsForContext,
  resolveContextKeyFromPath,
} from '../../data/aiKnowledgeBase';
import { useEstate } from '../../context/EstateContext';
import { trackEvent, trackLeadConversion } from '../../lib/analytics';
import { sendAiAdvisorMessage } from '../../services/aiAssistantService';
import type {
  AiAssistantConfig,
  AiChatMessage,
  AiExtractedRequirements,
  AiLanguage,
  AiMascotState,
  AiPropertyCardData,
  EnquiryType,
  Property,
} from '../../types';
import { buildWhatsAppUrl } from '../../utils/propertyFilters';
import { GuliharMascot } from './GuliharMascot';

type ActiveWorkflow = 'none' | 'lead_qualification' | 'site_visit' | 'sell_property' | 'human_handover';

interface GuliharAIChatPanelProps {
  open: boolean;
  onClose: () => void;
  config: AiAssistantConfig;
  routePath: string;
  activeProperty?: Property | null;
  mascotState: AiMascotState;
  setMascotState: React.Dispatch<React.SetStateAction<AiMascotState>>;
  messages: AiChatMessage[];
  setMessages: React.Dispatch<React.SetStateAction<AiChatMessage[]>>;
  language: AiLanguage;
  setLanguage: React.Dispatch<React.SetStateAction<AiLanguage>>;
  sessionId: string;
  onResetSession: () => void;
  sandboxMode?: boolean;
  embedded?: boolean;
}

const LANGUAGE_LABELS: Record<AiLanguage, string> = {
  en: 'EN',
  hi: 'हिं',
  hinglish: 'Hinglish',
};

function getSessionIdFallback(): string {
  return `ge-ai-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function GuliharAIChatPanel({
  open,
  onClose,
  config,
  routePath,
  activeProperty,
  mascotState,
  setMascotState,
  messages,
  setMessages,
  language,
  setLanguage,
  sessionId,
  onResetSession,
  sandboxMode = false,
  embedded = false,
}: GuliharAIChatPanelProps) {
  const { properties, siteContent, submitLead, submitSellLead } = useEstate();
  const navigate = useNavigate();

  const contextKey = useMemo(
    () => resolveContextKeyFromPath(routePath, activeProperty),
    [routePath, activeProperty]
  );

  const [inputText, setInputText] = useState('');
  const [sending, setSending] = useState(false);
  const [modeBadge, setModeBadge] = useState<string>('Guided Property Assistant');
  const [activeWorkflow, setActiveWorkflow] = useState<ActiveWorkflow>('none');
  const [lastExtracted, setLastExtracted] = useState<AiExtractedRequirements>({});
  const [referencedPropIds, setReferencedPropIds] = useState<string[]>([]);
  const [handoverSummary, setHandoverSummary] = useState<string>('');
  const [viewportBottomInset, setViewportBottomInset] = useState(0);

  // Lead / Site Visit form state
  const [selectedPropertyCard, setSelectedPropertyCard] = useState<AiPropertyCardData | null>(null);
  const [leadName, setLeadName] = useState('');
  const [leadPhone, setLeadPhone] = useState('');
  const [leadEmail, setLeadEmail] = useState('');
  const [preferredMethod, setPreferredMethod] = useState<'WhatsApp' | 'Phone Call' | 'Email'>('WhatsApp');
  const [preferredTime, setPreferredTime] = useState('Morning (10 AM - 1 PM)');
  const [timeline, setTimeline] = useState('1 to 3 months');
  const [visitDate, setVisitDate] = useState('');
  const [visitSlot, setVisitSlot] = useState('Morning (10:30 AM - 12:30 PM)');
  const [visitorCount, setVisitorCount] = useState('2 Visitors');
  const [reviewStep, setReviewStep] = useState(false);
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [marketingOptIn, setMarketingOptIn] = useState(false);
  const [workflowBusy, setWorkflowBusy] = useState(false);
  const [workflowError, setWorkflowError] = useState<string | null>(null);
  const [workflowSuccessRef, setWorkflowSuccessRef] = useState<{
    referenceNumber: string;
    message: string;
    isSiteVisit?: boolean;
  } | null>(null);

  // Seller mini-intake state
  const [sellCategory, setSellCategory] = useState('Residential');
  const [sellSubcategory, setSellSubcategory] = useState('Independent Builder Floors');
  const [sellLocationGroup, setSellLocationGroup] = useState('Faridabad');
  const [sellAddress, setSellAddress] = useState('');
  const [sellArea, setSellArea] = useState('');
  const [sellAreaUnit, setSellAreaUnit] = useState('sq. ft.');
  const [sellExpectedPrice, setSellExpectedPrice] = useState('');
  const [sellOwnership, setSellOwnership] = useState('Freehold');
  const [sellStatus, setSellStatus] = useState('Ready to Move / Vacant');

  const panelRef = useRef<HTMLDivElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const quickChipsRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const hasStartedRef = useRef(false);

  const visibleQuickActions = useMemo(() => {
    const matched = (config.quickActions || DEFAULT_AI_ASSISTANT_CONFIG.quickActions).filter(
      (qa) => !qa.contextScopes || qa.contextScopes.includes(contextKey)
    );
    return (matched.length >= 3 ? matched : config.quickActions).slice(0, 6);
  }, [config.quickActions, contextKey]);

  const contextSuggestions = useMemo(
    () => getSuggestedQuestionsForContext(contextKey, language, activeProperty),
    [contextKey, language, activeProperty]
  );

  // Scroll feed to bottom on updates
  useEffect(() => {
    if (!open && !embedded) return;
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, activeWorkflow, workflowSuccessRef, open, embedded]);

  // Mobile visualViewport keyboard adaptation
  useEffect(() => {
    if (typeof window === 'undefined' || embedded || !window.visualViewport) return;
    const handleViewport = () => {
      const vv = window.visualViewport;
      if (!vv) return;
      const keyboardOffset = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
      setViewportBottomInset(keyboardOffset > 60 ? keyboardOffset : 0);
    };
    window.visualViewport.addEventListener('resize', handleViewport);
    return () => {
      window.visualViewport?.removeEventListener('resize', handleViewport);
    };
  }, [embedded]);

  // Escape key closes panel
  useEffect(() => {
    if (!open || embedded) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, embedded, onClose]);

  // GSAP entrance & quick-chip stagger
  useEffect(() => {
    if (!open && !embedded) return;
    const panelEl = panelRef.current;
    if (!panelEl) return;

    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const ctx = gsap.context(() => {
        if (!embedded) {
          gsap.fromTo(
            panelEl,
            { opacity: 0, y: 18, scale: 0.98 },
            { opacity: 1, y: 0, scale: 1, duration: 0.34, ease: 'power3.out' }
          );
        }
        if (quickChipsRef.current) {
          const chips = quickChipsRef.current.querySelectorAll('button');
          if (chips.length > 0) {
            gsap.fromTo(
              chips,
              { opacity: 0, y: 8 },
              { opacity: 1, y: 0, duration: 0.25, stagger: 0.04, ease: 'power2.out', delay: 0.1 }
            );
          }
        }
      }, panelEl);
      return () => ctx.revert();
    });

    if (!embedded) {
      setTimeout(() => inputRef.current?.focus(), 180);
    }

    return () => mm.revert();
  }, [open, embedded]);

  const getQuickActionLabel = (item: AiAssistantConfig['quickActions'][number]) => {
    if (language === 'hi') return item.labelHi;
    if (language === 'hinglish') return item.labelHinglish;
    return item.labelEn;
  };

  const handleSendMessage = async (textToSend?: string) => {
    const raw = (textToSend ?? inputText).trim();
    if (!raw || sending) return;

    const isFirstUserTurn = !hasStartedRef.current && messages.filter((m) => m.role === 'user').length === 0;
    if (isFirstUserTurn) {
      hasStartedRef.current = true;
      if (!sandboxMode) {
        trackEvent('ai_conversation_started', {
          context: contextKey,
          language,
        });
      }
    }

    if (!textToSend) setInputText('');
    setWorkflowError(null);

    const userMsg: AiChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: raw,
      timestamp: new Date().toISOString(),
      language,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setSending(true);
    setMascotState('thinking');

    const res = await sendAiAdvisorMessage({
      message: raw,
      history: nextHistory.slice(-8).map((m) => ({ role: m.role, text: m.text })),
      language,
      sessionId: sessionId || getSessionIdFallback(),
      routePath,
      activeProperty,
      propertiesSnapshot: properties,
      isNewConversation: isFirstUserTurn,
      sandboxPreview: sandboxMode,
    });

    setSending(false);
    setModeBadge(res.modeLabel || (res.mode === 'ai' ? 'Gulihar AI Advisor' : 'Guided Property Assistant'));
    setLastExtracted(res.extracted || {});

    if (res.language && res.language !== language) {
      setLanguage(res.language);
    }

    if (res.recommendedProperties.length > 0) {
      setReferencedPropIds(res.recommendedProperties.map((p) => p.id));
      setMascotState('property_found');
      if (!sandboxMode) {
        trackEvent('ai_property_search', {
          category: res.extracted?.category || 'all',
          location: res.extracted?.locationName || 'ncr',
          result_count: res.recommendedProperties.length,
        });
        trackEvent('ai_property_recommended', {
          result_count: res.recommendedProperties.length,
        });
      }
    } else if (!res.ok) {
      setMascotState('error');
    } else {
      setMascotState('idle');
    }

    if (res.handoverSummaryText) {
      setHandoverSummary(res.handoverSummaryText);
    }

    if (res.workflowTrigger) {
      setActiveWorkflow(res.workflowTrigger);
      setWorkflowSuccessRef(null);
      setReviewStep(false);
      if (res.workflowTrigger === 'human_handover' && !sandboxMode) {
        trackEvent('ai_human_handover', { context: contextKey, method: 'chat_flow' });
      }
    }

    const assistantMsg: AiChatMessage = {
      id: `a-${Date.now()}`,
      role: 'assistant',
      text: res.reply,
      timestamp: new Date().toISOString(),
      language: res.language,
      mode: res.mode,
      providerStatus: res.providerStatus,
      intent: res.intent,
      properties: res.recommendedProperties,
      suggestedPrompts: res.suggestedPrompts,
      workflowTrigger: res.workflowTrigger,
    };

    setMessages((prev) => [...prev, assistantMsg]);
  };

  const openPropertyWorkflow = (
    card: AiPropertyCardData,
    workflow: 'lead_qualification' | 'site_visit'
  ) => {
    setSelectedPropertyCard(card);
    setReferencedPropIds([card.id]);
    setActiveWorkflow(workflow);
    setWorkflowSuccessRef(null);
    setWorkflowError(null);
    setReviewStep(false);
  };

  const resolveEnquiryType = (): EnquiryType => {
    if (lastExtracted.category === 'Commercial') return 'Commercial Property Enquiry';
    if (lastExtracted.category === 'Industrial') return 'Industrial Property Enquiry';
    if (lastExtracted.category === 'Agricultural Land') return 'Agricultural Land Enquiry';
    if (lastExtracted.transactionType === 'Rent' || lastExtracted.category === 'Rental') {
      return 'Rent a Property';
    }
    if (lastExtracted.transactionType === 'Buy') return 'Buy a Property';
    return 'Property Consultation';
  };

  const handleSubmitLeadOrVisit = async (e: React.FormEvent) => {
    e.preventDefault();
    setWorkflowError(null);

    if (!leadName.trim() || leadName.trim().length < 2) {
      setWorkflowError('Please enter your full name.');
      return;
    }
    const digits = leadPhone.replace(/\D/g, '');
    if (digits.length < 10 || digits.length > 15) {
      setWorkflowError('Please enter a valid 10 to 15 digit phone number.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(leadEmail.trim())) {
      setWorkflowError('Please enter a valid email address.');
      return;
    }
    if (activeWorkflow === 'site_visit' && !visitDate) {
      setWorkflowError('Please select a preferred date for your site visit.');
      return;
    }
    if (!reviewStep) {
      setReviewStep(true);
      return;
    }
    if (!consentAccepted) {
      setWorkflowError('Please confirm consent so Gulihar Estates advisors can contact you.');
      return;
    }

    if (sandboxMode) {
      setWorkflowSuccessRef({
        referenceNumber: 'SANDBOX-PREVIEW-OK',
        message:
          activeWorkflow === 'site_visit'
            ? 'Preview mode: Your preferred site visit time would be requested here. No CRM record or SMTP email was sent.'
            : 'Preview mode: Validated enquiry ready for CRM persistence. Sandbox mode disables live Firestore/SMTP writes.',
        isSiteVisit: activeWorkflow === 'site_visit',
      });
      setMascotState('submitted');
      return;
    }

    setWorkflowBusy(true);
    const targetPropertyTitle = selectedPropertyCard?.title || activeProperty?.title || '';
    const targetPropertyId = selectedPropertyCard?.id || activeProperty?.id || '';
    const targetPropertyRef = selectedPropertyCard?.referenceId || activeProperty?.referenceId || '';

    const summaryText = [
      `AI Assistant (${language}) on ${routePath}`,
      lastExtracted.category ? `Category: ${lastExtracted.category}` : null,
      lastExtracted.locationName ? `Location: ${lastExtracted.locationName}` : null,
      lastExtracted.budgetLabel ? `Budget: ${lastExtracted.budgetLabel}` : null,
      activeWorkflow === 'site_visit'
        ? `Site Visit Requested: ${visitDate} (${visitSlot}), ${visitorCount}`
        : null,
    ]
      .filter(Boolean)
      .join(' | ');

    const res = await submitLead({
      fullName: leadName.trim(),
      phone: leadPhone.trim(),
      email: leadEmail.trim(),
      enquiryType: resolveEnquiryType(),
      interestedProperty: targetPropertyTitle || undefined,
      propertyId: targetPropertyId || undefined,
      propertyRefId: targetPropertyRef || undefined,
      propertyType: lastExtracted.subType || lastExtracted.category || selectedPropertyCard?.subType,
      location:
        selectedPropertyCard?.location ||
        lastExtracted.locationName ||
        activeProperty?.location ||
        'Delhi NCR',
      budget: lastExtracted.budgetLabel || selectedPropertyCard?.priceDisplay || 'To be discussed',
      message:
        activeWorkflow === 'site_visit'
          ? `Site visit request submitted via Gulihar AI for ${targetPropertyTitle || 'shortlisted options'} on ${visitDate} (${visitSlot}).`
          : `Advisory enquiry submitted via Gulihar AI (${routePath}).`,
      source: `ai-assistant:${routePath}`,
      leadSourceChannel: 'AI Assistant',
      preferredContactMethod: preferredMethod,
      preferredContactTime: preferredTime,
      timeline,
      referencedPropertyIds: referencedPropIds,
      aiSummary: summaryText,
      siteVisitDetails:
        activeWorkflow === 'site_visit'
          ? {
              propertyTitle: targetPropertyTitle || 'Advisory Shortlist',
              propertyId: targetPropertyId || undefined,
              propertyRefId: targetPropertyRef || undefined,
              preferredDate: visitDate,
              preferredTime: visitSlot,
              visitorCount,
              confirmationStatus: 'Pending Advisory Confirmation',
            }
          : undefined,
      consent: {
        privacyAccepted: true,
        marketingOptIn,
      },
    });

    setWorkflowBusy(false);

    if (!res.ok || !res.referenceNumber) {
      setWorkflowError(
        res.error || 'Unable to submit right now. You may connect directly via WhatsApp (+91 9220123800).'
      );
      setMascotState('error');
      return;
    }

    setMascotState('submitted');
    if (activeWorkflow === 'site_visit') {
      trackEvent('site_visit_request', {
        location: lastExtracted.locationName || 'ncr',
        property_ref: targetPropertyRef || 'general',
      });
    } else {
      trackEvent('callback_request', {
        location: lastExtracted.locationName || 'ncr',
        workflow: activeWorkflow,
      });
    }
    trackEvent('ai_assistant_lead', {
      workflow: activeWorkflow,
      location: lastExtracted.locationName || 'ncr',
      reference_id: res.referenceNumber,
    });
    trackLeadConversion({
      referenceNumber: res.referenceNumber,
      enquiryType: resolveEnquiryType(),
      location: lastExtracted.locationName || 'Delhi NCR',
    });

    setWorkflowSuccessRef({
      referenceNumber: res.referenceNumber,
      message:
        activeWorkflow === 'site_visit'
          ? 'Your preferred site visit time has been requested. Our advisory team will contact you to confirm availability.'
          : 'Your property consultation brief has been recorded. Sunil or Satvik Gulihar will connect with you shortly.',
      isSiteVisit: activeWorkflow === 'site_visit',
    });
  };

  const handleSubmitSellerIntake = async (e: React.FormEvent) => {
    e.preventDefault();
    setWorkflowError(null);

    if (!leadName.trim() || leadName.trim().length < 2) {
      setWorkflowError('Please enter the property owner or representative name.');
      return;
    }
    const digits = leadPhone.replace(/\D/g, '');
    if (digits.length < 10 || digits.length > 15) {
      setWorkflowError('Please enter a valid 10 to 15 digit mobile number.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(leadEmail.trim())) {
      setWorkflowError('Please enter a valid email address.');
      return;
    }
    if (!sellAddress.trim() || sellAddress.trim().length < 5) {
      setWorkflowError('Please provide the sector, locality, or address.');
      return;
    }
    if (!sellArea.trim() || Number(sellArea) <= 0) {
      setWorkflowError('Please enter an approximate property size.');
      return;
    }
    if (!consentAccepted) {
      setWorkflowError('Please confirm consent to record your owner mandate.');
      return;
    }

    if (sandboxMode) {
      setWorkflowSuccessRef({
        referenceNumber: 'SANDBOX-SELL-OK',
        message: 'Preview mode: Seller mandate validated. No live CRM lead or email was triggered.',
      });
      setMascotState('submitted');
      return;
    }

    setWorkflowBusy(true);
    const res = await submitSellLead({
      form: {
        fullName: leadName.trim(),
        mobile: leadPhone.trim(),
        whatsapp: leadPhone.trim(),
        email: leadEmail.trim(),
        propertyCategory: sellCategory,
        propertySubcategory: sellSubcategory,
        locationGroup: sellLocationGroup,
        completeAddress: sellAddress.trim(),
        areaValue: sellArea.trim(),
        areaUnit: sellAreaUnit,
        expectedPrice: sellExpectedPrice.trim() || 'To be discussed',
        propertyDescription: `Submitted via Gulihar AI (${language}). Ownership: ${sellOwnership}, Status: ${sellStatus}.`,
        ownershipType: sellOwnership,
        currentStatus: sellStatus,
        consentAccepted: true,
      },
      imageFiles: [],
      documentFiles: [],
    });
    setWorkflowBusy(false);

    if (!res.ok || !res.referenceNumber) {
      setWorkflowError(
        res.error || 'Unable to submit owner mandate right now. Please use /sell-your-property or call +91 9220123800.'
      );
      setMascotState('error');
      return;
    }

    setMascotState('submitted');
    trackEvent('sell_property_submit', {
      source: 'ai_assistant',
      location_group: sellLocationGroup,
      reference_id: res.referenceNumber,
    });
    trackEvent('ai_assistant_lead', {
      workflow: 'sell_property',
      location: sellLocationGroup,
      reference_id: res.referenceNumber,
    });
    trackLeadConversion({
      referenceNumber: res.referenceNumber,
      enquiryType: 'SELL PROPERTY LEAD',
      location: sellLocationGroup,
    });

    setWorkflowSuccessRef({
      referenceNumber: res.referenceNumber,
      message:
        'Your confidential seller enquiry has been received. If you have photos or ownership documents to share, please upload them safely on the Sell Your Property page.',
    });
  };

  if (!open && !embedded) return null;

  const whatsappDirectUrl = buildWhatsAppUrl(
    config.handoverWhatsapp || siteContent.whatsappNumber,
    handoverSummary ||
      `Hello Gulihar Estates Team, I explored Gulihar AI on ${routePath} and would like to speak with an advisor.`
  );

  const containerClasses = embedded
    ? 'w-full h-[640px] flex flex-col border border-[#171917]/15 bg-[#F5F2EA] text-[#171917] shadow-sm overflow-hidden'
    : 'fixed inset-x-0 bottom-0 z-[60] flex h-[min(88dvh,680px)] flex-col border-t border-[#B79A69]/35 bg-[#F5F2EA] text-[#171917] shadow-2xl sm:inset-x-auto sm:bottom-5 sm:right-5 sm:w-[420px] sm:h-[min(84dvh,650px)] sm:border sm:border-[#171917]/20 overflow-hidden';

  return (
    <section
      ref={panelRef}
      role={embedded ? 'region' : 'dialog'}
      aria-label="Gulihar AI Personal Property Advisor"
      data-testid={embedded ? 'gulihar-ai-sandbox' : 'gulihar-ai-panel'}
      style={!embedded && viewportBottomInset > 0 ? { bottom: `${viewportBottomInset}px` } : undefined}
      className={containerClasses}
    >
      {/* Header */}
      <header className="flex items-center justify-between gap-2 border-b border-[#B79A69]/30 bg-[#171917] px-4 py-3 text-[#F5F2EA] shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <GuliharMascot
            state={mascotState}
            contextKey={contextKey}
            intensity={config.animationIntensity}
            size="sm"
          />
          <div className="min-w-0">
            <h2 className="font-serif text-base sm:text-lg leading-tight text-[#F5F2EA]">
              {config.assistantName}
            </h2>
            <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-[#B79A69] truncate">
              {sandboxMode ? 'Admin Sandbox Preview' : config.assistantTagline}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {/* Manual Language Switcher */}
          <div
            role="group"
            aria-label="Select assistant language"
            className="flex items-center border border-[#F5F2EA]/20 bg-[#222522]"
          >
            {(['en', 'hi', 'hinglish'] as AiLanguage[]).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setLanguage(code)}
                className={`px-2 py-1 font-mono text-[9px] tracking-wider transition-colors ${
                  language === code
                    ? 'bg-[#B79A69] text-[#171917] font-semibold'
                    : 'text-[#C9C2B3] hover:text-[#F5F2EA]'
                }`}
              >
                {LANGUAGE_LABELS[code]}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              onResetSession();
              setActiveWorkflow('none');
              setWorkflowSuccessRef(null);
              hasStartedRef.current = false;
            }}
            aria-label="Start new conversation"
            title="New conversation"
            className="flex h-8 w-8 items-center justify-center border border-[#F5F2EA]/15 text-[#C9C2B3] hover:text-[#F5F2EA] hover:border-[#B79A69]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          {!embedded && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Minimize Gulihar AI assistant"
              title="Close"
              className="flex h-8 w-8 items-center justify-center border border-[#F5F2EA]/15 text-[#C9C2B3] hover:text-[#F5F2EA] hover:border-[#B79A69]"
            >
              <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </header>

      {/* Transparent AI Disclosure Strip */}
      <div className="border-b border-[#171917]/10 bg-[#EAE5D9] px-4 py-1.5 text-[10px] leading-snug text-[#4A4E48] shrink-0">
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
          <span>{config.disclosureText[language]}</span>
          <span className="shrink-0 font-mono text-[9px] uppercase tracking-[0.14em] text-[#343A31]">
            {modeBadge}
          </span>
        </div>
      </div>

      {/* Scrollable Conversation Area */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
        {/* Quick Actions Strip */}
        <div ref={quickChipsRef} className="space-y-1.5">
          <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-[#7A7E75]">
            {language === 'hi'
              ? 'त्वरित विकल्प'
              : language === 'hinglish'
                ? 'Quick Actions'
                : 'Quick Actions'}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {visibleQuickActions.map((qa) => (
              <button
                key={qa.id}
                type="button"
                onClick={() => {
                  if (qa.workflow === 'site_visit') {
                    setActiveWorkflow('site_visit');
                    setWorkflowSuccessRef(null);
                  } else if (qa.workflow === 'sell_property') {
                    setActiveWorkflow('sell_property');
                    setWorkflowSuccessRef(null);
                  } else if (qa.workflow === 'human_handover') {
                    setActiveWorkflow('human_handover');
                    setWorkflowSuccessRef(null);
                    if (!sandboxMode) {
                      trackEvent('ai_human_handover', { context: contextKey, method: 'quick_action' });
                    }
                  } else {
                    void handleSendMessage(qa.prompt);
                  }
                }}
                className="border border-[#171917]/20 bg-white px-2.5 py-1.5 text-[11px] font-medium text-[#171917] transition-colors hover:border-[#B79A69] hover:bg-[#171917] hover:text-[#F5F2EA]"
              >
                {getQuickActionLabel(qa)}
              </button>
            ))}
          </div>
        </div>

        {/* Message List */}
        {messages.map((msg) => (
          <div key={msg.id} className="space-y-2.5">
            <div
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[88%] px-3.5 py-2.5 text-[13px] leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-[#171917] text-[#F5F2EA]'
                    : 'border border-[#171917]/12 bg-white text-[#171917]'
                }`}
              >
                <p className="whitespace-pre-line">{msg.text}</p>
              </div>
            </div>

            {/* Verified Property Recommendation Cards */}
            {msg.role === 'assistant' && msg.properties && msg.properties.length > 0 && (
              <div className="space-y-2.5 pl-1">
                {msg.properties.map((card) => (
                  <article
                    key={card.id}
                    className="border border-[#171917]/15 bg-white p-3 space-y-2.5"
                  >
                    <div className="flex gap-3">
                      <img
                        src={card.coverImage || '/images/hero-architectural.jpg'}
                        alt={card.title}
                        loading="lazy"
                        className="h-20 w-24 shrink-0 object-cover bg-[#EAE5D9]"
                      />
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-serif text-base leading-snug text-[#171917] line-clamp-2">
                            {card.title}
                          </h3>
                          {card.isSampleInventory && (
                            <span className="shrink-0 border border-[#B79A69]/50 px-1.5 py-0.5 font-mono text-[8px] uppercase tracking-wider text-[#7A5E2E]">
                              Sample
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-[#4A4E48] truncate">{card.location}</p>
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 font-mono text-[10px] text-[#171917] tabular-nums">
                          <span className="font-semibold">{card.priceDisplay}</span>
                          <span className="text-[#7A7E75]">{card.areaDisplay}</span>
                          <span className="text-[#343A31]">{card.availability}</span>
                        </div>
                      </div>
                    </div>

                    <p className="text-[11px] text-[#4A4E48] border-t border-[#171917]/8 pt-2">
                      Why matched: {card.whyRecommended}
                    </p>

                    <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          if (!sandboxMode) {
                            trackEvent('ai_property_clicked', {
                              property_ref: card.referenceId,
                              category: card.category,
                            });
                          }
                          navigate(`/properties/${card.slug}`);
                          if (!embedded) onClose();
                        }}
                        className="inline-flex items-center justify-center gap-1 border border-[#171917]/20 bg-[#F5F2EA] px-2 py-1.5 text-[10px] font-medium uppercase tracking-wider text-[#171917] hover:border-[#171917]"
                      >
                        View Property
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        onClick={() => openPropertyWorkflow(card, 'lead_qualification')}
                        className="inline-flex items-center justify-center gap-1 bg-[#171917] px-2 py-1.5 text-[10px] font-medium uppercase tracking-wider text-[#F5F2EA] hover:bg-[#343A31]"
                      >
                        Enquire Now
                      </button>

                      <button
                        type="button"
                        onClick={() => openPropertyWorkflow(card, 'site_visit')}
                        className="inline-flex items-center justify-center gap-1 border border-[#B79A69]/60 bg-[#B79A69]/10 px-2 py-1.5 text-[10px] font-medium uppercase tracking-wider text-[#171917] hover:bg-[#B79A69]/25"
                      >
                        <Calendar className="h-3 w-3" aria-hidden="true" />
                        Site Visit
                      </button>

                      <a
                        href={buildWhatsAppUrl(
                          config.handoverWhatsapp || siteContent.whatsappNumber,
                          `Hello Gulihar Estates Team, I am viewing ${card.title} (${card.referenceId}) at ${card.location} via Gulihar AI (https://www.guliharestates.in/properties/${card.slug}).`
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => {
                          if (!sandboxMode) {
                            trackEvent('ai_human_handover', {
                              channel: 'whatsapp_property_share',
                              property_ref: card.referenceId,
                            });
                          }
                        }}
                        className="inline-flex items-center justify-center gap-1 border border-[#171917]/15 px-2 py-1.5 text-[10px] font-medium uppercase tracking-wider text-[#4A4E48] hover:text-[#171917]"
                      >
                        <Share2 className="h-3 w-3" aria-hidden="true" />
                        WhatsApp
                      </a>
                    </div>
                  </article>
                ))}
              </div>
            )}

            {/* Follow-up Prompts */}
            {msg.role === 'assistant' &&
              msg.suggestedPrompts &&
              msg.suggestedPrompts.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {msg.suggestedPrompts.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => void handleSendMessage(prompt)}
                      className="border border-[#B79A69]/45 bg-[#F5F2EA] px-2.5 py-1 text-[11px] text-[#343A31] hover:border-[#171917] hover:bg-white transition-colors"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              )}
          </div>
        ))}

        {sending && (
          <div className="flex items-center gap-2 text-xs text-[#4A4E48]">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#B79A69]" aria-hidden="true" />
            <span>
              {language === 'hi'
                ? 'सत्यापित प्रॉपर्टी जानकारी जाँची जा रही है...'
                : language === 'hinglish'
                  ? 'Verified listings check ki ja rahi hain...'
                  : 'Reviewing verified Gulihar Estates listings...'}
            </span>
          </div>
        )}

        {/* Active Interactive Workflow Panel */}
        {activeWorkflow === 'human_handover' && (
          <div className="border border-[#B79A69]/50 bg-white p-3.5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <UserCheck className="h-4 w-4 text-[#B79A69]" aria-hidden="true" />
                <h3 className="font-serif text-base text-[#171917]">
                  {config.handoverLabel[language]}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveWorkflow('none')}
                aria-label="Close handover panel"
                className="text-[#7A7E75] hover:text-[#171917]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <p className="text-xs text-[#4A4E48]">
              Principals Sunil Gulihar &amp; Satvik Gulihar respond promptly across Faridabad, Noida, Delhi, and wider NCR.
            </p>

            <div className="grid grid-cols-1 gap-2">
              <a
                href={whatsappDirectUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  if (!sandboxMode) {
                    trackEvent('whatsapp_click', { source: 'ai_handover' });
                  }
                }}
                className="flex items-center justify-between bg-[#171917] px-3.5 py-2.5 text-xs font-medium text-[#F5F2EA] hover:bg-[#343A31]"
              >
                <span className="flex items-center gap-2">
                  <MessageCircle className="h-4 w-4 text-[#B79A69]" aria-hidden="true" />
                  WhatsApp With Conversation Summary
                </span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>

              <a
                href={`tel:${(config.handoverPhone || '+91 9220123800').replace(/\s+/g, '')}`}
                onClick={() => {
                  if (!sandboxMode) {
                    trackEvent('phone_click', { source: 'ai_handover' });
                  }
                }}
                className="flex items-center justify-between border border-[#171917]/20 px-3.5 py-2 text-xs font-medium text-[#171917] hover:border-[#171917]"
              >
                <span className="flex items-center gap-2 tabular-nums">
                  <Phone className="h-3.5 w-3.5 text-[#B79A69]" aria-hidden="true" />
                  Call {config.handoverPhone || '+91 9220123800'}
                </span>
              </a>

              <a
                href={`mailto:${config.handoverEmail || 'advisory@guliharestates.in'}`}
                onClick={() => {
                  if (!sandboxMode) {
                    trackEvent('email_click', { source: 'ai_handover' });
                  }
                }}
                className="flex items-center justify-between border border-[#171917]/20 px-3.5 py-2 text-xs text-[#4A4E48] hover:text-[#171917]"
              >
                <span className="flex items-center gap-2">
                  <Mail className="h-3.5 w-3.5 text-[#B79A69]" aria-hidden="true" />
                  {config.handoverEmail || 'advisory@guliharestates.in'}
                </span>
              </a>
            </div>

            <button
              type="button"
              onClick={() => {
                setActiveWorkflow('lead_qualification');
                setReviewStep(false);
              }}
              className="w-full border border-[#B79A69]/60 bg-[#F5F2EA] py-2 text-[11px] font-medium uppercase tracking-wider text-[#171917] hover:bg-[#EAE5D9]"
            >
              Or Request Callback Form Instead
            </button>
          </div>
        )}

        {(activeWorkflow === 'lead_qualification' || activeWorkflow === 'site_visit') && (
          <div className="border border-[#171917]/20 bg-white p-3.5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-serif text-base text-[#171917]">
                {activeWorkflow === 'site_visit'
                  ? 'Request a Property Site Visit'
                  : 'Request Curated Advisory Callback'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setActiveWorkflow('none');
                  setWorkflowSuccessRef(null);
                  setReviewStep(false);
                }}
                aria-label="Close form"
                className="text-[#7A7E75] hover:text-[#171917]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {workflowSuccessRef ? (
              <div className="border border-emerald-700/25 bg-emerald-50 p-3 space-y-2 text-xs text-emerald-950">
                <div className="flex items-center gap-2 font-medium">
                  <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" aria-hidden="true" />
                  <span>Reference: {workflowSuccessRef.referenceNumber}</span>
                </div>
                <p>{workflowSuccessRef.message}</p>
                <a
                  href={whatsappDirectUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#171917] underline"
                >
                  Continue on WhatsApp (+91 9220123800)
                </a>
              </div>
            ) : (
              <form onSubmit={handleSubmitLeadOrVisit} className="space-y-2.5 text-xs">
                {(selectedPropertyCard || activeProperty) && (
                  <div className="bg-[#F5F2EA] px-2.5 py-2 text-[11px] text-[#343A31]">
                    Property:{' '}
                    <strong>{selectedPropertyCard?.title || activeProperty?.title}</strong>
                  </div>
                )}

                {activeWorkflow === 'site_visit' && (
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block font-mono text-[9px] uppercase tracking-wider text-[#7A7E75] mb-1">
                        Preferred Date
                      </label>
                      <input
                        type="date"
                        required
                        min={new Date().toISOString().slice(0, 10)}
                        value={visitDate}
                        onChange={(e) => setVisitDate(e.target.value)}
                        className="w-full border border-[#171917]/20 px-2.5 py-1.5 text-xs focus:border-[#B79A69] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-mono text-[9px] uppercase tracking-wider text-[#7A7E75] mb-1">
                        Preferred Time
                      </label>
                      <select
                        value={visitSlot}
                        onChange={(e) => setVisitSlot(e.target.value)}
                        className="w-full border border-[#171917]/20 bg-white px-2 py-1.5 text-xs focus:border-[#B79A69] focus:outline-none"
                      >
                        <option>Morning (10:30 AM - 12:30 PM)</option>
                        <option>Afternoon (12:30 PM - 4:00 PM)</option>
                        <option>Evening (4:00 PM - 6:30 PM)</option>
                      </select>
                    </div>
                  </div>
                )}

                {!reviewStep ? (
                  <>
                    <div className="grid grid-cols-1 gap-2">
                      <input
                        type="text"
                        required
                        placeholder="Full Name *"
                        value={leadName}
                        onChange={(e) => setLeadName(e.target.value)}
                        className="w-full border border-[#171917]/20 px-3 py-2 text-xs focus:border-[#B79A69] focus:outline-none"
                      />
                      <input
                        type="tel"
                        required
                        placeholder="Phone / WhatsApp Number *"
                        value={leadPhone}
                        onChange={(e) => setLeadPhone(e.target.value)}
                        className="w-full border border-[#171917]/20 px-3 py-2 text-xs focus:border-[#B79A69] focus:outline-none"
                      />
                      <input
                        type="email"
                        required
                        placeholder="Email Address *"
                        value={leadEmail}
                        onChange={(e) => setLeadEmail(e.target.value)}
                        className="w-full border border-[#171917]/20 px-3 py-2 text-xs focus:border-[#B79A69] focus:outline-none"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <select
                        aria-label="Preferred Contact Method"
                        value={preferredMethod}
                        onChange={(e) =>
                          setPreferredMethod(e.target.value as 'WhatsApp' | 'Phone Call' | 'Email')
                        }
                        className="border border-[#171917]/20 bg-white px-2 py-1.5 text-xs focus:border-[#B79A69] focus:outline-none"
                      >
                        <option value="WhatsApp">Via WhatsApp</option>
                        <option value="Phone Call">Via Phone Call</option>
                        <option value="Email">Via Email</option>
                      </select>
                      {activeWorkflow === 'site_visit' ? (
                        <select
                          aria-label="Number of Visitors"
                          value={visitorCount}
                          onChange={(e) => setVisitorCount(e.target.value)}
                          className="border border-[#171917]/20 bg-white px-2 py-1.5 text-xs focus:border-[#B79A69] focus:outline-none"
                        >
                          <option>1 Visitor</option>
                          <option>2 Visitors</option>
                          <option>3-4 Visitors</option>
                        </select>
                      ) : (
                        <select
                          aria-label="Timeline"
                          value={timeline}
                          onChange={(e) => setTimeline(e.target.value)}
                          className="border border-[#171917]/20 bg-white px-2 py-1.5 text-xs focus:border-[#B79A69] focus:outline-none"
                        >
                          <option>Immediate (0-1 month)</option>
                          <option>1 to 3 months</option>
                          <option>3 to 6 months</option>
                          <option>Exploring options</option>
                        </select>
                      )}
                    </div>

                    <button
                      type="submit"
                      className="w-full bg-[#171917] py-2 text-[11px] font-medium uppercase tracking-wider text-[#F5F2EA] hover:bg-[#343A31]"
                    >
                      Review Request Before Sending
                    </button>
                  </>
                ) : (
                  <div className="space-y-2.5">
                    <div className="border border-[#171917]/15 bg-[#F5F2EA] p-2.5 space-y-1 text-[11px]">
                      <p>
                        <strong>Name:</strong> {leadName}
                      </p>
                      <p>
                        <strong>Phone:</strong> {leadPhone} ({preferredMethod})
                      </p>
                      <p>
                        <strong>Email:</strong> {leadEmail}
                      </p>
                      {activeWorkflow === 'site_visit' && (
                        <p>
                          <strong>Requested Slot:</strong> {visitDate}, {visitSlot} ({visitorCount})
                        </p>
                      )}
                      {lastExtracted.locationName && (
                        <p>
                          <strong>Focus Market:</strong> {lastExtracted.locationName}
                        </p>
                      )}
                    </div>

                    <label className="flex items-start gap-2 text-[11px] text-[#343A31] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={consentAccepted}
                        onChange={(e) => setConsentAccepted(e.target.checked)}
                        className="mt-0.5 accent-[#171917]"
                      />
                      <span>
                        I consent to Gulihar Estates contacting me regarding this{' '}
                        {activeWorkflow === 'site_visit' ? 'site visit request' : 'property enquiry'}{' '}
                        per the{' '}
                        <Link to="/privacy-policy" className="underline">
                          Privacy Policy
                        </Link>
                        .
                      </span>
                    </label>

                    <label className="flex items-start gap-2 text-[11px] text-[#4A4E48] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={marketingOptIn}
                        onChange={(e) => setMarketingOptIn(e.target.checked)}
                        className="mt-0.5 accent-[#171917]"
                      />
                      <span>Optional: Share curated NCR property updates on WhatsApp/Email.</span>
                    </label>

                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setReviewStep(false)}
                        className="flex-1 border border-[#171917]/20 py-2 text-[11px] uppercase tracking-wider text-[#171917]"
                      >
                        Edit Details
                      </button>
                      <button
                        type="submit"
                        disabled={workflowBusy}
                        className="flex-[2] inline-flex items-center justify-center gap-1.5 bg-[#B79A69] py-2 text-[11px] font-semibold uppercase tracking-wider text-[#171917] disabled:opacity-60"
                      >
                        {workflowBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                        {activeWorkflow === 'site_visit' ? 'Request Site Visit' : 'Confirm & Submit'}
                      </button>
                    </div>
                  </div>
                )}

                {workflowError && (
                  <p className="text-[11px] text-red-700 bg-red-50 border border-red-200 px-2.5 py-1.5">
                    {workflowError}
                  </p>
                )}
              </form>
            )}
          </div>
        )}

        {activeWorkflow === 'sell_property' && (
          <div className="border border-[#171917]/20 bg-white p-3.5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-serif text-base text-[#171917]">
                Owner Mandate Intake (Sell / Lease)
              </h3>
              <button
                type="button"
                onClick={() => {
                  setActiveWorkflow('none');
                  setWorkflowSuccessRef(null);
                }}
                aria-label="Close seller intake"
                className="text-[#7A7E75] hover:text-[#171917]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex items-start gap-2 border border-[#B79A69]/40 bg-[#F5F2EA] px-2.5 py-2 text-[11px] text-[#343A31]">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#B79A69] mt-0.5" aria-hidden="true" />
              <span>
                Never share Aadhaar, PAN, or bank details in chat. Need to upload photos or ownership documents?{' '}
                <Link
                  to="/sell-your-property"
                  onClick={() => !embedded && onClose()}
                  className="font-medium underline text-[#171917]"
                >
                  Open Encrypted Upload Form
                </Link>
              </span>
            </div>

            {workflowSuccessRef ? (
              <div className="border border-emerald-700/25 bg-emerald-50 p-3 space-y-2 text-xs text-emerald-950">
                <div className="flex items-center gap-2 font-medium">
                  <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" aria-hidden="true" />
                  <span>Reference: {workflowSuccessRef.referenceNumber}</span>
                </div>
                <p>{workflowSuccessRef.message}</p>
                <Link
                  to="/sell-your-property"
                  onClick={() => !embedded && onClose()}
                  className="inline-block underline font-medium text-[#171917]"
                >
                  Proceed to Sell Your Property Page
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSubmitSellerIntake} className="space-y-2 text-xs">
                <div className="grid grid-cols-2 gap-2">
                  <select
                    aria-label="Property Category"
                    value={sellCategory}
                    onChange={(e) => setSellCategory(e.target.value)}
                    className="border border-[#171917]/20 bg-white px-2 py-1.5 text-xs"
                  >
                    <option>Residential</option>
                    <option>Commercial</option>
                    <option>Industrial</option>
                    <option>Agricultural Land</option>
                    <option>Other Land &amp; Plots</option>
                  </select>
                  <select
                    aria-label="Location Group"
                    value={sellLocationGroup}
                    onChange={(e) => setSellLocationGroup(e.target.value)}
                    className="border border-[#171917]/20 bg-white px-2 py-1.5 text-xs"
                  >
                    <option>Faridabad</option>
                    <option>Noida</option>
                    <option>Delhi</option>
                    <option>Other NCR Locations</option>
                  </select>
                </div>

                <input
                  type="text"
                  placeholder="Subcategory (e.g. Builder Floor, Plot, SCO, Warehouse)"
                  value={sellSubcategory}
                  onChange={(e) => setSellSubcategory(e.target.value)}
                  className="w-full border border-[#171917]/20 px-2.5 py-1.5 text-xs"
                />
                <input
                  type="text"
                  required
                  placeholder="Sector / Locality / Address *"
                  value={sellAddress}
                  onChange={(e) => setSellAddress(e.target.value)}
                  className="w-full border border-[#171917]/20 px-2.5 py-1.5 text-xs"
                />

                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="number"
                    min="1"
                    required
                    placeholder="Area *"
                    value={sellArea}
                    onChange={(e) => setSellArea(e.target.value)}
                    className="border border-[#171917]/20 px-2.5 py-1.5 text-xs"
                  />
                  <select
                    aria-label="Area Unit"
                    value={sellAreaUnit}
                    onChange={(e) => setSellAreaUnit(e.target.value)}
                    className="border border-[#171917]/20 bg-white px-2 py-1.5 text-xs"
                  >
                    <option>sq. ft.</option>
                    <option>sq. yd.</option>
                    <option>Acres</option>
                  </select>
                  <input
                    type="text"
                    placeholder="Expected Price"
                    value={sellExpectedPrice}
                    onChange={(e) => setSellExpectedPrice(e.target.value)}
                    className="border border-[#171917]/20 px-2.5 py-1.5 text-xs"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <select
                    aria-label="Ownership Type"
                    value={sellOwnership}
                    onChange={(e) => setSellOwnership(e.target.value)}
                    className="border border-[#171917]/20 bg-white px-2 py-1.5 text-xs"
                  >
                    <option>Freehold</option>
                    <option>Leasehold</option>
                    <option>Power of Attorney / Society</option>
                  </select>
                  <select
                    aria-label="Current Status"
                    value={sellStatus}
                    onChange={(e) => setSellStatus(e.target.value)}
                    className="border border-[#171917]/20 bg-white px-2 py-1.5 text-xs"
                  >
                    <option>Ready to Move / Vacant</option>
                    <option>Owner Occupied</option>
                    <option>Tenanted / Leased</option>
                  </select>
                </div>

                <input
                  type="text"
                  required
                  placeholder="Owner Full Name *"
                  value={leadName}
                  onChange={(e) => setLeadName(e.target.value)}
                  className="w-full border border-[#171917]/20 px-2.5 py-1.5 text-xs"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="tel"
                    required
                    placeholder="Mobile Number *"
                    value={leadPhone}
                    onChange={(e) => setLeadPhone(e.target.value)}
                    className="border border-[#171917]/20 px-2.5 py-1.5 text-xs"
                  />
                  <input
                    type="email"
                    required
                    placeholder="Email Address *"
                    value={leadEmail}
                    onChange={(e) => setLeadEmail(e.target.value)}
                    className="border border-[#171917]/20 px-2.5 py-1.5 text-xs"
                  />
                </div>

                <label className="flex items-start gap-2 text-[11px] text-[#343A31] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={consentAccepted}
                    onChange={(e) => setConsentAccepted(e.target.checked)}
                    className="mt-0.5 accent-[#171917]"
                  />
                  <span>
                    I authorize Gulihar Estates to contact me discreetly regarding selling or leasing this property.
                  </span>
                </label>

                {workflowError && (
                  <p className="text-[11px] text-red-700 bg-red-50 border border-red-200 px-2.5 py-1.5">
                    {workflowError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={workflowBusy}
                  className="w-full inline-flex items-center justify-center gap-1.5 bg-[#B79A69] py-2 text-[11px] font-semibold uppercase tracking-wider text-[#171917] disabled:opacity-60"
                >
                  {workflowBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Submit Owner Enquiry
                </button>
              </form>
            )}
          </div>
        )}

        {/* Initial suggested questions when conversation has no user messages yet */}
        {messages.filter((m) => m.role === 'user').length === 0 && (
          <div className="space-y-1.5 pt-1">
            <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-[#7A7E75]">
              Suggested Questions
            </p>
            <div className="flex flex-col items-start gap-1.5">
              {contextSuggestions.map((sq) => (
                <button
                  key={sq}
                  type="button"
                  onClick={() => void handleSendMessage(sq)}
                  className="text-left border border-[#171917]/15 bg-[#EAE5D9]/65 px-3 py-1.5 text-xs text-[#171917] hover:border-[#B79A69] hover:bg-white transition-colors"
                >
                  {sq}
                </button>
              ))}
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Persistent Input & Human Advisor Footer */}
      <footer className="border-t border-[#171917]/12 bg-white px-3.5 py-2.5 shrink-0 space-y-2">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleSendMessage();
          }}
          className="flex items-center gap-2"
        >
          <input
            ref={inputRef}
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            maxLength={800}
            placeholder={
              language === 'hi'
                ? 'शहर, बजट (जैसे 1.5 Cr) या प्रश्न लिखें...'
                : language === 'hinglish'
                  ? 'City, budget (jaise 75L / 1.5 Cr) ya sawal likhein...'
                  : 'Ask by city, type, or budget (e.g. 1.5 Cr in Faridabad)...'
            }
            aria-label="Ask Gulihar AI"
            className="flex-1 min-w-0 min-h-10 border border-[#171917]/20 bg-[#F5F2EA]/60 px-3 py-2 text-xs text-[#171917] placeholder:text-[#7A7E75] focus:border-[#B79A69] focus:bg-white focus:outline-none"
          />
          <button
            type="submit"
            disabled={sending || !inputText.trim()}
            aria-label="Send message to Gulihar AI"
            className="flex h-10 w-10 shrink-0 items-center justify-center bg-[#171917] text-[#F5F2EA] hover:bg-[#343A31] disabled:opacity-45"
          >
            <Send className="h-4 w-4 text-[#B79A69]" aria-hidden="true" />
          </button>
        </form>

        <div className="flex items-center justify-between text-[10px] text-[#4A4E48]">
          <button
            type="button"
            onClick={() => {
              setActiveWorkflow('human_handover');
              setWorkflowSuccessRef(null);
              if (!sandboxMode) {
                trackEvent('ai_human_handover', { context: contextKey, method: 'footer_link' });
              }
            }}
            className="inline-flex items-center gap-1 font-medium text-[#171917] hover:text-[#7A5E2E] underline underline-offset-2"
          >
            <Phone className="h-3 w-3 text-[#B79A69]" aria-hidden="true" />
            Talk to Sunil / Satvik Gulihar
          </button>
          <span className="font-mono text-[9px] text-[#7A7E75] tabular-nums">
            +91 9220123800
          </span>
        </div>
      </footer>
    </section>
  );
}
export default GuliharAIChatPanel;
