import type { APIRoute } from 'astro';
import { siteConfig } from '@/config/site';
import { formatZhDate, getAllSeries, getPublishedPosts } from '@/lib/posts';

export const GET: APIRoute = async ({ site }) => {
  const baseUrl = (site?.toString() || siteConfig.url).replace(/\/$/, '');
  const [posts, seriesList] = await Promise.all([getPublishedPosts(), getAllSeries()]);

  const lines: string[] = [
    `# ${siteConfig.title}`,
    '',
    `> ${siteConfig.description}`,
    '',
    `- 站点地址：${baseUrl}/`,
    `- 作者：${siteConfig.author}（${siteConfig.social.github}）`,
    `- 语言：${siteConfig.lang}`,
    `- 完整纯文本语料：${baseUrl}/llms-full.txt`,
    `- RSS 订阅：${baseUrl}/rss.xml`,
    `- Sitemap：${baseUrl}/sitemap-index.xml`,
    '',
    '## 站点导航',
    '',
    `- [全部文章](${baseUrl}/posts/)`,
    `- [系列专栏](${baseUrl}/series/)`,
    `- [随笔动态](${baseUrl}/notes/)`,
    `- [知识图谱](${baseUrl}/graph/)`,
    `- [Web 终端](${baseUrl}/terminal/)`,
    `- [归档时间轴](${baseUrl}/archives/)`,
    `- [项目实验室](${baseUrl}/projects/)`,
    `- [近况 Now](${baseUrl}/now/)`,
    `- [工具箱 Uses](${baseUrl}/uses/)`,
    `- [友链 Links](${baseUrl}/links/)`,
    `- [关于作者](${baseUrl}/about/)`,
    '',
  ];

  if (seriesList.length > 0) {
    lines.push('## 系列专栏', '');
    for (const s of seriesList) {
      lines.push(`- ${s.name}（${s.posts.length} 篇）: ${baseUrl}/series/`);
    }
    lines.push('');
  }

  lines.push('## 文章列表', '');
  for (const post of posts) {
    const htmlUrl = `${baseUrl}/posts/${post.id}/`;
    const mdUrl = `${baseUrl}/posts/${post.id}.md`;
    const date = formatZhDate(post.data.pubDate);
    const tags = post.data.tags.join(', ');
    lines.push(
      `- [${post.data.title}](${htmlUrl}) ([Markdown 原文](${mdUrl})) — ${date} · ${post.data.category}${tags ? ` · 标签: ${tags}` : ''}`
    );
    lines.push(`  ${post.data.description}`);
  }

  lines.push('');

  return new Response(lines.join('\n'), {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};
