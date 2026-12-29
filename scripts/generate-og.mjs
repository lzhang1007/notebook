import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const BLOG_DIR = join(ROOT, 'src', 'content', 'blog');
const OUT_DIR = join(ROOT, 'public', 'og');
const CACHE_DIR = join(ROOT, '.cache', 'og-fonts');

const SITE_TITLE = 'Lzzz的后花园';
const SITE_DESC = '全栈与移动端工程师，记录架构思考、工程实践与前沿技术探索';
const SITE_DOMAIN = 'blog.lzhang.tech';
const SITE_AUTHOR = 'zhanglei';

function collectBlogFiles(dir) {
  if (!existsSync(dir)) return [];
  const results = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectBlogFiles(full));
    } else if (/\.(md|mdx)$/i.test(entry.name)) {
      results.push(full);
    }
  }
  return results;
}

function toId(filePath) {
  return relative(BLOG_DIR, filePath)
    .replace(/\\/g, '/')
    .replace(/\.(md|mdx)$/i, '')
    .toLowerCase();
}

function formatDate(raw) {
  const d = raw instanceof Date ? raw : new Date(raw || Date.now());
  if (Number.isNaN(d.getTime())) return '2026-12-28';
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function loadJetBrainsMono() {
  const candidates = [
    join(ROOT, 'node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-600-normal.woff'),
    join(ROOT, 'node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff'),
  ];
  for (const p of candidates) {
    if (existsSync(p)) return readFileSync(p);
  }
  return null;
}

function loadSystemCjkFont() {
  const candidates = [
    '/System/Library/Fonts/Supplemental/Arial Unicode.ttf',
    '/Library/Fonts/Arial Unicode.ttf',
    '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc',
    '/usr/share/fonts/truetype/noto/NotoSansCJK-Bold.ttc',
  ];
  for (const p of candidates) {
    if (existsSync(p) && p.endsWith('.ttf')) return readFileSync(p);
  }
  return null;
}

async function fetchNotoSansScSubset(text) {
  mkdirSync(CACHE_DIR, { recursive: true });
  const uniqueChars = Array.from(new Set(text.replace(/\s+/g, ''))).sort().join('');
  const hash = createHash('sha256').update(uniqueChars).digest('hex').slice(0, 16);
  const cachePath = join(CACHE_DIR, `noto-sans-sc-700-${hash}.ttf`);

  if (existsSync(cachePath)) {
    return readFileSync(cachePath);
  }

  try {
    const cssUrl = `https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@700&text=${encodeURIComponent(uniqueChars)}`;
    // 旧版 UA 让 Google Fonts 返回 TTF 格式（Satori 不支持 WOFF2）
    const cssRes = await fetch(cssUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Macintosh; U; Intel Mac OS X 10_6_8; de-at) AppleWebKit/533.21.1 (KHTML, like Gecko) Version/5.0.5 Safari/533.21.1',
      },
      signal: AbortSignal.timeout(15000),
    });
    if (!cssRes.ok) throw new Error(`Font CSS HTTP ${cssRes.status}`);
    const css = await cssRes.text();
    const match = css.match(/src:\s*url\(([^)]+\.ttf[^)]*)\)\s*format\(['"]truetype['"]\)/i)
      || css.match(/src:\s*url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\)/i);
    if (!match?.[1]) throw new Error('No TTF URL found in Google Fonts CSS');

    const fontRes = await fetch(match[1], { signal: AbortSignal.timeout(20000) });
    if (!fontRes.ok) throw new Error(`Font binary HTTP ${fontRes.status}`);
    const buffer = Buffer.from(await fontRes.arrayBuffer());
    writeFileSync(cachePath, buffer);
    console.log(`[og] 已下载并缓存中文字体子集 (${(buffer.byteLength / 1024).toFixed(1)} KB)`);
    return buffer;
  } catch (err) {
    console.warn(`[og] Google Fonts 子集下载失败，尝试本地回退字体: ${String(err)}`);
    return loadSystemCjkFont();
  }
}

