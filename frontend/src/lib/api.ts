import type { AuthResponse } from '@/features/auth/types';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || '/api';

const NO_REFRESH_PATHS = new Set(['/auth/login', '/auth/register', '/auth/refresh', '/auth/logout']);

export class ApiError extends Error {
  readonly statusCode: number;
  readonly rawErrors: string[];

  constructor(statusCode: number, message: string, rawErrors: string[] = []) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.rawErrors = rawErrors;
  }
}

let accessToken: string | null = null;
let refreshPromise: Promise<AuthResponse | null> | null = null;
let sessionExpiredHandler: (() => void) | null = null;

export function setAccessToken(token: string | null) {
  accessToken = token;
}

export function setSessionExpiredHandler(handler: (() => void) | null) {
  sessionExpiredHandler = handler;
}

function send(path: string, init: Omit<RequestInit, 'headers'>) {
  const headers: Record<string, string> = { Accept: 'application/json' };

  const isFormData = typeof FormData !== 'undefined' && init.body instanceof FormData;
  if (init.body !== undefined && !isFormData) headers['Content-Type'] = 'application/json';
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
  return fetch(`${API_BASE}${path}`, { ...init, headers, credentials: 'include' });
}

function extractMessages(body: unknown): string[] {
  if (typeof body !== 'object' || body === null || !('message' in body)) return [];
  const { message } = body;
  if (Array.isArray(message)) return message.filter((item): item is string => typeof item === 'string');
  return typeof message === 'string' ? [message] : [];
}

async function parse<T>(res: Response): Promise<T> {
  const text = await res.text();
  let body: unknown = undefined;
  if (text) {
    try {
      body = JSON.parse(text);
    } catch {
      body = text;
    }
  }
  if (res.ok) return body as T;
  const rawErrors = extractMessages(body);
  throw new ApiError(res.status, rawErrors[0] ?? `Request failed with status ${res.status}`, rawErrors);
}

async function runRefresh(): Promise<AuthResponse | null> {
  const res = await send('/auth/refresh', { method: 'POST' });
  if (res.status === 401) {
    accessToken = null;
    return null;
  }
  const data = await parse<AuthResponse>(res);
  accessToken = data.accessToken;
  return data;
}

export function refreshSession(): Promise<AuthResponse | null> {
  if (!refreshPromise) {
    refreshPromise = runRefresh().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

export async function apiFetch<T>(path: string, init: Omit<RequestInit, 'headers'> = {}): Promise<T> {
  let res = await send(path, init);
  if (res.status === 401 && !NO_REFRESH_PATHS.has(path)) {
    if (await refreshSession()) res = await send(path, init);
    if (res.status === 401) sessionExpiredHandler?.();
  }
  return parse<T>(res);
}
