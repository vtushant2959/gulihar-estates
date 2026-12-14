import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Edit3,
  Eye,
  EyeOff,
  Loader2,
  Plus,
  Search,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useEstate } from '../../context/EstateContext';
import { useAuth } from '../../hooks/useAuth';
import {
  deleteStorageObject,
  uploadPropertyImage,
  validateUploadFile,
} from '../../lib/storage';
import { recordMediaAssetAdmin } from '../../services/contentService';
import type {
  AvailabilityStatus,
  FurnishingStatus,
  Property,
  PropertyCategory,
  PropertyImageAsset,
  PropertyLifecycleStatus,
  PropertyPublishStatus,
  TransactionType,
} from '../../types';
import { formatInrPrice } from '../../utils/propertyFilters';

const slugify = (v: string) =>
  v
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

const PUBLISH_STATUSES: PropertyPublishStatus[] = [
  'Draft',
  'Published',
  'Unpublished',
  'Sold',
  'Rented',
  'Leased',
];

const AVAILABILITY_OPTIONS: AvailabilityStatus[] = [
  'Available',
  'Enquiry Only',
  'Sold',
  'Rented',
  'Leased',
  'Draft',
  'Archived',
];

const LIFECYCLE_OPTIONS: PropertyLifecycleStatus[] = [
  'Ready to Move',
  'Under Construction',
  'New Launch',
  'Freehold Land',
  'Leased / Operational',
];

const FURNISHING_OPTIONS: FurnishingStatus[] = [
  'Unfurnished',
  'Semi-Furnished',
  'Fully Furnished',
  'Not Applicable',
];

function createEmptyProperty(
  defaultLocationName: string,
  defaultLocationSlug: string,
  defaultCategory: PropertyCategory,
  defaultSubName: string,
  defaultSubSlug: string
): Property {
  const now = new Date().toISOString();
  return {
    id: `prop-${Date.now()}`,
    referenceId: `GE-${Math.floor(1000 + Math.random() * 9000)}`,
    slug: '',
    title: '',
    subtitle: '',
    category: defaultCategory,
    subType: defaultSubName,
    subCategorySlug: defaultSubSlug,
    transactionType: defaultCategory === 'Rental' ? 'Rent' : 'Buy',
    locationGroup: defaultLocationName,
    locationSlug: defaultLocationSlug,
    location: '',
    address: '',
    sector: '',
    city: defaultLocationName,
    priceInr: 0,
    priceUnit: defaultCategory === 'Rental' ? 'Per Month' : 'Total',
    priceDisplayNote: 'Indicative guidance; confirm directly with Gulihar Estates',
    areaSqFt: 1800,
    areaUnit: 'Sq. Ft.',
    bedrooms: 3,
    bathrooms: 3,
    furnishing: 'Semi-Furnished',
    propertyStatus: 'Ready to Move',
    status: 'Draft',
    availability: 'Available',
    published: false,
    featured: false,
    isSampleInventory: false,
    createdAt: now,
    updatedAt: now,
    publishedAt: null,
    coverImage: '',
    gallery: [],
    imageAssets: [],
    description: '',
    architecturalNotes: '',
    highlights: [],
    amenities: [],
    specifications: {
      builtUpAreaSqFt: 1800,
      facing: '',
      floors: '',
      parking: '',
      possession: '',
    },
    nearbyLandmarks: [],
    seoTitle: '',
    seoDescription: '',
  };
}

