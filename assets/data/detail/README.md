# 详情成稿

| 目录 | 内容 |
|------|------|
| `../../layout/detail/` | **版式**：`layout` + `sectionsLayout`（产品组合键） |
| `{featured|more}/` | **正文**：`meta`、`sections[]` 文案与图、`relatedLinks`、`layoutRef` |
| `sections[].body` | 用 HTML（如 `<strong>`、`<code>`、`<table class="detail-table">`），不用 Markdown |
| `../home-content.json` | 首页整页文案与列表 |
| `../home-cards.json` | 首页 Swiper 卡片 |
| `../../media/` | 成稿图：按项目分子目录；站点公用示意 SVG / 封面 webp 在 `media/` 根目录 |

入口：站点根 `detail.html?id=<kind>/<slug>` 按 id 读取本目录 JSON，并经 `layoutRef` 合并版式。  
契约：本目录结构即契约（自包含）。  
来源：微信 / Notion / 客户截图等均为本 repo 的数据来源，按本目录格式填入即可；采集脚本与原始取材见 `scripts/` 与 `sources/`。

## 预览

```bash
./serve.sh   # http://127.0.0.1:8790
```