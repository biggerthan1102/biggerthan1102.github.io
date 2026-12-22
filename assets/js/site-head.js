/** 硬刷新 / 返回缓存：无 hash 时从顶部开始（等同重新打开页面） */
(function () {
  const killLoader = document.createElement("style");
  killLoader.id = "sol-loader-off";
  killLoader.textContent =
    "html.sol-no-loader #loader,#loader,#loader::before,#loader::after,#loader_bar{display:none!important;opacity:0!important;animation:none!important;visibility:hidden!important;height:0!important;max-height:0!important}";
  document.head.appendChild(killLoader);
  document.documentElement.classList.add("sol-no-loader");

  function stripLoader() {
    document.documentElement.classList.add("sol-no-loader");
    const loader = document.getElementById("loader");
    if (loader) loader.remove();
    if (document.body) document.body.classList.add("loaded");
  }
  if (document.body) stripLoader();
  else document.addEventListener("DOMContentLoaded", stripLoader, { once: true });

  if ("scrollRestoration" in history) {
    history.scrollRestoration = "manual";
  }
  function topUnlessHash() {
    if (location.hash) return;
    try {
      if (sessionStorage.getItem("homeReturnHash")) return;
    } catch (_) {}
    window.scrollTo(0, 0);
    const se = document.scrollingElement || document.documentElement;
    if (se) se.scrollTop = 0;
    if (document.body) document.body.scrollTop = 0;
  }
  topUnlessHash();
  window.addEventListener("pageshow", () => {
    stripLoader();
    if (!location.hash) topUnlessHash();
  });
  window.addEventListener("load", () => {
    requestAnimationFrame(() => {
      requestAnimationFrame(topUnlessHash);
    });
  });
})();