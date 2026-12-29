export interface UseItem {
  name: string;
  category: string;
  note: string;
  href?: string;
}

export interface UsesGroup {
  title: string;
  badge: string;
  items: UseItem[];
}

export const usesGroups: UsesGroup[] = [
  {
    title: '开发与编辑器',
    badge: 'DEV',
    items: [
      { name: 'Android Studio', category: 'IDE', note: 'Android / Kotlin / Jetpack Compose 主力开发环境。' },
      { name: 'VS Code / Cursor', category: 'Editor', note: 'Web 全栈、Astro 与 TypeScript 轻量开发主力。' },
      { name: 'zsh + pnpm', category: 'Shell', note: '极速包管理与日常自动化脚本工作流。' },
      { name: 'JetBrains Mono', category: 'Font', note: '高可读性等宽字体，本站代码块与终端同款。', href: 'https://www.jetbrains.com/lp/mono/' },
    ],
  },
  {
    title: 'AI 与效率工具链',
    badge: 'AI',
    items: [
      { name: 'AI 编程助手', category: 'Agent', note: '覆盖架构方案推演、重构审查与文档生成，加速原型落地。' },
      { name: 'llms.txt + Markdown 原文', category: 'Knowledge', note: '让个人技术博客天然兼容 AI 搜索与上下文引用。', href: '/llms.txt' },
      { name: 'GitHub Actions', category: 'CI/CD', note: '每次 push main 自动完成校验、构建、索引与部署。', href: 'https://github.com/lzhang1007/notebook' },
    ],
  },
  {
    title: '云服务与本站技术栈',
    badge: 'STACK',
    items: [
      { name: 'Astro 7', category: 'Framework', note: 'Content Layer + Islands 架构，零多余 JS 秒开。', href: 'https://astro.build/' },
      { name: 'Cloudflare Workers + KV', category: 'Edge', note: '全球边缘部署、静态资产托管、阅读量统计与 GitHub 数据缓存。', href: 'https://developers.cloudflare.com/workers/' },
      { name: 'Tailwind CSS v4', category: 'Styling', note: 'CSS-first 原子样式，搭配原生变量实现零闪屏双主题。', href: 'https://tailwindcss.com/' },
      { name: 'Pagefind + Giscus', category: 'Search & Comments', note: '零后端中文全文检索与基于 GitHub Discussions 的评论系统。' },
    ],
  },
  {
    title: '硬件与桌面',
    badge: 'HARDWARE',
    items: [
      { name: 'MacBook (Apple Silicon)', category: 'Workstation', note: '主力开发机，编译、本地模拟与写作一体完成。' },
      { name: 'Android 测试机', category: 'Device', note: '用于验证移动端性能剖析、帧率与自适应布局。' },
    ],
  },
];
