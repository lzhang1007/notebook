export interface FriendLink {
  name: string;
  url: string;
  description: string;
  tag: string;
  avatar?: string;
}

export const mySiteLinkCard = {
  name: 'Lzzz的后花园',
  url: 'https://blog.lzhang.tech',
  description: '全栈与移动端工程师，记录架构思考、工程实践与前沿技术探索',
  avatar: 'https://avatars.githubusercontent.com/u/16811724?v=4',
  rss: 'https://blog.lzhang.tech/rss.xml',
};

export const friendLinks: FriendLink[] = [
  {
    name: 'Astro 官方文档',
    url: 'https://docs.astro.build/',
    description: '现代内容驱动型 Web 框架，本站核心底座。',
    tag: '框架',
  },
  {
    name: 'Cloudflare Workers 文档',
    url: 'https://developers.cloudflare.com/workers/',
    description: '全球边缘计算、Workers KV 与静态资产托管最佳实践。',
    tag: '边缘计算',
  },
  {
    name: 'Android Developers',
    url: 'https://developer.android.com/compose',
    description: 'Jetpack Compose 与现代 Android 架构官方指南。',
    tag: '移动端',
  },
  {
    name: 'Pagefind',
    url: 'https://pagefind.app/',
    description: '高性能零后端静态站点全文搜索引擎。',
    tag: '工具',
  },
];
