# Lzzz的后花园 (`blog.lzhang.tech`)

基于 **Astro** + **Cloudflare Workers** + **Tailwind CSS v4** 构建的现代极客工程风个人博客，支持静态预渲染与边缘动态统计混合架构，通过 **GitHub Actions** 自动构建发布。

## 核心特性

- **现代极客工程风**：深空暗黑优先 + 可切换亮色（零闪屏）、点阵极光、卡片鼠标跟随微光（Spotlight）、顶部霓虹阅读进度条、图片与 Mermaid 图表灯箱放大及 `<ClientRouter />` 无缝转场。
- **⌘K 命令面板 & 全文检索**：原生 `<dialog>` + **Pagefind** 静态中文全文搜索，支持键盘导航与快捷指令。
- **硬核技术写作套件**：
  - MDX 组件（`<Callout>`、`<TerminalCard>`）
  - **Expressive Code**（文件名标题栏、行号、高亮行、Diff 视图、一键复制）
  - **KaTeX** 行内与块级数学公式、`remark-cjk-friendly` 中文加粗兼容
  - **Mermaid** 矢量流程图/时序图（按需动态加载，随深浅主题自动切换，支持灯箱放大）
  - **30 秒速览 TL;DR 卡片**、**系列专栏（Series）**、浮动 TOC 与阅读时长估算
- **互动与边缘动态**：
  - **Workers KV** 实时阅读量与点赞（`/api/stats/[slug]`）
  - **GitHub 实时动态与近 26 周贡献热力图**（`/api/github`，KV 边缘缓存 1 小时）
  - **Giscus** 评论系统（绑定 `lzhang1007/notebook` GitHub Discussions）
  - 构建期自动生成 1200×630 中文字体 **OG 封面图**（Satori + Resvg）
- **站点完整度**：首页、文章列表（分类筛选）、专栏、随笔（`/notes`）、标签、归档时间轴、项目实验室、知识图谱（`/graph`）、Web 终端（`/terminal`）、近况（`/now`）、工具箱（`/uses`）、友链（`/links`）、关于（含头像）、XSLT 美化 RSS、PWA 离线安装、Sitemap、JSON-LD、`robots.txt`、`llms.txt` / `llms-full.txt`、安全响应头与 404。

## 本地开发命令

```bash
pnpm install        # 安装依赖
pnpm new "文章标题"  # 一键创建带规范 Frontmatter 的新文章
pnpm note "随笔内容" # 一键发布一条随笔 / 碎碎念
pnpm run dev        # 启动本地开发服务器
pnpm run check      # Astro / TypeScript 类型检查
pnpm run build      # 生成 OG 图 + 构建站点 + 建立 Pagefind 搜索索引
pnpm run verify     # 站内死链、锚点、关键资源与 PWA 质量门禁巡检
pnpm run preview    # 本地预览构建产物
pnpm run deploy     # 构建并通过 cf CLI 部署到 Cloudflare Workers
```

## 写作指南

推荐直接使用 `pnpm new` 一键生成标准模板：

```bash
pnpm new "Cloudflare Workers 实战" --slug workers-guide --category 架构设计 --tags Cloudflare,Edge --series "边缘原生架构实战" --order 3
```

也可以在 `src/content/blog/` 下手动新建 `.md` 或 `.mdx` 文件，使用如下 Frontmatter：

```yaml
---
title: "文章标题"
description: "文章摘要（用于列表卡片与 SEO/OG 描述）"
pubDate: 2026-12-28
category: "架构设计"
tags: ["Astro", "Cloudflare Workers"]
series: "可选：所属系列专栏名"
seriesOrder: 1
tldr:
  - "可选：30 秒速览要点 1"
  - "可选：30 秒速览要点 2"
featured: false
draft: false
heroBadge: "OPTIONAL"
---
```

> 站点基础信息（标题、域名、作者、社交链接、Giscus ID）均集中在 [`src/config/site.ts`](src/config/site.ts)。
> Cloudflare 边缘配置（域名、KV 绑定、静态资源路由、观测日志与链路追踪）均集中在类型安全的 [`cloudflare.config.ts`](cloudflare.config.ts)。

## 上线与自动发布配置

### 1. 登录 Cloudflare CLI 并首次部署（可选，用于自动创建 KV）

```bash
cf auth login
pnpm run deploy
```

`cloudflare.config.ts` 中已声明 `BLOG_STATS: bindings.kv()`，首次部署时 `cf deploy` 会自动为你创建并绑定 KV 命名空间以及自定义域名 `blog.lzhang.tech`（如需绑定已有 KV，可改为 `bindings.kv({ id: "<YOUR_KV_ID>" })`）。

### 2. 配置 GitHub Actions 自动发布 Secrets

打开仓库 **Settings → Secrets and variables → Actions**，新增以下两项：

- `CLOUDFLARE_API_TOKEN`：拥有 `Workers Scripts: Edit`、`Workers KV Storage: Edit`、`Workers Routes: Edit`、`Zone: Read` 权限的 API Token
- `CLOUDFLARE_ACCOUNT_ID`：你的 Cloudflare Account ID

此后每次推送至 `main` 分支，`.github/workflows/deploy.yml` 会自动执行类型检查、构建、生成 OG 图与搜索索引、`cf deploy --prebuilt --dry-run` 预演，并正式部署到 `https://blog.lzhang.tech`。

### 3. Giscus 评论系统

已绑定 `lzhang1007/notebook` 的 `Announcements` Discussions 分类（配置位于 `src/config/site.ts` 的 `giscus` 字段，随深浅主题自动同步）。

### 4. 可选进阶：Web Analytics 与固定 KV ID

- **Cloudflare Web Analytics（零 Cookie 访问统计）**：在 Cloudflare 控制台 → **Analytics & Logs → Web Analytics** 添加 `blog.lzhang.tech`（代理域名支持自动注入）；若需手动注入脚本，把站点 Token 填入 `src/config/site.ts` 的 `analytics.cloudflareBeaconToken`（或设置构建环境变量 `PUBLIC_CF_ANALYTICS_TOKEN`）。
- **固定 `BLOG_STATS` KV ID**：在 Cloudflare 控制台 → **Storage & Databases → Workers KV** 复制首次自动创建的 `BLOG_STATS` 命名空间 ID，填回 `cloudflare.config.ts` 的 `bindings.kv({ id: "..." })` 即可。
