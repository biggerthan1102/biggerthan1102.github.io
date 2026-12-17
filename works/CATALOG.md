# 全部作品 · 列表配置

`other.html` 从 **`catalog.json`** 渲染两区：**工作作品**（`workProjects`）与 **开源与侧项**（`sideProjects`）。

## 数据格式（`version`: 2）

| 数组 | 用途 |
|------|------|
| `workProjects` | **仅预览**（`entry-card--static` 不可点）；轮播叙事链到简历 `#portfolio` 写在 `other.html` 说明段，**勿**让卡片链到简历 |
| `sideProjects` | 原 `items` 语义：`kind` `page` / `external` |

**工作作品**字段：`id`, `title`, `summary`, `href`, `image`（可选）, `tag`（默认「工作作品」）。

**开源与侧项**字段：同 v1 `items[]`（见下表）。

| 字段 | 必填 | 说明 |
|------|------|------|
| `id` | 是 | 站内唯一 slug |
| `kind` | 是 | `page` / `external` |
| `href` | 是 | 相对路径或完整 URL |
| `title` / `summary` | 是 | 卡片文案 |
| `icon` / `tag` | 否 | 角标默认「开源与侧项」 |

## 文案约定

- 顶栏 / 首页卡 / 返回链：**全部作品**
- 本页第二节标题：**开源与侧项**（勿写「其他作品」）
- 简历侧栏：**近期作品**（锚点 `#portfolio`）+ **全部作品**（`other.html`）

## 新增条目

站内文稿 / Notion 嵌入 / 外链：与旧版相同，写入 **`sideProjects`**；`sitemap.xml` 登记站内页（**AC-07**）。