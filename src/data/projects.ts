export interface ProjectItem {
  name: string;
  tagline: string;
  description: string;
  status: '维护中' | '探索中' | '已开源';
  year: string;
  stack: string[];
  highlights: string[];
  href: string;
  demo?: string;
  featured?: boolean;
}

export const projects: ProjectItem[] = [
  {
    name: 'Lzzz的后花园',
    tagline: '现代极客工程风博客 · 边缘原生架构',
    description:
      '基于 Astro 与 Cloudflare Workers 打造的个人数字花园，融合静态预渲染、Workers KV 实时互动统计、Pagefind 中文全文检索与构建期 OG 封面生成。',
    status: '维护中',
    year: '2026',
    stack: ['Astro', 'Cloudflare Workers', 'Workers KV', 'Tailwind v4', 'Pagefind'],
    highlights: ['暗黑优先与无缝视图转场', '⌘K 命令面板与全文搜索', 'KaTeX / Mermaid / Diff 写作套件'],
    href: 'https://github.com/lzhang1007/notebook',
    demo: 'https://blog.lzhang.tech',
    featured: true,
  },
  {
    name: 'EdgePulse',
    tagline: '轻量级边缘延迟探测与链路观测工具',
    description:
      '面向多区域 API 与静态站点的探测面板，记录全球节点 TTFB 分布、TLS 握手耗时与异常告警事件，适合个人服务与小型团队日常巡检。',
    status: '探索中',
    year: '2026',
    stack: ['TypeScript', 'Cloudflare Workers', 'D1', 'OpenTelemetry'],
    highlights: ['低开销定时探测调度', 'P50 / P95 / P99 分位可视化', 'Webhook 静默窗口与告警聚合'],
    href: 'https://github.com/lzhang1007',
    featured: true,
  },
  {
    name: 'ComposeKit Lab',
    tagline: 'Android Jetpack Compose 动效与架构实验库',
    description:
      '沉淀移动端开发中的手势交互、共享元素过渡、自适应大屏布局以及 MVI 状态管理实践，提供可直接运行的精简样例与性能基准对比。',
    status: '已开源',
    year: '2025',
    stack: ['Kotlin', 'Jetpack Compose', 'Coroutines', 'Perfetto'],
    highlights: ['零抖动重组监控范式', '手机 / 折叠屏 / 平板自适应栅格', 'Macrobenchmark 启动基线脚本'],
    href: 'https://github.com/lzhang1007',
    featured: true,
  },
  {
    name: 'MDX-Flow CLI',
    tagline: '技术写作辅助与资产预处理命令行',
    description:
      '用于快速初始化技术文章 Frontmatter、校验内部链接完整性、批量检查图片尺寸与自动生成社交分享预览图的本地工具集。',
    status: '探索中',
    year: '2025',
    stack: ['Node.js', 'Satori', 'Markdown AST', 'CLI'],
    highlights: ['一条命令创建标准模板', '死链与缺失描述静态检查', '构建期中文字体子集缓存'],
    href: 'https://github.com/lzhang1007',
    featured: false,
  },
];
