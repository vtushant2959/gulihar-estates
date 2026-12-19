import type { IncomingMessage, ServerResponse } from 'node:http';
import { getAllowedOrigins } from './security.ts';

export interface ApiRequest extends IncomingMessage {
  body?: unknown;
  query?: Record<string, string | string[] | undefined>;
  ip?: string;
}

export interface ApiResponse extends ServerResponse {
  status?: (code: number) => ApiResponse;
  json?: (payload: unknown) => void;
}

export function isOriginAllowed(
  originHeader: string | undefined,
  vercelEnv = process.env.VERCEL_ENV
): boolean {
  if (!originHeader) return true;
  const trimmed = originHeader.trim();
  if (getAllowedOrigins(vercelEnv).includes(trimmed)) return true;
  const vercelUrl = process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '';
  if (vercelUrl && trimmed === vercelUrl) return true;
  if (
    vercelEnv !== 'production' &&
    /^https:\/\/gulihar-estates[a-z0-9-]*\.vercel\.app$/i.test(trimmed)
  ) {
    return true;
  }
  return false;
}

export function applyCorsHeaders(
  req: ApiRequest,
  res: ApiResponse,
  allowedMethods: readonly string[]
): void {
  const originHeader = Array.isArray(req.headers.origin)
    ? req.headers.origin[0]
    : req.headers.origin;

  res.setHeader('Vary', 'Origin');
  if (originHeader && isOriginAllowed(originHeader)) {
    res.setHeader('Access-Control-Allow-Origin', originHeader);
  } else {
    res.setHeader('Access-Control-Allow-Origin', 'https://www.guliharestates.in');
  }

  res.setHeader('Access-Control-Allow-Methods', [...allowedMethods, 'OPTIONS'].join(', '));
  res.setHeader(
    'Access-Control-Allow-Headers',
    'Content-Type, Accept, Authorization, X-Firebase-AppCheck'
  );
  res.setHeader('Cache-Control', 'no-store');
}

export function sendJson(res: ApiResponse, statusCode: number, payload: unknown): void {
  if (typeof res.status === 'function' && typeof res.json === 'function') {
    const next = res.status(statusCode);
    if (typeof next?.json === 'function') {
      next.json(payload);
      return;
    }
  }
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

export function handleCorsAndMethod(
  req: ApiRequest,
  res: ApiResponse,
  allowedMethods: readonly string[]
): boolean {
  applyCorsHeaders(req, res, allowedMethods);

  const originHeader = Array.isArray(req.headers.origin)
    ? req.headers.origin[0]
    : req.headers.origin;
  if (originHeader && !isOriginAllowed(originHeader)) {
    sendJson(res, 403, { error: 'Origin not allowed.' });
    return false;
  }

  const method = (req.method || 'GET').toUpperCase();
  if (method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return false;
  }

  if (!allowedMethods.includes(method)) {
    sendJson(res, 405, { error: `Method ${method} not allowed.` });
    return false;
  }

  return true;
}

export async function parseJsonBody(
  req: ApiRequest,
  maxBytes = 262_144
): Promise<{ ok: true; body: Record<string, unknown> } | { ok: false; status: number; error: string }> {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    try {
      const byteLength = Buffer.byteLength(JSON.stringify(req.body), 'utf8');
      if (byteLength > maxBytes) {
        return { ok: false, status: 413, error: 'Request body exceeds maximum allowed size.' };
      }
    } catch {
      return { ok: false, status: 400, error: 'Invalid JSON request body.' };
    }
    return { ok: true, body: req.body as Record<string, unknown> };
  }
  if (typeof req.body === 'string') {
    if (Buffer.byteLength(req.body, 'utf8') > maxBytes) {
      return { ok: false, status: 413, error: 'Request body exceeds maximum allowed size.' };
    }
    try {
      const parsed = JSON.parse(req.body);
      if (parsed && typeof parsed === 'object') {
        return { ok: true, body: parsed as Record<string, unknown> };
      }
      return { ok: false, status: 400, error: 'Request payload must be a JSON object.' };
    } catch {
      return { ok: false, status: 400, error: 'Invalid JSON request body.' };
    }
  }

  return new Promise((resolve) => {
    const chunks: Buffer[] = [];
    let total = 0;
    let settled = false;

    req.on('data', (chunk: Buffer) => {
      if (settled) return;
      total += chunk.length;
      if (total > maxBytes) {
        settled = true;
        if (typeof req.destroy === 'function') {
          req.destroy();
        }
        resolve({ ok: false, status: 413, error: 'Request body exceeds maximum allowed size.' });
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      if (settled) return;
      settled = true;
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) {
        resolve({ ok: true, body: {} });
        return;
      }
      try {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          resolve({ ok: true, body: parsed as Record<string, unknown> });
        } else {
          resolve({ ok: false, status: 400, error: 'Request payload must be a JSON object.' });
        }
      } catch {
        resolve({ ok: false, status: 400, error: 'Malformed JSON payload.' });
      }
    });

    req.on('error', () => {
      if (settled) return;
      settled = true;
      resolve({ ok: false, status: 400, error: 'Unable to read request stream.' });
    });
  });
}

export function extractClientIp(req: ApiRequest): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim().length > 0) {
    return forwarded.split(',')[0].trim();
  }
  if (Array.isArray(forwarded) && forwarded.length > 0) {
    return forwarded[0].split(',')[0].trim();
  }
  const realIp = req.headers['x-real-ip'];
  if (typeof realIp === 'string' && realIp.trim().length > 0) {
    return realIp.trim();
  }
  return req.ip || req.socket?.remoteAddress || 'unknown';
}
