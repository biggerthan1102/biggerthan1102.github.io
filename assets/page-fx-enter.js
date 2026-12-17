/** 尽早触发进场（不等待 defer 的 site.js） */
(function () {
  const KEY = "sitePageFx";
  try {
    if (sessionStorage.getItem(KEY) !== "1") return;
    sessionStorage.removeItem(KEY);
    const root = document.documentElement;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      root.classList.add("page-is-ready");
      return;
    }
    if (!root.classList.contains("page-is-entering")) {
      root.classList.add("page-is-entering");
    }
    function reveal() {
      const stage = document.querySelector(".site-stage");
      if (!stage) return;
      void stage.offsetHeight;
      requestAnimationFrame(function () {
        root.classList.remove("page-is-entering");
        root.classList.add("page-is-ready");
      });
    }
    reveal();
  } catch (_) {}
})();