# 详情版式（layout）

- **`STYLE-CATALOG.md`**：**样式总表** —— 所有可用枚举、图数/比例约束、适用场景与实例使用情况，一页看全。
- **`registry.json`**：枚举登记与页面清单（组合键）。
- **`media-blocks.json`**：图廊块定义（图数、比例、是否统一裁切、composite 预设）与 `sectionGlue`。
- **`content-layouts.json`**：段内图文混排（正文与图的 DOM 顺序 / 栅格）。
- **`section-transitions.json`**：段间衔接 `sectionJoin` 与配对建议。
- **`layout-selection-rules.json`**：按图数与意图的选用速查、封面降级规则。
- **`detail/{kind}/{slug}.json`**：该页的 `layout` + `sectionsLayout`（段结构/变体，无长文案）。
- **正文**：`../data/detail/{kind}/{slug}.json`（`meta`、`sections[].body/media`、`relatedLinks`）。

`detail.html?id=<kind>/<slug>` → `detail-renderer.js` 读 `data/detail` 并经 `layoutRef` 合并本目录版式；无每篇独立 HTML 壳。

改完上述规则 JSON 或页面实例后，重跑 `python3 scripts/generate-layout-catalog.py` 同步总表。