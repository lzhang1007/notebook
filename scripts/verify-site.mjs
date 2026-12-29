import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const ASSETS_DIR = join(ROOT, '.cloudflare', 'output', 'v1', 'workers', 'default', 'assets');
const BLOG_DIR = join(ROOT, 'src', 'content', 'blog');

const errors = [];

function check(condition, message) {
  if (!condition) errors.push(message);
}

function walk(dir, filterFn) {
  if (!existsSync(dir)) return [];
  const results = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walk(full, filterFn));
    } else if (filterFn(full)) {
      results.push(full);
    }
  }
  return results;
}

function resolveInternalPath(pathname) {
  const clean = decodeURIComponent(pathname.split('?')[0].split('#')[0]);
  if (!clean || clean === '/') return existsSync(join(ASSETS_DIR, 'index.html'));
  if (clean.startsWith('/api/')) return true;

  const trimmed = clean.replace(/^\/+/, '');
  const candidates = [
    join(ASSETS_DIR, trimmed),
    join(ASSETS_DIR, trimmed, 'index.html'),
    join(ASSETS_DIR, `${trimmed}.html`),
  ];
  return candidates.some((c) => existsSync(c) && statSync(c).isFile());
}

function main() {
  if (!existsSync(ASSETS_DIR)) {
    console.error(`[verify] 未找到构建产物目录：${ASSETS_DIR}`);
    process.exit(1);
  }

  // 1. Required deliverables
  const requiredFiles = [
    'index.html',
    '404.html',
    'rss.xml',
    'rss.xsl',
    'sitemap-index.xml',
    'robots.txt',
    'manifest.webmanifest',
    'sw.js',
    'icons/icon-192.png',
    'icons/icon-512.png',
    'llms.txt',
    'llms-full.txt',
    'pagefind/pagefind.js',
    '_headers',
  ];
  for (const file of requiredFiles) {
    const p = join(ASSETS_DIR, file);
    check(existsSync(p) && statSync(p).size > 0, `缺失或为空的关键产物: ${file}`);
  }

  // 2. RSS stylesheet & manifest JSON & headers check
  const rssPath = join(ASSETS_DIR, 'rss.xml');
  if (existsSync(rssPath)) {
    const rss = readFileSync(rssPath, 'utf8');
    check(rss.includes('rss.xsl'), 'rss.xml 未关联 /rss.xsl 样式表');
  }
  const manifestPath = join(ASSETS_DIR, 'manifest.webmanifest');
  if (existsSync(manifestPath)) {
    try {
      JSON.parse(readFileSync(manifestPath, 'utf8'));
    } catch {
      errors.push('manifest.webmanifest 不是合法 JSON');
    }
  }
  const headersPath = join(ASSETS_DIR, '_headers');
  if (existsSync(headersPath)) {
    const headers = readFileSync(headersPath, 'utf8');
    check(headers.includes('X-Content-Type-Options'), '_headers 缺少安全响应头 X-Content-Type-Options');
    check(headers.includes('/_astro/*'), '_headers 缺少 /_astro/* 长期缓存配置');
    check(headers.includes('/sw.js'), '_headers 缺少 /sw.js no-cache 配置');
    check(headers.includes('text/plain; charset=utf-8'), '_headers 缺少 text/plain UTF-8 charset 配置');
    check(headers.includes('text/markdown; charset=utf-8'), '_headers 缺少 text/markdown UTF-8 charset 配置');
  }

  // 3. Every published post must have OG image and raw markdown file
  const blogFiles = walk(BLOG_DIR, (p) => /\.(md|mdx)$/i.test(p));
  let publishedCount = 0;
  for (const file of blogFiles) {
    const { data } = matter(readFileSync(file, 'utf8'));
    if (data.draft) continue;
    publishedCount++;
    const id = relative(BLOG_DIR, file).replace(/\\/g, '/').replace(/\.(md|mdx)$/i, '').toLowerCase();
    const ogFile = join(ASSETS_DIR, 'og', `${id.replace(/\//g, '--')}.png`);
    const mdFile = join(ASSETS_DIR, 'posts', `${id}.md`);
    check(existsSync(ogFile), `文章缺少 OG 封面图: og/${id.replace(/\//g, '--')}.png`);
    check(existsSync(mdFile), `文章缺少 Markdown 原文端点: posts/${id}.md`);
  }

  // 4. Internal links & asset paths & same-page anchors across all HTML files
  const htmlFiles = walk(ASSETS_DIR, (p) => p.endsWith('.html'));
  const attrRe = /\b(?:href|src)="([^"]+)"/gi;
  let linkCount = 0;

  for (const file of htmlFiles) {
    const raw = readFileSync(file, 'utf8');
    // Strip script/style blocks so template strings inside inline JS are not misread as links
    const html = raw
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/<style[\s\S]*?<\/style>/gi, '');
    const ids = new Set();
    const idRe = /\bid="([^"]+)"/gi;
    let idMatch;
    while ((idMatch = idRe.exec(html)) !== null) ids.add(idMatch[1]);

    const relFile = relative(ASSETS_DIR, file);
    let m;
    while ((m = attrRe.exec(html)) !== null) {
      const target = m[1];
      if (!target || target.startsWith('http://') || target.startsWith('https://') || target.startsWith('mailto:') || target.startsWith('tel:') || target.startsWith('data:') || target.startsWith('javascript:')) {
        continue;
      }
      if (target.startsWith('#')) {
        const frag = decodeURIComponent(target.slice(1));
        if (frag) {
          check(ids.has(frag), `页内失效锚点 ${relFile} -> #${frag}`);
        }
        continue;
      }
      if (target.startsWith('/')) {
        linkCount++;
        check(resolveInternalPath(target), `失效站内链接/资源 ${relFile} -> ${target}`);
      }
    }
  }

  if (errors.length > 0) {
    console.error(`[verify] 巡检失败，发现 ${errors.length} 个问题：`);
    for (const err of errors) console.error(`  ✗ ${err}`);
    process.exit(1);
  }

  console.log(
    `[verify] ✓ 站点质量门禁通过：检查 ${htmlFiles.length} 个 HTML 页面、${linkCount} 条站内链接/资源、${publishedCount} 篇文章（OG + .md）及全部关键清单。`
  );
}

main();
