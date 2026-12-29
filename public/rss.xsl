<?xml version="1.0" encoding="utf-8"?>
<xsl:stylesheet version="1.0" xmlns:xsl="http://www.w3.org/1999/XSL/Transform">
  <xsl:output method="html" version="1.0" encoding="UTF-8" indent="yes" />
  <xsl:template match="/">
    <html lang="zh-CN">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title><xsl:value-of select="/rss/channel/title" /> · RSS 订阅源</title>
        <style>
          :root { color-scheme: dark; }
          * { box-sizing: border-box; }
          body {
            margin: 0;
            font-family: "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", system-ui, -apple-system, sans-serif;
            background: #07080d;
            color: #f1f5f9;
            line-height: 1.65;
            min-height: 100vh;
            background-image:
              radial-gradient(ellipse 70% 45% at 50% -10%, rgba(34, 211, 238, 0.16), transparent 70%),
              radial-gradient(rgba(148, 163, 184, 0.12) 1px, transparent 1px);
            background-size: 100% 100%, 26px 26px;
          }
          .wrap { max-width: 820px; margin: 0 auto; padding: 48px 20px 80px; }
          .card {
            background: rgba(15, 18, 28, 0.78);
            border: 1px solid rgba(148, 163, 184, 0.16);
            border-radius: 22px;
            padding: 28px;
            backdrop-filter: blur(12px);
          }
          .badge {
            display: inline-flex; align-items: center; gap: 8px;
            font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
            font-size: 12px; color: #22d3ee;
            background: rgba(34, 211, 238, 0.12);
            border: 1px solid rgba(34, 211, 238, 0.35);
            border-radius: 999px; padding: 4px 12px;
          }
          .dot { width: 8px; height: 8px; border-radius: 999px; background: #22d3ee; box-shadow: 0 0 10px #22d3ee; }
          h1 { margin: 16px 0 8px; font-size: 32px; letter-spacing: -0.02em; }
          .desc { color: #94a3b8; margin: 0 0 20px; font-size: 15px; }
          .sub-box {
            display: flex; flex-wrap: wrap; align-items: center; gap: 10px;
            background: rgba(255, 255, 255, 0.03);
            border: 1px solid rgba(148, 163, 184, 0.2);
            border-radius: 14px; padding: 12px 14px;
          }
          .sub-url {
            flex: 1; min-width: 220px;
            font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
            font-size: 13px; color: #e2e8f0; word-break: break-all;
          }
          .btn {
            cursor: pointer; border: 0; border-radius: 10px;
            padding: 8px 14px; font-size: 13px; font-weight: 600;
            background: #22d3ee; color: #020617;
            transition: background 150ms ease;
          }
          .btn:hover { background: #67e8f9; }
          .btn-ghost {
            display: inline-block; text-decoration: none;
            font-size: 13px; color: #cbd5e1;
            border: 1px solid rgba(148, 163, 184, 0.28);
            border-radius: 10px; padding: 7px 13px;
          }
          .btn-ghost:hover { border-color: #22d3ee; color: #22d3ee; }
          .hint { margin: 14px 0 0; font-size: 13px; color: #64748b; }
          .section-title {
            margin: 34px 0 14px;
            font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
            font-size: 12px; color: #22d3ee; letter-spacing: 0.08em;
          }
          .item {
            display: block; text-decoration: none; color: inherit;
            background: rgba(15, 18, 28, 0.72);
            border: 1px solid rgba(148, 163, 184, 0.14);
            border-radius: 18px; padding: 20px 22px; margin-bottom: 12px;
            transition: border-color 180ms ease, transform 180ms ease;
          }
          .item:hover { border-color: rgba(34, 211, 238, 0.45); transform: translateY(-1px); }
          .item-title { margin: 0 0 6px; font-size: 18px; color: #f8fafc; }
          .item-meta {
            font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
            font-size: 12px; color: #64748b; margin-bottom: 8px;
          }
          .item-desc { margin: 0; font-size: 14px; color: #94a3b8; }
          .tags { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 12px; }
          .tag {
            font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
            font-size: 11px; color: #cbd5e1;
            background: rgba(148, 163, 184, 0.12);
            border-radius: 6px; padding: 2px 8px;
          }
        </style>
      </head>
      <body>
        <main class="wrap">
          <section class="card">
            <span class="badge"><span class="dot"></span>RSS 2.0 FEED</span>
            <h1><xsl:value-of select="/rss/channel/title" /></h1>
            <p class="desc"><xsl:value-of select="/rss/channel/description" /></p>

            <div class="sub-box">
              <span class="sub-url" id="rss-url"><xsl:value-of select="/rss/channel/link" />rss.xml</span>
              <button type="button" class="btn" id="copy-rss-btn">复制订阅地址</button>
              <a class="btn-ghost" href="/">返回博客首页 →</a>
            </div>
            <p class="hint">
              这是一个标准的 RSS 订阅源。将上方地址粘贴到 Feedly、Inoreader、NetNewsWire、Follow 或任意阅读器即可自动追踪更新。
            </p>
          </section>

          <div class="section-title">LATEST ENTRIES · 最新文章 (<xsl:value-of select="count(/rss/channel/item)" />)</div>

          <xsl:for-each select="/rss/channel/item">
            <a class="item">
              <xsl:attribute name="href"><xsl:value-of select="link" /></xsl:attribute>
              <div class="item-meta"><xsl:value-of select="pubDate" /></div>
              <h2 class="item-title"><xsl:value-of select="title" /></h2>
              <p class="item-desc"><xsl:value-of select="description" /></p>
              <xsl:if test="category">
                <div class="tags">
                  <xsl:for-each select="category">
                    <span class="tag">#<xsl:value-of select="." /></span>
                  </xsl:for-each>
                </div>
              </xsl:if>
            </a>
          </xsl:for-each>
        </main>
        <script>
          (function () {
            var btn = document.getElementById('copy-rss-btn');
            var urlEl = document.getElementById('rss-url');
            if (!btn || !urlEl) return;
            var exact = window.location.href;
            if (exact.indexOf('rss.xml') !== -1) urlEl.textContent = exact;
            btn.addEventListener('click', function () {
              if (!navigator.clipboard) return;
              navigator.clipboard.writeText(urlEl.textContent.trim()).then(function () {
                btn.textContent = '✓ 已复制';
                setTimeout(function () { btn.textContent = '复制订阅地址'; }, 1800);
              });
            });
          })();
        </script>
      </body>
    </html>
  </xsl:template>
</xsl:stylesheet>