function buildCardElement({ title, description, category, date, tags, badge }) {
  const safeTags = (tags || []).slice(0, 3);
  const safeDesc = description.length > 58 ? `${description.slice(0, 58)}...` : description;
  return {
    type: 'div',
    props: {
      style: {
        width: '1200px',
        height: '630px',
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '54px 64px 48px 64px',
        backgroundColor: '#07080d',
        backgroundImage:
          'radial-gradient(circle at 86% 14%, rgba(34,211,238,0.26) 0%, rgba(7,8,13,0) 48%), radial-gradient(circle at 12% 92%, rgba(129,140,248,0.24) 0%, rgba(7,8,13,0) 45%)',
        color: '#f1f5f9',
        fontFamily: 'Noto Sans SC, JetBrains Mono, sans-serif',
        position: 'relative',
        overflow: 'hidden',
      },
      children: [
        // Top decorative bar
        {
          type: 'div',
          props: {
            style: {
              position: 'absolute',
              top: '0px',
              left: '0px',
              width: '1200px',
              height: '6px',
              display: 'flex',
              backgroundImage: 'linear-gradient(90deg, #22d3ee 0%, #818cf8 55%, #34d399 100%)',
            },
          },
        },
        // Header row
        {
          type: 'div',
          props: {
            style: {
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            },
            children: [
              {
                type: 'div',
                props: {
                  style: {
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                  },
                  children: [
                    {
                      type: 'div',
                      props: {
                        style: {
                          width: '14px',
                          height: '14px',
                          borderRadius: '999px',
                          backgroundColor: '#22d3ee',
                          boxShadow: '0 0 18px #22d3ee',
                        },
                      },
                    },
                    {
                      type: 'div',
                      props: {
                        style: {
                          fontSize: '24px',
                          fontWeight: 700,
                          color: '#e2e8f0',
                        },
                        children: SITE_TITLE,
                      },
                    },
                  ],
                },
              },
              {
                type: 'div',
                props: {
                  style: {
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                  },
                  children: [
                    category
                      ? {
                          type: 'div',
                          props: {
                            style: {
                              fontSize: '18px',
                              color: '#22d3ee',
                              border: '1.5px solid rgba(34,211,238,0.45)',
                              backgroundColor: 'rgba(34,211,238,0.12)',
                              padding: '5px 14px',
                              borderRadius: '999px',
                              whiteSpace: 'nowrap',
                            },
                            children: category,
                          },
                        }
                      : null,
                    badge
                      ? {
                          type: 'div',
                          props: {
                            style: {
                              fontSize: '16px',
                              color: '#a5b4fc',
                              border: '1.5px solid rgba(129,140,248,0.45)',
                              backgroundColor: 'rgba(129,140,248,0.12)',
                              padding: '5px 13px',
                              borderRadius: '999px',
                              whiteSpace: 'nowrap',
                            },
                            children: badge,
                          },
                        }
                      : null,
                  ].filter(Boolean),
                },
              },
            ],
          },
        },
        // Main Title + Desc
        {
          type: 'div',
          props: {
            style: {
              display: 'flex',
              flexDirection: 'column',
              gap: '20px',
              maxWidth: '1040px',
            },
            children: [
              {
                type: 'div',
                props: {
                  style: {
                    fontSize: title.length > 22 ? '46px' : '56px',
                    fontWeight: 700,
                    lineHeight: 1.25,
                    color: '#f8fafc',
                    letterSpacing: '-0.02em',
                    maxWidth: '1040px',
                  },
                  children: title,
                },
              },
              {
                type: 'div',
                props: {
                  style: {
                    fontSize: '23px',
                    lineHeight: 1.55,
                    color: '#94a3b8',
                    maxWidth: '980px',
                  },
                  children: safeDesc,
                },
              },
            ],
          },
        },
        // Footer row
        {
          type: 'div',
          props: {
            style: {
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              borderTop: '1.5px solid rgba(148,163,184,0.22)',
              paddingTop: '22px',
            },
            children: [
              {
                type: 'div',
                props: {
                  style: {
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                  },
                  children: safeTags.length
                    ? safeTags.map((tag) => ({
                        type: 'div',
                        props: {
                          style: {
                            fontSize: '17px',
                            color: '#cbd5e1',
                            backgroundColor: 'rgba(148,163,184,0.12)',
                            border: '1px solid rgba(148,163,184,0.24)',
                            padding: '5px 12px',
                            borderRadius: '10px',
                            whiteSpace: 'nowrap',
                          },
                          children: `#${tag}`,
                        },
                      }))
                    : [
                        {
                          type: 'div',
                          props: {
                            style: {
                              fontSize: '18px',
                              color: '#34d399',
                            },
                            children: `$ whoami → ${SITE_AUTHOR}`,
                          },
                        },
                      ],
                },
              },
              {
                type: 'div',
                props: {
                  style: {
                    display: 'flex',
                    alignItems: 'center',
                    gap: '16px',
                    fontSize: '19px',
                    color: '#94a3b8',
                    fontFamily: 'JetBrains Mono, Noto Sans SC, monospace',
                  },
                  children: [
                    date ? { type: 'span', props: { children: date } } : null,
                    {
                      type: 'span',
                      props: {
                        style: { color: '#22d3ee' },
                        children: SITE_DOMAIN,
                      },
                    },
                  ].filter(Boolean),
                },
              },
            ],
          },
        },
      ],
    },
  };
}

