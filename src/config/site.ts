export interface NavItem {
  label: string;
  href: string;
  match?: 'exact' | 'prefix';
}

export const siteConfig = {
  title: 'Lzzz的后花园',
  shortTitle: 'Lzzz',
  handle: 'zhanglei@blog.lzhang.tech',
  url: 'https://blog.lzhang.tech',
  lang: 'zh-CN',
  locale: 'zh_CN',
  author: 'zhanglei',
  avatar: 'https://avatars.githubusercontent.com/u/16811724?v=4',
  role: '全栈与移动端工程师',
  description: '全栈与移动端工程师，记录架构思考、工程实践与前沿技术探索',
  heroSubtitle:
    '构建高性能边缘计算应用、跨端体验与工程基础设施。这里沉淀架构推演、踩坑复盘与可复用的代码片段。',
  social: {
    github: 'https://github.com/lzhang1007',
    githubHandle: 'lzhang1007',
    rss: '/rss.xml',
  },
  nav: [
    { label: '首页', href: '/', match: 'exact' },
    { label: '文章', href: '/posts', match: 'prefix' },
    { label: '专栏', href: '/series', match: 'prefix' },
    { label: '归档', href: '/archives', match: 'prefix' },
    { label: '项目', href: '/projects', match: 'prefix' },
    { label: '关于', href: '/about', match: 'prefix' },
  ] satisfies NavItem[],
  /**
   * Giscus 评论配置（基于 GitHub Discussions）
   * 在 https://github.com/lzhang1007/notebook 开启 Discussions 并安装 Giscus App 后，
   * 前往 https://giscus.app/zh-CN 获取 repoId 与 categoryId 填入此处即可自动激活。
   */
  giscus: {
    repo: 'lzhang1007/notebook',
    repoId: 'R_kgDOWkjy5w',
    category: 'Announcements',
    categoryId: 'DIC_kwDOWkjy584DOj8W',
    mapping: 'pathname',
    lang: 'zh-CN',
  },
  stats: {
    kvBinding: 'BLOG_STATS',
    endpointBase: '/api/stats',
  },
  /**
   * Cloudflare Web Analytics Beacon Token（可选）
   * 若已在 Cloudflare Dashboard 对 Custom Domain 开启自动注入，则无需填写此项；
   * 如需手动注入脚本，填写 Web Analytics 站点 Token（或通过环境变量 PUBLIC_CF_ANALYTICS_TOKEN 传入）。
   */
  analytics: {
    cloudflareBeaconToken: '',
  },
} as const;
