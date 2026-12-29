---
date: 2026-12-28T16:40:00+08:00
tags: ["Cloudflare", "Astro"]
mood: "⚡"
---

踩到一个很值得记录的小细节：在 **Astro 7 + `@astrojs/cloudflare` v15** 里，已经不再读取 `wrangler.jsonc`，而是统一迁移到类型安全的 `cloudflare.config.ts` + Cloudflare CLI `cf`。

另外中文 Markdown 写 `**中文（英文）**的` 时，记得装上 `remark-cjk-friendly`，不然 CommonMark 默认不会把紧跟全角括号的 `**` 识别成加粗结束符。
