import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { siteConfig } from '@/config/site';

export const prerender = false;

const SLUG_RE = /^[a-zA-Z0-9/_-]{1,120}$/;

function jsonResponse(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function parseSlug(raw?: string): string | null {
  if (!raw) return null;
  let decoded: string;
  try {
    decoded = decodeURIComponent(raw);
  } catch {
    return null;
  }
  const normalized = decoded.replace(/^\/+|\/+$/g, '');
  if (!normalized || normalized.includes('..') || !SLUG_RE.test(normalized)) {
    return null;
  }
  return normalized;
}

function getEnv(): { BLOG_STATS?: KVNamespace; ASSETS?: Fetcher } | undefined {
  return env as unknown as { BLOG_STATS?: KVNamespace; ASSETS?: Fetcher } | undefined;
}

function isAllowedOrigin(request: Request): boolean {
  const secFetchSite = request.headers.get('sec-fetch-site');
  if (secFetchSite && secFetchSite !== 'same-origin' && secFetchSite !== 'none') {
    return false;
  }

  const origin = request.headers.get('origin');
  if (!origin) return false;

  const requestOrigin = new URL(request.url).origin;
  const siteOrigin = new URL(siteConfig.url).origin;
  return origin === requestOrigin || origin === siteOrigin;
}

async function postExists(assets: Fetcher | undefined, slug: string, requestUrl: string): Promise<boolean> {
  if (!assets) return true;
  const url = new URL(`/posts/${slug}.md`, requestUrl);
  let res = await assets.fetch(new Request(url, { method: 'HEAD' }));
  if (res.status === 405) {
    res = await assets.fetch(new Request(url, { method: 'GET' }));
  }
  return res.ok;
}

async function readCount(kv: KVNamespace, key: string): Promise<number> {
  const raw = await kv.get(key);
  const parsed = raw ? Number.parseInt(raw, 10) : 0;
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
}

export const GET: APIRoute = async ({ params, request }) => {
  const slug = parseSlug(params.slug);
  if (!slug) {
    return jsonResponse({ error: 'Invalid slug' }, 400);
  }

  const runtimeEnv = getEnv();
  if (!(await postExists(runtimeEnv?.ASSETS, slug, request.url))) {
    return jsonResponse({ error: 'Unknown post' }, 404);
  }

  const kv = runtimeEnv?.BLOG_STATS;
  if (!kv) {
    return jsonResponse({ views: 0, likes: 0, configured: false });
  }

  try {
    const [views, likes] = await Promise.all([
      readCount(kv, `views:${slug}`),
      readCount(kv, `likes:${slug}`),
    ]);
    return jsonResponse({ views, likes, configured: true });
  } catch (err) {
    console.error(JSON.stringify({ event: 'stats_get_error', slug, error: String(err) }));
    return jsonResponse({ views: 0, likes: 0, configured: false });
  }
};

export const POST: APIRoute = async ({ params, request }) => {
  if (!isAllowedOrigin(request)) {
    return jsonResponse({ error: 'Forbidden origin' }, 403);
  }

  const slug = parseSlug(params.slug);
  if (!slug) {
    return jsonResponse({ error: 'Invalid slug' }, 400);
  }

  const runtimeEnv = getEnv();
  if (!(await postExists(runtimeEnv?.ASSETS, slug, request.url))) {
    return jsonResponse({ error: 'Unknown post' }, 404);
  }

  let action: 'view' | 'like' | 'unlike' | undefined;
  try {
    const payload = (await request.json()) as { action?: string };
    if (payload.action === 'view' || payload.action === 'like' || payload.action === 'unlike') {
      action = payload.action;
    }
  } catch {
    return jsonResponse({ error: 'Invalid JSON body' }, 400);
  }

  if (!action) {
    return jsonResponse({ error: 'Unsupported action' }, 400);
  }

  const kv = runtimeEnv?.BLOG_STATS;
  if (!kv) {
    return jsonResponse({ views: 0, likes: 0, configured: false });
  }

  try {
    const viewsKey = `views:${slug}`;
    const likesKey = `likes:${slug}`;
    let [views, likes] = await Promise.all([
      readCount(kv, viewsKey),
      readCount(kv, likesKey),
    ]);

    if (action === 'view') {
      views += 1;
      await kv.put(viewsKey, String(views));
    } else if (action === 'like') {
      likes += 1;
      await kv.put(likesKey, String(likes));
    } else if (action === 'unlike') {
      likes = Math.max(0, likes - 1);
      await kv.put(likesKey, String(likes));
    }

    return jsonResponse({ views, likes, configured: true });
  } catch (err) {
    console.error(JSON.stringify({ event: 'stats_post_error', slug, action, error: String(err) }));
    return jsonResponse({ views: 0, likes: 0, configured: false }, 500);
  }
};
