import { getCollection, type CollectionEntry } from 'astro:content';

export type BlogPost = CollectionEntry<'blog'>;

export async function getPublishedPosts(): Promise<BlogPost[]> {
  const posts = await getCollection('blog', ({ data }) => !data.draft);
  return posts.sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf());
}

const SITE_TIMEZONE = 'Asia/Shanghai';

export async function getAllTags(): Promise<Array<{ tag: string; slug: string; count: number }>> {
  const posts = await getPublishedPosts();
  const counts = new Map<string, { tag: string; slug: string; count: number }>();

  for (const post of posts) {
    for (const rawTag of post.data.tags) {
      const slug = getTagSlug(rawTag);
      const existing = counts.get(slug);
      if (existing) {
        existing.count += 1;
      } else {
        counts.set(slug, { tag: rawTag, slug, count: 1 });
      }
    }
  }

  return Array.from(counts.values()).sort(
    (a, b) => b.count - a.count || a.tag.localeCompare(b.tag, 'zh-CN')
  );
}

export async function getAllCategories(): Promise<Array<{ category: string; count: number }>> {
  const posts = await getPublishedPosts();
  const counts = new Map<string, number>();

  for (const post of posts) {
    const category = post.data.category;
    counts.set(category, (counts.get(category) ?? 0) + 1);
  }

  return Array.from(counts.entries())
    .map(([category, count]) => ({ category, count }))
    .sort((a, b) => b.count - a.count || a.category.localeCompare(b.category, 'zh-CN'));
}

function getShanghaiYear(date: Date): number {
  const yearStr = new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    timeZone: SITE_TIMEZONE,
  }).format(date);
  return Number.parseInt(yearStr, 10);
}

export function groupPostsByYear(posts: BlogPost[]): Array<{ year: number; posts: BlogPost[] }> {
  const groups = new Map<number, BlogPost[]>();

  for (const post of posts) {
    const year = getShanghaiYear(post.data.pubDate);
    const list = groups.get(year) ?? [];
    list.push(post);
    groups.set(year, list);
  }

  return Array.from(groups.entries())
    .map(([year, list]) => ({ year, posts: list }))
    .sort((a, b) => b.year - a.year);
}

export function formatZhDate(date: Date): string {
  return new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: SITE_TIMEZONE,
  })
    .format(date)
    .replace(/\//g, '-');
}

export function formatZhDateLong(date: Date): string {
  return new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: SITE_TIMEZONE,
  }).format(date);
}

export function formatMonthDay(date: Date): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    month: '2-digit',
    day: '2-digit',
    timeZone: SITE_TIMEZONE,
  }).formatToParts(date);
  const m = parts.find((p) => p.type === 'month')?.value ?? '01';
  const d = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${m}-${d}`;
}

export function getOgImagePath(id?: string): string {
  if (!id) return '/og/default.png';
  return `/og/${id.replace(/\//g, '--')}.png`;
}

export function getTagSlug(tag: string): string {
  return tag
    .trim()
    .toLowerCase()
    .replace(/[/\\]+/g, '-')
    .replace(/\s+/g, '-');
}

export function getSeriesSlug(name: string): string {
  return getTagSlug(name);
}

export interface SeriesGroup {
  name: string;
  slug: string;
  posts: BlogPost[];
}

export async function getAllSeries(): Promise<SeriesGroup[]> {
  const posts = await getPublishedPosts();
  const map = new Map<string, BlogPost[]>();

  for (const post of posts) {
    const seriesName = post.data.series?.trim();
    if (!seriesName) continue;
    const list = map.get(seriesName) ?? [];
    list.push(post);
    map.set(seriesName, list);
  }

  return Array.from(map.entries())
    .map(([name, list]) => ({
      name,
      slug: getSeriesSlug(name),
      posts: list.sort((a, b) => {
        const orderA = a.data.seriesOrder ?? 999;
        const orderB = b.data.seriesOrder ?? 999;
        if (orderA !== orderB) return orderA - orderB;
        return a.data.pubDate.valueOf() - b.data.pubDate.valueOf();
      }),
    }))
    .sort((a, b) => b.posts.length - a.posts.length || a.name.localeCompare(b.name, 'zh-CN'));
}

export async function getSeriesForPost(post: BlogPost): Promise<SeriesGroup | null> {
  const seriesName = post.data.series?.trim();
  if (!seriesName) return null;
  const all = await getAllSeries();
  return all.find((s) => s.name === seriesName) ?? null;
}

export async function getRelatedPosts(currentPost: BlogPost, limit = 3): Promise<BlogPost[]> {
  const posts = await getPublishedPosts();
  const currentTags = new Set(currentPost.data.tags);

  const scored = posts
    .filter((p) => p.id !== currentPost.id)
    .map((post) => {
      let score = 0;
      for (const tag of post.data.tags) {
        if (currentTags.has(tag)) score += 3;
      }
      if (currentPost.data.series && post.data.series === currentPost.data.series) {
        score += 2;
      }
      if (post.data.category === currentPost.data.category) {
        score += 1;
      }
      return { post, score };
    })
    .sort((a, b) => b.score - a.score || b.post.data.pubDate.valueOf() - a.post.data.pubDate.valueOf());

  return scored.slice(0, limit).map((item) => item.post);
}

export interface GraphNode {
  id: string;
  label: string;
  type: 'post' | 'tag' | 'series';
  href: string;
  meta: string;
  degree: number;
}

export interface GraphLink {
  source: string;
  target: string;
  kind: 'tag' | 'series';
}

export async function getGraphData(): Promise<{ nodes: GraphNode[]; links: GraphLink[] }> {
  const posts = await getPublishedPosts();
  const nodeMap = new Map<string, GraphNode>();
  const links: GraphLink[] = [];

  for (const post of posts) {
    const postNodeId = `post:${post.id}`;
    nodeMap.set(postNodeId, {
      id: postNodeId,
      label: post.data.title,
      type: 'post',
      href: `/posts/${post.id}/`,
      meta: `${post.data.category} · ${formatZhDate(post.data.pubDate)}`,
      degree: 0,
    });

    if (post.data.series?.trim()) {
      const seriesName = post.data.series.trim();
      const seriesNodeId = `series:${seriesName}`;
      if (!nodeMap.has(seriesNodeId)) {
        nodeMap.set(seriesNodeId, {
          id: seriesNodeId,
          label: seriesName,
          type: 'series',
          href: '/series/',
          meta: '系列专栏',
          degree: 0,
        });
      }
      links.push({ source: postNodeId, target: seriesNodeId, kind: 'series' });
      nodeMap.get(postNodeId)!.degree += 1;
      nodeMap.get(seriesNodeId)!.degree += 1;
    }

    for (const tag of post.data.tags) {
      const slug = getTagSlug(tag);
      const tagNodeId = `tag:${slug}`;
      if (!nodeMap.has(tagNodeId)) {
        nodeMap.set(tagNodeId, {
          id: tagNodeId,
          label: `#${tag}`,
          type: 'tag',
          href: `/tags/${slug}/`,
          meta: '主题标签',
          degree: 0,
        });
      }
      links.push({ source: postNodeId, target: tagNodeId, kind: 'tag' });
      nodeMap.get(postNodeId)!.degree += 1;
      nodeMap.get(tagNodeId)!.degree += 1;
    }
  }

  return {
    nodes: Array.from(nodeMap.values()),
    links,
  };
}
