import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  setDoc,
  where,
  type DocumentData,
} from 'firebase/firestore';
import { db } from '../lib/firebase.ts';
import {
  COLLECTIONS,
  handleFirestoreError,
  nowServerTimestamp,
  OperationType,
  stripUndefined,
  toIsoString,
} from '../lib/firestore.ts';
import { deleteStorageObject } from '../lib/storage.ts';
import type { BlogArticle, BlogStatus } from '../types/index.ts';
import { slugify } from '../utils/propertyFilters.ts';
import { sanitizePlainText } from '../utils/rbac.ts';

function mapBlogDoc(id: string, data: DocumentData): BlogArticle {
  const status: BlogStatus = data.status || (data.published ? 'Published' : 'Draft');
  return {
    id,
    slug: String(data.slug || id),
    title: String(data.title || 'Untitled Article'),
    excerpt: String(data.excerpt || ''),
    content: data.content ? String(data.content) : undefined,
    category: data.category || 'Market Perspective',
    author: String(data.author || 'Gulihar Estates Advisory'),
    status,
    publishedAt: toIsoString(data.publishedAt),
    scheduledAt: data.scheduledAt ? toIsoString(data.scheduledAt) : undefined,
    readTimeMinutes: Number(data.readTimeMinutes || 5),
    coverImage: String(data.coverImage || ''),
    coverStoragePath: data.coverStoragePath ? String(data.coverStoragePath) : undefined,
    published: Boolean(data.published && status === 'Published'),
    featured: Boolean(data.featured),
    sections: Array.isArray(data.sections) ? data.sections : [],
    seoTitle: data.seoTitle ? String(data.seoTitle) : undefined,
    seoDescription: data.seoDescription ? String(data.seoDescription) : undefined,
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt),
  };
}

export async function fetchPublishedBlogs(maxCount = 40): Promise<BlogArticle[]> {
  try {
    const q = query(
      collection(db, COLLECTIONS.blogs),
      where('published', '==', true),
      orderBy('publishedAt', 'desc'),
      limit(maxCount)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapBlogDoc(d.id, d.data()));
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code ?? '';
    if (code === 'failed-precondition') {
      const snap = await getDocs(
        query(collection(db, COLLECTIONS.blogs), where('published', '==', true), limit(maxCount))
      );
      return snap.docs
        .map((d) => mapBlogDoc(d.id, d.data()))
        .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());
    }
    console.warn('Unable to load published blogs from Firestore:', err);
    return [];
  }
}

export async function fetchAllBlogsAdmin(): Promise<BlogArticle[]> {
  try {
    const snap = await getDocs(
      query(collection(db, COLLECTIONS.blogs), orderBy('updatedAt', 'desc'))
    );
    return snap.docs.map((d) => mapBlogDoc(d.id, d.data()));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, COLLECTIONS.blogs);
  }
}

export async function fetchBlogBySlug(
  slug: string,
  includeUnpublished = false
): Promise<BlogArticle | null> {
  try {
    const constraints = [where('slug', '==', slug.trim().toLowerCase()), limit(1)];
    if (!includeUnpublished) {
      constraints.push(where('published', '==', true));
    }
    const snap = await getDocs(query(collection(db, COLLECTIONS.blogs), ...constraints));
    if (snap.empty) return null;
    const first = snap.docs[0];
    return mapBlogDoc(first.id, first.data());
  } catch (err) {
    console.error('Failed to load blog article:', err);
    return null;
  }
}

export async function saveBlogAdmin(article: BlogArticle, isNew: boolean): Promise<BlogArticle> {
  const docId = article.id?.trim() || doc(collection(db, COLLECTIONS.blogs)).id;
  const status: BlogStatus = article.status || (article.published ? 'Published' : 'Draft');
  const published = status === 'Published';

  const sanitized: BlogArticle = {
    ...article,
    id: docId,
    slug: slugify(article.slug || article.title) || `insight-${docId.slice(0, 6)}`,
    title: sanitizePlainText(article.title, 200),
    excerpt: sanitizePlainText(article.excerpt, 600),
    author: sanitizePlainText(article.author, 100),
    status,
    published,
    updatedAt: new Date().toISOString(),
  };

  const payload = stripUndefined({
    ...sanitized,
    createdAt: isNew ? nowServerTimestamp() : article.createdAt || nowServerTimestamp(),
    updatedAt: nowServerTimestamp(),
  });

  try {
    await setDoc(doc(db, COLLECTIONS.blogs, docId), payload, { merge: !isNew });
    return sanitized;
  } catch (err) {
    handleFirestoreError(
      err,
      isNew ? OperationType.CREATE : OperationType.UPDATE,
      `${COLLECTIONS.blogs}/${docId}`
    );
  }
}

export async function deleteBlogAdmin(article: BlogArticle): Promise<void> {
  try {
    if (article.coverStoragePath) {
      await deleteStorageObject(article.coverStoragePath).catch(() => {});
    }
    await deleteDoc(doc(db, COLLECTIONS.blogs, article.id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `${COLLECTIONS.blogs}/${article.id}`);
  }
}
