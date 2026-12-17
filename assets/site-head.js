/** 硬刷新 / 返回缓存：无 hash 时从顶部开始（等同重新打开页面） */
(function () {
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
    if (!location.hash) topUnlessHash();
  });
  window.addEventListener("load", () => {
    requestAnimationFrame(() => {
      requestAnimationFrame(topUnlessHash);
    });
  });
})();