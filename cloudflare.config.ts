import { bindings, defineConfig } from 'cf/config';

export default defineConfig({
  worker: {
    name: 'lzzz-notebook',
    compatibilityDate: '2026-12-28',
    compatibilityFlags: ['nodejs_compat', 'global_fetch_strictly_public'],
    domains: ['blog.lzhang.tech'],
    assets: {
      notFoundHandling: '404-page',
      runWorkerFirst: ['/api/*'],
    },
    observability: {
      enabled: true,
      traces: {
        enabled: true,
      },
    },
    env: {
      // 首次部署后，可前往 Cloudflare Dashboard → Storage & Databases → Workers KV 复制 ID，
      // 改为 bindings.kv({ id: "<YOUR_KV_NAMESPACE_ID>" }) 以显式固定命名空间。
      BLOG_STATS: bindings.kv(),
    },
  },
});
