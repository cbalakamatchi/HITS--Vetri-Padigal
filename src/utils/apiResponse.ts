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

  const isStaticPages =
    import.meta.env.VITE_GITHUB_PAGES === 'true' ||
    (typeof window !== 'undefined' && window.location.hostname.endsWith('github.io'));

  if (res.status === 404 && isStaticPages) {
    return {
      ok: false,
      data: null,
      errorMessage:
        'Live AI & Excel features require the Node backend (GitHub Pages only hosts static files). Open your AI Studio App URL to run AI predictions, Vetri Buddy chat, and Excel login.',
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
