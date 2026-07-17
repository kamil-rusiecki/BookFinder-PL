import type { ProviderResult } from '../types';

export type Fetcher = typeof fetch;

export async function fetchWithTimeout(
  url: string,
  init: RequestInit = {},
  timeoutMs = 8_000,
  fetcher: Fetcher = fetch,
): Promise<Response> {
  const controller = new AbortController();
  const timer = globalThis.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetcher(url, { ...init, signal: controller.signal });
    if (!response.ok) throw new Error(`HTTP_${response.status}`);
    return response;
  } finally {
    globalThis.clearTimeout(timer);
  }
}

export function providerError(providerId: string, error: unknown): ProviderResult {
  if (error instanceof DOMException && error.name === 'AbortError') {
    return { providerId, status: 'error', errorCode: 'TIMEOUT' };
  }
  const message = error instanceof Error ? error.message : 'UNKNOWN';
  return {
    providerId,
    status: 'error',
    errorCode: message.startsWith('HTTP_') ? message : 'UNAVAILABLE',
  };
}

export function safeHttpsUrl(value: string, base?: string): URL | null {
  try {
    const url = base ? new URL(value, base) : new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password ? url : null;
  } catch {
    return null;
  }
}
