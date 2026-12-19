import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Globe, Loader2, Save } from 'lucide-react';
import { useEstate } from '../../context/EstateContext';
import { buildCanonicalUrl } from '../../services/seoService';
import type { SeoPageConfig } from '../../types';

export function AdminSeoPanel() {
  const { seoConfigs, updateSeoConfig } = useEstate();
  const [selectedPath, setSelectedPath] = useState<string>(seoConfigs[0]?.path || '/');
  const [draft, setDraft] = useState<SeoPageConfig | null>(seoConfigs[0] || null);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    const found = seoConfigs.find((c) => c.path === selectedPath) || seoConfigs[0] || null;
    setDraft(found);
  }, [selectedPath, seoConfigs]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    setSaving(true);
    setFeedback(null);
    const normalized: SeoPageConfig = {
      ...draft,
      canonicalUrl: draft.canonicalUrl.trim() || buildCanonicalUrl(draft.path),
    };
    const res = await updateSeoConfig(normalized);
    setSaving(false);
    if (!res.ok) {
      setFeedback({ type: 'err', text: res.error || 'Unable to save SEO settings.' });
    } else {
      setFeedback({
        type: 'ok',
        text: `SEO metadata for ${normalized.path} saved to Firestore.`,
      });
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <span className="font-mono text-[10px] tracking-[0.26em] uppercase text-[#B79A69]">
          Technical SEO & Canonical Control
        </span>
        <h2 className="mt-2 font-serif text-3xl text-[#171917] font-light">
          Page Metadata & OpenGraph Settings
        </h2>
        <p className="mt-1 text-sm text-[#4A4E48]">
          Configure page-specific titles, meta descriptions, canonical URLs (<code className="font-mono text-xs">https://www.guliharestates.in</code>), OpenGraph tags, and indexing rules.
        </p>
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

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-4 border border-[#171917]/12 bg-white divide-y divide-[#171917]/10 max-h-[640px] overflow-y-auto">
          {seoConfigs.map((cfg) => {
            const active = cfg.path === selectedPath;
            return (
              <button
                key={cfg.path}
                type="button"
                onClick={() => {
                  setSelectedPath(cfg.path);
                  setFeedback(null);
                }}
                className={`w-full text-left p-4 transition-colors ${
                  active ? 'bg-[#F5F2EA] border-l-2 border-l-[#B79A69]' : 'hover:bg-[#F5F2EA]/40'
                }`}
              >
                <p className="font-medium text-sm text-[#171917]">{cfg.label}</p>
                <p className="font-mono text-[10px] text-[#7A7E75] mt-0.5">{cfg.path}</p>
              </button>
            );
          })}
        </div>

        {draft && (
          <form
            onSubmit={handleSave}
            className="xl:col-span-8 border border-[#171917]/12 bg-white p-6 space-y-5"
          >
            <div className="flex items-center justify-between border-b border-[#171917]/10 pb-3">
              <div className="flex items-center gap-2">
                <Globe className="w-4 h-4 text-[#B79A69]" />
                <h3 className="font-serif text-2xl text-[#171917]">{draft.label}</h3>
              </div>
              <span className="font-mono text-xs text-[#7A7E75]">{draft.path}</span>
            </div>

            <div>
              <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1">
                Meta Title ({draft.title.length} chars)
              </label>
              <input
                type="text"
                value={draft.title}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                className="w-full border border-[#171917]/15 px-3.5 py-2.5 text-sm text-[#171917]"
              />
            </div>

            <div>
              <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1">
                Meta Description ({draft.description.length} chars)
              </label>
              <textarea
                rows={3}
                value={draft.description}
                onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                className="w-full border border-[#171917]/15 px-3.5 py-2.5 text-sm text-[#171917]"
              />
            </div>

            <div>
              <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1">
                Canonical URL
              </label>
              <input
                type="url"
                value={draft.canonicalUrl}
                onChange={(e) => setDraft({ ...draft, canonicalUrl: e.target.value })}
                placeholder={buildCanonicalUrl(draft.path)}
                className="w-full border border-[#171917]/15 px-3.5 py-2.5 text-xs font-mono text-[#171917]"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1">
                  OpenGraph Title
                </label>
                <input
                  type="text"
                  value={draft.ogTitle}
                  onChange={(e) => setDraft({ ...draft, ogTitle: e.target.value })}
                  className="w-full border border-[#171917]/15 px-3.5 py-2 text-sm text-[#171917]"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1">
                  OpenGraph Image URL
                </label>
                <input
                  type="text"
                  value={draft.ogImage}
                  onChange={(e) => setDraft({ ...draft, ogImage: e.target.value })}
                  className="w-full border border-[#171917]/15 px-3.5 py-2 text-xs font-mono text-[#171917]"
                />
              </div>
            </div>

            <div>
              <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1">
                OpenGraph Description
              </label>
              <textarea
                rows={2}
                value={draft.ogDescription}
                onChange={(e) => setDraft({ ...draft, ogDescription: e.target.value })}
                className="w-full border border-[#171917]/15 px-3.5 py-2 text-sm text-[#171917]"
              />
            </div>

            <label className="inline-flex items-center gap-2 text-xs text-[#171917] cursor-pointer">
              <input
                type="checkbox"
                checked={draft.noIndex}
                onChange={(e) => setDraft({ ...draft, noIndex: e.target.checked })}
                className="accent-[#171917]"
              />
              Instruct search engines not to index this page (noindex, nofollow)
            </label>

            {/* SERP Preview */}
            <div className="border border-[#171917]/12 bg-[#F5F2EA]/70 p-4 space-y-1">
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#7A7E75]">
                Search Result Preview
              </p>
              <p className="text-xs text-emerald-800 truncate">
                {draft.canonicalUrl || buildCanonicalUrl(draft.path)}
              </p>
              <p className="text-base font-medium text-[#1a0dab] truncate">{draft.title}</p>
              <p className="text-xs text-[#4A4E48] line-clamp-2">{draft.description}</p>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 bg-[#171917] text-[#F5F2EA] px-6 py-3 text-xs uppercase tracking-[0.22em] hover:bg-[#2A2D28] disabled:opacity-50"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              {saving ? 'Saving to Firestore...' : 'Save SEO Metadata'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
