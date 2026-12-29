import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const BLOG_DIR = join(__dirname, '..', 'src', 'content', 'blog');

function parseArgs(argv) {
  const args = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token.startsWith('--')) {
      const key = token.slice(2);
      const next = argv[i + 1];
      if (!next || next.startsWith('--')) {
        args[key] = true;
      } else {
        args[key] = next;
        i += 1;
      }
    } else {
      args._.push(token);
    }
  }
  return args;
}

function getToday() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function slugify(title, today) {
  const ascii = title
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^\x00-\x7f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (ascii.length >= 3) return ascii;
  const shortId = Math.random().toString(36).slice(2, 7);
  return `${today}-post-${shortId}`;
}

function escapeYaml(str) {
  return String(str).replace(/"/g, '\\"');
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const title = args._.join(' ').trim();

  if (!title || args.help) {
    console.log(`用法：
  pnpm new "文章标题" [选项]

选项：
  --slug <slug>        自定义文件名与 URL slug
  --category <分类>     文章分类（默认：工程实践）
  --tags <a,b,c>       逗号分隔的标签列表
  --series <专栏名>     所属系列专栏名称
  --order <序号>        专栏内排序序号（正整数）
  --md                 生成 .md 文件（默认生成 .mdx）
  --draft              标记为草稿（draft: true）

示例：
  pnpm new "Cloudflare Workers 实战指南" --slug workers-guide --category 架构设计 --tags Cloudflare,Edge --series "边缘原生架构实战" --order 3
`);
    process.exit(title ? 0 : 1);
  }

  const today = getToday();
  const customSlug = typeof args.slug === 'string' ? args.slug.trim() : '';
  const slug = customSlug
    ? customSlug
        .toLowerCase()
        .split('/')
        .map((seg) => seg.replace(/[^a-z0-9_-]+/g, '-').replace(/^-+|-+$/g, ''))
        .filter((seg) => seg && seg !== '.' && seg !== '..')
        .join('/')
    : slugify(title, today);
  if (!slug) {
    console.error('错误：无效的 --slug 参数');
    process.exit(1);
  }
  const ext = args.md ? 'md' : 'mdx';
  const filePath = resolve(BLOG_DIR, `${slug}.${ext}`);
  const blogRoot = resolve(BLOG_DIR) + sep;
  if (!filePath.startsWith(blogRoot)) {
    console.error('错误：生成的文章路径越界，请检查 --slug 参数');
    process.exit(1);
  }

  if (existsSync(filePath)) {
    console.error(`错误：文件已存在 -> src/content/blog/${slug}.${ext}`);
    process.exit(1);
  }

  const category = typeof args.category === 'string' ? args.category.trim() : '工程实践';
  const tags =
    typeof args.tags === 'string'
      ? args.tags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean)
      : ['工程实践'];
  const series = typeof args.series === 'string' ? args.series.trim() : '';
  const order = typeof args.order === 'string' ? Number.parseInt(args.order, 10) : NaN;
  const draft = Boolean(args.draft);

  const lines = [
    '---',
    `title: "${escapeYaml(title)}"`,
    `description: "在这里填写一段简洁的文章摘要（用于列表卡片与 SEO/OG 描述）"`,
    `pubDate: ${today}`,
    `category: "${escapeYaml(category)}"`,
    `tags: [${tags.map((t) => `"${escapeYaml(t)}"`).join(', ')}]`,
  ];

  if (series) {
    lines.push(`series: "${escapeYaml(series)}"`);
    if (Number.isInteger(order) && order > 0) {
      lines.push(`seriesOrder: ${order}`);
    }
  }

  lines.push(
    'tldr:',
    '  - "核心观点 1：一句话概括背景或结论"',
    '  - "核心观点 2：关键实现或架构权衡"',
    '  - "核心观点 3：可直接复用的经验总结"',
    'featured: false',
    `draft: ${draft}`,
    '---',
    ''
  );

  if (ext === 'mdx') {
    lines.push("import Callout from '@/components/mdx/Callout.astro';", '');
  }

  lines.push(
    '在这里开始撰写正文……',
    '',
    '## 背景与目标',
    '',
    '## 核心实现',
    '',
    '## 总结',
    ''
  );

  mkdirSync(dirname(filePath), { recursive: true });
  writeFileSync(filePath, lines.join('\n'), 'utf8');

  console.log(`✓ 已创建新文章：src/content/blog/${slug}.${ext}`);
  if (!customSlug && slug.includes('-post-')) {
    console.log('提示：标题为纯中文时自动生成了日期 slug，后续可用 --slug 自定义 URL。');
  }
  console.log(`预览地址：/posts/${slug}/`);
}

main();
