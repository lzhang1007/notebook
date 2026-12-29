export interface NowSection {
  title: string;
  badge: string;
  items: string[];
}

export const nowData = {
  updatedAt: '2026-12-29',
  location: '中国 · 上海',
  status: '持续构建与写作中',
  intro:
    '这是一页 /now 状态快照（灵感来自 nownownow.com），用于记录我当下真正投入精力的事情。',
  sections: [
    {
      title: '正在构建',
      badge: 'BUILDING',
      items: [
        '打磨 Lzzz的后花园（blog.lzhang.tech）：基于 Astro 7 + Cloudflare Workers 探索边缘原生内容架构。',
        '沉淀跨端与现代 Web 工程模板，将常用的 CI/CD、可观测性与性能基准固化成可复用脚本。',
      ],
    },
    {
      title: '正在学习',
      badge: 'LEARNING',
      items: [
        '深入研究 Cloudflare Developer Platform（Workers KV、D1、Durable Objects、Agents SDK）。',
        '探索 AI Agent 与开发者工具链结合的实际工程模式，例如 llms.txt、MCP Server 与自动化工作流。',
      ],
    },
    {
      title: '阅读与思考',
      badge: 'THINKING',
      items: [
        '重温分布式系统一致性（Raft / Paxos）与工程权衡，尝试用更直观的图表和数学表达讲清楚原理。',
        '保持「少而精、长期维护」的写作节奏：每篇文章都尽量附带可验证的示例或复盘结论。',
      ],
    },
  ] satisfies NowSection[],
};
