/**
 * Solosuter demo behaviors — 无防盗链跳转，供本站 resume.html 预览/部署。
 * Swiper 来自 plugins.js
 */
(function () {
  const animateEls = document.querySelectorAll("[data-animate]");


  function loading() {
    document.body.classList.add("loaded");
  }

  function inViewport(el, ratio) {
    const top = el.getBoundingClientRect().top;
    const h = window.innerHeight || document.documentElement.clientHeight;
    return top <= h / (ratio || 1.15);
  }

  function scrollAnimation() {
    animateEls.forEach((el) => {
      if (!inViewport(el, 1.15)) return;
      const name = el.dataset.animate || "fade-up";
      el.classList.add(name);
      const delay = el.dataset.animateDelay;
      if (delay) {
        el.style.setProperty("animation-delay", delay);
        el.style.setProperty("-webkit-animation-delay", delay);
      }
    });
  }

  function menu() {
    const hamburger = document.getElementById("hamburger");
    const sidebar = document.getElementById("sidebar");
    const closeBtn = document.getElementById("sidebar_close");
    const overlayClass = "show";
    let overlay = document.getElementById("overlay");
    if (!overlay) {
      overlay = document.createElement("div");
      overlay.id = "overlay";
      document.body.appendChild(overlay);
    }

    const close = () => {
      sidebar?.classList.remove(overlayClass);
      overlay.classList.remove(overlayClass);
      window.setTimeout(() => overlay.remove(), 250);
    };

    if (!hamburger || !sidebar) return;

    hamburger.addEventListener("click", () => {
      sidebar.classList.add(overlayClass);
      if (!document.getElementById("overlay")) document.body.appendChild(overlay);
      window.setTimeout(() => overlay.classList.add(overlayClass), 1);
    });
    closeBtn?.addEventListener("click", close);
    overlay.addEventListener("click", close);
    sidebar.querySelectorAll('a[href^="#"]').forEach((a) => {
      a.addEventListener("click", close);
    });
  }

  function scrollPageTo(target, duration) {
    duration = duration || 300;
    const scroller = document.scrollingElement || document.documentElement;
    let dest =
      typeof target === "number"
        ? target
        : typeof target === "string"
          ? document.querySelector(target)
          : target;
    if (dest && typeof dest !== "number") {
      dest = dest.getBoundingClientRect().top + scroller.scrollTop;
    }
    if (typeof dest !== "number") return Promise.resolve();

    const start = scroller.scrollTop;
    const delta = dest - start;
    let t = 0;
    const step = 20;

    return new Promise((resolve) => {
      const tick = () => {
        t += step;
        const p = t / duration;
        const eased = p < 1 ? delta * 0.5 * p * p + start : dest;
        scroller.scrollTop = eased;
        if (t < duration) window.setTimeout(tick, step);
        else resolve();
      };
      tick();
    });
  }

  window.scrollPageTo = scrollPageTo;

  function setSidebarNavActive(hash) {
    const id = (hash || "").replace(/^#/, "");
    document.querySelectorAll("#sidebar .navbar a[href^='#']").forEach((link) => {
      const h = link.getAttribute("href") || "";
      link.classList.toggle("is-active", id && h === `#${id}`);
    });
  }

  /**
   * 首页导航契约（单页 /）：
   * - 侧栏 #锚点：浏览器原生跳转（不改写、不 preventDefault）
   * - 手动滚动：spy 更新高亮 + replaceState 同步 hash（便于刷新）
   * - 舍弃：侧栏点击时的自定义 scrollPageTo（与 hash 双轨打架）
   */
  let homeNavClickLockUntil = 0;
  /** 进入页带 #hash 时，先滚到目标再允许滚动改 hash，避免从详情跳来被 spy 改成 #intro */
  let homeScrollHashSync = false;
  /** 从详情等外链带 # 进入时，禁止 spy 在滚到位前把 hash 改成 #intro */
  let homePendingHash = "";

  function enableHomeScrollHashSync() {
    homeScrollHashSync = true;
  }

  function setHomePendingHashFromLocation() {
    const h = window.location.hash;
    if (h && h.length > 1) {
      homePendingHash = h;
      homeScrollHashSync = false;
    }
  }

  function isNearSectionId(id) {
    const el = document.getElementById(id);
    if (!el) return false;
    const top = el.getBoundingClientRect().top;
    return top <= Math.round(window.innerHeight * 0.38) && top >= -140;
  }

  function tryFinishHomePendingHash() {
    if (!homePendingHash) return false;
    const id = homePendingHash.slice(1);
    if (!isNearSectionId(id)) return false;
    homePendingHash = "";
    window.setTimeout(enableHomeScrollHashSync, 180);
    return true;
  }

  function scrollToElement() {
    if (document.body.classList.contains("page-detail")) return;
    document.querySelectorAll('a[href^="#"]').forEach((link) => {
      if (link.closest("#sidebar .navbar")) return;
      link.addEventListener("click", function (e) {
        const hash = this.getAttribute("href");
        if (!hash || hash.startsWith("/#")) return;
        if (hash === "#" && this.dataset.offset !== undefined) {
          e.preventDefault();
          scrollPageTo(parseInt(this.dataset.offset, 10), 300);
          return;
        }
        if (hash === "#") return;
        const el = document.querySelector(hash);
        if (!el) return;
        e.preventDefault();
        const offset = this.dataset.offset ? parseInt(this.dataset.offset, 10) : el.offsetTop;
        void scrollPageTo(offset);
        history.replaceState(null, "", `${location.pathname}${location.search}${hash}`);
        setSidebarNavActive(hash);
      });
    });
    window.addEventListener("hashchange", () => {
      setSidebarNavActive(location.hash);
    });
    if (location.hash) setSidebarNavActive(location.hash);
  }

  const HOME_RETURN_KEY = "homeReturnHash";

  function homeHashFromDetailPath(href) {
    if (!href) return "";
    if (href.includes("featured/")) return "#featured";
    if (href.includes("other/")) return "#other-works";
    if (href.includes("notes/")) return "#tools-notes";
    return "";
  }

  function initCardSwiper(rootSel) {
    if (typeof Swiper === "undefined" || !document.querySelector(rootSel)) return;
    new Swiper(rootSel, {
      slidesPerView: 1,
      spaceBetween: 16,
      pagination: { el: `${rootSel} .swiper-pagination`, clickable: true },
      breakpoints: { 580: { slidesPerView: 2 }, 992: { slidesPerView: 3 } },
    });
  }

  function initHomeCardReturnAnchor() {
    document.body.addEventListener("click", (e) => {
      const a = e.target.closest(".card a[href]");
      if (!a) return;
      const href = a.getAttribute("href") || "";
      if (!/^(featured|other|notes)\/[^/]+\.html/.test(href)) return;
      const hash = homeHashFromDetailPath(href);
      if (hash) sessionStorage.setItem(HOME_RETURN_KEY, hash);
    });
  }

  function scrollToLocationHash() {
    if (document.body.classList.contains("page-detail")) return;
    let hash = window.location.hash;
    if (!hash || hash === "#") {
      try {
        const stored = sessionStorage.getItem(HOME_RETURN_KEY);
        if (stored) {
          hash = stored;
          sessionStorage.removeItem(HOME_RETURN_KEY);
          history.replaceState(null, "", `${window.location.pathname}${window.location.search}${hash}`);
        }
      } catch (_) {}
    }
    if (!hash || hash === "#") return;
    const el = document.querySelector(hash);
    if (!el) return;
    const scrollOnce = () => {
      el.scrollIntoView({ block: "start", behavior: "auto" });
      setSidebarNavActive(hash);
    };
    requestAnimationFrame(() => {
      scrollOnce();
      requestAnimationFrame(scrollOnce);
      window.setTimeout(() => {
        scrollOnce();
        if (!tryFinishHomePendingHash()) {
          window.setTimeout(() => {
            scrollOnce();
            tryFinishHomePendingHash();
          }, 320);
        }
      }, 80);
    });
  }

  const HOME_CARD_SWIPERS = {
    featured: "#featured_cards",
    other: "#other_works_cards",
    notes: "#tools_notes_cards",
  };

  const HOME_CARD_PATH = {
    featured: "featured",
    other: "other",
    notes: "notes",
  };

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/"/g, "&quot;");
  }

  function renderHomeCardSlides(kind, cards) {
    const segment = HOME_CARD_PATH[kind] || kind;
    return cards
      .map((card, i) => {
        const slug = card.slug || "";
        const href = `${segment}/${slug}.html`;
        const cover = escapeHtml(card.cover || "");
        const subtitle = escapeHtml(card.subtitle || "");
        const title = escapeHtml(card.title || slug);
        const id = `${kind}_card_${i + 1}`;
        return `<div class="swiper-slide"><div class="card"><a href="${href}" class="card__cover" aria-labelledby="${id}"><img src="${cover}" alt=""></a><span class="card__subtitle">${subtitle}</span><div id="${id}" class="h5 mb-0"><a href="${href}" class="underline-animation">${title}</a></div></div></div>`;
      })
      .join("");
  }

  async function initHomeCardsFromManifest() {
    const manifestUrl =
      document.documentElement.getAttribute("data-home-cards") || "assets/home-cards.json";
    let data;
    try {
      const res = await fetch(manifestUrl, { cache: "no-store" });
      if (!res.ok) return false;
      data = await res.json();
    } catch {
      return false;
    }
    let touched = false;
    Object.keys(HOME_CARD_SWIPERS).forEach((kind) => {
      const root = document.querySelector(HOME_CARD_SWIPERS[kind]);
      const list = Array.isArray(data[kind]) ? data[kind] : [];
      const wrapper = root?.querySelector(".swiper-wrapper");
      if (!wrapper || !list.length) return;
      wrapper.innerHTML = renderHomeCardSlides(kind, list);
      touched = true;
    });
    return touched;
  }

  function homeSwipers() {
    Object.values(HOME_CARD_SWIPERS).forEach(initCardSwiper);
  }

  function initSidebarSpy() {
    if (document.body.classList.contains("page-detail")) return;
    const nav = document.querySelector("#sidebar .navbar");
    if (!nav) return;
    const links = [...nav.querySelectorAll('a[href^="#"]')];
    const sections = links
      .map((a) => {
        const id = a.getAttribute("href").slice(1);
        const el = document.getElementById(id);
        return el ? { link: a, el } : null;
      })
      .filter(Boolean);
    if (!sections.length) return;
    const setActive = (id) => {
      setSidebarNavActive(id ? `#${id}` : "");
    };
    const pickFromScroll = () => {
      if (homePendingHash) {
        setActive(homePendingHash.slice(1));
        tryFinishHomePendingHash();
        if (homePendingHash) return;
      }
      if (!homeScrollHashSync && location.hash && location.hash.length > 1) {
        setActive(location.hash.slice(1));
        return;
      }
      const marker = window.scrollY + Math.round(window.innerHeight * 0.32);
      let current = sections[0].el.id;
      for (const { el } of sections) {
        const top = el.getBoundingClientRect().top + window.scrollY;
        if (top <= marker + 8) current = el.id;
      }
      setActive(current);
      if (!homeScrollHashSync) return;
      if (Date.now() < homeNavClickLockUntil) return;
      const nextHash = `#${current}`;
      const full = `${location.pathname}${location.search}${nextHash}`;
      if (`${location.pathname}${location.search}${location.hash}` !== full) {
        history.replaceState(null, "", full);
      }
    };
    links.forEach((a) => {
      a.addEventListener("click", () => {
        homeNavClickLockUntil = Date.now() + 900;
        const id = a.getAttribute("href")?.slice(1);
        if (id) {
          homePendingHash = `#${id}`;
          homeScrollHashSync = false;
          setActive(id);
        }
        try {
          sessionStorage.removeItem(HOME_RETURN_KEY);
        } catch (_) {}
      });
    });
    window.addEventListener("scroll", pickFromScroll, { passive: true });
    setHomePendingHashFromLocation();
    if (location.hash && location.hash.length > 1) {
      setActive(location.hash.slice(1));
    } else {
      homeScrollHashSync = true;
    }
    window.addEventListener("load", () => requestAnimationFrame(pickFromScroll));
    pickFromScroll();
  }

  const SITE_READ_HERO_COVERS = [
    "assets/solosuter/images/hero/blog-1.jpg",
    "assets/solosuter/images/hero/blog-2.jpg",
    "assets/solosuter/images/hero/blog-3.jpg",
    "assets/solosuter/images/hero/portfolio-1.jpg",
    "assets/solosuter/images/hero/portfolio-2.jpg",
    "assets/solosuter/images/hero/portfolio-3.jpg",
  ];

  async function initSiteReadRandom() {
    const root = document.querySelector("#blog_cards[data-site-read-random]");
    if (!root) return;
    const poolUrl = root.getAttribute("data-site-read-random");
    let entries = [];
    try {
      const res = await fetch(poolUrl, { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        entries = Array.isArray(data.entries) ? data.entries : [];
      }
    } catch (_) {}
    if (!entries.length) return;
    const pick = [...entries].sort(() => Math.random() - 0.5).slice(0, 3);
    const wrapper = root.querySelector(".swiper-wrapper") || root;
    const slides = pick
      .map(
        (item, i) => {
          const cover =
            item.cover ||
            SITE_READ_HERO_COVERS[i % SITE_READ_HERO_COVERS.length];
          return `<div class="swiper-slide"><div class="card"><a href="${item.href}" class="card__cover"><img src="${cover}" alt=""></a><span class="card__subtitle">站内</span><div class="h5 mb-0"><a href="${item.href}">${item.title}</a></div><p>${item.summary || ""}</p></div></div>`;
        }
      )
      .join("");
    if (root.querySelector(".swiper-wrapper")) {
      root.querySelector(".swiper-wrapper").innerHTML = slides;
    } else {
      root.innerHTML = `<div class="swiper-wrapper">${slides}</div>`;
    }
    initCardSwiper("#blog_cards");
  }


  function initContactCopy() {
    const EMAIL = "biggerthan1102@gmail.com";
    document.querySelectorAll(".contact-copy").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const text = btn.getAttribute("data-copy") || EMAIL;
        const hint =
          btn.closest(".about-info")?.querySelector(".sol-copy-hint") ||
          btn.parentElement?.querySelector(".contact-copy-hint") ||
          document.getElementById("form_message");
        const label = btn.querySelector(".contact-copy-label");
        try {
          await navigator.clipboard.writeText(text);
          if (label) label.textContent = "已复制";
          if (hint) hint.textContent = "邮箱已复制到剪贴板";
        } catch {
          if (hint) hint.textContent = "复制失败，请手动选择邮箱";
        }
        window.setTimeout(() => {
          if (label) label.textContent = "复制邮箱";
          if (hint) hint.textContent = "";
        }, 2200);
      });
    });
  }

  function contactForm() {
    const form = document.getElementById("contact_btn")?.closest("form") || document.querySelector("#contact form");
    if (!form) return;
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const msg = document.getElementById("form_message");
      if (msg) {
        msg.textContent = "这是演示表单，不会真正发信；请在「关于」区查看联系邮箱。";
        msg.className = "success";
      }
    });
  }

  function themeToggle() {
    const theme = document.getElementById("theme");
    if (!theme) return;
    theme.addEventListener("click", () => {
      if (document.body.hasAttribute("data-theme")) {
        document.body.removeAttribute("data-theme");
      } else {
        document.body.setAttribute("data-theme", "dark");
      }
    });
  }

  window.onload = function () {
    loading();
    scrollAnimation();
    menu();
    scrollToElement();
    initHomeCardReturnAnchor();
    void initHomeCardsFromManifest().then(() => {
      homeSwipers();
      setHomePendingHashFromLocation();
      requestAnimationFrame(() => {
        scrollToLocationHash();
        window.setTimeout(() => initSidebarSpy(), 450);
      });
    });
    if (document.querySelector("#blog_cards[data-site-read-random]")) void initSiteReadRandom();
    contactForm();
    initContactCopy();
    themeToggle();
  };

  window.addEventListener("scroll", scrollAnimation, { passive: true });
})();