const API_BASE = (import.meta.env.VITE_API_BASE || '').replace(/\/+$/, '');

export function apiUrl(path: string): string {
  if (!API_BASE) return path;
  return `${API_BASE}${path.startsWith('/') ? path : `/${path}`}`;
}

export function isStaticPagesWithoutBackend(): boolean {
  if (API_BASE) return false;
  if (import.meta.env.VITE_GITHUB_PAGES === 'true') return true;
  if (typeof window !== 'undefined' && window.location.hostname.endsWith('github.io')) {
    return true;
  }
  return false;
}

export const LIVE_AI_APP_URL =
  'https://ais-pre-lk7a5vvgk7pkqeihbxontg-563632056957.asia-northeast1.run.app';

export const STATIC_PAGES_BACKEND_NOTICE =
  'Gemini AI features require the live Node server (GitHub Pages only hosts static files). Open the live AI Studio App for Gemini AI coaching & Vetri Buddy chat.';

export async function readApiResponse<T = Record<string, unknown>>(
  res: Response
): Promise<{ ok: boolean; data: T | null; errorMessage: string | null }> {
  const contentType = (res.headers.get('content-type') || '').toLowerCase();
  const rawText = await res.text();

  let parsed: (T & { error?: string }) | null = null;
  if (contentType.includes('application/json') || rawText.trim().startsWith('{')) {
    try {
      parsed = JSON.parse(rawText) as T & { error?: string };
    } catch {
      parsed = null;
    }
  }

  if (res.ok && parsed) {
    return { ok: true, data: parsed, errorMessage: null };
  }

  if (parsed?.error) {
    return { ok: false, data: parsed, errorMessage: parsed.error };
  }

  if ((res.status === 404 || res.status === 405) && isStaticPagesWithoutBackend()) {
    return {
      ok: false,
      data: null,
      errorMessage: STATIC_PAGES_BACKEND_NOTICE,
    };
  }

  if (rawText.includes('Starting Server')) {
    return {
      ok: false,
      data: null,
      errorMessage: 'Server is warming up. Please wait 2 seconds and click again.',
    };
  }

  return {
    ok: false,
    data: null,
    errorMessage: `Request failed (HTTP ${res.status}). Please try again in a moment.`,
  };
}
