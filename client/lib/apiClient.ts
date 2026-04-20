import {
  ImportLog,
  PaginatedResponse,
  ImportSummaryStats,
  FeedSource,
} from './types';

const BASE_URL = '/api';

async function fetchJSON<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({ message: 'Unknown error' }));
    throw new Error(body.message ?? `HTTP ${res.status}`);
  }

  return res.json() as Promise<T>;
}

export async function getImportLogs(params?: {
  page?: number;
  limit?: number;
  status?: string;
  from?: string;
  to?: string;
}): Promise<PaginatedResponse<ImportLog>> {
  const search = new URLSearchParams();
  if (params?.page) search.set('page', String(params.page));
  if (params?.limit) search.set('limit', String(params.limit));
  if (params?.status) search.set('status', params.status);
  if (params?.from) search.set('from', params.from);
  if (params?.to) search.set('to', params.to);
  return fetchJSON(`${BASE_URL}/imports?${search.toString()}`);
}

export async function getImportLogById(id: string): Promise<{ success: boolean; data: ImportLog }> {
  return fetchJSON(`${BASE_URL}/imports/${id}`);
}

export async function getImportStats(): Promise<{ success: boolean; data: ImportSummaryStats }> {
  return fetchJSON(`${BASE_URL}/imports/stats/summary`);
}

export async function triggerImport(feedUrl?: string): Promise<{
  success: boolean;
  message: string;
  data: Array<{ feedUrl: string; importLogId: string; name: string }>;
}> {
  return fetchJSON(`${BASE_URL}/imports/trigger`, {
    method: 'POST',
    body: JSON.stringify(feedUrl ? { feedUrl } : {}),
  });
}

export async function getFeedSources(): Promise<{ success: boolean; data: FeedSource[] }> {
  return fetchJSON(`${BASE_URL}/imports/feeds`);
}
