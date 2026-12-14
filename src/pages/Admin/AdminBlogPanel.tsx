import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Edit3,
  Eye,
  EyeOff,
  Loader2,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useEstate } from '../../context/EstateContext';
import { useAuth } from '../../hooks/useAuth';
import { uploadBlogImage, validateUploadFile } from '../../lib/storage';
import { recordMediaAssetAdmin } from '../../services/contentService';
import type { BlogArticle, BlogStatus } from '../../types';

const slugify = (v: string) =>
  v
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

const BLOG_CATEGORIES: BlogArticle['category'][] = [
  'Market Perspective',
  'Architecture & Design',
  'Investment Advisory',
  'Delhi NCR Guide',
  'Commercial Insights',
];

const BLOG_STATUSES: BlogStatus[] = ['Draft', 'Published', 'Scheduled'];

export function AdminBlogPanel() {
  const { articles, articlesLoading, addArticle, updateArticle, deleteArticle } = useEstate();
  const { adminUser } = useAuth();

  const [editing, setEditing] = useState<BlogArticle | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [bodyText, setBodyText] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadPct, setUploadPct] = useState(0);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [confirmDeleteArticle, setConfirmDeleteArticle] = useState<BlogArticle | null>(null);

  useEffect(() => {
    if (!editing) return;
    const onBeforeUnload = (evt: BeforeUnloadEvent) => {
      evt.preventDefault();
      evt.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [editing]);

  const openNew = () => {
    const today = new Date().toISOString().slice(0, 10);
    setEditing({
      id: `blog-${Date.now()}`,
      slug: '',
      title: '',
      excerpt: '',
      category: 'Delhi NCR Guide',
      author: 'Gulihar Estates Research Desk',
      status: 'Draft',
      publishedAt: today,
      readTimeMinutes: 5,
      coverImage: '',
      published: false,
      featured: false,
      sections: [],
      seoTitle: '',
      seoDescription: '',
    });
    setBodyText('');
    setIsNew(true);
    setFeedback(null);
  };

  const openEdit = (article: BlogArticle) => {
    setEditing({
      ...article,
      status: article.status || (article.published ? 'Published' : 'Draft'),
    });
    const combined =
      article.sections.length > 0
        ? article.sections
            .map((s) => `## ${s.heading}\n${s.paragraphs.join('\n\n')}`)
            .join('\n\n')
        : article.content || '';
    setBodyText(combined);
    setIsNew(false);
    setFeedback(null);
  };

  const handleCoverUpload = async (file: File | undefined) => {
    if (!file || !editing) return;
    const check = validateUploadFile(file, 'image');
    if (!check.valid) {
      setFeedback({ type: 'err', text: check.error || 'Invalid image file.' });
      return;
    }
    setUploading(true);
    setUploadPct(0);
    setFeedback(null);
    try {
      const res = await uploadBlogImage(editing.id, file, (pct) => setUploadPct(pct));
      if (res.downloadUrl) {
        setEditing((prev) =>
          prev
            ? { ...prev, coverImage: res.downloadUrl!, coverStoragePath: res.storagePath }
            : prev
        );
        void recordMediaAssetAdmin({
          fileName: res.fileName,
          storagePath: res.storagePath,
          downloadUrl: res.downloadUrl,
          visibility: 'public',
          scope: 'blog',
          ownerEntityId: editing.id,
          contentType: res.contentType,
          sizeBytes: res.sizeBytes,
          uploadedByUid: adminUser?.uid,
        });
      }
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to upload blog cover image.',
      });
    } finally {
      setUploading(false);
      setUploadPct(0);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.title.trim()) {
      setFeedback({ type: 'err', text: 'Article title is required.' });
      return;
    }

    const blocks = bodyText
      .split(/\n(?=## )/)
      .map((block) => block.trim())
      .filter(Boolean);

    const sections = blocks.map((block, idx) => {
      if (block.startsWith('## ')) {
        const [firstLine, ...rest] = block.split('\n');
        const heading = firstLine.replace(/^##\s*/, '').trim();
        const paragraphs = rest
          .join('\n')
          .split(/\n{2,}/)
          .map((p) => p.trim())
          .filter(Boolean);
        return { heading, paragraphs };
      }
      return {
        heading: idx === 0 ? 'Overview' : `Section ${idx + 1}`,
        paragraphs: block
          .split(/\n{2,}/)
          .map((p) => p.trim())
          .filter(Boolean),
      };
    });

    const nextStatus: BlogStatus = editing.status || 'Draft';
    const finalized: BlogArticle = {
      ...editing,
      slug: editing.slug.trim() ? slugify(editing.slug) : slugify(editing.title),
      status: nextStatus,
      published: nextStatus === 'Published',
      content: bodyText,
      sections,
    };

    setSaving(true);
    setFeedback(null);
    const res = isNew ? await addArticle(finalized) : await updateArticle(finalized);
    setSaving(false);

    if (!res.ok) {
      setFeedback({ type: 'err', text: res.error || 'Unable to save article.' });
      return;
    }
    setEditing(null);
    setFeedback({
      type: 'ok',
      text: isNew ? 'Article created in Firestore.' : 'Article updated in Firestore.',
    });
  };

  const handleTogglePublish = async (article: BlogArticle) => {
    const nextPublished = !article.published;
    const res = await updateArticle({
      ...article,
      published: nextPublished,
      status: nextPublished ? 'Published' : 'Draft',
    });
    if (!res.ok) {
      setFeedback({ type: 'err', text: res.error || 'Unable to toggle publish status.' });
    }
  };

  const handleDelete = async (id: string) => {
    const res = await deleteArticle(id);
    if (!res.ok) {
      setFeedback({ type: 'err', text: res.error || 'Unable to delete article.' });
    } else {
      setFeedback({ type: 'ok', text: 'Article deleted from Firestore.' });
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="font-mono text-[10px] tracking-[0.26em] uppercase text-[#B79A69]">
            Editorial Publishing
          </span>
          <h2 className="mt-2 font-serif text-3xl text-[#171917] font-light">
            Insights & Market Articles
          </h2>
          <p className="mt-1 text-sm text-[#4A4E48]">
            Author, schedule, and publish Delhi NCR real estate insights directly to Firestore with Cloud Storage cover imagery.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-2 bg-[#171917] text-[#F5F2EA] px-5 py-3 text-xs uppercase tracking-[0.2em] hover:bg-[#2A2D28]"
        >
          <Plus className="w-4 h-4" />
          New Article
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

      {articlesLoading ? (
        <div className="border border-[#171917]/12 bg-white p-10 flex items-center justify-center gap-2 text-sm text-[#4A4E48]">
          <Loader2 className="w-4 h-4 animate-spin text-[#B79A69]" />
          Loading articles from Firestore...
        </div>
      ) : articles.length === 0 ? (
        <div className="border border-[#171917]/12 bg-white p-12 text-center space-y-2">
          <p className="font-serif text-2xl text-[#171917]">No articles published yet</p>
          <p className="text-sm text-[#4A4E48]">
            Create your first Delhi NCR real estate insight using &ldquo;New Article&rdquo;.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {articles.map((art) => (
            <div
              key={art.id}
              className="border border-[#171917]/12 bg-white p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#B79A69]">
                    {art.category}
                  </span>
                  <span
                    className={`font-mono text-[10px] uppercase tracking-[0.16em] px-2 py-0.5 ${
                      art.published
                        ? 'bg-emerald-950/10 text-emerald-900'
                        : 'bg-[#ECE7DC] text-[#4A4E48]'
                    }`}
                  >
                    {art.status || (art.published ? 'Published' : 'Draft')}
                  </span>
                </div>
                <h3 className="font-serif text-xl text-[#171917]">{art.title}</h3>
                <p className="text-xs text-[#4A4E48] line-clamp-2">{art.excerpt}</p>
              </div>
              <div className="flex items-center justify-between border-t border-[#171917]/10 pt-3 text-xs text-[#7A7E75]">
                <span>
                  {art.publishedAt} · {art.readTimeMinutes} min read
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleTogglePublish(art)}
                    title={art.published ? 'Move to Draft' : 'Publish Live'}
                    className="p-1.5 border border-[#171917]/15 text-[#4A4E48] hover:text-[#171917]"
                  >
                    {art.published ? <Eye className="w-3.5 h-3.5 text-emerald-700" /> : <EyeOff className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(art)}
                    className="p-1.5 border border-[#171917]/15 text-[#4A4E48] hover:text-[#171917]"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteArticle(art)}
                    title="Delete Article"
                    aria-label={`Delete ${art.title}`}
                    className="p-1.5 border border-red-700/20 text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {editing && (
        <div className="fixed inset-0 z-50 bg-[#171917]/70 flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleSave}
            className="w-full max-w-3xl bg-[#F5F2EA] border border-[#171917]/20 max-h-[92vh] overflow-y-auto p-6 md:p-8 space-y-5"
          >
            <div className="flex items-center justify-between border-b border-[#171917]/12 pb-3">
              <h3 className="font-serif text-2xl text-[#171917]">
                {isNew ? 'Create Insight Article' : 'Edit Insight Article'}
              </h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-1.5 text-[#4A4E48] hover:text-[#171917]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1">
                  Title *
                </label>
                <input
                  type="text"
                  required
                  value={editing.title}
                  onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                  className="w-full border border-[#171917]/15 bg-white px-3.5 py-2 text-sm text-[#171917]"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1">
                  Slug
                </label>
                <input
                  type="text"
                  value={editing.slug}
                  onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
                  placeholder="auto-generated-from-title"
                  className="w-full border border-[#171917]/15 bg-white px-3.5 py-2 text-sm font-mono text-[#171917]"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1">
                  Category
                </label>
                <select
                  value={editing.category}
                  onChange={(e) =>
                    setEditing({ ...editing, category: e.target.value as BlogArticle['category'] })
                  }
                  className="w-full border border-[#171917]/15 bg-white px-3 py-2 text-sm text-[#171917]"
                >
                  {BLOG_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1">
                    Publish Status
                  </label>
                  <select
                    value={editing.status || 'Draft'}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        status: e.target.value as BlogStatus,
                        published: e.target.value === 'Published',
                      })
                    }
                    className="w-full border border-[#171917]/15 bg-white px-3 py-2 text-sm text-[#171917]"
                  >
                    {BLOG_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1">
                    {editing.status === 'Scheduled' ? 'Scheduled Date' : 'Publish Date'}
                  </label>
                  <input
                    type="date"
                    value={
                      editing.status === 'Scheduled'
                        ? editing.scheduledAt || editing.publishedAt
                        : editing.publishedAt
                    }
                    onChange={(e) =>
                      editing.status === 'Scheduled'
                        ? setEditing({ ...editing, scheduledAt: e.target.value })
                        : setEditing({ ...editing, publishedAt: e.target.value })
                    }
                    className="w-full border border-[#171917]/15 bg-white px-3 py-2 text-sm text-[#171917]"
                  />
                </div>
              </div>
              {editing.status === 'Scheduled' && (
                <p className="md:col-span-2 text-xs text-[#5A5952] bg-[#ECE7DC]/70 border border-[#171917]/10 px-3 py-2">
                  Scheduled articles stay private until the scheduled date arrives and are
                  published automatically every 15 minutes by the{' '}
                  <code className="font-mono text-[11px]">publishScheduledBlogs</code> Cloud
                  Function.
                </p>
              )}
            </div>

            <div>
              <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1">
                Cover Image (Cloud Storage Upload or HTTPS URL)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={editing.coverImage}
                  onChange={(e) => setEditing({ ...editing, coverImage: e.target.value })}
                  className="flex-1 border border-[#171917]/15 bg-white px-3 py-2 text-xs font-mono text-[#171917]"
                />
                <label className="inline-flex items-center gap-1.5 bg-[#171917] text-[#F5F2EA] px-4 py-2 text-xs uppercase tracking-[0.16em] cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  {uploading ? `${uploadPct}%` : 'Upload'}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    onChange={(e) => {
                      void handleCoverUpload(e.target.files?.[0]);
                      e.target.value = '';
                    }}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <div>
              <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1">
                Excerpt
              </label>
              <textarea
                rows={2}
                value={editing.excerpt}
                onChange={(e) => setEditing({ ...editing, excerpt: e.target.value })}
                className="w-full border border-[#171917]/15 bg-white px-3.5 py-2 text-sm text-[#171917]"
              />
            </div>

            <div>
              <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1">
                Article Body (Use &ldquo;## Section Heading&rdquo; to split editorial sections)
              </label>
              <textarea
                rows={8}
                value={bodyText}
                onChange={(e) => setBodyText(e.target.value)}
                className="w-full border border-[#171917]/15 bg-white px-3.5 py-2 text-sm font-mono text-[#171917]"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1">
                  SEO Title
                </label>
                <input
                  type="text"
                  value={editing.seoTitle || ''}
                  onChange={(e) => setEditing({ ...editing, seoTitle: e.target.value })}
                  className="w-full border border-[#171917]/15 bg-white px-3 py-2 text-sm text-[#171917]"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1">
                  SEO Description
                </label>
                <input
                  type="text"
                  value={editing.seoDescription || ''}
                  onChange={(e) => setEditing({ ...editing, seoDescription: e.target.value })}
                  className="w-full border border-[#171917]/15 bg-white px-3 py-2 text-sm text-[#171917]"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 border-t border-[#171917]/12 pt-4">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="border border-[#171917]/20 px-5 py-2.5 text-xs uppercase tracking-[0.2em]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || uploading}
                className="inline-flex items-center gap-2 bg-[#171917] text-[#F5F2EA] px-6 py-2.5 text-xs uppercase tracking-[0.2em] disabled:opacity-50"
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                Save Article
              </button>
            </div>
          </form>
        </div>
      )}

      {confirmDeleteArticle && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-delete-article-title"
          className="fixed inset-0 z-50 bg-[#171917]/75 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md bg-[#F5F2EA] border border-[#171917]/20 p-6 space-y-4">
            <h3 id="confirm-delete-article-title" className="font-serif text-2xl text-[#171917]">
              Confirm Article Deletion
            </h3>
            <p className="text-sm text-[#4A4E48] leading-relaxed">
              Permanently delete{' '}
              <strong className="text-[#171917]">{confirmDeleteArticle.title}</strong> from
              Firestore? This cannot be undone.
            </p>
            <div className="flex justify-end gap-3 border-t border-[#171917]/12 pt-4">
              <button
                type="button"
                onClick={() => setConfirmDeleteArticle(null)}
                className="border border-[#171917]/25 px-4 py-2 text-xs uppercase tracking-[0.18em] text-[#171917]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const id = confirmDeleteArticle.id;
                  setConfirmDeleteArticle(null);
                  void handleDelete(id);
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
