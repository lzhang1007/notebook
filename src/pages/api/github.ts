import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { siteConfig } from '@/config/site';

export const prerender = false;

interface GitHubRepoItem {
  name: string;
  description: string | null;
  stars: number;
  language: string | null;
  url: string;
  updatedAt: string;
}

interface ContributionDay {
  date: string;
  level: number;
}

interface GitHubTelemetryPayload {
  ok: boolean;
  cached?: boolean;
  username: string;
  profileUrl: string;
  avatarUrl: string;
  publicRepos: number;
  followers: number;
  totalStars: number;
  totalContributions: number;
  repos: GitHubRepoItem[];
  contributions: ContributionDay[];
  fetchedAt: string;
}

const CACHE_TTL_SECONDS = 3600;
const USERNAME = siteConfig.social.githubHandle;
const CACHE_KEY = `cache:github:${USERNAME}`;

function getKv(): KVNamespace | undefined {
  const runtimeEnv = env as unknown as { BLOG_STATS?: KVNamespace } | undefined;
  return runtimeEnv?.BLOG_STATS;
}

function jsonResponse(body: GitHubTelemetryPayload): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': body.ok ? 'public, max-age=600, s-maxage=3600' : 'no-store',
    },
  });
}

function parseContributionHtml(html: string): { days: ContributionDay[]; total: number } {
  const days: ContributionDay[] = [];
  const tdRegex = /<td[^>]*>/gi;
  let match: RegExpExecArray | null;
  while ((match = tdRegex.exec(html)) !== null) {
    const tag = match[0];
    const dateMatch = tag.match(/data-date="(\d{4}-\d{2}-\d{2})"/);
    const levelMatch = tag.match(/data-level="([0-4])"/);
    if (dateMatch && levelMatch) {
      days.push({
        date: dateMatch[1],
        level: Number.parseInt(levelMatch[1], 10),
      });
    }
  }
  days.sort((a, b) => a.date.localeCompare(b.date));

  const headingMatch = html.match(/([\d,]+)\s+contributions?\s+in\s+the\s+last\s+year/i);
  const total = headingMatch ? Number.parseInt(headingMatch[1].replace(/,/g, ''), 10) : 0;
  return { days, total: Number.isFinite(total) ? total : 0 };
}

async function fetchContributions(): Promise<{ days: ContributionDay[]; total: number }> {
  // Primary: GitHub public contributions HTML fragment
  try {
    const res = await fetch(`https://github.com/users/${USERNAME}/contributions`, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; lzzz-blog-edge/1.0)',
        Accept: 'text/html',
      },
      signal: AbortSignal.timeout(5500),
    });
    if (res.ok) {
      const html = await res.text();
      const parsed = parseContributionHtml(html);
      if (parsed.days.length > 0) {
        return {
          days: parsed.days.slice(-182),
          total: parsed.total,
        };
      }
    }
  } catch {
    // fall through to secondary API
  }

  // Fallback: public contributions JSON API
  try {
    const res = await fetch(`https://github-contributions-api.jogruber.de/v4/${USERNAME}?y=last`, {
      headers: { 'User-Agent': 'lzzz-blog-edge/1.0' },
      signal: AbortSignal.timeout(5500),
    });
    if (res.ok) {
      const data = (await res.json()) as {
        total?: { lastYear?: number };
        contributions?: Array<{ date: string; level: number }>;
      };
      const days = (data.contributions ?? [])
        .filter((d) => typeof d.date === 'string' && typeof d.level === 'number')
        .sort((a, b) => a.date.localeCompare(b.date))
        .slice(-182)
        .map((d) => ({ date: d.date, level: Math.min(4, Math.max(0, d.level)) }));
      return {
        days,
        total: Number(data.total?.lastYear ?? 0),
      };
    }
  } catch {
    // return empty gracefully
  }

  return { days: [], total: 0 };
}

export const GET: APIRoute = async () => {
  const kv = getKv();
  if (kv) {
    try {
      const cachedRaw = await kv.get(CACHE_KEY);
      if (cachedRaw) {
        const cached = JSON.parse(cachedRaw) as GitHubTelemetryPayload;
        return jsonResponse({ ...cached, cached: true });
      }
    } catch {
      // ignore cache read error
    }
  }

  const headers = {
    'User-Agent': 'lzzz-blog-edge/1.0',
    Accept: 'application/vnd.github+json',
  };

  try {
    const [profileRes, reposRes, contrib] = await Promise.all([
      fetch(`https://api.github.com/users/${USERNAME}`, {
        headers,
        signal: AbortSignal.timeout(6000),
      }),
      fetch(`https://api.github.com/users/${USERNAME}/repos?sort=updated&per_page=10`, {
        headers,
        signal: AbortSignal.timeout(6000),
      }),
      fetchContributions(),
    ]);

    if (!profileRes.ok) {
      throw new Error(`GitHub profile HTTP ${profileRes.status}`);
    }

    const profile = (await profileRes.json()) as {
      login: string;
      html_url: string;
      avatar_url: string;
      public_repos: number;
      followers: number;
    };

    let rawRepos: Array<{
      name: string;
      description: string | null;
      stargazers_count: number;
      language: string | null;
      html_url: string;
      updated_at: string;
      fork: boolean;
    }> = [];

    if (reposRes.ok) {
      rawRepos = await reposRes.json();
    }

    const ownRepos = rawRepos.filter((r) => !r.fork);
    const totalStars = ownRepos.reduce((sum, r) => sum + (r.stargazers_count ?? 0), 0);
    const repos: GitHubRepoItem[] = ownRepos.slice(0, 4).map((r) => ({
      name: r.name,
      description: r.description,
      stars: r.stargazers_count ?? 0,
      language: r.language,
      url: r.html_url,
      updatedAt: r.updated_at,
    }));

    const payload: GitHubTelemetryPayload = {
      ok: true,
      cached: false,
      username: profile.login || USERNAME,
      profileUrl: profile.html_url || siteConfig.social.github,
      avatarUrl: profile.avatar_url || siteConfig.avatar,
      publicRepos: profile.public_repos ?? ownRepos.length,
      followers: profile.followers ?? 0,
      totalStars,
      totalContributions: contrib.total,
      repos,
      contributions: contrib.days,
      fetchedAt: new Date().toISOString(),
    };

    if (kv) {
      try {
        await kv.put(CACHE_KEY, JSON.stringify(payload), { expirationTtl: CACHE_TTL_SECONDS });
      } catch {
        // ignore cache write error
      }
    }

    return jsonResponse(payload);
  } catch (err) {
    console.error(JSON.stringify({ event: 'github_api_error', error: String(err) }));
    return jsonResponse({
      ok: false,
      username: USERNAME,
      profileUrl: siteConfig.social.github,
      avatarUrl: siteConfig.avatar,
      publicRepos: 0,
      followers: 0,
      totalStars: 0,
      totalContributions: 0,
      repos: [],
      contributions: [],
      fetchedAt: new Date().toISOString(),
    });
  }
};
