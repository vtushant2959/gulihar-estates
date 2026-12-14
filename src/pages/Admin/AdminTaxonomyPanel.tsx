import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  MapPin,
  Plus,
  Trash2,
} from 'lucide-react';
import { useEstate } from '../../context/EstateContext';
import type { LocationConfig, PropertyCategory } from '../../types';

const slugify = (v: string) =>
  v
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

export function AdminTaxonomyPanel() {
  const {
    locations,
    categories,
    addLocation,
    updateLocation,
    deleteLocation,
    addSubcategory,
    deleteSubcategory,
  } = useEstate();

  const [newLocName, setNewLocName] = useState('');
  const [newLocHeadline, setNewLocHeadline] = useState('');
  const [newLocIntro, setNewLocIntro] = useState('');

  const [subCategoryTarget, setSubCategoryTarget] = useState<PropertyCategory>('Residential');
  const [newSubName, setNewSubName] = useState('');
  const [newSubDesc, setNewSubDesc] = useState('');

  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [confirmDeleteLocation, setConfirmDeleteLocation] = useState<LocationConfig | null>(null);

  const handleAddLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLocName.trim()) return;
    setBusy(true);
    setFeedback(null);
    const slug = slugify(newLocName);
    const loc: LocationConfig = {
      id: `loc-${slug}-${Date.now()}`,
      name: newLocName.trim(),
      slug,
      eyebrow: `Location Discovery · ${newLocName.trim()}`,
      headline: newLocHeadline.trim() || `Properties in ${newLocName.trim()}`,
      intro:
        newLocIntro.trim() ||
        `Explore curated residential, commercial, industrial, and land opportunities in ${newLocName.trim()} with Gulihar Estates.`,
      overview: `Advisory coverage across key residential sectors, commercial corridors, and investment pockets in ${newLocName.trim()}.`,
      heroImage: '/images/hero-architectural.jpg',
      highlights: [
        `Direct advisory across ${newLocName.trim()}`,
        'Residential, commercial, and land mandates',
      ],
      seoTitle: `Properties in ${newLocName.trim()} | Gulihar Estates`,
      seoDescription: `Explore real estate opportunities in ${newLocName.trim()} with Gulihar Estates.`,
      enabled: true,
      displayOrder: locations.length + 1,
    };

    const res = await addLocation(loc);
    setBusy(false);
    if (!res.ok) {
      setFeedback({ type: 'err', text: res.error || 'Unable to add location.' });
    } else {
      setNewLocName('');
      setNewLocHeadline('');
      setNewLocIntro('');
      setFeedback({
        type: 'ok',
        text: `Location "${loc.name}" created in Firestore (/properties/${loc.slug}).`,
      });
    }
  };

  const handleToggleLocation = async (loc: LocationConfig) => {
    setBusy(true);
    setFeedback(null);
    const res = await updateLocation({ ...loc, enabled: !loc.enabled });
    setBusy(false);
    if (!res.ok) {
      setFeedback({ type: 'err', text: res.error || 'Unable to update location.' });
    }
  };

  const handleDeleteLocation = async (loc: LocationConfig) => {
    setBusy(true);
    setFeedback(null);
    const res = await deleteLocation(loc.id);
    setBusy(false);
    if (!res.ok) {
      setFeedback({ type: 'err', text: res.error || 'Unable to delete location.' });
    } else {
      setFeedback({ type: 'ok', text: `Location "${loc.name}" removed from Firestore.` });
    }
  };

  const handleAddSubcategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubName.trim()) return;
    setBusy(true);
    setFeedback(null);
    const slug = slugify(newSubName);
    const res = await addSubcategory(subCategoryTarget, {
      id: `sub-${slug}-${Date.now()}`,
      name: newSubName.trim(),
      slug,
      description:
        newSubDesc.trim() || `${newSubName.trim()} opportunities across Delhi NCR.`,
    });
    setBusy(false);
    if (!res.ok) {
      setFeedback({ type: 'err', text: res.error || 'Unable to add subcategory.' });
    } else {
      setNewSubName('');
      setNewSubDesc('');
      setFeedback({
        type: 'ok',
        text: `Subcategory "${newSubName.trim()}" added under ${subCategoryTarget}.`,
      });
    }
  };

  const handleDeleteSubcategory = async (category: PropertyCategory, subId: string) => {
    setBusy(true);
    setFeedback(null);
    const res = await deleteSubcategory(category, subId);
    setBusy(false);
    if (!res.ok) {
      setFeedback({ type: 'err', text: res.error || 'Unable to remove subcategory.' });
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <span className="font-mono text-[10px] tracking-[0.26em] uppercase text-[#B79A69]">
          Scalable NCR Geography & Categories
        </span>
        <h2 className="mt-2 font-serif text-3xl text-[#171917] font-light">
          Locations & Property Categories
        </h2>
        <p className="mt-1 text-sm text-[#4A4E48]">
          Add new Delhi NCR locations (such as Gurugram or Greater Noida) or subcategories without modifying source code.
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

      {/* Locations Management */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-7 border border-[#171917]/12 bg-white divide-y divide-[#171917]/10">
          <div className="px-5 py-4 bg-[#F5F2EA]/70 font-mono text-[10px] uppercase tracking-[0.2em] text-[#4A4E48]">
            Configured Locations ({locations.length})
          </div>
          {locations.map((loc) => (
            <div
              key={loc.id}
              className="p-4 flex items-center justify-between gap-4 hover:bg-[#F5F2EA]/40"
            >
              <div>
                <div className="flex items-center gap-2">
                  <MapPin className="w-3.5 h-3.5 text-[#B79A69]" />
                  <p className="font-medium text-sm text-[#171917]">{loc.name}</p>
                  <span className="font-mono text-[10px] text-[#7A7E75]">
                    /properties/{loc.slug}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#4A4E48] line-clamp-1">{loc.headline}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleToggleLocation(loc)}
                  className="p-2 border border-[#171917]/15 text-[#4A4E48] hover:text-[#171917]"
                  title={loc.enabled ? 'Disable Location' : 'Enable Location'}
                >
                  {loc.enabled ? (
                    <Eye className="w-3.5 h-3.5 text-emerald-700" />
                  ) : (
                    <EyeOff className="w-3.5 h-3.5" />
                  )}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setConfirmDeleteLocation(loc)}
                  className="p-2 border border-red-700/20 text-red-700 hover:bg-red-50"
                  title="Delete Location"
                  aria-label={`Delete location ${loc.name}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <form
          onSubmit={handleAddLocation}
          className="xl:col-span-5 border border-[#171917]/12 bg-white p-6 space-y-4 h-fit"
        >
          <h3 className="font-serif text-xl text-[#171917] border-b border-[#171917]/10 pb-2">
            Add New Location
          </h3>
          <div>
            <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1">
              Location Name *
            </label>
            <input
              type="text"
              required
              value={newLocName}
              onChange={(e) => setNewLocName(e.target.value)}
              placeholder="e.g. Gurugram or Greater Noida"
              className="w-full border border-[#171917]/15 px-3.5 py-2 text-sm text-[#171917]"
            />
          </div>
          <div>
            <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1">
              Hero Headline
            </label>
            <input
              type="text"
              value={newLocHeadline}
              onChange={(e) => setNewLocHeadline(e.target.value)}
              placeholder="Properties in Gurugram"
              className="w-full border border-[#171917]/15 px-3.5 py-2 text-sm text-[#171917]"
            />
          </div>
          <div>
            <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1">
              Location Introduction
            </label>
            <textarea
              rows={3}
              value={newLocIntro}
              onChange={(e) => setNewLocIntro(e.target.value)}
              className="w-full border border-[#171917]/15 px-3.5 py-2 text-sm text-[#171917]"
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="w-full inline-flex items-center justify-center gap-2 bg-[#171917] text-[#F5F2EA] py-2.5 text-xs uppercase tracking-[0.2em] disabled:opacity-50"
          >
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            Create Location in Firestore
          </button>
        </form>
      </div>

      {/* Categories & Subcategories */}
      <div className="border border-[#171917]/12 bg-white p-6 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#171917]/10 pb-4">
          <div>
            <h3 className="font-serif text-2xl text-[#171917]">Categories & Subcategories</h3>
            <p className="text-xs text-[#4A4E48]">
              Residential, Commercial, Industrial, Agricultural Land, Other Land & Plots, and Rental.
            </p>
          </div>
        </div>

        <form
          onSubmit={handleAddSubcategory}
          className="grid grid-cols-1 md:grid-cols-12 gap-3 bg-[#F5F2EA]/70 p-4 border border-[#171917]/10"
        >
          <select
            value={subCategoryTarget}
            onChange={(e) => setSubCategoryTarget(e.target.value as PropertyCategory)}
            className="md:col-span-3 border border-[#171917]/15 bg-white px-3 py-2 text-sm text-[#171917]"
          >
            {categories.map((c) => (
              <option key={c.id} value={c.category}>
                {c.name}
              </option>
            ))}
          </select>
          <input
            type="text"
            required
            value={newSubName}
            onChange={(e) => setNewSubName(e.target.value)}
            placeholder="New subcategory name"
            className="md:col-span-3 border border-[#171917]/15 bg-white px-3 py-2 text-sm text-[#171917]"
          />
          <input
            type="text"
            value={newSubDesc}
            onChange={(e) => setNewSubDesc(e.target.value)}
            placeholder="Short description"
            className="md:col-span-4 border border-[#171917]/15 bg-white px-3 py-2 text-sm text-[#171917]"
          />
          <button
            type="submit"
            disabled={busy}
            className="md:col-span-2 bg-[#171917] text-[#F5F2EA] text-xs uppercase tracking-[0.18em] py-2 disabled:opacity-50"
          >
            Add
          </button>
        </form>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {categories.map((cat) => (
            <div key={cat.id} className="border border-[#171917]/12 p-4 space-y-3">
              <div>
                <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#B79A69]">
                  /{cat.slug}
                </span>
                <h4 className="font-serif text-xl text-[#171917]">{cat.name}</h4>
              </div>
              <ul className="space-y-2">
                {cat.subcategories.map((sub) => (
                  <li
                    key={sub.id}
                    className="flex items-center justify-between gap-2 bg-[#F5F2EA]/70 px-3 py-2 text-xs text-[#171917]"
                  >
                    <span className="truncate">{sub.name}</span>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleDeleteSubcategory(cat.category, sub.id)}
                      className="text-red-700 hover:opacity-75 shrink-0"
                      title="Remove Subcategory"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      {confirmDeleteLocation && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-delete-location-title"
          className="fixed inset-0 z-50 bg-[#171917]/75 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md bg-[#F5F2EA] border border-[#171917]/20 p-6 space-y-4">
            <h3 id="confirm-delete-location-title" className="font-serif text-2xl text-[#171917]">
              Confirm Location Deletion
            </h3>
            <p className="text-sm text-[#4A4E48] leading-relaxed">
              Permanently remove <strong className="text-[#171917]">{confirmDeleteLocation.name}</strong>{' '}
              (<span className="font-mono">/properties/{confirmDeleteLocation.slug}</span>) from
              active Delhi NCR discovery navigation?
            </p>
            <div className="flex justify-end gap-3 border-t border-[#171917]/12 pt-4">
              <button
                type="button"
                onClick={() => setConfirmDeleteLocation(null)}
                className="border border-[#171917]/25 px-4 py-2 text-xs uppercase tracking-[0.18em] text-[#171917]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = confirmDeleteLocation;
                  setConfirmDeleteLocation(null);
                  void handleDeleteLocation(target);
                }}
                className="bg-red-700 text-white px-5 py-2 text-xs uppercase tracking-[0.18em] hover:bg-red-800"
              >
                Delete Location
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
