/**
 * Corpus hosted-demo proxy (Cloudflare Worker, free plan).
 *
 * Holds YOUR Google AI Studio key as a secret so visitors can try Corpus with Gemma 4
 * without a key of their own. It only accepts requests from your site, caps the size
 * of each request and answer, and rate-limits each visitor.
 *
 * Deploy: see worker/README.md.
 */

export interface Env {
  GEMINI_API_KEY: string; // wrangler secret put GEMINI_API_KEY
  ALLOWED_ORIGIN: string; // e.g. https://adityamalviya04692.github.io
  MODEL?: string; //         default gemma-4-26b-a4b-it (free tier)
}

const LIMIT = 20; // requests per visitor per hour (per Worker instance)
const hits = new Map<string, { n: number; reset: number }>();

const MAX_OUTPUT_TOKENS = 4096;

const cors = (origin: string) => ({
  'Access-Control-Allow-Origin': origin,
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Max-Age': '86400',
  Vary: 'Origin',
});

function isAllowedOrigin(origin: string, env: Env): boolean {
  if (!origin) return false;
  if (env.ALLOWED_ORIGIN && origin === env.ALLOWED_ORIGIN) return true;
  return /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin);
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const origin = req.headers.get('Origin') ?? '';
    if (!isAllowedOrigin(origin, env)) return new Response('Forbidden', { status: 403 });
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors(origin) });
    if (req.method !== 'POST') return new Response('Method not allowed', { status: 405, headers: cors(origin) });

    const ip = req.headers.get('CF-Connecting-IP') ?? 'anon';
    const now = Date.now();
    const h = hits.get(ip);
    if (!h || h.reset < now) hits.set(ip, { n: 1, reset: now + 3_600_000 });
    else if (++h.n > LIMIT)
      return new Response(JSON.stringify({ error: { message: 'Hourly demo limit reached. Add your own free key in Settings to keep going.' } }), {
        status: 429,
        headers: { ...cors(origin), 'Content-Type': 'application/json' },
      });

    const rawBody = await req.text();
    if (rawBody.length > 60_000) return new Response('Request too large', { status: 413, headers: cors(origin) });

    let parsed: { contents?: unknown; generationConfig?: Record<string, unknown> };
    try {
      parsed = JSON.parse(rawBody);
    } catch {
      return new Response('Invalid JSON body', { status: 400, headers: cors(origin) });
    }
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.contents) || parsed.contents.length === 0) {
      return new Response('Missing contents array', { status: 400, headers: cors(origin) });
    }
    const genCfg = parsed.generationConfig && typeof parsed.generationConfig === 'object' ? { ...parsed.generationConfig } : {};
    if (typeof genCfg.maxOutputTokens !== 'number' || genCfg.maxOutputTokens > MAX_OUTPUT_TOKENS) {
      genCfg.maxOutputTokens = MAX_OUTPUT_TOKENS;
    }
    const sanitizedBody = JSON.stringify({ ...parsed, generationConfig: genCfg });

    // The client sends a native Gemini/Gemma request body; we add the key and stream back.
    const model = env.MODEL || 'gemma-4-26b-a4b-it';
    const upstream = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?alt=sse`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
      body: sanitizedBody,
    });
    return new Response(upstream.body, {
      status: upstream.status,
      headers: { ...cors(origin), 'Content-Type': upstream.headers.get('Content-Type') ?? 'text/event-stream' },
    });
  },
};