async function renderPng(element, fonts, outPath) {
  const svg = await satori(element, {
    width: 1200,
    height: 630,
    fonts,
  });
  const resvg = new Resvg(svg, {
    fitTo: { mode: 'width', value: 1200 },
  });
  const pngData = resvg.render();
  writeFileSync(outPath, pngData.asPng());
}

async function main() {
  mkdirSync(OUT_DIR, { recursive: true });
  // 清理已删除文章遗留的旧 OG 封面图
  for (const entry of readdirSync(OUT_DIR)) {
    if (entry.endsWith('.png')) {
      rmSync(join(OUT_DIR, entry), { force: true });
    }
  }

  const files = collectBlogFiles(BLOG_DIR);
  const cards = [
    {
      filename: 'default.png',
      title: SITE_TITLE,
      description: SITE_DESC,
      category: 'TECH BLOG',
      badge: 'EDGE NATIVE',
      date: '',
      tags: ['Astro', 'Cloudflare Workers', 'Engineering'],
    },
  ];

  for (const file of files) {
    const raw = readFileSync(file, 'utf8');
    const { data } = matter(raw);
    if (data.draft) continue;
    const id = toId(file);
    cards.push({
      filename: `${id.replace(/\//g, '--')}.png`,
      title: String(data.title || id),
      description: String(data.description || SITE_DESC),
      category: String(data.category || '工程实践'),
      badge: data.heroBadge ? String(data.heroBadge) : '',
      date: formatDate(data.pubDate),
      tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
    });
  }

  const allText = cards
    .map((c) => `${c.title}${c.description}${c.category}${c.badge}${c.date}${c.tags.join('')}`)
    .join('') + `~/${SITE_TITLE}${SITE_DOMAIN}${SITE_AUTHOR}$whoami→#...`;

  const monoData = loadJetBrainsMono();
  const cjkData = await fetchNotoSansScSubset(allText);

  const fonts = [];
  if (cjkData) {
    fonts.push({ name: 'Noto Sans SC', data: cjkData, weight: 700, style: 'normal' });
  }
  if (monoData) {
    fonts.push({ name: 'JetBrains Mono', data: monoData, weight: 600, style: 'normal' });
    fonts.push({ name: 'JetBrains Mono', data: monoData, weight: 400, style: 'normal' });
  }

  if (fonts.length === 0) {
    console.warn('[og] 未找到可用字体文件，跳过 OG 图片生成');
    return;
  }

  for (const card of cards) {
    const outPath = join(OUT_DIR, card.filename);
    await renderPng(buildCardElement(card), fonts, outPath);
  }

  console.log(`[og] 已生成 ${cards.length} 张 OG 封面图 -> public/og/`);
}

main().catch((err) => {
  console.error('[og] 生成失败:', err);
  process.exit(1);
});
