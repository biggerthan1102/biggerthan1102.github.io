/** 详情页注入与首页一致的侧栏壳（#wrapper / #sidebar / #main），正文落在 .detail-article */
(function () {
  document.documentElement.classList.add("sol-no-loader");
  document.body.classList.add("loaded");
  document.getElementById("loader")?.remove();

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
          <li><a href="/#more-works" class="sol-nav-home">更多作品</a></li>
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

  document.body.appendChild(wrapper);

  const scripts = ["assets/solosuter/js/plugins-site.js", "assets/solosuter/js/scripts-site.js"];

  scripts.forEach((src) => {
    if (document.querySelector(`script[src*="${src.split("/").pop()}"]`)) return;
    const s = document.createElement("script");
    s.src = src;
    s.defer = true;
    document.body.appendChild(s);
  });
})();