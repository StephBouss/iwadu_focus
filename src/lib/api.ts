import type { z } from 'zod';
import { MESSAGES } from './messages';

export class ApiError extends Error {
  readonly status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export type ApiRequest = { method?: 'GET' | 'POST'; body?: unknown; token?: string | null };

function fallbackMessage(status: number): string {
  if (status === 401) return MESSAGES.sessionExpired;
  if (status >= 500) return MESSAGES.unavailable;
  return MESSAGES.unexpected;
}

function errorMessage(data: unknown): string | undefined {
  if (data && typeof data === 'object' && 'error' in data && typeof data.error === 'string') return data.error;
  return undefined;
}

// Appelle l'API de l'app, valide la réponse et transforme les erreurs en messages français.
export async function apiFetch<T>(
  path: string,
  schema: z.ZodType<T>,
  request: ApiRequest = {},
  fetchImpl: typeof fetch = (input, init) => fetch(input, init),
): Promise<T> {
  const headers: Record<string, string> = {};
  if (request.body !== undefined) headers['content-type'] = 'application/json';
  if (request.token) headers.authorization = `Bearer ${request.token}`;

  let response: Response;
  try {
    response = await fetchImpl(path, {
      method: request.method ?? 'GET',
      headers,
      body: request.body === undefined ? undefined : JSON.stringify(request.body),
    });
  } catch {
    throw new ApiError(MESSAGES.offline, 0);
  }

  const data: unknown = await response.json().catch(() => undefined);
  if (!response.ok) throw new ApiError(errorMessage(data) ?? fallbackMessage(response.status), response.status);
  const parsed = schema.safeParse(data);
  if (!parsed.success) throw new ApiError(MESSAGES.unexpected, response.status);
  return parsed.data;
}
