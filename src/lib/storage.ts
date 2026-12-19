import {
  deleteObject,
  getBlob,
  getDownloadURL,
  ref,
  uploadBytesResumable,
  type UploadMetadata,
} from 'firebase/storage';
import { storage } from './firebase.ts';
import { buildAdminApiHeaders, buildApiUrl } from './api.ts';

export const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB before compression
export const MAX_DOCUMENT_SIZE_BYTES = 15 * 1024 * 1024; // 15 MB

export const ALLOWED_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
] as const;

export const ALLOWED_DOCUMENT_MIME_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
] as const;

export function sanitizeStorageFileName(fileName: string): string {
  const cleaned = fileName
    .trim()
    .toLowerCase()
    .replace(/\.\.+/g, '')
    .replace(/[^a-z0-9._-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^[.-]+/, '');
  return cleaned.slice(0, 96) || 'upload-file';
}

export function validateUploadFile(
  file: { name: string; type: string; size: number },
  kind: 'image' | 'document'
): { valid: boolean; error?: string } {
  const maxBytes = kind === 'image' ? MAX_IMAGE_SIZE_BYTES : MAX_DOCUMENT_SIZE_BYTES;
  const allowed: readonly string[] =
    kind === 'image' ? ALLOWED_IMAGE_MIME_TYPES : ALLOWED_DOCUMENT_MIME_TYPES;

  if (!file.size || file.size <= 0) {
    return { valid: false, error: `"${file.name}" is empty.` };
  }
  if (file.size > maxBytes) {
    const mb = Math.round(maxBytes / (1024 * 1024));
    return { valid: false, error: `"${file.name}" exceeds the ${mb} MB size limit.` };
  }
  if (!allowed.includes(file.type)) {
    return {
      valid: false,
      error:
        kind === 'image'
          ? `"${file.name}" must be a JPG, PNG, WebP, or AVIF image.`
          : `"${file.name}" must be a PDF, DOC, DOCX, JPG, PNG, or WebP file.`,
    };
  }
  return { valid: true };
}

/**
 * Compresses large browser images using an offscreen Canvas before uploading
 * to Cloud Storage so public property and blog pages load quickly.
 */
export async function optimizeImageForUpload(
  file: File,
  maxDimension = 1920,
  quality = 0.84
): Promise<Blob> {
  if (typeof window === 'undefined' || !file.type.startsWith('image/')) {
    return file;
  }
  // Skip tiny files (< 220 KB) or AVIF
  if (file.size < 220 * 1024 || file.type === 'image/avif') {
    return file;
  }

  return new Promise((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      let { width, height } = img;
      if (width > maxDimension || height > maxDimension) {
        if (width >= height) {
          height = Math.round((height * maxDimension) / width);
          width = maxDimension;
        } else {
          width = Math.round((width * maxDimension) / height);
          height = maxDimension;
        }
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(file);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      const outputType = file.type === 'image/png' ? 'image/webp' : 'image/jpeg';
      canvas.toBlob(
        (blob) => {
          if (blob && blob.size < file.size) {
            resolve(blob);
          } else {
            resolve(file);
          }
        },
        outputType,
        quality
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };

    img.src = objectUrl;
  });
}

export interface StorageUploadResult {
  storagePath: string;
  downloadUrl?: string;
  fileName: string;
  contentType: string;
  sizeBytes: number;
}

function runResumableUpload(
  storagePath: string,
  payload: Blob,
  metadata: UploadMetadata,
  onProgress?: (percent: number) => void
): Promise<void> {
  return new Promise((resolve, reject) => {
    const storageRef = ref(storage, storagePath);
    const task = uploadBytesResumable(storageRef, payload, metadata);
    task.on(
      'state_changed',
      (snapshot) => {
        if (onProgress && snapshot.totalBytes > 0) {
          onProgress(Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100));
        }
      },
      (error) => reject(error),
      () => resolve()
    );
  });
}

/**
 * Public Property Image Upload -> properties/{propertyId}/images/{timestamp}-{name}
 */
export async function uploadPropertyImage(
  propertyId: string,
  file: File,
  onProgress?: (percent: number) => void
): Promise<StorageUploadResult> {
  const check = validateUploadFile(file, 'image');
  if (!check.valid) throw new Error(check.error);

  const optimized = await optimizeImageForUpload(file);
  const safeName = sanitizeStorageFileName(file.name);
  const storagePath = `properties/${propertyId}/images/${Date.now()}-${safeName}`;
  const contentType = optimized.type || file.type;

  await runResumableUpload(
    storagePath,
    optimized,
    {
      contentType,
      cacheControl: 'public, max-age=31536000, immutable',
    },
    onProgress
  );

  const downloadUrl = await getDownloadURL(ref(storage, storagePath));
  return {
    storagePath,
    downloadUrl,
    fileName: file.name,
    contentType,
    sizeBytes: optimized.size,
  };
}

/**
 * Public Blog Cover Upload -> blogs/{blogId}/{timestamp}-{name}
 */
export async function uploadBlogImage(
  blogId: string,
  file: File,
  onProgress?: (percent: number) => void
): Promise<StorageUploadResult> {
  const check = validateUploadFile(file, 'image');
  if (!check.valid) throw new Error(check.error);

  const optimized = await optimizeImageForUpload(file);
  const safeName = sanitizeStorageFileName(file.name);
  const storagePath = `blogs/${blogId}/${Date.now()}-${safeName}`;
  const contentType = optimized.type || file.type;

  await runResumableUpload(
    storagePath,
    optimized,
    {
      contentType,
      cacheControl: 'public, max-age=31536000, immutable',
    },
    onProgress
  );

  const downloadUrl = await getDownloadURL(ref(storage, storagePath));
  return {
    storagePath,
    downloadUrl,
    fileName: file.name,
    contentType,
    sizeBytes: optimized.size,
  };
}

/**
 * Public Site Content Media Upload -> site-content/{timestamp}-{name}
 */
export async function uploadSiteContentImage(
  file: File,
  onProgress?: (percent: number) => void
): Promise<StorageUploadResult> {
  const check = validateUploadFile(file, 'image');
  if (!check.valid) throw new Error(check.error);

  const optimized = await optimizeImageForUpload(file, 2200, 0.86);
  const safeName = sanitizeStorageFileName(file.name);
  const storagePath = `site-content/${Date.now()}-${safeName}`;
  const contentType = optimized.type || file.type;

  await runResumableUpload(
    storagePath,
    optimized,
    {
      contentType,
      cacheControl: 'public, max-age=31536000, immutable',
    },
    onProgress
  );

  const downloadUrl = await getDownloadURL(ref(storage, storagePath));
  return {
    storagePath,
    downloadUrl,
    fileName: file.name,
    contentType,
    sizeBytes: optimized.size,
  };
}

/**
 * Private Sell-Property Document or Photo Upload
 *
 * Stored under `sell-property/{leadId}/documents/{timestamp}-{name}`.
 * Intentionally does NOT request or persist a public download URL.
 * Only authenticated admins can retrieve blobs via `fetchPrivateStorageBlob`.
 */
export async function uploadSellPropertyPrivateFile(
  leadId: string,
  file: File,
  kind: 'image' | 'document',
  onProgress?: (percent: number) => void
): Promise<StorageUploadResult> {
  const check = validateUploadFile(file, kind);
  if (!check.valid) throw new Error(check.error);

  const payload = kind === 'image' ? await optimizeImageForUpload(file, 1600, 0.82) : file;
  const safeName = sanitizeStorageFileName(file.name);
  const storagePath = `sell-property/${leadId}/documents/${Date.now()}-${safeName}`;
  const contentType = payload.type || file.type;

  await runResumableUpload(
    storagePath,
    payload,
    {
      contentType,
      cacheControl: 'private, max-age=0, no-store',
      customMetadata: {
        leadId,
        classification: 'confidential-owner-submission',
        kind,
      },
    },
    onProgress
  );

  return {
    storagePath,
    fileName: file.name,
    contentType,
    sizeBytes: payload.size,
  };
}

/**
 * Authenticated Admin-only retrieval of private sell-property documents/photos as Blob.
 * Prefers the short-lived signed URL endpoint `/api/admin/private-document`, falling back
 * to authenticated Firebase Storage SDK access (enforced by storage.rules).
 */
export async function fetchPrivateStorageBlob(storagePath: string): Promise<Blob> {
  try {
    const headers = await buildAdminApiHeaders(false);
    const res = await fetch(buildApiUrl('/api/admin/private-document'), {
      method: 'POST',
      headers,
      body: JSON.stringify({ storagePath }),
    });
    const contentType = res.headers.get('content-type') || '';
    if (res.ok && contentType.includes('application/json')) {
      const data = (await res.json()) as { ok?: boolean; signedUrl?: string; url?: string };
      const resolvedUrl = data.signedUrl || data.url;
      if (data.ok && resolvedUrl) {
        const fileRes = await fetch(resolvedUrl);
        if (fileRes.ok) {
          return fileRes.blob();
        }
      }
    }
  } catch {
    // Fall back to authenticated Storage SDK below when Functions rewrite is unavailable
  }

  const storageRef = ref(storage, storagePath);
  return getBlob(storageRef);
}

/**
 * Deletes an object from Firebase Cloud Storage by path.
 */
export async function deleteStorageObject(storagePath: string): Promise<void> {
  if (!storagePath || storagePath.startsWith('http')) return;
  const storageRef = ref(storage, storagePath);
  await deleteObject(storageRef);
}
