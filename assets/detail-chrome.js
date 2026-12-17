/** 详情页注入与首页一致的侧栏壳（#wrapper / #sidebar / #main），正文落在 .detail-article */
(function () {
  if (document.getElementById("wrapper") || !document.body.classList.contains("page-detail")) return;

  const root = document.getElementById("detail-root");
  if (!root) return;

  const wrapper = document.createElement("div");
  wrapper.id = "wrapper";

  const aside = document.createElement("aside");
  aside.id = "sidebar";
  aside.innerHTML = `
    <div class="sidebar-header sol-sidebar-header--minimal">
      <a href="/" class="underline-animation" aria-label="首页">Shawn</a>
      <a href="javascript:void(0);" role="button" id="sidebar_close" aria-label="关闭菜单">&times;</a>
    </div>
    <div class="sidebar-body">
      <nav class="navbar">
        <ul>
          <li><a href="/#intro" class="sol-nav-home">首页</a></li>
          <li><a href="/#about" class="sol-nav-home">关于</a></li>
          <li><a href="/#services" class="sol-nav-home">服务</a></li>
          <li><a href="/#featured" class="sol-nav-home">代表项目</a></li>
          <li><a href="/#other-works" class="sol-nav-home">其他作品</a></li>
          <li><a href="/#tools-notes" class="sol-nav-home">工具和笔记</a></li>
          <li><a href="/#contact" class="sol-nav-home">联系</a></li>
        </ul>
      </nav>
    </div>`;

  const main = document.createElement("main");
  main.id = "main";
  const header = document.createElement("header");
  header.id = "header";
  header.innerHTML = `<div class="container">
    <a href="javascript:void(0);" role="button" id="hamburger" aria-label="菜单"></a>
  </div>`;

  const articleWrap = document.createElement("div");
  articleWrap.className = "container detail-article-wrap";
  articleWrap.appendChild(root);

  main.appendChild(header);
  main.appendChild(articleWrap);

  wrapper.appendChild(aside);
  wrapper.appendChild(main);

  const loader = document.getElementById("loader");
  if (loader) document.body.insertBefore(wrapper, loader.nextSibling);
  else document.body.appendChild(wrapper);

  if (!document.getElementById("loader")) {
    const ld = document.createElement("div");
    ld.id = "loader";
    ld.innerHTML = '<div id="loader_bar"></div>';
    document.body.prepend(ld);
  }

  const scripts = ["assets/solosuter/js/plugins-site.js", "assets/solosuter/js/scripts-site.js"];
  const base = document.querySelector('script[src*="detail-chrome"]');
  const prefix = base && base.src.includes("/featured/")
    ? "../"
    : base && base.src.includes("/other/")
      ? "../"
      : base && base.src.includes("/notes/")
        ? "../"
        : "";

  scripts.forEach((src) => {
    if (document.querySelector(`script[src*="${src.split("/").pop()}"]`)) return;
    const s = document.createElement("script");
    s.src = prefix + src;
    s.defer = true;
    document.body.appendChild(s);
  });
})();