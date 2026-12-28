export interface ReadingTimeResult {
  words: number;
  minutes: number;
  text: string;
}

/**
 * 面向中英混排技术文章的阅读时长估算
 * - 中文按约 320 字 / 分钟计算
 * - 英文/代码单词按约 220 词 / 分钟计算
 */
export function estimateReadingTime(content: string): ReadingTimeResult {
  const cleaned = content
    .replace(/^---[\s\S]*?---/, '')
    .replace(/```[\s\S]*?```/g, (block) => {
      // 代码块折算权重略低于纯散文，保留适当阅读开销
      const lines = block.split('\n').length;
      return ` ${'code '.repeat(Math.max(2, Math.floor(lines * 1.8)))}`;
    })
    .replace(/<[^>]+>/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[#*_`~>|[\]()-]/g, ' ');

  const cjkChars = (cleaned.match(/[\u4e00-\u9fff\u3400-\u4dbf\uf900-\ufaff]/g) || []).length;
  const latinWords = (
    cleaned
      .replace(/[\u4e00-\u9fff\u3400-\u4dbf\uf900-\ufaff]/g, ' ')
      .match(/[a-zA-Z0-9_]+/g) || []
  ).length;

  const words = cjkChars + latinWords;
  const rawMinutes = cjkChars / 320 + latinWords / 220;
  const minutes = Math.max(1, Math.ceil(rawMinutes));
  const formattedWords = words.toLocaleString('zh-CN');

  return {
    words,
    minutes,
    text: `约 ${minutes} 分钟 · ${formattedWords} 字`,
  };
}
