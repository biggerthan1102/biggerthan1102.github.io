# 站点数据

- `detail/`：详情页正文（`{kind}/{slug}.json`），见 [`detail/README.md`](detail/README.md)。
- 首页 `index.html` 只保留结构骨架与装饰图，所有文案、导航和列表都来自本目录，改文案不用改 HTML：

| 文件 | 内容 |
|------|------|
| `home-content.json` | 整页文案：SEO title/description、侧栏导航、Hero、关于（信息卡/简介/统计/经历/技能）、服务、代表项目与更多作品的段标题、联系区与复制提示；**纯文本 + 结构化字段，不含 HTML 标签** |
| `home-cards.json` | 两条 Swiper 卡片轨（`featured` / `more`）的 `slug`、`subtitle`、`title`、`cover` |

`index.html` 上的绑定标记由 `assets/solosuter/js/scripts-site.js` 在加载时填充：

- `data-text="a.b"`：`textContent` 填入字符串
- `data-rich="a.b"`：结构化标题，由渲染器还原字重对比 / 换行 / 入场动画，JSON 里不写标签；支持三种形状：
  - `{"lead": "关于", "accent": "我"}` → 后半段套 `.fw-semibold`
  - `{"lead": "有项目？", "sub": "欢迎聊聊"}` → 换行 + `.fw-semibold.sol-cta-sub`
  - `{"greeting": "…", "role": "…", "location": "…"}` → Hero 标题（role 加粗、location 延迟淡入）
- `data-list="a.b"`：按数组渲染列表，模板见脚本 `HOME_LIST_RENDERERS`
- `data-attr="href:a.b,aria-label:c.d"`：设置属性（逗号分隔多组）
- 详情页注入同一脚本，但 `<html>` 无 `data-home-content`，因此不会覆盖详情页标题与 SEO 描述

预览：`./serve.sh` → http://127.0.0.1:8790/ ，改 JSON 后刷新即可。
