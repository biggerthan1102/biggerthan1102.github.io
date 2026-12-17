# 详情版式（layout）

- **`registry.json`**：产品枚举全集（组合键登记）。
- **`{kind}/{slug}.json`**：该页的 `layout` + `sectionsLayout`（段结构/变体，无长文案）。
- **正文**：`../detail-data/{kind}/{slug}.json`（`meta`、`sections[].body/media`、`relatedLinks`）。

`detail-renderer.js` 合并 layout + content（`layoutRef`）。