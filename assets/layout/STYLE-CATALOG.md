# 详情页样式总表

> 本表由 `python3 scripts/generate-layout-catalog.py` 自动生成，请勿手改。
> 真相源：`registry.json`、`media-blocks.json`、`content-layouts.json`、
> `section-transitions.json`、`layout-selection-rules.json` 与 `detail/{kind}/{slug}.json`。
> 页面实例只写显式枚举，renderer 不随机掷模板；`detail.html?id=<kind>/<slug>` 按 id 渲染。

## 1. 页面级 `layout`

封面规则：`hero-cover` / `hero-split` 遇到竖长封面（高/宽 > 1.12）自动降级为 `hero-minimal`。

| 字段 | 可用值 | 说明 | 在用 |
|------|------|------|------|
| `layout.header` | `hero-cover` | 首屏铺封面图（需有 `meta.cover`） | — |
| `layout.header` | `hero-minimal` | 不铺首屏头图 | 10 页 |
| `layout.header` | `hero-split` | 封面图与标题/摘要左右分栏（需有 `meta.cover`） | — |
| `layout.sectionFlow` | `stream` | 整页段间节奏，叠加每段的 `sectionJoin` | 10 页 |
| `layout.sectionFlow` | `masonry` | 整页段间节奏，叠加每段的 `sectionJoin` | — |
| `layout.sectionFlow` | `stagger` | 整页段间节奏，叠加每段的 `sectionJoin` | — |
| `layout.sectionFlow` | `banded` | 整页段间节奏，叠加每段的 `sectionJoin` | — |

## 2. 段级标题与正文

| 字段 | 可用值 | 在用 |
|------|------|------|
| `sectionsLayout[].titleVariant` | `display-serif` | 8 页 |
| `sectionsLayout[].titleVariant` | `headline` | 10 页 |
| `sectionsLayout[].titleVariant` | `eyebrow` | — |
| `sectionsLayout[].bodyVariant` | `prose` | 10 页 |
| `sectionsLayout[].bodyVariant` | `bullets` | 2 页 |
| `sectionsLayout[].bodyVariant` | `stats-row` | — |

## 3. 图廊 `mediaLayout` / `mediaStack[].layout`（图块全集）

图块定义见 `media-blocks.json`：`count` 是图数范围，`ratio` 为格位比例，`uniform` 表示是否统一裁切。
`none` 表示该段无图；其余 33 个块均可直接填入 `mediaLayout`，或在 `mediaStack[]` 中组合。

| block id | 图数 | 比例 | 统一裁切 | 说明 | 在用 |
|----------|------|------|----------|------|------|
| `none` | 0 | — | — | 纯文字段，无图廊 | 7 页 |
| `single` | 1 | 按原图 | 否 |  | 2 页 |
| `single-inset` | 1 | 按原图 | 否 |  | 1 页 |
| `pair` | 2 | 4/3 | 是 |  | 1 页 |
| `grid-3` | 3 | 4/3 | 是 |  | — |
| `grid-2x2` | 4 | 4/3 | 是 |  | — |
| `grid-4` | 4 | 1/1 | 是 |  | — |
| `grid-3-bento` | 3–9 | 4/3 | 是 | 三列等高网格，多图自动换行 | — |
| `zigzag-lr` | 2 | 16/10 | 是 | 上图偏左、下图偏右 | 2 页 |
| `zigzag-rl` | 2 | 16/10 | 是 |  | 1 页 |
| `stack-90` | 2–4 | 16/10 | 是 | 居中窄宽竖叠 | — |
| `gallery-grid` | 2–24 | 4/3 | 是 | 支持 `mediaNativeUniform` 自动统一高度 | 6 页 |
| `gallery-masonry` | 2–24 | 4/3 | 是 |  | — |
| `stack` | 2–12 | 16/10 | 是 |  | — |
| `side-69-31` | 2 | 4/3 | 是 | 左 69% 右 31%（xiumi image_side_69_31） | — |
| `center-70` | 1 | 16/10 | 是 |  | 2 页 |
| `stack-overlap` | 2 | 16/10 | 是 | 第二张轻微上移叠压 | — |
| `grid-3-plus-1` | 4 | 4/3 | 是 | 上三下宽底 | — |
| `device-stack` | 2 | 按原图 | 否 | 双图叠放错位（图1） | 1 页 |
| `masonry-3-col` | 3–18 | 按原图 | 否 | 三列瀑布，media[].tile: tall\|normal | 1 页 |
| `mosaic-feature-left` | 4–5 | 按原图 | 否 | 左列通高 + 右两列上下（图4） | 1 页 |
| `marquee-rows` | 6–24 | 16/9 | 是 | 多行横向交错滚动（图2） | — |
| `marquee-cols` | 6–24 | 3/4 | 是 | 多列竖向交错滚动 | — |
| `grid-equal` | 2–12 | 1/1 | 是 | 基本等分宫格 | — |
| `mosaic-feature-right` | 4–5 | 按原图 | 否 | 右列通高 + 左两列上下 | — |
| `zigzag-stack-3` | 3–6 | 16/10 | 是 | 三图纵向左右错位交替 | — |
| `bento-2-1` | 3 | 4/3 | 是 | 上二下一宽 | — |
| `cols-2-stagger` | 4–12 | 3/4 | 是 | 双列纵向错半格 | — |
| `panorama` | 1 | 21/9 | 否 | 宽幅横幅单图 | — |
| `thumb-rail` | 2–10 | 1/1 | 是 | 小圆角缩略条（非 auto-scroll） | — |
| `combo-mosaic-zigzag` | 组合 | 按子块 | 按子块 | 预设组合：`mosaic-feature-left`×5 + `zigzag-lr`×2 | — |
| `combo-mosaic-marquee` | 组合 | 按子块 | 按子块 | 预设组合：`mosaic-feature-left`×5 + `marquee-rows`×6 | — |
| `combo-zigzag-masonry` | 组合 | 按子块 | 按子块 | 预设组合：`zigzag-lr`×2 + `masonry-3-col`×6 | — |
| `combo-split-band` | 组合 | 按子块 | 按子块 | 预设组合：`side-69-31`×2 + `thumb-rail`×4 | — |

