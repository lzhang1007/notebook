---
date: 2026-12-26T21:15:00+08:00
tags: ["Android", "Compose"]
mood: "💡"
---

Jetpack Compose 列表滚动优化的一条实用口诀：**先稳定状态，再谈缓存**。

用 `remember` / `derivedStateOf` 把高频变化的滚动偏移量隔离在 `drawBehind` 或 `graphicsLayer` 阶段，往往比盲目加一堆优化参数更能立刻降掉重组抖动。
