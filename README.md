# Lzzz的后花园 (`blog.lzhang.tech`)

基于 **Astro** + **Cloudflare Workers** + **Tailwind CSS v4** 构建的现代极客工程风个人博客，支持静态预渲染与边缘动态统计混合架构，通过 **GitHub Actions** 自动构建发布。

## 核心特性

- **现代极客工程风**：深空暗黑优先 + 可切换亮色（零闪屏）、微光点阵网格、终端命令行元素与 `<ClientRouter />` 无缝视图转场。
- **⌘K 命令面板 & 全文检索**：原生 `<dialog>` + **Pagefind** 静态中文全文搜索，支持键盘导航与快捷指令。
- **硬核技术写作套件**：
  - MDX 组件（`<Callout>`、`<TerminalCard>`）
  - **Expressive Code**（文件名标题栏、行号、高亮行、Diff 视图、一键复制）
  - **KaTeX** 行内与块级数学公式
  - **Mermaid** 矢量流程图/时序图（按需动态加载，随深浅主题自动切换）
  - 浮动文章目录（TOC + 滚动高亮）、中英混排阅读时长估算
- **互动与社交**：
  - **Workers KV** 实时阅读量与点赞（`/api/stats/[slug]`）
  - **Giscus** 评论系统（绑定 `lzhang1007/notebook` GitHub Discussions）
  - 构建期自动生成 1200×630 中文字体 **OG 封面图**（Satori + Resvg）
- **站点完整度**：首页、文章列表（分类筛选）、标签、归档时间轴、项目实验室、关于、RSS、Sitemap、404。

## 本地开发命令

```bash
pnpm install        # 安装依赖
pnpm run dev        # 启动本地开发服务器
pnpm run check      # Astro / TypeScript 类型检查
pnpm run build      # 生成 OG 图 + 构建站点 + 建立 Pagefind 搜索索引
pnpm run preview    # 本地预览构建产物
pnpm run deploy     # 构建并通过 cf CLI 部署到 Cloudflare Workers
```

## 写作指南

在 `src/content/blog/` 下新建 `.md` 或 `.mdx` 文件，使用如下 Frontmatter：

```yaml
---
title: "文章标题"
description: "文章摘要（用于列表卡片与 SEO/OG 描述）"
pubDate: 2026-12-28
category: "架构设计"
tags: ["Astro", "Cloudflare Workers"]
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

### 3. 开启 Giscus 评论系统

1. 在仓库 **Settings → Features** 开启 **Discussions**，并安装 [Giscus GitHub App](https://github.com/apps/giscus)。
2. 前往 [giscus.app/zh-CN](https://giscus.app/zh-CN) 选择 `lzhang1007/notebook`，复制 `repoId` 与 `categoryId`。
3. 填入 `src/config/site.ts` 的 `giscus` 字段并推送部署。
