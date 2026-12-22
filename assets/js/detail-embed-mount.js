/** 详情壳 + 侧栏（detail-chrome）内嵌 iframe：侧栏高亮、撑满剩余视口、延迟挂载 src */
(function () {
  const body = document.body;
  const kind = body.dataset.detailKind;
  const navMap = { featured: "/#featured", more: "/#more-works" };
  const want = navMap[kind];
  if (want) {
    document.querySelectorAll("#sidebar .navbar a.sol-nav-home").forEach((a) => {
      a.classList.toggle("is-active", a.getAttribute("href") === want);
    });
  }

  const shell = document.querySelector(".detail-shell--embed");
  const viewport = document.querySelector(".detail-embed-viewport");
  const frame = document.querySelector(".detail-embed__frame");

  function viewportChromeBelow() {
    if (!shell) return 20;
    let below = 16;
    shell.querySelectorAll(".detail-embed-help, .detail-embed-toolbar").forEach((el) => {
      const st = getComputedStyle(el);
      below +=
        el.offsetHeight + (parseFloat(st.marginTop) || 0) + (parseFloat(st.marginBottom) || 0);
    });
    const wrap = shell.closest(".detail-article-wrap");
    if (wrap) below += parseFloat(getComputedStyle(wrap).paddingBottom) || 0;
    return below;
  }

  function sizeEmbedViewport() {
    if (!viewport) return;
    const vv = window.visualViewport;
    const vh = vv ? vv.height : window.innerHeight;
    const vTop = viewport.getBoundingClientRect().top;
    const below = viewportChromeBelow();
    const h = Math.max(320, Math.floor(vh - vTop - below));
    viewport.style.height = `${h}px`;
    viewport.style.minHeight = `${h}px`;
  }

  function scheduleMeasure() {
    sizeEmbedViewport();
    requestAnimationFrame(sizeEmbedViewport);
    window.setTimeout(sizeEmbedViewport, 50);
    window.setTimeout(sizeEmbedViewport, 200);
    window.setTimeout(sizeEmbedViewport, 600);
    window.setTimeout(sizeEmbedViewport, 1200);
  }

  scheduleMeasure();
  window.addEventListener("resize", sizeEmbedViewport);
  window.addEventListener("orientationchange", scheduleMeasure);
  window.visualViewport?.addEventListener("resize", sizeEmbedViewport);
  window.visualViewport?.addEventListener("scroll", sizeEmbedViewport);
  document.querySelector(".detail-embed-help")?.addEventListener("toggle", scheduleMeasure);
  window.addEventListener("load", scheduleMeasure, { once: true });

  if (!frame) return;
  const url = frame.getAttribute("data-embed-src");
  if (!url) return;

  let mounted = false;
  function mount() {
    if (mounted) return;
    mounted = true;
    frame.setAttribute("src", url);
    scheduleMeasure();
  }

  if (document.readyState === "complete") {
    requestAnimationFrame(mount);
  } else {
    window.addEventListener("load", () => requestAnimationFrame(mount), { once: true });
    window.setTimeout(mount, 400);
  }
})();