# `assets/` 布局

| 目录 | 内容 |
|------|------|
| `brand/` | 站点头像、favicon 源图（`avatar*`、`favicon.svg`） |
| 仓库根 `favicon.ico` | 浏览器默认图标；由 `scripts/export-favicon-ico.py` 从 `brand/avatar-favicon.png` 导出 |
| `css/` | 主站补丁、详情模板、卫星 `site.css`、`resume.css` |
| `js/` | `site-head`、`site`、`page-fx`、详情 `detail-chrome` / `detail-renderer` |
| `data/` | 首页 `home-content.json`、`home-cards.json`，以及 `detail/` 详情正文 |
| `layout/` | 详情版式规则与 `detail/{kind}/{slug}.json` |
| `media/` | 成稿截图与卡封面 |
| `solosuter/` | 主题静态资源（Demo 皮） |

HTML 引用示例：`assets/js/site-head.js`、`assets/css/resume-sol-bridge.css`、`assets/data/home-cards.json`、`assets/brand/avatar-hero.webp`。