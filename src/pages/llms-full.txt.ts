import type { APIRoute } from 'astro';
import { siteConfig } from '@/config/site';
import { formatZhDate, getPublishedPosts } from '@/lib/posts';

export const GET: APIRoute = async ({ site }) => {
  const baseUrl = (site?.toString() || siteConfig.url).replace(/\/$/, '');
  const posts = await getPublishedPosts();

  const chunks: string[] = [
    `# ${siteConfig.title} — 完整文章语料 (llms-full.txt)`,
    '',
    `> ${siteConfig.description}`,
    `> 站点：${baseUrl}/ | 作者：${siteConfig.author} | GitHub：${siteConfig.social.github}`,
    `> 收录文章数：${posts.length}`,
    '',
    '---',
    '',
  ];

  for (const post of posts) {
    const url = `${baseUrl}/posts/${post.id}/`;
    const body = (post.body ?? '').trim();
    chunks.push(
      `## ${post.data.title}`,
      '',
      `- URL: ${url}`,
      `- Markdown: ${baseUrl}/posts/${post.id}.md`,
      `- Date: ${formatZhDate(post.data.pubDate)}`,
      `- Category: ${post.data.category}`,
      `- Tags: ${post.data.tags.join(', ')}`,
      ...(post.data.series ? [`- Series: ${post.data.series}`] : []),
      `- Summary: ${post.data.description}`,
      '',
      body,
      '',
      '---',
      ''
    );
  }

  return new Response(chunks.join('\n'), {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};
