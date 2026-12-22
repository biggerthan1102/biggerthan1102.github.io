# 站点媒体（`assets/media`）

原 `detail-media/` 与 `works/` 已合并到此目录。

## 结构

| 位置 | 内容 |
|------|------|
| `kaola/`、`hayo/`、`lingochamp/`、`meeting/`、`xiumi/` | 按项目：详情截图、公众号拉取图、首页卡片封面（png/jpg；与 webp 并存时只保留位图） |
| 根目录 `*.svg` | notes 流程示意（`ghp-*`、`studio-gates-flow`、`detail-template-stack`）；首页卡 `home-cards.json` 与详情 JSON 引用 |
| `.fetch-cache/` | 微信拉取缓存（已 gitignore，勿提交） |

## 引用约定

- 详情 JSON：`../assets/media/<项目>/…` 或公用 `../assets/media/<文件名>`
- 首页 `data/home-cards.json` · `cover`：`assets/media/…`（相对站点根）

脚本：`scripts/fetch-weixin-sources.py`、`download-weixin-media.py`、`render-detail-mock-svg.py`（公用 SVG 写到根目录）。