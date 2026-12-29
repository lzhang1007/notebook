import type { APIRoute, GetStaticPaths } from 'astro';
import { siteConfig } from '@/config/site';
import { formatZhDate, getPublishedPosts, type BlogPost } from '@/lib/posts';

export const getStaticPaths: GetStaticPaths = async () => {
  const posts = await getPublishedPosts();
  return posts.map((post) => ({
    params: { id: post.id },
    props: { post },
  }));
};

export const GET: APIRoute = async ({ props, site }) => {
  const { post } = props as { post: BlogPost };
  const baseUrl = (site?.toString() || siteConfig.url).replace(/\/$/, '');
  const htmlUrl = `${baseUrl}/posts/${post.id}/`;

  const lines: string[] = [
    '---',
    `title: "${post.data.title.replace(/"/g, '\\"')}"`,
    `description: "${post.data.description.replace(/"/g, '\\"')}"`,
    `pubDate: ${formatZhDate(post.data.pubDate)}`,
    `category: "${post.data.category}"`,
    `tags: [${post.data.tags.map((t) => `"${t}"`).join(', ')}]`,
    ...(post.data.series ? [`series: "${post.data.series}"`] : []),
    `url: ${htmlUrl}`,
    `author: "${siteConfig.author}"`,
    '---',
    '',
    (post.body ?? '').trim(),
    '',
  ];

  return new Response(lines.join('\n'), {
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};
