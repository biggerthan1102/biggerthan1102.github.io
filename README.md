# Shawn · 个人站点

静态页，托管于 GitHub Pages。

| 页面 | 线上 |
|------|------|
| 首页 | https://biggerthan1102.github.io/ |
| 简历 | https://biggerthan1102.github.io/resume.html |

联系：`biggerthan1102@gmail.com`（站内仅展示文字，无 mailto）。简历经历段划入视口后展示说明与截图。

## 本地预览

```bash
./serve.sh
# 默认 http://127.0.0.1:8790/
# 换端口: ./serve.sh 3000
```

浏览器打开终端里打印的地址。改 `*.html` / `assets/css/site.css` 后刷新即可，**无需 build**。

## 改首页文案

首页整页数据驱动：文案、导航、经历、技能、服务都在 `assets/data/home-content.json`，两条卡片轨在 `assets/data/home-cards.json`；改完刷新即可，不用编辑 `index.html`。绑定约定见 `assets/data/README.md`。

本地预览时右下角显示 **dev** + `site.js` / `site.css` 最近修改时间（HEAD 请求，刷新即更新）；`*.github.io` 线上不显示。若仍像旧版脚本，对页面 **强制刷新** 一次以拉新 `site.js`。

## 导入 Notion 文章

把公开 Notion 页面抓成同源详情页（正文存本地、图片下载到 `assets/media/<slug>/`），页面随内容自然增高，不用跨域 iframe：

```bash
python3 scripts/import-notion.py '<notion-url>' <slug> \
  --kind more --title '标题' --tags '标签1,标签2'
# 已存在的文件默认跳过，要覆盖加 --force
```

脚本会生成 `data/detail` / `layout` JSON 并更新首页卡片；详情页统一由根 `detail.html?id=<kind>/<slug>` 渲染，不再生成每篇独立 HTML。仅需 Python 标准库。
可用版式一览见 `assets/layout/STYLE-CATALOG.md`（图廊、图文混排、段间衔接与选用速查）。
支持 Notion 的标题、**嵌套列表**（按缩进层级生成合法 `<ol>/<ul>` 嵌套）、引用、行内粗体/斜体/删除线/行内代码，以及**代码块**（转成带深色背景和语言角标的 `<pre>`，完整保留内部换行）；图片走 Notion 代理下载，S3 直链会 AccessDenied。
注意：机器转换的正文建议打开 `assets/data/detail/<kind>/<slug>.json` 复核标题分层、图片 `alt` 与断句。自动摘要取首个纯文本段落并跳过列表/代码；若开头是小标题或列表，摘要会留空，建议用 `--summary` 显式指定。

## 公众号取材

`scripts/fetch-weixin-sources.py` 按 `sources/weixin-sources.md` 的清单与 `sources/.private/mp.weixin.qq.com_cookies.json` 拉取公众号正文，结果写入 `assets/media/.fetch-cache/weixin-full.json`（Cookie 与抓取缓存均已 gitignore，不随仓库发布）。也可用 `--sources` / `--cookie` 或环境变量 `WEIXIN_SOURCES` / `WEIXIN_COOKIE_FILE` 覆盖。

## 发布

```bash
git add -A && git commit -m "…" && git push origin main
```