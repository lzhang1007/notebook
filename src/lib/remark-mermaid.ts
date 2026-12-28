/**
 * 将 ```mermaid 代码块在 Expressive Code / Shiki 执行前转换为原始占位节点，
 * 以便客户端按当前主题懒加载 mermaid 并渲染 SVG 图表。
 */
function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

interface MarkdownNode {
  type: string;
  lang?: string | null;
  value?: string;
  children?: MarkdownNode[];
}

function transformNode(node: MarkdownNode): void {
  if (!node.children || !Array.isArray(node.children)) return;

  for (let i = 0; i < node.children.length; i++) {
    const child = node.children[i];
    if (child.type === 'code' && child.lang === 'mermaid' && typeof child.value === 'string') {
      const escaped = escapeHtml(child.value.trim());
      node.children[i] = {
        type: 'html',
        value: `<div class="mermaid-block not-prose" data-mermaid data-state="idle"><div class="mermaid-header"><span class="mermaid-badge"><span class="mermaid-dot"></span>MERMAID DIAGRAM</span><span class="mermaid-hint">矢量图</span></div><pre class="mermaid-source" hidden>${escaped}</pre><div class="mermaid-render" aria-label="Mermaid 图表渲染区域"><span class="mermaid-loading">图表渲染中...</span></div></div>`,
      };
    } else {
      transformNode(child);
    }
  }
}

export function remarkMermaid() {
  return (tree: MarkdownNode) => {
    transformNode(tree);
  };
}