## 4. 段内图文 `contentLayout`

有正文且有图时决定 DOM 顺序与栅格；`mediaLayout` 仍管多图块。见 `content-layouts.json`。

| 值 | 说明 | 在用 |
|----|------|------|
| `default` | 标题下：正文 → 图廊（纵向） | — |
| `split-figure-left` | 左图右文（桌面并排） | 2 页 |
| `split-figure-right` | 右图左文 | 1 页 |
| `stack-figure-top` | 上图下文 | 1 页 |
| `stack-figure-bottom` | 上文下图 | — |
| `figure-backdrop` | 图作背景，文案叠在渐变上（单图） | — |

## 5. 段间衔接 `sectionJoin` / `sectionGlue`

`layout.sectionFlow` 管整页节奏，`sectionJoin` 管相邻两段边界，`sectionGlue` 管段内标题/正文/图间距。

| 字段 | 可用值 | 说明 | 在用 |
|------|--------|------|------|
| `sectionsLayout[].sectionJoin` | `none` | 默认：仅段间距 | — |
| `sectionsLayout[].sectionJoin` | `rule` | 上一段结束后细分割线，再进入标题 | 6 页 |
| `sectionsLayout[].sectionJoin` | `spacer-lg` | 加大空白，用于篇章切换 | 4 页 |
| `sectionsLayout[].sectionJoin` | `inset-continue` | 次段标题左缩进，延续上一 tema | 4 页 |
| `sectionsLayout[].sectionJoin` | `band-bridge` | 配合 banded：取消段顶距与上缘圆角，底色带紧贴前一段起带，下缘保留圆角在段边界收尾 | — |
| `sectionsLayout[].sectionJoin` | `stagger-step` | 次段整体右缩进一档（配合 stagger） | — |
| `sectionsLayout[].sectionJoin` | `figure-attach` | 上图所属段落：缩小段顶距，图紧贴上文 | 6 页 |
| `sectionsLayout[].sectionGlue` | `article` | 标题 → 正文（1.25rem）→ 图廊（1.75rem）；段与段 2.5rem | 9 页 |
| `sectionsLayout[].sectionGlue` | `prose-tight` | 标题与正文 0.75rem；正文与图 1.25rem | 10 页 |
| `sectionsLayout[].sectionGlue` | `figure-focus` | 短导语 + 大图主导，正文最大宽 42rem | 5 页 |
| `sectionsLayout[].sectionGlue` | `callout` | 浅底提示块后再接正文 | — |

## 6. 组合写法：`mediaStack[]` 与 composite 预设

同一段要先后呈现两种图廊节奏时用 `mediaStack`，按数组顺序切分 `section.media[]`；composite 预设等价于封装好的 `mediaStack`：

| 预设 block id | 展开 | 说明 |
|---------------|------|------|
| `combo-mosaic-zigzag` | `mosaic-feature-left`×5 → `zigzag-lr`×2（gap: lg） | 预设：左通高宫格 + 双图错位 |
| `combo-mosaic-marquee` | `mosaic-feature-left`×5 → `marquee-rows`×6（gap: lg） |  |
| `combo-zigzag-masonry` | `zigzag-lr`×2 → `masonry-3-col`×6（gap: lg） |  |
| `combo-split-band` | `side-69-31`×2 → `thumb-rail`×4（gap: md） |  |

