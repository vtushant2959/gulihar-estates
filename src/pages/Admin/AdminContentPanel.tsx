import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Plus,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import { useEstate } from '../../context/EstateContext';
import { useAuth } from '../../hooks/useAuth';
import { uploadSiteContentImage, validateUploadFile } from '../../lib/storage';
import { recordMediaAssetAdmin } from '../../services/contentService';
import type { ServiceItem, SiteContent, TeamMember, TestimonialItem } from '../../types';

export function AdminContentPanel() {
  const { siteContent, updateSiteContent } = useEstate();
  const { adminUser } = useAuth();
  const [draft, setDraft] = useState<SiteContent>(siteContent);
  const [saving, setSaving] = useState(false);
  const [uploadingField, setUploadingField] = useState<'hero' | 'statement' | null>(null);
  const [uploadPct, setUploadPct] = useState(0);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    setDraft(siteContent);
  }, [siteContent]);

  const isDirty = JSON.stringify(draft) !== JSON.stringify(siteContent);

  useEffect(() => {
    if (!isDirty) return;
    const onBeforeUnload = (evt: BeforeUnloadEvent) => {
      evt.preventDefault();
      evt.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [isDirty]);

  const handleUploadMedia = async (field: 'hero' | 'statement', file: File | undefined) => {
    if (!file) return;
    const check = validateUploadFile(file, 'image');
    if (!check.valid) {
      setFeedback({ type: 'err', text: check.error || 'Invalid image file.' });
      return;
    }
    setUploadingField(field);
    setUploadPct(0);
    setFeedback(null);
    try {
      const res = await uploadSiteContentImage(file, (pct) => setUploadPct(pct));
      if (res.downloadUrl) {
        setDraft((prev) => ({
          ...prev,
          ...(field === 'hero'
            ? { heroImage: res.downloadUrl! }
            : { statementImage: res.downloadUrl! }),
        }));
        void recordMediaAssetAdmin({
          fileName: res.fileName,
          storagePath: res.storagePath,
          downloadUrl: res.downloadUrl,
          visibility: 'public',
          scope: 'site-content',
          ownerEntityId: 'main',
          contentType: res.contentType,
          sizeBytes: res.sizeBytes,
          uploadedByUid: adminUser?.uid,
        });
        setFeedback({
          type: 'ok',
          text: 'Image uploaded to Cloud Storage. Click "Save Website Content" to publish.',
        });
      }
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to upload image to Cloud Storage.',
      });
    } finally {
      setUploadingField(null);
      setUploadPct(0);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    const res = await updateSiteContent(draft);
    setSaving(false);
    if (!res.ok) {
      setFeedback({ type: 'err', text: res.error || 'Unable to save website content.' });
    } else {
      setFeedback({ type: 'ok', text: 'Website CMS content published to Firestore.' });
    }
  };

  const toggleSection = (id: string) => {
    setDraft((prev) => ({
      ...prev,
      homeSections: prev.homeSections.map((s) =>
        s.id === id ? { ...s, enabled: !s.enabled } : s
      ),
    }));
  };

  const toggleNavItem = (key: keyof NonNullable<SiteContent['navVisibility']>) => {
    setDraft((prev) => ({
      ...prev,
      navVisibility: {
        agriculturalLand: true,
        sellProperty: true,
        about: true,
        insights: true,
        contact: true,
        ...(prev.navVisibility || {}),
        [key]: !(prev.navVisibility?.[key] ?? true),
      },
    }));
  };

  const addTeamMember = () => {
    const item: TeamMember = {
      id: `team-${Date.now()}`,
      name: '',
      role: 'Principal Advisor',
      bio: '',
      focusAreas: [],
    };
    setDraft((prev) => ({ ...prev, team: [...prev.team, item] }));
  };

  const updateTeamMember = (id: string, patch: Partial<TeamMember>) => {
    setDraft((prev) => ({
      ...prev,
      team: prev.team.map((m) => (m.id === id ? { ...m, ...patch } : m)),
    }));
  };

  const removeTeamMember = (id: string) => {
    setDraft((prev) => ({ ...prev, team: prev.team.filter((m) => m.id !== id) }));
  };

  const addService = () => {
    const nextIdx = String(draft.services.length + 1).padStart(2, '0');
    const item: ServiceItem = {
      id: `srv-${Date.now()}`,
      index: nextIdx,
      title: '',
      summary: '',
      ctaLabel: 'Enquire Now',
      href: '/contact',
    };
    setDraft((prev) => ({ ...prev, services: [...prev.services, item] }));
  };

  const updateService = (id: string, patch: Partial<ServiceItem>) => {
    setDraft((prev) => ({
      ...prev,
      services: prev.services.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    }));
  };

  const removeService = (id: string) => {
    setDraft((prev) => ({ ...prev, services: prev.services.filter((s) => s.id !== id) }));
  };

  const addTestimonial = () => {
    const now = new Date().toISOString();
    const item: TestimonialItem = {
      id: `test-${Date.now()}`,
      authorName: '',
      roleOrContext: '',
      quote: '',
      published: false,
      createdAt: now,
      updatedAt: now,
    };
    setDraft((prev) => ({
      ...prev,
      testimonials: [...(prev.testimonials || []), item],
    }));
  };

  const updateTestimonial = (id: string, patch: Partial<TestimonialItem>) => {
    setDraft((prev) => ({
      ...prev,
      testimonials: (prev.testimonials || []).map((t) =>
        t.id === id ? { ...t, ...patch, updatedAt: new Date().toISOString() } : t
      ),
    }));
  };

  const removeTestimonial = (id: string) => {
    setDraft((prev) => ({
      ...prev,
      testimonials: (prev.testimonials || []).filter((t) => t.id !== id),
    }));
  };

  return (
    <form onSubmit={handleSave} className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="font-mono text-[10px] tracking-[0.26em] uppercase text-[#B79A69]">
            Firestore CMS Engine
          </span>
          <h2 className="mt-2 font-serif text-3xl text-[#171917] font-light">
            Website Content, Media & Sections
          </h2>
          <p className="mt-1 text-sm text-[#4A4E48]">
            Update homepage hero messaging, Cloud Storage imagery, navigation visibility, services, leadership bios, and verified testimonials.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving || Boolean(uploadingField)}
          className="inline-flex items-center gap-2 bg-[#171917] text-[#F5F2EA] px-6 py-3 text-xs uppercase tracking-[0.22em] hover:bg-[#2A2D28] disabled:opacity-50"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          {saving ? 'Publishing...' : 'Save Website Content'}
        </button>
      </div>

      {feedback && (
        <div
          className={`border px-4 py-3 text-sm flex items-center gap-2.5 ${
            feedback.type === 'ok'
              ? 'border-emerald-700/25 bg-emerald-50 text-emerald-900'
              : 'border-red-700/25 bg-red-50 text-red-900'
          }`}
        >
          {feedback.type === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Hero & Brand Positioning */}
      <section className="border border-[#171917]/12 bg-white p-6 space-y-5">
        <h3 className="font-serif text-2xl text-[#171917] border-b border-[#171917]/10 pb-3">
          Hero Banner & Brand Identity
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1">
              Hero Headline
            </label>
            <input
              type="text"
              value={draft.heroHeadline}
              onChange={(e) => setDraft({ ...draft, heroHeadline: e.target.value })}
              className="w-full border border-[#171917]/15 px-3.5 py-2.5 text-sm text-[#171917]"
            />
          </div>
          <div>
            <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1">
              Brand Tagline
            </label>
            <input
              type="text"
              value={draft.tagline}
              onChange={(e) => setDraft({ ...draft, tagline: e.target.value })}
              className="w-full border border-[#171917]/15 px-3.5 py-2.5 text-sm text-[#171917]"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1">
              Hero Supporting Statement
            </label>
            <textarea
              rows={2}
              value={draft.heroSubtext}
              onChange={(e) => setDraft({ ...draft, heroSubtext: e.target.value })}
              className="w-full border border-[#171917]/15 px-3.5 py-2.5 text-sm text-[#171917]"
            />
          </div>
          <div>
            <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1">
              Hero Image URL or Cloud Storage Upload
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={draft.heroImage}
                onChange={(e) => setDraft({ ...draft, heroImage: e.target.value })}
                className="flex-1 border border-[#171917]/15 px-3 py-2 text-xs font-mono text-[#171917]"
              />
              <label className="inline-flex items-center gap-1.5 border border-[#171917]/20 px-3 py-2 text-xs uppercase tracking-[0.16em] cursor-pointer hover:bg-[#171917] hover:text-[#F5F2EA]">
                <Upload className="w-3.5 h-3.5" />
                {uploadingField === 'hero' ? `${uploadPct}%` : 'Upload'}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  onChange={(e) => {
                    void handleUploadMedia('hero', e.target.files?.[0]);
                    e.target.value = '';
                  }}
                  className="hidden"
                />
              </label>
            </div>
          </div>
          <div>
            <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1">
              Optional Hero Video URL (MP4 / WebM)
            </label>
            <input
              type="text"
              value={draft.heroVideoUrl || ''}
              onChange={(e) => setDraft({ ...draft, heroVideoUrl: e.target.value })}
              placeholder="https://... (leave blank for architectural hero image)"
              className="w-full border border-[#171917]/15 px-3 py-2 text-xs font-mono text-[#171917]"
            />
          </div>
          <div>
            <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1">
              Primary Hero CTA Label & Path
            </label>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={draft.heroPrimaryCtaLabel || 'Explore Properties'}
                onChange={(e) => setDraft({ ...draft, heroPrimaryCtaLabel: e.target.value })}
                className="border border-[#171917]/15 px-3 py-2 text-xs text-[#171917]"
              />
              <input
                type="text"
                value={draft.heroPrimaryCtaHref || '/properties'}
                onChange={(e) => setDraft({ ...draft, heroPrimaryCtaHref: e.target.value })}
                className="border border-[#171917]/15 px-3 py-2 text-xs font-mono text-[#171917]"
              />
            </div>
          </div>
          <div>
            <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1">
              Secondary Hero CTA Label & Path
            </label>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={draft.heroSecondaryCtaLabel || 'Sell Your Property'}
                onChange={(e) => setDraft({ ...draft, heroSecondaryCtaLabel: e.target.value })}
                className="border border-[#171917]/15 px-3 py-2 text-xs text-[#171917]"
              />
              <input
                type="text"
                value={draft.heroSecondaryCtaHref || '/sell-your-property'}
                onChange={(e) => setDraft({ ...draft, heroSecondaryCtaHref: e.target.value })}
                className="border border-[#171917]/15 px-3 py-2 text-xs font-mono text-[#171917]"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Contact, Address & Social Links */}
      <section className="border border-[#171917]/12 bg-white p-6 space-y-5">
        <h3 className="font-serif text-2xl text-[#171917] border-b border-[#171917]/10 pb-3">
          Contact Details, Address & Social Channels
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1">
              Display Phone
            </label>
            <input
              type="text"
              value={draft.phoneDisplay}
              onChange={(e) => setDraft({ ...draft, phoneDisplay: e.target.value })}
              className="w-full border border-[#171917]/15 px-3 py-2 text-sm text-[#171917]"
            />
          </div>
          <div>
            <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1">
              WhatsApp Number (digits with country code)
            </label>
            <input
              type="text"
              value={draft.whatsappNumber}
              onChange={(e) => setDraft({ ...draft, whatsappNumber: e.target.value })}
              className="w-full border border-[#171917]/15 px-3 py-2 text-sm font-mono text-[#171917]"
            />
          </div>
          <div>
            <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1">
              Contact Email
            </label>
            <input
              type="email"
              value={draft.email}
              onChange={(e) => setDraft({ ...draft, email: e.target.value })}
              className="w-full border border-[#171917]/15 px-3 py-2 text-sm text-[#171917]"
            />
          </div>
          <div className="md:col-span-3">
            <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1">
              Office Address (optional: leave blank if consultation is by appointment)
            </label>
            <input
              type="text"
              value={draft.businessAddress || ''}
              onChange={(e) => setDraft({ ...draft, businessAddress: e.target.value })}
              placeholder="Optional verified office address"
              className="w-full border border-[#171917]/15 px-3 py-2 text-sm text-[#171917]"
            />
          </div>
          {(['instagram', 'linkedin', 'facebook', 'youtube'] as const).map((net) => (
            <div key={net}>
              <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1">
                {net} URL
              </label>
              <input
                type="url"
                value={draft.socialLinks[net] || ''}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    socialLinks: { ...draft.socialLinks, [net]: e.target.value },
                  })
                }
                placeholder={`https://${net}.com/...`}
                className="w-full border border-[#171917]/15 px-3 py-2 text-xs text-[#171917]"
              />
            </div>
          ))}
        </div>
      </section>

      {/* Editorial Statement, About & Footer */}
      <section className="border border-[#171917]/12 bg-white p-6 space-y-4">
        <h3 className="font-serif text-2xl text-[#171917] border-b border-[#171917]/10 pb-3">
          Editorial Statement & About Narrative
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1">
              Cinematic Statement Headline
            </label>
            <input
              type="text"
              value={draft.statementHeadline}
              onChange={(e) => setDraft({ ...draft, statementHeadline: e.target.value })}
              className="w-full border border-[#171917]/15 px-3 py-2 text-sm text-[#171917]"
            />
          </div>
          <div>
            <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1">
              Statement Image URL / Cloud Storage Upload
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={draft.statementImage}
                onChange={(e) => setDraft({ ...draft, statementImage: e.target.value })}
                className="flex-1 border border-[#171917]/15 px-3 py-2 text-xs font-mono text-[#171917]"
              />
              <label className="inline-flex items-center gap-1.5 border border-[#171917]/20 px-3 py-2 text-xs uppercase tracking-[0.16em] cursor-pointer hover:bg-[#171917] hover:text-[#F5F2EA]">
                <Upload className="w-3.5 h-3.5" />
                {uploadingField === 'statement' ? `${uploadPct}%` : 'Upload'}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  onChange={(e) => {
                    void handleUploadMedia('statement', e.target.files?.[0]);
                    e.target.value = '';
                  }}
                  className="hidden"
                />
              </label>
            </div>
          </div>
          <div className="md:col-span-2">
            <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1">
              About Introduction
            </label>
            <textarea
              rows={3}
              value={draft.aboutIntro}
              onChange={(e) => setDraft({ ...draft, aboutIntro: e.target.value })}
              className="w-full border border-[#171917]/15 px-3 py-2 text-sm text-[#171917]"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1">
              Footer Brand Summary
            </label>
            <textarea
              rows={2}
              value={draft.footerSummary}
              onChange={(e) => setDraft({ ...draft, footerSummary: e.target.value })}
              className="w-full border border-[#171917]/15 px-3 py-2 text-sm text-[#171917]"
            />
          </div>
        </div>
      </section>

      {/* Navigation & Homepage Section Visibility */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="border border-[#171917]/12 bg-white p-6 space-y-4">
          <h3 className="font-serif text-xl text-[#171917] border-b border-[#171917]/10 pb-2">
            Header Navigation Visibility
          </h3>
          <div className="space-y-2">
            {(
              [
                ['agriculturalLand', 'Agricultural Land'],
                ['sellProperty', 'Sell Property'],
                ['about', 'About'],
                ['insights', 'Insights'],
                ['contact', 'Contact'],
              ] as const
            ).map(([key, label]) => {
              const enabled = draft.navVisibility?.[key] ?? true;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => toggleNavItem(key)}
                  className="w-full flex items-center justify-between border border-[#171917]/12 px-4 py-2.5 text-sm hover:bg-[#F5F2EA]"
                >
                  <span>{label}</span>
                  <span
                    className={`inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] ${
                      enabled ? 'text-emerald-800' : 'text-[#7A7E75]'
                    }`}
                  >
                    {enabled ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    {enabled ? 'Visible' : 'Hidden'}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="border border-[#171917]/12 bg-white p-6 space-y-4">
          <h3 className="font-serif text-xl text-[#171917] border-b border-[#171917]/10 pb-2">
            Homepage Section Visibility
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-64 overflow-y-auto pr-1">
            {draft.homeSections.map((sec) => (
              <button
                key={sec.id}
                type="button"
                onClick={() => toggleSection(sec.id)}
                className={`flex items-center justify-between border px-3 py-2 text-xs text-left ${
                  sec.enabled
                    ? 'border-[#171917]/20 bg-[#F5F2EA]/60 text-[#171917]'
                    : 'border-[#171917]/10 text-[#7A7E75]'
                }`}
              >
                <span className="truncate">{sec.label}</span>
                {sec.enabled ? (
                  <Eye className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                ) : (
                  <EyeOff className="w-3.5 h-3.5 shrink-0" />
                )}
              </button>
            ))}
          </div>
        </section>
      </div>

      {/* Services Editor */}
      <section className="border border-[#171917]/12 bg-white p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-[#171917]/10 pb-3">
          <h3 className="font-serif text-2xl text-[#171917]">Advisory Services</h3>
          <button
            type="button"
            onClick={addService}
            className="inline-flex items-center gap-1.5 border border-[#171917]/20 px-3 py-1.5 text-xs uppercase tracking-[0.16em]"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Service
          </button>
        </div>
        <div className="space-y-3">
          {draft.services.map((srv) => (
            <div
              key={srv.id}
              className="border border-[#171917]/12 p-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-start"
            >
              <input
                type="text"
                value={srv.title}
                onChange={(e) => updateService(srv.id, { title: e.target.value })}
                placeholder="Service Title"
                className="md:col-span-4 border border-[#171917]/15 px-3 py-2 text-sm text-[#171917]"
              />
              <input
                type="text"
                value={srv.summary}
                onChange={(e) => updateService(srv.id, { summary: e.target.value })}
                placeholder="Service Summary"
                className="md:col-span-5 border border-[#171917]/15 px-3 py-2 text-sm text-[#171917]"
              />
              <input
                type="text"
                value={srv.href}
                onChange={(e) => updateService(srv.id, { href: e.target.value })}
                placeholder="/contact"
                className="md:col-span-2 border border-[#171917]/15 px-3 py-2 text-xs font-mono text-[#171917]"
              />
              <button
                type="button"
                onClick={() => removeService(srv.id)}
                className="md:col-span-1 p-2 text-red-700 hover:bg-red-50 justify-self-end"
                aria-label="Remove service"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Leadership / Team Editor */}
      <section className="border border-[#171917]/12 bg-white p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-[#171917]/10 pb-3">
          <h3 className="font-serif text-2xl text-[#171917]">Leadership & Advisory Team</h3>
          <button
            type="button"
            onClick={addTeamMember}
            className="inline-flex items-center gap-1.5 border border-[#171917]/20 px-3 py-1.5 text-xs uppercase tracking-[0.16em]"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Advisor
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {draft.team.map((member) => (
            <div key={member.id} className="border border-[#171917]/12 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <input
                  type="text"
                  value={member.name}
                  onChange={(e) => updateTeamMember(member.id, { name: e.target.value })}
                  placeholder="Full Name"
                  className="flex-1 border border-[#171917]/15 px-3 py-2 text-sm font-medium text-[#171917]"
                />
                <button
                  type="button"
                  onClick={() => removeTeamMember(member.id)}
                  className="p-2 text-red-700 hover:bg-red-50"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <input
                type="text"
                value={member.role}
                onChange={(e) => updateTeamMember(member.id, { role: e.target.value })}
                placeholder="Role / Title"
                className="w-full border border-[#171917]/15 px-3 py-2 text-xs text-[#171917]"
              />
              <textarea
                rows={3}
                value={member.bio}
                onChange={(e) => updateTeamMember(member.id, { bio: e.target.value })}
                placeholder="Biography"
                className="w-full border border-[#171917]/15 px-3 py-2 text-xs text-[#171917]"
              />
            </div>
          ))}
        </div>
      </section>

      {/* Verified Client Testimonials Manager */}
      <section className="border border-[#171917]/12 bg-white p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#171917]/10 pb-3">
          <div>
            <h3 className="font-serif text-2xl text-[#171917]">Verified Client Testimonials</h3>
            <p className="text-xs text-[#4A4E48]">
              Only add genuine client feedback with permission. Testimonials remain hidden on the public website unless marked Published.
            </p>
          </div>
          <button
            type="button"
            onClick={addTestimonial}
            className="inline-flex items-center gap-1.5 border border-[#171917]/20 px-3 py-1.5 text-xs uppercase tracking-[0.16em]"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Verified Testimonial
          </button>
        </div>
        {(draft.testimonials || []).length === 0 ? (
          <p className="text-xs text-[#7A7E75] py-3">
            No testimonials added yet. Public testimonial blocks stay automatically hidden until at least one verified testimonial is published.
          </p>
        ) : (
          <div className="space-y-3">
            {(draft.testimonials || []).map((t) => (
              <div key={t.id} className="border border-[#171917]/12 p-4 space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={t.authorName}
                    onChange={(e) => updateTestimonial(t.id, { authorName: e.target.value })}
                    placeholder="Client Name"
                    className="border border-[#171917]/15 px-3 py-2 text-sm text-[#171917]"
                  />
                  <input
                    type="text"
                    value={t.roleOrContext}
                    onChange={(e) => updateTestimonial(t.id, { roleOrContext: e.target.value })}
                    placeholder="Context (e.g. Home Buyer, Faridabad)"
                    className="border border-[#171917]/15 px-3 py-2 text-sm text-[#171917]"
                  />
                </div>
                <textarea
                  rows={2}
                  value={t.quote}
                  onChange={(e) => updateTestimonial(t.id, { quote: e.target.value })}
                  placeholder="Verified client quote..."
                  className="w-full border border-[#171917]/15 px-3 py-2 text-sm text-[#171917]"
                />
                <div className="flex items-center justify-between">
                  <label className="inline-flex items-center gap-2 text-xs text-[#171917] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={t.published}
                      onChange={(e) => updateTestimonial(t.id, { published: e.target.checked })}
                      className="accent-[#171917]"
                    />
                    Publish on live website
                  </label>
                  <button
                    type="button"
                    onClick={() => removeTestimonial(t.id)}
                    className="inline-flex items-center gap-1 text-xs text-red-700 hover:underline"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </form>
  );
}
