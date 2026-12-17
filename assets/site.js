(function () {
  const DEV_BADGE_LABEL = "dev";
  const REDUCE_MOTION = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const PAGE_FX_KEY = "sitePageFx";
  const INTRO_FROM_KEY = "siteIntroFrom";
  /** 仅本次载入：由 page-fx 跳转而来则跳过顶栏 intro（读后即删，避免整 session 顶栏永不播） */
  const TOPBAR_SKIP_INTRO_ONCE_KEY = "siteTopbarSkipIntroOnce";

  try {
    if (sessionStorage.getItem(TOPBAR_SKIP_INTRO_ONCE_KEY) === "1") {
      document.body.classList.add("topbar-stable");
      sessionStorage.removeItem(TOPBAR_SKIP_INTRO_ONCE_KEY);
    }
  } catch (_) {}
  /** 主导航页顺序：页间入场 intro 按 |Δindex| 加延迟；新入口页在此补一项并加 `page-*` body class */
  const MAIN_PAGE_ORDER = { home: 0, resume: 1, other: 2, docs: 3 };
  /** 页间：淡入已在 `page-is-ready` 完成，勿再叠一整段 PAGE_FX_IN */
  const CROSS_INTRO_GAP_MS = 100;
  const LEAVE_NAV_MS = 520;
  const NAV_INDICATOR_LEAD_MS = 260;
  const NAV_INDICATOR_AT_KEY = "siteNavIndicatorAt";
  const root = document.documentElement;
  const isHome = document.body.classList.contains("page-home");
  const isResume = document.body.classList.contains("page-resume");
  const isPortfolioResume =
    isResume && document.body.classList.contains("page-resume--portfolio");

  function isLocalDevHost() {
    const host = location.hostname;
    if (host === "localhost" || host === "127.0.0.1" || host === "[::1]") return true;
    return host.endsWith(".local");
  }

  function assetBaseUrl() {
    const script = document.querySelector('script[src*="site.js"]');
    if (script?.src) return script.src.replace(/site\.js(\?.*)?$/i, "");
    return new URL("assets/", location.href).href;
  }

  async function fetchAssetMtimeMs(relativeName) {
    try {
      const url = new URL(relativeName, assetBaseUrl()).href;
      const res = await fetch(url, { method: "HEAD", cache: "no-store" });
      if (!res.ok) return 0;
      const lm = res.headers.get("Last-Modified");
      return lm ? Date.parse(lm) : 0;
    } catch {
      return 0;
    }
  }

  function formatBadgeTime(ms) {
    if (!ms) return "";
    const d = new Date(ms);
    const p = (n) => String(n).padStart(2, "0");
    return `${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
  }

  async function showDevBuildBadge() {
    if (!isLocalDevHost()) return;
    const [jsMs, cssMs] = await Promise.all([
      fetchAssetMtimeMs("site.js"),
      fetchAssetMtimeMs("site.css"),
    ]);
    const stamp = formatBadgeTime(Math.max(jsMs, cssMs));
    const text = stamp ? `${DEV_BADGE_LABEL} ${stamp}` : DEV_BADGE_LABEL;

    let el = document.querySelector(".dev-build-badge");
    if (!el) {
      el = document.createElement("div");
      el.className = "dev-build-badge";
      el.setAttribute("role", "status");
      document.body.appendChild(el);
    }
    el.textContent = text;
  }

  function settleReady() {
    root.classList.remove("page-is-leaving", "page-is-entering");
    root.classList.add("page-is-ready");
  }

  if (!root.classList.contains("page-is-ready") && !root.classList.contains("page-is-entering")) {
    settleReady();
  }

  window.addEventListener("pageshow", (e) => {
    if (e.persisted) settleReady();
  });

  window.addEventListener("pagehide", () => {
    if (root.classList.contains("page-is-leaving")) settleReady();
  });

  function warmPage(url) {
    fetch(url, { credentials: "same-origin", priority: "low" }).catch(() => {});
  }

  if (!REDUCE_MOTION) {
    if (isHome) {
      ["resume.html", "other.html", "docs.html"].forEach((p) => warmPage(p));
    } else {
      warmPage("index.html");
    }
  }

  function prefetchUrl(href) {
    try {
      const url = new URL(href, location.href);
      if (url.origin !== location.origin) return;
      const link = document.createElement("link");
      link.rel = "prefetch";
      link.href = url.pathname + url.search;
      document.head.appendChild(link);
      warmPage(url.pathname + url.search);
    } catch (_) {}
  }

  function getBodyPageId() {
    const b = document.body.classList;
    if (b.contains("page-home")) return "home";
    if (b.contains("page-resume")) return "resume";
    if (b.contains("page-other")) return "other";
    if (b.contains("page-docs")) return "docs";
    return null;
  }

  function consumeCrossPageIntroDelay() {
    try {
      const from = sessionStorage.getItem(INTRO_FROM_KEY);
      sessionStorage.removeItem(INTRO_FROM_KEY);
      if (!from) return 0;
      const to = getBodyPageId();
      if (!to || from === to) return 0;
      const ai = MAIN_PAGE_ORDER[from];
      const bi = MAIN_PAGE_ORDER[to];
      if (ai === undefined || bi === undefined) {
        return CROSS_INTRO_GAP_MS;
      }
      return CROSS_INTRO_GAP_MS + Math.abs(bi - ai) * 40;
    } catch {
      return 0;
    }
  }

  function navigateWithFx(url) {
    if (REDUCE_MOTION) {
      location.assign(url);
      return;
    }
    root.classList.remove("page-is-entering", "page-is-ready");
    root.classList.add("page-is-leaving");
    const stage = document.querySelector(".site-stage");
    if (stage) void stage.offsetHeight;

    let done = false;
    const go = () => {
      if (done) return;
      done = true;
      sessionStorage.setItem(PAGE_FX_KEY, "1");
      sessionStorage.setItem(TOPBAR_SKIP_INTRO_ONCE_KEY, "1");
      const from = getBodyPageId();
      if (from) sessionStorage.setItem(INTRO_FROM_KEY, from);
      location.assign(url);
    };
    window.setTimeout(go, LEAVE_NAV_MS);
  }

  function normalizePathname(pathname) {
    if (!pathname || pathname === "/") return "/";
    const lower = pathname.toLowerCase();
    if (lower.endsWith("/index.html")) {
      const base = pathname.slice(0, -"/index.html".length);
      return base === "" ? "/" : `${base}/`;
    }
    return pathname.endsWith("/") ? pathname : `${pathname}/`;
  }

  function isHomePathname(pathname) {
    return normalizePathname(pathname) === "/";
  }

  function isResumePathname(pathname) {
    const p = normalizePathname(pathname).toLowerCase();
    return p.endsWith("/resume.html/") || p === "resume.html/";
  }

  function findMainNavLinkForHref(href) {
    const nav = document.querySelector(".topbar .nav");
    if (!nav) return null;
    try {
      const target = new URL(href, location.href);
      const want = normalizePathname(target.pathname);
      for (const a of nav.querySelectorAll("a.nav-link")) {
        const u = new URL(a.href, location.href);
        if (normalizePathname(u.pathname) === want) return a;
      }
      if (/\/works\//.test(want)) {
        return (
          nav.querySelector('a[href*="other.html"]') ||
          nav.querySelector('a[href$="other.html"]')
        );
      }
    } catch (_) {}
    return null;
  }

  let navIndicatorEl = null;

  function ensureNavIndicator() {
    const nav = document.querySelector(".topbar .nav");
    if (!nav || REDUCE_MOTION) return null;
    if (!navIndicatorEl || navIndicatorEl.parentElement !== nav) {
      navIndicatorEl = nav.querySelector(".nav-indicator");
    }
    if (!navIndicatorEl) {
      navIndicatorEl = document.createElement("span");
      navIndicatorEl.className = "nav-indicator";
      navIndicatorEl.setAttribute("aria-hidden", "true");
      nav.appendChild(navIndicatorEl);
    }
    return navIndicatorEl;
  }

  function layoutNavIndicator(activeLink, instant) {
    const indicator = ensureNavIndicator();
    if (!indicator || !activeLink) return;
    if (instant) indicator.classList.add("nav-indicator--instant");
    const left = activeLink.offsetLeft;
    const width = activeLink.offsetWidth;
    indicator.style.width = `${width}px`;
    indicator.style.transform = `translateX(${left}px)`;
    if (instant) {
      void indicator.offsetWidth;
      indicator.classList.remove("nav-indicator--instant");
    }
  }

  function syncNavIndicatorFromDom(instant) {
    const nav = document.querySelector(".topbar .nav");
    if (!nav) return;
    const active = nav.querySelector("a.nav-link.is-active");
    if (!active) return;
    ensureNavIndicator();
    layoutNavIndicator(active, instant);
  }

  function scheduleNavIndicatorSync(instant) {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => syncNavIndicatorFromDom(instant));
    });
  }

  function setMainNavActive(targetLink) {
    const nav = document.querySelector(".topbar .nav");
    if (!nav || !targetLink) return;
    nav.querySelectorAll("a.nav-link").forEach((a) => a.classList.remove("is-active"));
    targetLink.classList.add("is-active");
    try {
      const p = normalizePathname(new URL(targetLink.href, location.href).pathname);
      sessionStorage.setItem(NAV_INDICATOR_AT_KEY, p);
    } catch (_) {}
    scheduleNavIndicatorSync(false);
  }

  function initNavActiveFromPath() {
    const nav = document.querySelector(".topbar .nav");
    if (!nav) return;
    const here = normalizePathname(location.pathname);
    nav.querySelectorAll("a").forEach((a) => a.classList.add("nav-link"));
    let match = null;
    nav.querySelectorAll("a.nav-link").forEach((a) => {
      try {
        const p = normalizePathname(new URL(a.href, location.href).pathname);
        if (p === here) match = a;
      } catch (_) {}
    });
    if (!match && /\/works\//.test(here)) {
      match =
        nav.querySelector('a[href*="other.html"]') ||
        nav.querySelector('a[href$="other.html"]');
    }
    if (!match) return;
    nav.querySelectorAll("a.nav-link").forEach((a) => a.classList.remove("is-active"));
    match.classList.add("is-active");
  }

  function initNavIndicator() {
    const nav = document.querySelector(".topbar .nav");
    if (!nav) return;
    let instant = true;
    try {
      const at = sessionStorage.getItem(NAV_INDICATOR_AT_KEY);
      const active = nav.querySelector("a.nav-link.is-active");
      if (at && active) {
        const here = normalizePathname(new URL(active.href, location.href).pathname);
        if (at === here) {
          sessionStorage.removeItem(NAV_INDICATOR_AT_KEY);
          instant = true;
        }
      }
    } catch (_) {}
    scheduleNavIndicatorSync(instant);
  }

  window.addEventListener("resize", () => scheduleNavIndicatorSync(true));

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => scheduleNavIndicatorSync(true));
  }
  window.addEventListener("load", () => scheduleNavIndicatorSync(true), { once: true });
  initNavActiveFromPath();
  initNavIndicator();

  function samePageLink(link) {
    try {
      const target = new URL(link.href, location.href);
      if (target.origin !== location.origin) return false;
      if (normalizePathname(target.pathname) !== normalizePathname(location.pathname)) return false;
      if (target.search !== location.search) return false;
      if (target.hash && target.hash !== location.hash) return false;
      return true;
    } catch {
      return false;
    }
  }

  const boundNavLinks = new Set();

  function escHtml(text) {
    return String(text)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function bindPageFxLinks(scope) {
    const root = scope || document;
    root.querySelectorAll(".topbar a[href], a.page-fx[href]").forEach((link) => {
      if (boundNavLinks.has(link)) return;
      boundNavLinks.add(link);
      link.addEventListener("mouseenter", () => prefetchUrl(link.href), { passive: true });
      link.addEventListener("focus", () => prefetchUrl(link.href), { passive: true });
      link.addEventListener("click", (e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        const url = link.getAttribute("href");
        if (!url || url === "#") return;
        if (samePageLink(link)) {
          e.preventDefault();
          return;
        }
        if (!link.classList.contains("page-fx")) return;
        e.preventDefault();
        const mainNavLink = findMainNavLinkForHref(link.href);
        if (mainNavLink && !REDUCE_MOTION) {
          setMainNavActive(mainNavLink);
          window.setTimeout(() => navigateWithFx(link.href), NAV_INDICATOR_LEAD_MS);
          return;
        }
        navigateWithFx(link.href);
      });
    });
  }

  function renderWorkCatalogItem(item) {
    const kind = item && item.kind === "external" ? "external" : "page";
    const href = item && item.href ? String(item.href) : "#";
    const title = item && item.title ? String(item.title) : "未命名";
    const summary = item && item.summary ? String(item.summary) : "";
    const icon = item && item.icon ? String(item.icon) : "·";
    const tag =
      item && item.tag
        ? String(item.tag)
        : kind === "external"
          ? "外链"
          : "阅读说明";
    const fxClass = kind === "page" ? " page-fx" : "";
    const externalClass = kind === "external" ? " entry-card--external" : "";
    const externalAttrs =
      kind === "external" ? ' target="_blank" rel="noopener noreferrer"' : "";
    return `<a class="entry-card entry-card--work${fxClass}${externalClass}" href="${escHtml(href)}"${externalAttrs}>
        <span class="entry-icon" aria-hidden="true">${escHtml(icon)}</span>
        <h3>${escHtml(title)}</h3>
        <p>${escHtml(summary)}</p>
        <span class="entry-tag">${escHtml(tag)}</span>
      </a>`;
  }

  function renderWorkProjectCard(item) {
    const title = item && item.title ? String(item.title) : "未命名";
    const summary = item && item.summary ? String(item.summary) : "";
    const tag = item && item.tag ? String(item.tag) : "工作作品";
    const img = item && item.image ? String(item.image) : "";
    const imgHtml = img
      ? `<img class="work-project-thumb" src="${escHtml(img)}" alt="" loading="lazy" />`
      : "";
    return `<article class="entry-card entry-card--work entry-card--work-project entry-card--static" aria-label="${escHtml(title)}">
      ${imgHtml}
      <h3>${escHtml(title)}</h3>
      <p>${escHtml(summary)}</p>
      <span class="entry-tag">${escHtml(tag)}</span>
    </article>`;
  }

  async function initWorksCatalog() {
    const mounts = document.querySelectorAll("[data-works-catalog]");
    if (!mounts.length) return;
    const catalogPath =
      mounts[0].getAttribute("data-works-catalog") || "works/catalog.json";
    try {
      const res = await fetch(catalogPath, { cache: "no-store" });
      if (!res.ok) throw new Error(String(res.status));
      const data = await res.json();
      mounts.forEach((mount) => {
        const section = mount.getAttribute("data-works-section") || "all";
        let html = "";
        if (section === "work" || section === "all") {
          const work = Array.isArray(data.workProjects) ? data.workProjects : [];
          if (section === "work") {
            html = work.length
              ? work.map(renderWorkProjectCard).join("")
              : '<p class="section-hint">暂无工作作品条目。</p>';
          }
        }
        if (section === "side") {
          const side = Array.isArray(data.sideProjects)
            ? data.sideProjects
            : Array.isArray(data.items)
              ? data.items
              : [];
          html = side.length
            ? side.map(renderWorkCatalogItem).join("")
            : '<p class="section-hint">暂无开源与侧项。</p>';
        }
        if (section === "all") {
          const side = Array.isArray(data.sideProjects)
            ? data.sideProjects
            : Array.isArray(data.items)
              ? data.items
              : [];
          const work = Array.isArray(data.workProjects) ? data.workProjects : [];
          html = [...work.map(renderWorkProjectCard), ...side.map(renderWorkCatalogItem)].join("");
        }
        mount.innerHTML = html;
        bindPageFxLinks(mount);
      });
    } catch {
      mounts.forEach((mount) => {
        mount.innerHTML =
          '<p class="section-hint works-catalog-error">作品列表加载失败，请确认 <code>works/catalog.json</code> 存在并刷新。</p>';
      });
    }
  }

  bindPageFxLinks(document);

  document.querySelectorAll(".resume-jump__chip").forEach((link) => {
    link.addEventListener("click", (e) => {
      const hash = link.getAttribute("href");
      if (!hash || hash.charAt(0) !== "#") return;
      const target = document.querySelector(hash);
      if (!target) return;
      e.preventDefault();
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
      if (typeof target.focus === "function") {
        target.focus({ preventScroll: true });
      }
    });
  });

  document.querySelectorAll(".contact-copy").forEach((btn) => {
    const hint = btn.parentElement?.querySelector(".contact-copy-hint");
    const text = btn.dataset.copy || "";
    btn.addEventListener("click", async () => {
      if (!text) return;
      try {
        await navigator.clipboard.writeText(text);
        if (hint) {
          hint.textContent = "已复制到剪贴板";
          setTimeout(() => {
            hint.textContent = "";
          }, 2200);
        }
        btn.classList.add("is-copied");
        setTimeout(() => btn.classList.remove("is-copied"), 2200);
      } catch {
        if (hint) hint.textContent = "请手动选择复制";
      }
    });
  });

  const HOVER_MEDIA = "(hover: hover) and (pointer: fine)";

  function setShotOpen(btn, panel, open) {
    panel.classList.toggle("is-open", open);
    if (!btn) return;
    btn.setAttribute("aria-expanded", open ? "true" : "false");
    btn.textContent = open ? "收起界面" : "查看产品界面";
  }

  document.querySelectorAll(".shot-toggle").forEach((btn) => {
    const panel = document.getElementById(btn.dataset.target);
    if (!panel) return;

    btn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      setShotOpen(btn, panel, !panel.classList.contains("is-open"));
    });
  });

  function syncShotsForCard(card, open) {
    if (!card?.hasAttribute("data-has-shots")) return;
    const panel = card.querySelector(".shot-panel.has-shots");
    const btn = card.querySelector(".shot-toggle");
    if (!panel) return;
    const useAuto =
      open && !REDUCE_MOTION && window.matchMedia(HOVER_MEDIA).matches;
    if (useAuto) {
      setShotOpen(btn, panel, true);
    } else if (!open) {
      setShotOpen(btn, panel, false);
    }
  }

  function nodeInViewport(node) {
    const r = node.getBoundingClientRect();
    return r.top < window.innerHeight * 0.92 && r.bottom > 0;
  }

  function revealExpNode(node) {
    node.classList.add("is-inview");
  }

  function initExpScrollReveal() {
    const root = document.querySelector(".exp-timeline");
    if (!root) return;
    const nodes = [...root.querySelectorAll(".exp-node")];
    if (!nodes.length) return;

    if (REDUCE_MOTION) {
      nodes.forEach(revealExpNode);
      return;
    }

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          revealExpNode(entry.target);
          io.unobserve(entry.target);
        });
      },
      { root: null, rootMargin: "0px 0px -4% 0px", threshold: 0.08 }
    );

    nodes.forEach((node, index) => {
      node.style.setProperty("--reveal-delay", `${Math.min(index * 0.08, 0.32)}s`);
      if (nodeInViewport(node)) {
        revealExpNode(node);
        return;
      }
      io.observe(node);
    });
  }

  function initResumeReveal() {
    if (!isPortfolioResume) return;
    const blocks = document.querySelectorAll(".rs-reveal, .sol-reveal");
    if (!blocks.length) return;

    const wire = () => {
      if (REDUCE_MOTION) {
        blocks.forEach((el) => el.classList.add("is-inview"));
        return;
      }
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add("is-inview");
            io.unobserve(entry.target);
          });
        },
        { root: null, rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
      );
      blocks.forEach((el, index) => {
        el.style.setProperty("--reveal-delay", `${Math.min(index * 0.06, 0.36)}s`);
        if (nodeInViewport(el)) {
          el.classList.add("is-inview");
          return;
        }
        io.observe(el);
      });
    };

    if (document.body.classList.contains("sol-intro-done")) {
      wire();
      return;
    }
    const wait = window.setInterval(() => {
      if (document.body.classList.contains("sol-intro-done")) {
        window.clearInterval(wait);
        wire();
      }
    }, 40);
    window.setTimeout(() => {
      window.clearInterval(wait);
      wire();
    }, 2400);
  }

  function initSolSidebar() {
    if (!isPortfolioResume) return;
    const sidebar = document.getElementById("sol-sidebar");
    const openBtn = document.querySelector(".sol-menu-open");
    const closeBtn = document.querySelector(".sol-sidebar__close");
    if (!sidebar || !openBtn) return;

    const setOpen = (open) => {
      document.body.classList.toggle("sol-sidebar-open", open);
      openBtn.setAttribute("aria-expanded", open ? "true" : "false");
    };

    openBtn.addEventListener("click", () => setOpen(true));
    closeBtn?.addEventListener("click", () => setOpen(false));
    sidebar.querySelectorAll('a[href^="#"]').forEach((link) => {
      link.addEventListener("click", () => setOpen(false));
    });

    const navLinks = [...sidebar.querySelectorAll(".sol-sidebar__link[data-sol-nav]")];
    const sections = navLinks
      .map((link) => {
        const id = link.getAttribute("data-sol-nav");
        const el = id ? document.getElementById(id) : null;
        return el ? { id, el, link } : null;
      })
      .filter(Boolean);
    if (!sections.length) return;

    let activeId = sections[0].id;
    const setActive = (id) => {
      if (id === activeId) return;
      activeId = id;
      navLinks.forEach((a) => {
        a.classList.toggle("is-active", a.getAttribute("data-sol-nav") === id);
      });
    };

    if (REDUCE_MOTION) {
      setActive(activeId);
      return;
    }

    const spy = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target?.id) setActive(visible[0].target.id);
      },
      { root: null, rootMargin: "-35% 0px -55% 0px", threshold: [0, 0.12, 0.35] }
    );
    sections.forEach(({ el }) => spy.observe(el));
    setActive(activeId);
  }

  initExpScrollReveal();
  initResumeReveal();
  initSolSidebar();

  const SKILL_CHIP_TONES = [
    { bg: "rgba(255, 107, 74, 0.14)", border: "rgba(255, 120, 90, 0.38)", ink: "rgba(255, 220, 210, 0.92)" },
    { bg: "rgba(120, 175, 255, 0.13)", border: "rgba(140, 185, 255, 0.36)", ink: "rgba(215, 228, 255, 0.9)" },
    { bg: "rgba(130, 220, 170, 0.12)", border: "rgba(150, 230, 185, 0.34)", ink: "rgba(210, 245, 225, 0.9)" },
    { bg: "rgba(200, 160, 255, 0.12)", border: "rgba(210, 175, 255, 0.34)", ink: "rgba(235, 225, 255, 0.9)" },
    { bg: "rgba(255, 195, 120, 0.12)", border: "rgba(255, 205, 140, 0.34)", ink: "rgba(255, 235, 210, 0.9)" },
    { bg: "rgba(120, 210, 220, 0.11)", border: "rgba(140, 220, 230, 0.33)", ink: "rgba(210, 242, 245, 0.9)" },
    { bg: "rgba(255, 150, 185, 0.11)", border: "rgba(255, 165, 195, 0.33)", ink: "rgba(255, 225, 235, 0.9)" },
    { bg: "rgba(190, 200, 220, 0.1)", border: "rgba(205, 215, 235, 0.32)", ink: "rgba(225, 230, 240, 0.88)" },
  ];

  function hashSkillLabel(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function applySkillChipTone(chip) {
    const label = (chip.textContent || "").trim();
    const tone = SKILL_CHIP_TONES[hashSkillLabel(label) % SKILL_CHIP_TONES.length];
    chip.style.setProperty("--chip-bg", tone.bg);
    chip.style.setProperty("--chip-border", tone.border);
    chip.style.setProperty("--chip-ink", tone.ink);
  }

  function initSkillCloud() {
    const root = document.querySelector("[data-skill-cloud]");
    if (!root) return;
    root.querySelectorAll(".skill-chip").forEach((chip) => {
      applySkillChipTone(chip);
      if (REDUCE_MOTION) return;
      const dur = 4.2 + Math.random() * 3.6;
      const delay = -(Math.random() * dur);
      const lift = -3 - Math.random() * 4;
      chip.style.setProperty("--chip-dur", `${dur.toFixed(2)}s`);
      chip.style.setProperty("--chip-delay", `${delay.toFixed(2)}s`);
      chip.style.setProperty("--chip-lift", `${lift.toFixed(1)}px`);
    });
  }

  initSkillCloud();

  function runPageIntro(opts) {
    if (REDUCE_MOTION || !opts.enabled) return;
    const body = document.body;
    const crossDelay = consumeCrossPageIntroDelay();

    const finish = () => {
      body.classList.add(opts.doneClass);
      scheduleNavIndicatorSync(true);
    };

    const kick = () => {
      body.classList.add(opts.runClass);
      window.setTimeout(finish, opts.durationMs);
    };

    const scheduleKick = (baseMs) => {
      window.setTimeout(kick, baseMs + crossDelay);
    };

    if (root.classList.contains("page-is-entering")) {
      const obs = new MutationObserver(() => {
        if (root.classList.contains("page-is-ready")) {
          obs.disconnect();
          scheduleKick(60);
        }
      });
      obs.observe(root, { attributes: true, attributeFilter: ["class"] });
      window.setTimeout(() => scheduleKick(0), opts.enterFallbackMs);
      return;
    }

    requestAnimationFrame(() => {
      requestAnimationFrame(() => scheduleKick(0));
    });
  }

  if (REDUCE_MOTION && isHome) {
    document.body.classList.add("home-intro-done");
  }

  if (REDUCE_MOTION && isResume && !isPortfolioResume) {
    document.body.classList.add("resume-intro-done");
  }

  if (REDUCE_MOTION && isPortfolioResume) {
    document.body.classList.add("sol-intro-done", "resume-intro-done");
  }

  runPageIntro({
    enabled: isHome,
    runClass: "home-intro-run",
    doneClass: "home-intro-done",
    durationMs: 2100,
    enterFallbackMs: 880,
  });

  runPageIntro({
    enabled: isResume && !isPortfolioResume,
    runClass: "resume-intro-run",
    doneClass: "resume-intro-done",
    durationMs: 1950,
    enterFallbackMs: 860,
  });

  runPageIntro({
    enabled: isPortfolioResume,
    runClass: "sol-intro-run",
    doneClass: "sol-intro-done",
    durationMs: 1300,
    enterFallbackMs: 720,
  });

  if (isResume && !isPortfolioResume && !REDUCE_MOTION) {
    window.setTimeout(() => {
      if (!document.body.classList.contains("resume-intro-done")) {
        document.body.classList.add("resume-intro-done");
      }
    }, 3200);
  }

  if (isPortfolioResume && !REDUCE_MOTION) {
    window.setTimeout(() => {
      if (!document.body.classList.contains("sol-intro-done")) {
        document.body.classList.add("sol-intro-done");
      }
      document.body.classList.add("resume-intro-done");
    }, 2200);
  }

  void (async () => {
    await initWorksCatalog();
    void showDevBuildBadge();
  })();
})();