export function AdminPropertiesPanel() {
  const {
    properties,
    propertiesLoading,
    locations,
    categories,
    addProperty,
    updateProperty,
    deleteProperty,
  } = useEstate();
  const { adminUser } = useAuth();

  const [search, setSearch] = useState('');
  const [filterCat, setFilterCat] = useState<string>('All');
  const [filterLoc, setFilterLoc] = useState<string>('All');
  const [filterStatus, setFilterStatus] = useState<string>('All');

  const [editing, setEditing] = useState<Property | null>(null);
  const [confirmDeleteProperty, setConfirmDeleteProperty] = useState<Property | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadPercent, setUploadPercent] = useState(0);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [highlightsText, setHighlightsText] = useState('');
  const [amenitiesText, setAmenitiesText] = useState('');
  const [landmarksText, setLandmarksText] = useState('');
  const [latText, setLatText] = useState('');
  const [lngText, setLngText] = useState('');

  useEffect(() => {
    if (!editing) return;
    const onBeforeUnload = (evt: BeforeUnloadEvent) => {
      evt.preventDefault();
      evt.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [editing]);

  const filtered = useMemo(() => {
    return properties.filter((p) => {
      if (filterCat !== 'All' && p.category !== filterCat) return false;
      if (filterLoc !== 'All' && p.locationSlug !== filterLoc) return false;
      if (filterStatus === 'Published' && !p.published) return false;
      if (filterStatus === 'Draft' && p.published) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          p.title.toLowerCase().includes(q) ||
          p.location.toLowerCase().includes(q) ||
          p.referenceId.toLowerCase().includes(q) ||
          p.subType.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [properties, filterCat, filterLoc, filterStatus, search]);

  const openNew = () => {
    const firstLoc = locations[0];
    const firstCat = categories[0];
    const firstSub = firstCat?.subcategories[0];
    const draft = createEmptyProperty(
      firstLoc?.name || 'Faridabad',
      firstLoc?.slug || 'faridabad',
      firstCat?.category || 'Residential',
      firstSub?.name || 'Independent Builder Floors',
      firstSub?.slug || 'independent-builder-floors'
    );
    setEditing(draft);
    setIsNew(true);
    setHighlightsText('');
    setAmenitiesText('');
    setLandmarksText('');
    setLatText('');
    setLngText('');
    setFeedback(null);
  };

  const openEdit = (p: Property) => {
    const existingAssets: PropertyImageAsset[] =
      p.imageAssets && p.imageAssets.length > 0
        ? p.imageAssets
        : (p.gallery && p.gallery.length > 0
            ? p.gallery
            : p.coverImage
            ? [p.coverImage]
            : []
          ).map((url, idx) => ({
            id: `img-${idx}`,
            url,
            storagePath: '',
            order: idx,
          }));

    setEditing({
      ...p,
      imageAssets: existingAssets,
      gallery: existingAssets.map((a) => a.url),
      status: p.status || (p.published ? 'Published' : 'Draft'),
    });
    setIsNew(false);
    setHighlightsText((p.highlights || []).join('\n'));
    setAmenitiesText((p.amenities || []).join(', '));
    setLandmarksText((p.nearbyLandmarks || []).join('\n'));
    setLatText(p.coordinates?.lat != null ? String(p.coordinates.lat) : '');
    setLngText(p.coordinates?.lng != null ? String(p.coordinates.lng) : '');
    setFeedback(null);
  };

  const handleCloudImageUpload = async (files: FileList | null) => {
    if (!files || !editing) return;
    setFeedback(null);
    const list = Array.from(files);

    for (const file of list) {
      const check = validateUploadFile(file, 'image');
      if (!check.valid) {
        setFeedback({ type: 'err', text: check.error || 'Invalid image file.' });
        return;
      }
    }

    setUploading(true);
    setUploadPercent(0);
    try {
      const uploadedAssets: PropertyImageAsset[] = [];
      const currentAssets = editing.imageAssets || [];

      for (let i = 0; i < list.length; i++) {
        const file = list[i];
        const res = await uploadPropertyImage(editing.id, file, (pct) => {
          const overall = Math.round(((i + pct / 100) / list.length) * 100);
          setUploadPercent(overall);
        });

        if (res.downloadUrl) {
          const asset: PropertyImageAsset = {
            id: `img-${Date.now()}-${i}`,
            url: res.downloadUrl,
            storagePath: res.storagePath,
            alt: editing.title || file.name,
            order: currentAssets.length + uploadedAssets.length,
            contentType: res.contentType,
            sizeBytes: res.sizeBytes,
          };
          uploadedAssets.push(asset);

          void recordMediaAssetAdmin({
            fileName: res.fileName,
            storagePath: res.storagePath,
            downloadUrl: res.downloadUrl,
            visibility: 'public',
            scope: 'property',
            ownerEntityId: editing.id,
            contentType: res.contentType,
            sizeBytes: res.sizeBytes,
            uploadedByUid: adminUser?.uid,
          });
        }
      }

      const mergedAssets = [...currentAssets, ...uploadedAssets].map((a, idx) => ({
        ...a,
        order: idx,
      }));
      const galleryUrls = mergedAssets.map((a) => a.url);

      setEditing((prev) =>
        prev
          ? {
              ...prev,
              imageAssets: mergedAssets,
              gallery: galleryUrls,
              coverImage: prev.coverImage || galleryUrls[0] || '',
            }
          : prev
      );
      setFeedback({
        type: 'ok',
        text: `Uploaded ${uploadedAssets.length} image${uploadedAssets.length === 1 ? '' : 's'} to Firebase Cloud Storage.`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text:
          err instanceof Error
            ? err.message
            : 'Unable to upload image to Firebase Storage. Verify Storage rules and admin authentication.',
      });
    } finally {
      setUploading(false);
      setUploadPercent(0);
    }
  };

  const handleMoveImage = (index: number, direction: -1 | 1) => {
    if (!editing?.imageAssets) return;
    const next = [...editing.imageAssets];
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= next.length) return;
    [next[index], next[targetIdx]] = [next[targetIdx], next[index]];
    const reordered = next.map((a, idx) => ({ ...a, order: idx }));
    setEditing({
      ...editing,
      imageAssets: reordered,
      gallery: reordered.map((a) => a.url),
    });
  };

  const handleSetCover = (url: string) => {
    if (!editing) return;
    setEditing({ ...editing, coverImage: url });
  };

  const handleRemoveImage = async (asset: PropertyImageAsset) => {
    if (!editing) return;
    if (asset.storagePath) {
      try {
        await deleteStorageObject(asset.storagePath);
      } catch (err) {
        console.warn('Could not delete Storage object:', err);
      }
    }
    const remaining = (editing.imageAssets || [])
      .filter((a) => a.id !== asset.id && a.url !== asset.url)
      .map((a, idx) => ({ ...a, order: idx }));
    const nextGallery = remaining.map((a) => a.url);
    const nextCover =
      editing.coverImage === asset.url ? nextGallery[0] || '' : editing.coverImage;
    setEditing({
      ...editing,
      imageAssets: remaining,
      gallery: nextGallery,
      coverImage: nextCover,
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.title.trim()) {
      setFeedback({ type: 'err', text: 'Property title is required.' });
      return;
    }

    setSaving(true);
    setFeedback(null);

    const parsedLat = latText.trim() ? Number(latText) : NaN;
    const parsedLng = lngText.trim() ? Number(lngText) : NaN;
    const coordinates =
      !Number.isNaN(parsedLat) && !Number.isNaN(parsedLng)
        ? { lat: parsedLat, lng: parsedLng }
        : undefined;

    const assets = (editing.imageAssets || []).map((a, idx) => ({ ...a, order: idx }));
    const gallery = assets.map((a) => a.url);
    const coverImage = editing.coverImage || gallery[0] || '';
    const publishStatus: PropertyPublishStatus =
      editing.status || (editing.published ? 'Published' : 'Draft');
    const isPublished = publishStatus === 'Published';

    const finalized: Property = {
      ...editing,
      slug: editing.slug.trim() ? slugify(editing.slug) : slugify(editing.title),
      status: publishStatus,
      published: isPublished,
      publishedAt: isPublished ? editing.publishedAt || new Date().toISOString() : null,
      coverImage,
      gallery,
      imageAssets: assets,
      coordinates,
      highlights: highlightsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      amenities: amenitiesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      nearbyLandmarks: landmarksText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      specifications: {
        ...editing.specifications,
        builtUpAreaSqFt: editing.areaSqFt,
      },
      updatedAt: new Date().toISOString(),
    };

    const res = isNew ? await addProperty(finalized) : await updateProperty(finalized);
    setSaving(false);

    if (!res.ok) {
      setFeedback({ type: 'err', text: res.error || 'Unable to save property to Firestore.' });
      return;
    }

    setEditing(null);
    setFeedback({
      type: 'ok',
      text: isNew ? 'Property created in Firestore.' : 'Property changes saved to Firestore.',
    });
  };

  const handleTogglePublish = async (p: Property) => {
    setBusyId(p.id);
    setFeedback(null);
    const nextPublished = !p.published;
    const res = await updateProperty({
      ...p,
      published: nextPublished,
      status: nextPublished ? 'Published' : 'Unpublished',
      publishedAt: nextPublished ? p.publishedAt || new Date().toISOString() : null,
    });
    setBusyId(null);
    if (!res.ok) {
      setFeedback({ type: 'err', text: res.error || 'Unable to update publish state.' });
    }
  };

  const handleToggleFeatured = async (p: Property) => {
    setBusyId(p.id);
    setFeedback(null);
    const res = await updateProperty({ ...p, featured: !p.featured });
    setBusyId(null);
    if (!res.ok) {
      setFeedback({ type: 'err', text: res.error || 'Unable to update featured flag.' });
    }
  };

  const handleDelete = async (p: Property) => {
    setBusyId(p.id);
    setFeedback(null);
    const res = await deleteProperty(p.id);
    setBusyId(null);
    if (!res.ok) {
      setFeedback({ type: 'err', text: res.error || 'Unable to delete property.' });
    } else {
      setFeedback({ type: 'ok', text: `Deleted "${p.title}" and cleaned up Storage media.` });
    }
  };

  const currentCategoryConfig = editing
    ? categories.find((c) => c.category === editing.category)
    : undefined;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="font-mono text-[10px] tracking-[0.26em] uppercase text-[#B79A69]">
            Firestore Property Inventory
          </span>
          <h2 className="mt-2 font-serif text-3xl text-[#171917] font-light">
            Manage Properties
          </h2>
          <p className="mt-1 text-sm text-[#4A4E48]">
            Create, publish, feature, or archive NCR listings with direct Firebase Cloud Storage media uploads.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-2 bg-[#171917] text-[#F5F2EA] px-5 py-3 text-xs uppercase tracking-[0.2em] hover:bg-[#2A2D28] transition-colors"
        >
          <Plus className="w-4 h-4" />
          Add New Property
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

      {/* Filters */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3 bg-white border border-[#171917]/12 p-4">
        <div className="relative">
          <Search className="w-4 h-4 text-[#7A7E75] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search title, Ref ID, location..."
            className="w-full border border-[#171917]/15 pl-9 pr-3 py-2 text-sm text-[#171917] focus:border-[#171917] focus:outline-none"
          />
        </div>
        <select
          value={filterLoc}
          onChange={(e) => setFilterLoc(e.target.value)}
          className="border border-[#171917]/15 px-3 py-2 text-sm text-[#171917] bg-white focus:border-[#171917] focus:outline-none"
        >
          <option value="All">All Locations</option>
          {locations.map((l) => (
            <option key={l.id} value={l.slug}>
              {l.name}
            </option>
          ))}
        </select>
        <select
          value={filterCat}
          onChange={(e) => setFilterCat(e.target.value)}
          className="border border-[#171917]/15 px-3 py-2 text-sm text-[#171917] bg-white focus:border-[#171917] focus:outline-none"
        >
          <option value="All">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.category}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="border border-[#171917]/15 px-3 py-2 text-sm text-[#171917] bg-white focus:border-[#171917] focus:outline-none"
        >
          <option value="All">All Publish States</option>
          <option value="Published">Published Live</option>
          <option value="Draft">Draft / Unpublished</option>
        </select>
      </div>

      {/* Property Table */}
      <div className="border border-[#171917]/12 bg-white overflow-x-auto">
        {propertiesLoading ? (
          <div className="p-10 flex items-center justify-center gap-2 text-sm text-[#4A4E48]">
            <Loader2 className="w-4 h-4 animate-spin text-[#B79A69]" />
            Loading properties from Firestore...
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <p className="font-serif text-2xl text-[#171917]">No properties match your filters</p>
            <p className="text-sm text-[#4A4E48]">
              Add your first verified NCR listing using &ldquo;Add New Property&rdquo; above.
            </p>
          </div>
        ) : (
          <table className="w-full text-left border-collapse min-w-[820px]">
            <thead>
              <tr className="border-b border-[#171917]/12 bg-[#F5F2EA]/70 font-mono text-[10px] uppercase tracking-[0.2em] text-[#4A4E48]">
                <th className="py-3.5 px-4">Property</th>
                <th className="py-3.5 px-4">Location</th>
                <th className="py-3.5 px-4">Category</th>
                <th className="py-3.5 px-4">Price</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#171917]/10 text-sm">
              {filtered.map((p) => {
                const isBusy = busyId === p.id;
                return (
                  <tr key={p.id} className="hover:bg-[#F5F2EA]/40 transition-colors">
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-16 h-12 bg-[#ECE7DC] shrink-0 overflow-hidden border border-[#171917]/10">
                          {p.coverImage ? (
                            <img
                              src={p.coverImage}
                              alt={p.title}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center font-mono text-[9px] text-[#7A7E75]">
                              NO IMG
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-[#171917] truncate max-w-[260px]">
                            {p.title}
                          </p>
                          <p className="font-mono text-[10px] text-[#7A7E75]">
                            {p.referenceId} · {p.transactionType}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-4 text-[#4A4E48]">
                      <p>{p.locationGroup}</p>
                      <p className="text-xs text-[#7A7E75]">{p.location || p.sector}</p>
                    </td>
                    <td className="py-4 px-4 text-[#4A4E48]">
                      <p>{p.category}</p>
                      <p className="text-xs text-[#7A7E75]">{p.subType}</p>
                    </td>
                    <td className="py-4 px-4 font-mono text-xs text-[#171917]">
                      {p.priceInr > 0
                        ? formatInrPrice(p.priceInr, p.priceUnit)
                        : 'Price on Request'}
                    </td>
                    <td className="py-4 px-4">
                      <span
                        className={`inline-block font-mono text-[10px] uppercase tracking-[0.16em] px-2.5 py-1 ${
                          p.published
                            ? 'bg-emerald-950/10 text-emerald-900'
                            : 'bg-[#ECE7DC] text-[#4A4E48]'
                        }`}
                      >
                        {p.status || (p.published ? 'Published' : 'Draft')}
                      </span>
                    </td>
                    <td className="py-4 px-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          disabled={isBusy}
                          title={p.featured ? 'Remove from Featured' : 'Mark Featured'}
                          onClick={() => void handleToggleFeatured(p)}
                          className={`p-2 border transition-colors ${
                            p.featured
                              ? 'border-[#B79A69] bg-[#B79A69]/15 text-[#8E703E]'
                              : 'border-[#171917]/15 text-[#7A7E75] hover:text-[#171917]'
                          }`}
                        >
                          <Star className={`w-3.5 h-3.5 ${p.featured ? 'fill-current' : ''}`} />
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          title={p.published ? 'Unpublish' : 'Publish Live'}
                          onClick={() => void handleTogglePublish(p)}
                          className="p-2 border border-[#171917]/15 text-[#4A4E48] hover:text-[#171917] transition-colors"
                        >
                          {p.published ? (
                            <Eye className="w-3.5 h-3.5 text-emerald-700" />
                          ) : (
                            <EyeOff className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          title="Edit Property"
                          onClick={() => openEdit(p)}
                          className="p-2 border border-[#171917]/15 text-[#4A4E48] hover:text-[#171917] transition-colors"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          title="Delete Property"
                          aria-label={`Delete ${p.title}`}
                          onClick={() => setConfirmDeleteProperty(p)}
                          className="p-2 border border-red-700/20 text-red-700 hover:bg-red-50 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Add/Edit Modal Drawer */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-[#171917]/70 flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleSave}
            className="w-full max-w-4xl bg-[#F5F2EA] border border-[#171917]/20 max-h-[92vh] overflow-y-auto p-6 md:p-8 space-y-6"
          >
            <div className="flex items-center justify-between border-b border-[#171917]/12 pb-4">
              <div>
                <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#B79A69]">
                  {isNew ? 'Create Firestore Listing' : `Editing ${editing.referenceId}`}
                </span>
                <h3 className="font-serif text-2xl text-[#171917]">
                  {editing.title || 'New Property Listing'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-2 text-[#4A4E48] hover:text-[#171917]"
                aria-label="Close property editor"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Core Identification */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1">
                  Property Title *
                </label>
                <input
                  type="text"
                  required
                  value={editing.title}
                  onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                  placeholder="e.g. Corner 4 BHK Independent Builder Floor, Sector 15"
                  className="w-full border border-[#171917]/15 bg-white px-3.5 py-2.5 text-sm text-[#171917]"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1">
                  URL Slug (auto-generated if blank)
                </label>
                <input
                  type="text"
                  value={editing.slug}
                  onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
                  placeholder="sector-15-corner-builder-floor-faridabad"
                  className="w-full border border-[#171917]/15 bg-white px-3.5 py-2.5 text-sm font-mono text-[#171917]"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1">
                  Subtitle / Summary Line
                </label>
                <input
                  type="text"
                  value={editing.subtitle}
                  onChange={(e) => setEditing({ ...editing, subtitle: e.target.value })}
                  placeholder="Park-facing freehold floor with private lift & stilt parking"
                  className="w-full border border-[#171917]/15 bg-white px-3.5 py-2.5 text-sm text-[#171917]"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1">
                  Reference ID
                </label>
                <input
                  type="text"
                  value={editing.referenceId}
                  onChange={(e) => setEditing({ ...editing, referenceId: e.target.value })}
                  className="w-full border border-[#171917]/15 bg-white px-3.5 py-2.5 text-sm font-mono text-[#171917]"
                />
              </div>
            </div>

            {/* Taxonomy & Location */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1">
                  Location Group
                </label>
                <select
                  value={editing.locationSlug}
                  onChange={(e) => {
                    const loc = locations.find((l) => l.slug === e.target.value);
                    setEditing({
                      ...editing,
                      locationSlug: e.target.value,
                      locationGroup: loc?.name || e.target.value,
                      city: loc?.name || editing.city,
                    });
                  }}
                  className="w-full border border-[#171917]/15 bg-white px-3 py-2.5 text-sm text-[#171917]"
                >
                  {locations.map((l) => (
                    <option key={l.id} value={l.slug}>
                      {l.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1">
                  Category
                </label>
                <select
                  value={editing.category}
                  onChange={(e) => {
                    const nextCat = e.target.value as PropertyCategory;
                    const catCfg = categories.find((c) => c.category === nextCat);
                    const firstSub = catCfg?.subcategories[0];
                    setEditing({
                      ...editing,
                      category: nextCat,
                      subType: firstSub?.name || nextCat,
                      subCategorySlug: firstSub?.slug || slugify(nextCat),
                    });
                  }}
                  className="w-full border border-[#171917]/15 bg-white px-3 py-2.5 text-sm text-[#171917]"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.category}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1">
                  Subcategory
                </label>
                <select
                  value={editing.subCategorySlug}
                  onChange={(e) => {
                    const sub = currentCategoryConfig?.subcategories.find(
                      (s) => s.slug === e.target.value
                    );
                    setEditing({
                      ...editing,
                      subCategorySlug: e.target.value,
                      subType: sub?.name || e.target.value,
                    });
                  }}
                  className="w-full border border-[#171917]/15 bg-white px-3 py-2.5 text-sm text-[#171917]"
                >
                  {(currentCategoryConfig?.subcategories || []).map((s) => (
                    <option key={s.id} value={s.slug}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1">
                  Transaction
                </label>
                <select
                  value={editing.transactionType}
                  onChange={(e) => {
                    const tx = e.target.value as TransactionType;
                    setEditing({
                      ...editing,
                      transactionType: tx,
                      priceUnit: tx === 'Buy' ? 'Total' : 'Per Month',
                    });
                  }}
                  className="w-full border border-[#171917]/15 bg-white px-3 py-2.5 text-sm text-[#171917]"
                >
                  <option value="Buy">Buy</option>
                  <option value="Rent">Rent</option>
                  <option value="Lease">Lease</option>
                </select>
              </div>
            </div>

            {/* Address, Sector & Coordinates */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1">
                  Micro-Location / Sector
                </label>
                <input
                  type="text"
                  value={editing.location}
                  onChange={(e) =>
                    setEditing({ ...editing, location: e.target.value, sector: e.target.value })
                  }
                  placeholder="Sector 15, Faridabad"
                  className="w-full border border-[#171917]/15 bg-white px-3.5 py-2.5 text-sm text-[#171917]"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1">
                  Full Address (optional)
                </label>
                <input
                  type="text"
                  value={editing.address || ''}
                  onChange={(e) => setEditing({ ...editing, address: e.target.value })}
                  placeholder="Street / Sector / Landmark"
                  className="w-full border border-[#171917]/15 bg-white px-3.5 py-2.5 text-sm text-[#171917]"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1">
                  Latitude (optional)
                </label>
                <input
                  type="number"
                  step="any"
                  value={latText}
                  onChange={(e) => setLatText(e.target.value)}
                  placeholder="28.4089"
                  className="w-full border border-[#171917]/15 bg-white px-3.5 py-2.5 text-sm font-mono text-[#171917]"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1">
                  Longitude (optional)
                </label>
                <input
                  type="number"
                  step="any"
                  value={lngText}
                  onChange={(e) => setLngText(e.target.value)}
                  placeholder="77.3178"
                  className="w-full border border-[#171917]/15 bg-white px-3.5 py-2.5 text-sm font-mono text-[#171917]"
                />
              </div>
            </div>

            {/* Pricing, Area, Publish Status */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1">
                  Price (INR, 0 = On Request)
                </label>
                <input
                  type="number"
                  min={0}
                  value={editing.priceInr}
                  onChange={(e) => setEditing({ ...editing, priceInr: Number(e.target.value) || 0 })}
                  className="w-full border border-[#171917]/15 bg-white px-3.5 py-2.5 text-sm font-mono text-[#171917]"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1">
                  Area (Sq. Ft.)
                </label>
                <input
                  type="number"
                  min={0}
                  value={editing.areaSqFt}
                  onChange={(e) => setEditing({ ...editing, areaSqFt: Number(e.target.value) || 0 })}
                  className="w-full border border-[#171917]/15 bg-white px-3.5 py-2.5 text-sm font-mono text-[#171917]"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1">
                  Bedrooms / Bathrooms
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    min={0}
                    value={editing.bedrooms ?? 0}
                    onChange={(e) =>
                      setEditing({ ...editing, bedrooms: Number(e.target.value) || 0 })
                    }
                    placeholder="Beds"
                    className="w-full border border-[#171917]/15 bg-white px-2.5 py-2.5 text-sm font-mono text-[#171917]"
                  />
                  <input
                    type="number"
                    min={0}
                    value={editing.bathrooms ?? 0}
                    onChange={(e) =>
                      setEditing({ ...editing, bathrooms: Number(e.target.value) || 0 })
                    }
                    placeholder="Baths"
                    className="w-full border border-[#171917]/15 bg-white px-2.5 py-2.5 text-sm font-mono text-[#171917]"
                  />
                </div>
              </div>
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1">
                  Publish Status
                </label>
                <select
                  value={editing.status || (editing.published ? 'Published' : 'Draft')}
                  onChange={(e) => {
                    const nextStatus = e.target.value as PropertyPublishStatus;
                    setEditing({
                      ...editing,
                      status: nextStatus,
                      published: nextStatus === 'Published',
                    });
                  }}
                  className="w-full border border-[#171917]/15 bg-white px-3 py-2.5 text-sm text-[#171917]"
                >
                  {PUBLISH_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1">
                  Availability Badge
                </label>
                <select
                  value={editing.availability}
                  onChange={(e) =>
                    setEditing({ ...editing, availability: e.target.value as AvailabilityStatus })
                  }
                  className="w-full border border-[#171917]/15 bg-white px-3 py-2.5 text-sm text-[#171917]"
                >
                  {AVAILABILITY_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1">
                  Property Lifecycle
                </label>
                <select
                  value={editing.propertyStatus}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      propertyStatus: e.target.value as PropertyLifecycleStatus,
                    })
                  }
                  className="w-full border border-[#171917]/15 bg-white px-3 py-2.5 text-sm text-[#171917]"
                >
                  {LIFECYCLE_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1">
                  Furnishing
                </label>
                <select
                  value={editing.furnishing}
                  onChange={(e) =>
                    setEditing({ ...editing, furnishing: e.target.value as FurnishingStatus })
                  }
                  className="w-full border border-[#171917]/15 bg-white px-3 py-2.5 text-sm text-[#171917]"
                >
                  {FURNISHING_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Cloud Storage Gallery Upload & Reordering */}
            <div className="border border-[#171917]/15 bg-white p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#B79A69]">
                    Firebase Cloud Storage Media
                  </span>
                  <h4 className="font-serif text-lg text-[#171917]">
                    Property Photography & Cover Selection
                  </h4>
                </div>
                <label className="inline-flex items-center gap-2 bg-[#171917] text-[#F5F2EA] px-4 py-2.5 text-xs uppercase tracking-[0.18em] cursor-pointer hover:bg-[#2A2D28] transition-colors">
                  {uploading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Upload className="w-3.5 h-3.5" />
                  )}
                  {uploading ? `Uploading ${uploadPercent}%` : 'Upload Images'}
                  <input
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    disabled={uploading}
                    onChange={(e) => {
                      void handleCloudImageUpload(e.target.files);
                      e.target.value = '';
                    }}
                    className="hidden"
                  />
                </label>
              </div>

              {uploading && (
                <div className="w-full h-1.5 bg-[#ECE7DC] overflow-hidden">
                  <div
                    className="h-full bg-[#B79A69] transition-all duration-200"
                    style={{ width: `${uploadPercent}%` }}
                  />
                </div>
              )}

              {(editing.imageAssets || []).length === 0 ? (
                <p className="text-xs text-[#7A7E75] py-4 text-center border border-dashed border-[#171917]/15">
                  No images uploaded yet. Upload JPG, PNG, WebP, or AVIF photos directly to Firebase Cloud Storage (auto-optimized before upload).
                </p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                  {(editing.imageAssets || []).map((asset, idx) => {
                    const isCover = editing.coverImage === asset.url;
                    return (
                      <div
                        key={asset.id}
                        className={`border p-2 space-y-2 ${
                          isCover ? 'border-[#B79A69] bg-[#F5F2EA]' : 'border-[#171917]/12 bg-white'
                        }`}
                      >
                        <div className="relative aspect-[4/3] bg-[#ECE7DC] overflow-hidden">
                          <img
                            src={asset.url}
                            alt={asset.alt || editing.title}
                            className="w-full h-full object-cover"
                          />
                          {isCover && (
                            <span className="absolute top-1.5 left-1.5 bg-[#171917] text-[#F5F2EA] font-mono text-[9px] uppercase tracking-[0.16em] px-1.5 py-0.5">
                              Cover
                            </span>
                          )}
                        </div>
                        <div className="flex items-center justify-between gap-1">
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => handleMoveImage(idx, -1)}
                              title="Move Left"
                              className="p-1 border border-[#171917]/15 text-[#4A4E48] hover:text-[#171917] disabled:opacity-30"
                            >
                              <ArrowLeft className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === (editing.imageAssets?.length || 1) - 1}
                              onClick={() => handleMoveImage(idx, 1)}
                              title="Move Right"
                              className="p-1 border border-[#171917]/15 text-[#4A4E48] hover:text-[#171917] disabled:opacity-30"
                            >
                              <ArrowRight className="w-3 h-3" />
                            </button>
                          </div>
                          {!isCover && (
                            <button
                              type="button"
                              onClick={() => handleSetCover(asset.url)}
                              className="font-mono text-[9px] uppercase tracking-[0.12em] text-[#8E703E] hover:underline"
                            >
                              Set Cover
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => void handleRemoveImage(asset)}
                            title="Delete Image"
                            className="p-1 text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Descriptions & Metadata */}
            <div className="space-y-4">
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1">
                  Property Description
                </label>
                <textarea
                  rows={4}
                  value={editing.description}
                  onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                  className="w-full border border-[#171917]/15 bg-white px-3.5 py-2.5 text-sm text-[#171917]"
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1">
                    Highlights (one per line)
                  </label>
                  <textarea
                    rows={4}
                    value={highlightsText}
                    onChange={(e) => setHighlightsText(e.target.value)}
                    className="w-full border border-[#171917]/15 bg-white px-3 py-2 text-xs text-[#171917]"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1">
                    Amenities (comma separated)
                  </label>
                  <textarea
                    rows={4}
                    value={amenitiesText}
                    onChange={(e) => setAmenitiesText(e.target.value)}
                    className="w-full border border-[#171917]/15 bg-white px-3 py-2 text-xs text-[#171917]"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1">
                    Nearby Landmarks (one per line)
                  </label>
                  <textarea
                    rows={4}
                    value={landmarksText}
                    onChange={(e) => setLandmarksText(e.target.value)}
                    className="w-full border border-[#171917]/15 bg-white px-3 py-2 text-xs text-[#171917]"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1">
                    SEO Meta Title (optional)
                  </label>
                  <input
                    type="text"
                    value={editing.seoTitle || ''}
                    onChange={(e) => setEditing({ ...editing, seoTitle: e.target.value })}
                    className="w-full border border-[#171917]/15 bg-white px-3.5 py-2.5 text-sm text-[#171917]"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1">
                    SEO Meta Description (optional)
                  </label>
                  <input
                    type="text"
                    value={editing.seoDescription || ''}
                    onChange={(e) => setEditing({ ...editing, seoDescription: e.target.value })}
                    className="w-full border border-[#171917]/15 bg-white px-3.5 py-2.5 text-sm text-[#171917]"
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#171917]/12 pt-4">
              <label className="inline-flex items-center gap-2 text-xs text-[#171917] cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.featured}
                  onChange={(e) => setEditing({ ...editing, featured: e.target.checked })}
                  className="accent-[#171917]"
                />
                Feature this property on Homepage & Location pages
              </label>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="border border-[#171917]/20 px-5 py-2.5 text-xs uppercase tracking-[0.2em] text-[#171917]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || uploading}
                  className="inline-flex items-center gap-2 bg-[#171917] text-[#F5F2EA] px-6 py-2.5 text-xs uppercase tracking-[0.2em] hover:bg-[#2A2D28] disabled:opacity-50"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  {saving ? 'Saving to Firestore...' : 'Save Property'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {confirmDeleteProperty && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-delete-property-title"
          className="fixed inset-0 z-50 bg-[#171917]/75 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md bg-[#F5F2EA] border border-[#171917]/20 p-6 space-y-4">
            <h3 id="confirm-delete-property-title" className="font-serif text-2xl text-[#171917]">
              Confirm Property Deletion
            </h3>
            <p className="text-sm text-[#4A4E48] leading-relaxed">
              Permanently delete{' '}
              <strong className="text-[#171917]">{confirmDeleteProperty.title}</strong> (
              <span className="font-mono">{confirmDeleteProperty.referenceId}</span>) and remove its
              associated Cloud Storage media? This action cannot be undone.
            </p>
            <div className="flex justify-end gap-3 border-t border-[#171917]/12 pt-4">
              <button
                type="button"
                onClick={() => setConfirmDeleteProperty(null)}
                className="border border-[#171917]/25 px-4 py-2 text-xs uppercase tracking-[0.18em] text-[#171917]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = confirmDeleteProperty;
                  setConfirmDeleteProperty(null);
                  void handleDelete(target);
                }}
                className="bg-red-700 text-white px-5 py-2 text-xs uppercase tracking-[0.18em] hover:bg-red-800"
              >
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
