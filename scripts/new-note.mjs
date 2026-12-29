import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const NOTES_DIR = join(__dirname, '..', 'src', 'content', 'notes');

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

function nowIsoLocal() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const offsetMinutes = -now.getTimezoneOffset();
  const sign = offsetMinutes >= 0 ? '+' : '-';
  const abs = Math.abs(offsetMinutes);
  const offH = String(Math.floor(abs / 60)).padStart(2, '0');
  const offM = String(abs % 60).padStart(2, '0');
  return {
    datePrefix: `${y}-${m}-${d}`,
    timeStamp: `${hh}${mm}`,
    iso: `${y}-${m}-${d}T${hh}:${mm}:00${sign}${offH}:${offM}`,
  };
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const content = args._.join(' ').trim();
  if (!content || args.help) {
    console.log(`用法：
  pnpm note "随笔内容" [选项]

选项：
  --tags <a,b>         逗号分隔的标签（默认：随笔）
  --mood <emoji>       心情/状态标识，如 💡 / ⚡ / 🚀
  --link <url>         附带参考链接
  --link-label <文本>   链接标题
  --draft              标记为草稿
`);
    process.exit(content ? 0 : 1);
  }

  const { datePrefix, timeStamp, iso } = nowIsoLocal();
  const slug = typeof args.slug === 'string' && args.slug.trim()
    ? `${datePrefix}-${args.slug.trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-')}`
    : `${datePrefix}-note-${timeStamp}-${Math.random().toString(36).slice(2, 5)}`;

  const filePath = join(NOTES_DIR, `${slug}.md`);
  if (existsSync(filePath)) {
    console.error(`错误：文件已存在 -> src/content/notes/${slug}.md`);
    process.exit(1);
  }

  const tags =
    typeof args.tags === 'string'
      ? args.tags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean)
      : ['随笔'];

  const lines = [
    '---',
    `date: ${iso}`,
    `tags: [${tags.map((t) => `"${t.replace(/"/g, '\\"')}"`).join(', ')}]`,
  ];
  if (typeof args.mood === 'string' && args.mood.trim()) {
    lines.push(`mood: "${args.mood.trim().replace(/"/g, '\\"')}"`);
  }
  if (typeof args.link === 'string' && args.link.trim()) {
    lines.push(`link: "${args.link.trim()}"`);
    if (typeof args['link-label'] === 'string' && args['link-label'].trim()) {
      lines.push(`linkLabel: "${args['link-label'].trim().replace(/"/g, '\\"')}"`);
    }
  }
  if (args.draft) lines.push('draft: true');
  lines.push('---', '', content, '');

  mkdirSync(dirname(filePath), { recursive: true });
  writeFileSync(filePath, lines.join('\n'), 'utf8');
  console.log(`✓ 已发布随笔草稿：src/content/notes/${slug}.md`);
}

main();