`mediaStack` 每项：`{ "count": 取几张（必填）, "layout": block id（必填）, "gap": "lg" | "md"（可选，默认 md） }`。

## 7. 选用速查（按图数与意图）

| 场景 | 图数 | 意图 | 优先 | 避开 |
|------|------|------|------|------|
| `single-hero-shot` | 1 | 强调一屏产品截图或封面 | `single`、`single-inset`、`center-70`、`panorama`、`device-stack` | `marquee-rows`、`gallery-grid` |
| `two-compare` | 2 | 对比、前后、双端 | `pair`、`zigzag-lr`、`zigzag-rl`、`side-69-31`、`device-stack`、`stack-overlap` | — |
| `uniform-portrait-grid` | 2+ | 同尺寸竖屏截屏并列扫读 | `gallery-grid` | `stack-90`、`stack`、`pair` |
| `three-bento` | 3 | 三模块并列或 2+1 宽底 | `grid-3`、`bento-2-1` | `stack-90` |
| `four-grid` | 4 | 步骤、四能力 | `grid-2x2`、`grid-3-plus-1`、`mosaic-feature-left`、`zigzag-stack-3` | — |
| `many-module-shots` | 5+ | 首页模块、能力货架、稿内多屏 | `gallery-grid`、`masonry-3-col`、`mosaic-feature-left`、`grid-3-bento`、`mediaStack` | — |
| `mosaic-then-accent` | 7+ | 主拼贴 + 补充双图或滚带 | `mediaStack`、`combo-mosaic-zigzag`、`combo-mosaic-marquee`、`combo-zigzag-masonry` | — |
| `prose-with-figures` | any | 读起来像文章、图辅助 | `single-inset`、`pair`、`zigzag-lr`、`split-figure-left`、`split-figure-right`、`stack-figure-top` | — |
| `atmospheric-lead` | 1 | 大图导语、活动头图 | `single`、`figure-backdrop` | — |
| `logo-wall` | 6+ | 品牌/工具/标签展示 | `marquee-rows`、`marquee-cols`、`thumb-rail`、`grid-equal` | — |

字段分工（见 `layout-selection-rules.json`）：
- **`mediaLayout`**：同一段只有一种图廊节奏、图量固定（如四宫格、单图）
- **`mediaStack`**：同一段要先主图宫格再错位/滚带等第二节奏；按数组顺序切分 section.media[]
- **`compositeBlock`**：多页复用的固定组合（如 mosaic+zigzag）；等价于 mediaStack 但封装在 media-blocks.json
- **`contentLayout`**：正文与图在同一视觉区并排或叠底（split/stack/figure-backdrop）
- **`marquee-rows-cols`**：Logo 墙、标签带、氛围带；代表项目正文长图廊优先 masonry/grid，少用横滑

## 8. 实例覆盖一览

| 页面 | header | 所用 mediaLayout / mediaStack | contentLayout |
|------|--------|------------------------------|---------------|
| `featured/hayo-ai` | `hero-minimal` | `gallery-grid`、`masonry-3-col` | `split-figure-right` |
| `featured/kaola-edu` | `hero-minimal` | `gallery-grid`、`gallery-grid (stack)`、`mosaic-feature-left (stack)`、`zigzag-lr`、`zigzag-lr (stack)` | `split-figure-left`、`stack-figure-top` |
| `featured/lingochamp` | `hero-minimal` | `gallery-grid`、`pair`、`zigzag-rl` | — |
| `featured/meeting-sdk` | `hero-minimal` | `gallery-grid` | — |
| `more/github-pages-bootstrap` | `hero-minimal` | `zigzag-lr` | — |
| `more/log-chain` | `hero-minimal` | — | — |
| `more/memory-graph` | `hero-minimal` | `gallery-grid`、`single` | — |
| `more/personal-pages` | `hero-minimal` | `center-70` | — |
| `more/product-studio` | `hero-minimal` | `center-70` | — |
| `more/xiumi` | `hero-minimal` | `device-stack`、`gallery-grid`、`single`、`single-inset` | `split-figure-left` |

## 9. 枚举差异备注（供维护时核对）

- `registry.json` 的 `mediaLayout` 比 `media-blocks.json` 多 `none`（无图段，非图块）。
- `content-layouts.json` 比 `registry.json` 的 `contentLayout` 多 `default`（缺省：标题 → 正文 → 图廊纵向）。
- `sectionJoin` 枚举核对：`registry.json` 与 `section-transitions.json` 一致。
- `sectionJoin` 未落地样式（`none` 为默认无衔接，不计）：无。
- 组合预设共 4 个；实例共 10 页，全部在 `registry.json` 的 `pages` 中登记。
