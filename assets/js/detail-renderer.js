(function () {
  const body = document.body;
  // 统一入口：detail.html?id=<kind>/<slug>；dataset 仅作兼容回退
  const idParam = (new URLSearchParams(location.search).get("id") || "").trim();
  const splitAt = idParam.indexOf("/");
  const kind = splitAt > 0 ? idParam.slice(0, splitAt) : body.dataset.detailKind || "";
  const slug = splitAt > 0 ? idParam.slice(splitAt + 1) : body.dataset.detailSlug || idParam;
  const root = document.getElementById("detail-root");
  if (!kind || !slug || !root) return;

  // 统一入口下把 kind/slug 写回 body，供侧栏锚点高亮等脚本读取
  body.dataset.detailKind = kind;
  body.dataset.detailSlug = slug;

  const ANCHORS = { featured: "/#featured", more: "/#more-works" };

  function detailHref(k, s) {
    return `detail.html?id=${encodeURIComponent(k)}/${encodeURIComponent(s)}`;
  }
  function homeCardsListKey(k) {
    return k === "featured" ? "featured" : "more";
  }
  async function loadHomeCards() {
    try {
      const res = await fetch("assets/data/home-cards.json", { cache: "no-store" });
      if (!res.ok) return null;
      return await res.json();
    } catch {
      return null;
    }
  }

  function detailAssetHref(path) {
    if (!path) return "";
    if (/^(\.\.\/|https?:|\/|assets\/)/.test(path)) return path;
    return `assets/${path}`;
  }

  function renderDetailSiblings(kind, slug, homeCards) {
    const listKey = homeCardsListKey(kind);
    const list = Array.isArray(homeCards?.[listKey]) ? homeCards[listKey] : [];
    const siblings = list.filter((c) => c.slug && c.slug !== slug);
    if (!siblings.length) return null;
    const aside = el("aside", "detail-siblings");
    const head = el("div", "detail-siblings__head");
    const h = el("h2", "detail-siblings__title");
    h.textContent = "更多";
    head.appendChild(h);
    aside.appendChild(head);
    const grid = el("div", "detail-siblings__grid");
    siblings.forEach((card) => {
      const a = document.createElement("a");
      a.className = "detail-siblings__card";
      a.href = detailHref(listKey, card.slug);
      if (card.cover) {
        const img = document.createElement("img");
        img.src = detailAssetHref(card.cover);
        img.alt = "";
        img.loading = "lazy";
        a.appendChild(img);
      }
      const meta = el("div", "detail-siblings__meta");
      if (card.subtitle) {
        const sub = el("span", "detail-siblings__subtitle");
        sub.textContent = card.subtitle;
        meta.appendChild(sub);
      }
      if (card.title) {
        const tit = el("span", "detail-siblings__name");
        tit.textContent = card.title;
        meta.appendChild(tit);
      }
      a.appendChild(meta);
      grid.appendChild(a);
    });
    aside.appendChild(grid);
    return aside;
  }
  let MEDIA_BLOCKS = null;
  let LAYOUT_RULES = null;
  const HERO_PORTRAIT_RATIO_DEFAULT = 1.12;

  async function loadLayoutRules() {
    if (LAYOUT_RULES) return LAYOUT_RULES;
    try {
      const res = await fetch("assets/layout/layout-selection-rules.json", { cache: "no-store" });
      if (res.ok) LAYOUT_RULES = await res.json();
    } catch {
      LAYOUT_RULES = {};
    }
    return LAYOUT_RULES;
  }

  function probeImageAspect(src) {
    return new Promise((resolve) => {
      if (!src) {
        resolve(0);
        return;
      }
      const img = new Image();
      img.onload = () => resolve(img.naturalHeight / Math.max(1, img.naturalWidth));
      img.onerror = () => resolve(0);
      img.src = src;
    });
  }

  async function resolveHeroLayout(data) {
    const layout = { ...(data.layout || { header: "hero-minimal", sectionFlow: "stream" }) };
    const cover = data.meta?.cover;
    if (!cover || layout.header === "hero-minimal") return layout;
    await loadLayoutRules();
    const threshold =
      LAYOUT_RULES?.heroCover?.omitWhenHeightOverWidthGt ?? HERO_PORTRAIT_RATIO_DEFAULT;
    const ratio = await probeImageAspect(cover);
    if (ratio > threshold && (layout.header === "hero-cover" || layout.header === "hero-split")) {
      layout.header = "hero-minimal";
    }
    return layout;
  }

  async function loadMediaBlocks() {
    if (MEDIA_BLOCKS) return MEDIA_BLOCKS;
    try {
      const res = await fetch("assets/layout/media-blocks.json", { cache: "no-store" });
      if (res.ok) MEDIA_BLOCKS = await res.json();
    } catch {
      MEDIA_BLOCKS = { blocks: {} };
    }
    return MEDIA_BLOCKS;
  }

  function el(tag, cls) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    return n;
  }

  function sliceMediaForEntries(allItems, entries) {
    let offset = 0;
    const parts = [];
    (entries || []).forEach((entry) => {
      const n =
        typeof entry.count === "number"
          ? entry.count
          : typeof entry.take === "number"
            ? entry.take
            : Math.max(0, allItems.length - offset);
      if (n <= 0) return;
      const items = allItems.slice(offset, offset + n);
      offset += n;
      if (items.length) parts.push({ layout: entry.layout, items, gap: entry.gap || "md" });
    });
    if (offset < allItems.length && parts.length) {
      const tail = allItems.slice(offset);
      parts.push({ layout: "gallery-grid", items: tail, gap: "md" });
    }
    return parts;
  }

  function buildFigure(m) {
    const fig = document.createElement("figure");
    if (m.tile) fig.dataset.tile = m.tile;
    const img = document.createElement("img");
    img.src = m.src;
    img.alt = m.alt || "";
    img.loading = "lazy";
    fig.appendChild(img);
    return fig;
  }

  function appendMediaStack(parent, stackSpec, allItems, mediaOpts = {}) {
    const wrap = el("div", "detail-media-stack");
    sliceMediaForEntries(allItems, stackSpec).forEach((part) => {
      const seg = el("div", "detail-media-stack__segment");
      if (part.gap) seg.dataset.stackGap = part.gap;
      appendMedia(seg, part.layout, part.items, mediaOpts);
      wrap.appendChild(seg);
    });
    parent.appendChild(wrap);
    return wrap;
  }

  function appendMedia(parent, layout, items, mediaOpts = {}) {
    if (!items || !items.length) return null;
    const spec = (MEDIA_BLOCKS && MEDIA_BLOCKS.blocks && MEDIA_BLOCKS.blocks[layout]) || {};
    const cls = spec.class || layout;

    if (Array.isArray(spec.composite) && spec.composite.length) {
      const wrap = el("div", `detail-media detail-media-${cls} detail-media--composite`);
      sliceMediaForEntries(items, spec.composite).forEach((part) => {
        const seg = el("div", "detail-media__segment");
        if (part.gap) seg.dataset.segmentGap = part.gap;
        appendMedia(seg, part.layout, part.items);
        wrap.appendChild(seg);
      });
      parent.appendChild(wrap);
      return wrap;
    }

    if (cls === "marquee-rows") {
      const mg = el("div", "detail-media detail-media-marquee-rows");
      const rowCount = 3;
      const rows = Array.from({ length: rowCount }, () => el("div", "detail-marquee-row"));
      rows.forEach((r, i) => r.classList.add(i % 2 === 0 ? "detail-marquee-row--ltr" : "detail-marquee-row--rtl"));
      items.forEach((m, i) => {
        const row = rows[i % rowCount];
        row.appendChild(buildFigure(m));
        row.appendChild(buildFigure(m));
      });
      rows.forEach((r) => {
        if (r.childElementCount) mg.appendChild(r);
      });
      parent.appendChild(mg);
      return mg;
    }

    if (cls === "marquee-cols") {
      const mg = el("div", "detail-media detail-media-marquee-cols");
      const colCount = 3;
      const cols = Array.from({ length: colCount }, () => el("div", "detail-marquee-col"));
      cols.forEach((c, i) => c.classList.add(i % 2 === 0 ? "detail-marquee-col--ttb" : "detail-marquee-col--btt"));
      items.forEach((m, i) => {
        const col = cols[i % colCount];
        col.appendChild(buildFigure(m));
        col.appendChild(buildFigure(m));
      });
      cols.forEach((c) => {
        if (c.childElementCount) mg.appendChild(c);
      });
      parent.appendChild(mg);
      return mg;
    }

    const mg = el("div", `detail-media detail-media-${cls}`);
    if (spec.uniform) {
      mg.classList.add("detail-media--uniform");
      const cellRatio = mediaOpts.cellRatio || spec.cellRatio;
      if (cellRatio) mg.style.setProperty("--detail-cell-ratio", cellRatio);
    }
    const wantNative =
      mediaOpts.nativeUniform === true ||
      mediaOpts.nativeUniform === "per-figure" ||
      (mediaOpts.nativeUniform !== false && spec.nativeUniform === "auto");
    if (wantNative) {
      if (mediaOpts.nativeUniform === "per-figure") mg.dataset.nativeUniform = "per-figure";
      else if (mediaOpts.nativeUniform === true) mg.dataset.nativeUniform = "force";
      else mg.dataset.nativeUniform = "auto";
    }
    items.forEach((m) => mg.appendChild(buildFigure(m)));
    parent.appendChild(mg);
    return mg;
  }

  function renderBody(container, sec) {
    const bodyVar = sec.bodyVariant || "prose";
    const b = el("div", `detail-body detail-${bodyVar}`);
    if (!sec.body) {
      if (container) container.appendChild(b);
      return b;
    }

    if (bodyVar === "bullets") {
      b.innerHTML = `<ul>${sec.body
        .split("\n")
        .filter(Boolean)
        .map((line) => `<li>${line.replace(/^[-*]\s*/, "")}</li>`)
        .join("")}</ul>`;
    } else if (bodyVar === "stats-row") {
      const row = el("div", "detail-stats");
      sec.body.split("\n").forEach((line) => {
        const [val, ...rest] = line.split("|");
        if (!val) return;
        const item = el("div", "detail-stats__item");
        const num = el("span", "detail-stats__num");
        num.textContent = val.trim();
        const lab = document.createElement("p");
        lab.textContent = rest.join("|").trim();
        item.appendChild(num);
        item.appendChild(lab);
        row.appendChild(item);
      });
      b.appendChild(row);
    } else {
      // 代码块 <pre> 内部常含空行，先保护其换行，避免被段落切分切断
      const NL = "\u0001";
      const guarded = sec.body.replace(/<pre\b[^>]*>[\s\S]*?<\/pre>/gi, (m) =>
        m.replace(/\n/g, NL));
      guarded.split("\n\n").forEach((p) => {
        let t = p.trim();
        if (!t) return;
        t = t.replace(new RegExp(NL, "g"), "\n");
        if (/^<(ol|ul|table|pre)\b/i.test(t)) {
          const block = document.createElement("div");
          block.className = "detail-body__block";
          block.innerHTML = t;
          b.appendChild(block);
          return;
        }
        const pe = document.createElement("p");
        pe.innerHTML = t;
        b.appendChild(pe);
      });
    }
    if (container) container.appendChild(b);
    return b;
  }

  const DETAIL_LIFT_MAX_WIDTH_PX = 720;
  const DETAIL_LIFT_MAX_VW = 0.82;
  const DETAIL_LIFT_MAX_VH = 0.88;
  const DETAIL_LIFT_MAX_SCALE_UP = 2.75;

  /** 查看器尺寸：带上限；低分辨率公号图允许适度放大到可读尺寸 */
  function computeDetailLiftSize(img) {
    const nw = img.naturalWidth;
    const nh = img.naturalHeight;
    if (!nw || !nh) return null;
    const dpr = window.devicePixelRatio || 1;
    const capW = Math.min(DETAIL_LIFT_MAX_WIDTH_PX, window.innerWidth * DETAIL_LIFT_MAX_VW);
    const capH = window.innerHeight * DETAIL_LIFT_MAX_VH;
    const minW = Math.min(capW, Math.max(360, window.innerWidth * 0.52));
    const minH = Math.min(capH, Math.max(400, window.innerHeight * 0.48));
    let w = nw / dpr;
    let h = nh / dpr;
    const scaleUp = Math.min(
      DETAIL_LIFT_MAX_SCALE_UP,
      Math.max(1, minW / w, minH / h),
    );
    w *= scaleUp;
    h *= scaleUp;
    if (w > capW) {
      w = capW;
      h = (w * nh) / nw;
    }
    if (h > capH) {
      h = capH;
      w = (h * nw) / nh;
    }
    return { w: Math.round(w), h: Math.round(h) };
  }

  function applyDetailLiftMetrics(fig, img) {
    const size = computeDetailLiftSize(img);
    if (!size) return;
    fig.dataset.liftW = String(size.w);
    fig.dataset.liftH = String(size.h);
  }

  function clampLiftSize(w, h, nw, nh) {
    const capW = Math.min(DETAIL_LIFT_MAX_WIDTH_PX, window.innerWidth * DETAIL_LIFT_MAX_VW);
    const capH = window.innerHeight * DETAIL_LIFT_MAX_VH;
    if (w > capW) {
      w = capW;
      h = (w * nh) / nw;
    }
    if (h > capH) {
      h = capH;
      w = (h * nw) / nh;
    }
    return { w: Math.round(w), h: Math.round(h) };
  }

  function viewerTargetRect(thumb) {
    const size = computeDetailLiftSize(thumb);
    if (!size) return null;
    const pad = 16;
    let { w, h } = size;
    let left = Math.round((window.innerWidth - w) / 2);
    let top = Math.round((window.innerHeight - h) / 2);
    left = Math.max(pad, Math.min(left, window.innerWidth - w - pad));
    top = Math.max(pad, Math.min(top, window.innerHeight - h - pad));
    return { w, h, left, top };
  }

  function setViewerFrameRect(frame, rect) {
    frame.style.width = `${Math.round(rect.w)}px`;
    frame.style.height = `${Math.round(rect.h)}px`;
    frame.style.left = `${Math.round(rect.left)}px`;
    frame.style.top = `${Math.round(rect.top)}px`;
  }

  function thumbScreenRect(thumb) {
    const tr = thumb.getBoundingClientRect();
    return { w: tr.width, h: tr.height, left: tr.left, top: tr.top };
  }

  function isViewerFrameGeometryEvent(e, frame) {
    return (
      e.target === frame && (e.propertyName === "width" || e.propertyName === "height" || e.propertyName === "left")
    );
  }

  function lockBodyForViewer() {
    if (document.body.classList.contains("detail-viewer-open")) return;
    ensureDetailViewer.savedScrollY = window.scrollY;
    if (!ensureDetailViewer.onWheelBlock) {
      ensureDetailViewer.onWheelBlock = (e) => {
        if (ensureDetailViewer.el?.classList.contains("is-active")) e.preventDefault();
      };
      ensureDetailViewer.onKeyBlock = (e) => {
        if (!ensureDetailViewer.el?.classList.contains("is-active")) return;
        const blockKeys = [" ", "PageUp", "PageDown", "Home", "End", "ArrowUp", "ArrowDown"];
        if (blockKeys.includes(e.key)) e.preventDefault();
      };
    }
    window.addEventListener("wheel", ensureDetailViewer.onWheelBlock, { passive: false });
    window.addEventListener("touchmove", ensureDetailViewer.onWheelBlock, { passive: false });
    window.addEventListener("keydown", ensureDetailViewer.onKeyBlock);
    document.body.classList.add("detail-viewer-open");
  }

  function unlockBodyForViewer() {
    if (!document.body.classList.contains("detail-viewer-open")) return;
    if (ensureDetailViewer.onWheelBlock) {
      window.removeEventListener("wheel", ensureDetailViewer.onWheelBlock);
      window.removeEventListener("touchmove", ensureDetailViewer.onWheelBlock);
    }
    if (ensureDetailViewer.onKeyBlock) {
      window.removeEventListener("keydown", ensureDetailViewer.onKeyBlock);
    }
    document.body.classList.remove("detail-viewer-open");
  }

  function ensureDetailViewer() {
    if (ensureDetailViewer.el) return ensureDetailViewer.el;
    const root = document.createElement("div");
    root.className = "detail-viewer";
    root.setAttribute("aria-hidden", "true");
    root.innerHTML =
      '<div class="detail-viewer__backdrop" data-viewer-dismiss></div>' +
      '<div class="detail-viewer__frame">' +
      '<button type="button" class="detail-viewer__close" aria-label="关闭">' +
      '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">' +
      '<path fill="currentColor" d="M18.3 5.71a1 1 0 0 0-1.41 0L12 10.59 7.11 5.7A1 1 0 0 0 5.7 7.11L10.59 12 5.7 16.89a1 1 0 1 0 1.41 1.41L12 13.41l4.89 4.89a1 1 0 0 0 1.41-1.41L13.41 12l4.89-4.89a1 1 0 0 0 0-1.4z"/>' +
      "</svg></button><img alt=\"\" /></div>";
    document.body.appendChild(root);
    root.querySelector("[data-viewer-dismiss]").addEventListener("click", () => closeDetailViewer());
    root.querySelector(".detail-viewer__close").addEventListener("click", (e) => {
      e.stopPropagation();
      closeDetailViewer();
    });
    root.querySelector(".detail-viewer__frame").addEventListener("click", (e) => e.stopPropagation());
    ensureDetailViewer.el = root;
    return root;
  }

  function openDetailViewer(fig) {
    const thumb = fig.querySelector(".detail-figure-stack__thumb");
    const target = thumb && viewerTargetRect(thumb);
    if (!thumb || !target) return;
    const existing = ensureDetailViewer.el;
    if (existing?.classList.contains("is-active")) {
      if (existing._owner === fig) {
        closeDetailViewer();
        return;
      }
      existing.classList.remove("is-open");
      existing._owner?.classList.remove("is-viewer-source");
      existing._owner = null;
    }
    const viewer = ensureDetailViewer();
    const frame = viewer.querySelector(".detail-viewer__frame");
    const img = frame.querySelector("img");
    lockBodyForViewer();
    const from = thumbScreenRect(thumb);
    img.src = thumb.currentSrc || thumb.src;
    img.alt = thumb.alt || "";
    viewer._owner = fig;
    viewer.classList.remove("is-open");
    viewer.classList.add("is-active");
    viewer.setAttribute("aria-hidden", "false");
    frame.classList.add("is-morphing");
    frame.style.transition = "none";
    setViewerFrameRect(frame, from);
    void frame.offsetWidth;
    frame.style.transition = "";
    requestAnimationFrame(() => {
      viewer.classList.add("is-open");
      setViewerFrameRect(frame, target);
      const onOpenEnd = (e) => {
        if (!isViewerFrameGeometryEvent(e, frame)) return;
        frame.removeEventListener("transitionend", onOpenEnd);
        frame.classList.remove("is-morphing");
      };
      frame.addEventListener("transitionend", onOpenEnd);
    });
    fig.classList.add("is-viewer-source");
  }

  function closeDetailViewer() {
    const viewer = ensureDetailViewer.el;
    if (!viewer || !viewer.classList.contains("is-active")) return;
    const fig = viewer._owner;
    const thumb = fig?.querySelector(".detail-figure-stack__thumb");
    const frame = viewer.querySelector(".detail-viewer__frame");
    viewer.classList.remove("is-open");
    if (thumb && fig?.isConnected) {
      frame.classList.add("is-morphing");
      setViewerFrameRect(frame, thumbScreenRect(thumb));
      let closed = false;
      const done = (e) => {
        if (e && !isViewerFrameGeometryEvent(e, frame)) return;
        if (closed) return;
        closed = true;
        frame.classList.remove("is-morphing");
        viewer.classList.remove("is-active");
        viewer.setAttribute("aria-hidden", "true");
        unlockBodyForViewer();
        fig?.classList.remove("is-viewer-source");
        viewer._owner = null;
      };
      frame.addEventListener("transitionend", done);
      window.setTimeout(() => done(), 500);
    } else {
      viewer.classList.remove("is-active");
      viewer.setAttribute("aria-hidden", "true");
      unlockBodyForViewer();
      fig?.classList.remove("is-viewer-source");
      viewer._owner = null;
    }
  }

  function initDetailFigureLift(container) {
    if (!container) return;
    const figures = [...container.querySelectorAll(".detail-media figure")];
    figures.forEach((fig) => {
      const img = fig.querySelector("img");
      if (!img || fig.classList.contains("detail-figure-stack")) return;
      fig.classList.add("detail-figure-stack", "detail-figure-lift");
      fig.tabIndex = 0;
      img.classList.add("detail-figure-stack__thumb");
      const bindLiftMetrics = () => {
        const run = () => applyDetailLiftMetrics(fig, img);
        run();
        requestAnimationFrame(() => requestAnimationFrame(run));
      };
      if (img.complete) bindLiftMetrics();
      else img.addEventListener("load", bindLiftMetrics, { once: true });
      if (typeof ResizeObserver !== "undefined") {
        const ro = new ResizeObserver(() => applyDetailLiftMetrics(fig, img));
        ro.observe(img);
      }
    });
    initDetailNativeUniform(container);
    figures.forEach((fig) => {
      fig.addEventListener("click", (e) => {
        if (e.target.closest("a")) return;
        e.preventDefault();
        openDetailViewer(fig);
      });
      fig.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openDetailViewer(fig);
        }
      });
    });
    if (!initDetailFigureLift.viewerKeyBound) {
      initDetailFigureLift.viewerKeyBound = true;
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") closeDetailViewer();
      });
    }
  }

  function initDetailNativeUniform(container) {
    if (!container) return;
    container.querySelectorAll(".detail-media[data-native-uniform]").forEach((mg) => {
      const roots = [...mg.querySelectorAll("figure .detail-figure-stack__thumb, figure > img")];
      if (mg.dataset.nativeUniform === "per-figure") {
        mg.classList.add("detail-media--native-per-figure");
        const applyFig = (img) => {
          const nw = img.naturalWidth;
          const nh = img.naturalHeight;
          if (!nw || !nh) return;
          const fig = img.closest("figure");
          if (!fig) return;
          fig.style.setProperty("--detail-cell-aspect", `${nw} / ${nh}`);
          const thumb = fig.querySelector(".detail-figure-stack__thumb") || img;
          applyDetailLiftMetrics(fig, thumb);
        };
        roots.forEach((img) => {
          if (img.complete) applyFig(img);
          else img.addEventListener("load", () => applyFig(img), { once: true });
        });
        return;
      }
      const probe = () => {
        if (!roots.length) return;
        const sizes = roots
          .map((img) => (img.naturalWidth ? `${img.naturalWidth}x${img.naturalHeight}` : ""))
          .filter(Boolean);
        if (sizes.length !== roots.length) return;
        const uniq = new Set(sizes);
        if (mg.dataset.nativeUniform === "auto" && uniq.size !== 1) return;
        const [nw, nh] = sizes[0].split("x").map(Number);
        if (!nw || !nh) return;
        mg.classList.add("detail-media--native-uniform");
        mg.style.setProperty("--detail-native-ratio", `${nw} / ${nh}`);
        mg.querySelectorAll(".detail-figure-stack").forEach((fig) => {
          const thumb = fig.querySelector(".detail-figure-stack__thumb");
          if (thumb) applyDetailLiftMetrics(fig, thumb);
        });
      };
      roots.forEach((img) => {
        if (img.complete) probe();
        else img.addEventListener("load", probe, { once: true });
      });
    });
  }

  function highlightDetailListNav() {
    const kind = document.body.dataset.detailKind;
    const map = { featured: "/#featured", more: "/#more-works" };
    const want = map[kind];
    if (!want) return;
    document.querySelectorAll("#sidebar .navbar a.sol-nav-home").forEach((a) => {
      a.classList.toggle("is-active", a.getAttribute("href") === want);
    });
  }

  function renderSection(sec, idx, globalFlow) {
    const flow = sec.flowOverride || globalFlow || "stream";
    const wrap = el("section", "detail-section");
    if (sec.id) {
      wrap.id = sec.id;
      wrap.dataset.sectionId = sec.id;
    }
    wrap.dataset.sectionFlow = flow;
    if (sec.sectionGlue) wrap.dataset.sectionGlue = sec.sectionGlue;
    if (sec.sectionJoin) wrap.dataset.sectionJoin = sec.sectionJoin;

    if (flow === "banded" && idx % 2 === 1) wrap.classList.add("detail-section--banded");
    if (flow === "stagger" && idx % 2 === 1) wrap.classList.add("detail-section--stagger");
    if (flow === "masonry") wrap.classList.add("detail-section--masonry");

    const tv = sec.titleVariant || "headline";
    if (sec.title) {
      if (tv === "eyebrow" && sec.eyebrow) {
        const e = el("span", "detail-eyebrow");
        e.textContent = sec.eyebrow;
        wrap.appendChild(e);
      }
      const h = el(tv === "display-serif" ? "h1" : "h2", `detail-title detail-title--${tv}`);
      h.textContent = sec.title;
      wrap.appendChild(h);
    }

    const cl = sec.contentLayout || "default";
    const ml = sec.mediaLayout || "none";
    const stack = Array.isArray(sec.mediaStack) && sec.mediaStack.length ? sec.mediaStack : null;
    const hasMedia = Array.isArray(sec.media) && sec.media.length && (stack || ml !== "none");
    const hasBody = Boolean(sec.body);

    if (sec.layoutRationale) wrap.dataset.layoutRationale = sec.layoutRationale;

    if (cl === "figure-backdrop" && hasMedia && sec.media[0]) {
      const backdrop = el("div", "detail-content detail-content-figure-backdrop");
      const bg = document.createElement("img");
      bg.className = "detail-content-figure-backdrop__img";
      bg.src = sec.media[0].src;
      bg.alt = sec.media[0].alt || "";
      bg.loading = "lazy";
      const shade = el("div", "detail-content-figure-backdrop__shade");
      const copy = el("div", "detail-content-figure-backdrop__copy");
      if (hasBody) copy.appendChild(renderBody(null, sec));
      backdrop.appendChild(bg);
      backdrop.appendChild(shade);
      backdrop.appendChild(copy);
      wrap.appendChild(backdrop);
      if (sec.media.length > 1) appendMedia(wrap, ml === "figure-backdrop" ? "gallery-grid" : ml, sec.media.slice(1));
      return wrap;
    }

    if (cl !== "default" && hasBody && hasMedia) {
      const row = el("div", `detail-content detail-content-${cl}`);
      const bodyEl = renderBody(null, sec);
      const mediaFirst = cl === "split-figure-left" || cl === "stack-figure-top";
      const mediaWrap = el("div", "detail-content__figures");
      const proseWrap = el("div", "detail-content__prose");
      proseWrap.appendChild(bodyEl);
      if (stack) appendMediaStack(mediaWrap, stack, sec.media);
      else appendMedia(mediaWrap, ml, sec.media);
      if (mediaFirst) {
        row.appendChild(mediaWrap);
        row.appendChild(proseWrap);
      } else {
        row.appendChild(proseWrap);
        row.appendChild(mediaWrap);
      }
      wrap.appendChild(row);
      return wrap;
    }

    if (hasBody) renderBody(wrap, sec);
    if (hasMedia) {
      const mediaOpts = {};
      if (sec.mediaNativeUniform === "per-figure") mediaOpts.nativeUniform = "per-figure";
      else if (sec.mediaNativeUniform === true) mediaOpts.nativeUniform = true;
      else       if (sec.mediaNativeUniform === false) mediaOpts.nativeUniform = false;
      if (sec.mediaCellRatio) mediaOpts.cellRatio = sec.mediaCellRatio;
      if (stack) appendMediaStack(wrap, stack, sec.media, mediaOpts);
      else appendMedia(wrap, ml, sec.media, mediaOpts);
    }
    return wrap;
  }

  function renderHero(data) {
    const header = data.layout.header || "hero-minimal";
    const hero = el("header", `detail-hero detail-hero-${header}`);

    if (header === "hero-split" && data.meta.cover) {
      const row = el("div", "detail-hero-split__row");
      const img = document.createElement("img");
      img.className = "detail-hero-split__img";
      img.src = data.meta.cover;
      img.alt = "";
      const col = el("div", "detail-hero-split__copy");
      const h1 = document.createElement("h1");
      h1.textContent = data.meta.title;
      col.appendChild(h1);
      const sum = el("p", "detail-hero__summary");
      sum.textContent = data.meta.summary || "";
      col.appendChild(sum);
      row.appendChild(img);
      row.appendChild(col);
      hero.appendChild(row);
    } else {
      if (data.meta.cover && header !== "hero-minimal") {
        const img = document.createElement("img");
        img.className = "detail-hero__img";
        img.src = data.meta.cover;
        img.alt = "";
        hero.appendChild(img);
      }
      const h1 = document.createElement("h1");
      h1.textContent = data.meta.title;
      hero.appendChild(h1);
      const sum = el("p", "detail-hero__summary");
      sum.textContent = data.meta.summary || "";
      hero.appendChild(sum);
    }

    if (data.meta.tags && data.meta.tags.length) {
      const tags = el("div", "detail-tags");
      data.meta.tags.forEach((t) => {
        const s = el("span", "detail-tags__item");
        s.textContent = t;
        tags.appendChild(s);
      });
      hero.appendChild(tags);
    }
    return hero;
  }

  function mergeLayoutContent(content, layoutDoc) {
    const merged = { ...content, layout: layoutDoc.layout || { header: "hero-minimal", sectionFlow: "stream" } };
    const byId = Object.fromEntries((layoutDoc.sectionsLayout || []).map((s) => [s.id, s]));
    merged.sections = (content.sections || []).map((sec) => {
      const lay = byId[sec.id] || {};
      return {
        ...lay,
        ...sec,
        titleVariant: sec.titleVariant || lay.titleVariant,
        bodyVariant: sec.bodyVariant || lay.bodyVariant,
        mediaLayout: sec.mediaLayout || lay.mediaLayout || "none",
        sectionGlue: sec.sectionGlue || lay.sectionGlue,
        sectionJoin: sec.sectionJoin || lay.sectionJoin,
        contentLayout: sec.contentLayout || lay.contentLayout || "default",
        mediaStack: sec.mediaStack || lay.mediaStack,
        mediaNativeUniform: sec.mediaNativeUniform ?? lay.mediaNativeUniform,
        mediaCellRatio: sec.mediaCellRatio ?? lay.mediaCellRatio,
        layoutRationale: sec.layoutRationale || lay.layoutRationale,
        flowOverride: sec.flowOverride ?? lay.flowOverride,
      };
    });
    return merged;
  }

  async function boot() {
    await Promise.all([loadMediaBlocks(), loadLayoutRules()]);
    const contentUrl = `assets/data/detail/${kind}/${slug}.json`;
    let content;
    try {
      const res = await fetch(contentUrl, { cache: "no-store" });
      if (!res.ok) throw new Error("missing json");
      content = await res.json();
    } catch {
      root.innerHTML = "<p>无法加载详情数据。</p>";
      return;
    }

    let data = content;
    if (content.layoutRef) {
      try {
        const lres = await fetch(content.layoutRef, { cache: "no-store" });
        if (lres.ok) {
          const layoutDoc = await lres.json();
          data = mergeLayoutContent(content, layoutDoc);
        }
      } catch {
        console.warn("detail: layoutRef fetch failed", content.layoutRef);
      }
    } else if (content.layout) {
      data = content;
    }

    document.title = `Shawn · ${data.meta.title}`;

    const shell = el("div", "detail-shell");
    const listAnchor = ANCHORS[kind] || "/";
    body.dataset.detailListAnchor = listAnchor;
    data.layout = await resolveHeroLayout(data);
    shell.appendChild(renderHero(data));

    const flow = (data.layout && data.layout.sectionFlow) || "stream";
    (data.sections || []).forEach((sec, i) => shell.appendChild(renderSection(sec, i, flow)));
    initDetailFigureLift(shell);
    highlightDetailListNav();

    const homeCards = await loadHomeCards();
    const siblings = renderDetailSiblings(kind, slug, homeCards);
    if (siblings) shell.appendChild(siblings);

    if (data.relatedLinks && data.relatedLinks.length) {
      const rel = el("aside", "detail-related");
      const title = document.createElement("strong");
      title.textContent = "延伸阅读";
      rel.appendChild(title);
      const ul = document.createElement("ul");
      data.relatedLinks.forEach((l) => {
        const li = document.createElement("li");
        const a = document.createElement("a");
        a.href = l.href;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        a.textContent = l.label;
        li.appendChild(a);
        ul.appendChild(li);
      });
      rel.appendChild(ul);
      shell.appendChild(rel);
    }

    root.appendChild(shell);
    document.body.classList.add("loaded");
    const hash = location.hash;
    if (hash && hash.length > 1) {
      const target = document.querySelector(hash);
      if (target) {
        requestAnimationFrame(() => {
          target.scrollIntoView({ block: "start", behavior: "auto" });
        });
      }
    }
  }

  boot();
})();