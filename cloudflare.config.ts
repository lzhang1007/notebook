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
      BLOG_STATS: bindings.kv(),
    },
  },
});
