# Shawn · 个人站点

静态页，托管于 GitHub Pages。

| 页面 | 线上 |
|------|------|
| 首页 | https://biggerthan1102.github.io/ |
| 简历 | https://biggerthan1102.github.io/resume.html |
| 全部作品 | https://biggerthan1102.github.io/other.html |
| 工具与笔记 | https://biggerthan1102.github.io/docs.html |

联系：`biggerthan1102@gmail.com`（站内仅展示文字，无 mailto）。简历经历段划入视口后展示说明与截图；`/works/` 会跳转到简历 `#experience`。

## 本地预览

```bash
./serve.sh
# 默认 http://127.0.0.1:8790/
# 换端口: ./serve.sh 3000
```

浏览器打开终端里打印的地址。改 `*.html` / `assets/site.css` 后刷新即可，**无需 build**。

本地预览时右下角显示 **dev** + `site.js` / `site.css` 最近修改时间（HEAD 请求，刷新即更新）；`*.github.io` 线上不显示。若仍像旧版脚本，对页面 **强制刷新** 一次以拉新 `site.js`。

## 发布

```bash
git add -A && git commit -m "…" && git push origin main
```