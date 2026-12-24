/* EasyBook shared reader script (v2 — Editorial Reading System) */
(function () {
  const STORAGE_KEY = "md2html-theme";
  const READ_KEY = "easybook-read-v1";
  const LAST_READ_KEY = "easybook-last-read";
  const DARK_THEMES = new Set(["dark", "midnight", "dusk", "forest"]);
  const MOBILE_MQ = "(max-width: 900px)";

  // ---------- Helpers ----------
  function escapeHtml(str) {
    return String(str || "").replace(/[&<>"']/g, (c) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[c]));
  }
  function escapeRegExp(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }
  function highlightText(text, terms) {
    const safe = escapeHtml(text);
    if (!terms.length) return safe;
    const pat = terms.map((t) => escapeHtml(t)).map(escapeRegExp).filter(Boolean).join("|");
    if (!pat) return safe;
    return safe.replace(new RegExp("(" + pat + ")", "gi"), "<mark>$1</mark>");
  }
  // The suggested concept is indexed under the title about induction.
  window.easybookTerms = function (kw) {
    return kw.trim() === "火鸡问题" ? ["火鸡", "归纳"] : kw.split(/\s+/).filter(Boolean);
  };

  function isRootPage() {
    return !!document.getElementById("catalog-search");
  }
  function isBookSeriesPage() {
    return !isRootPage() && !!document.querySelector(".card-grid .book-card, a.index-cta");
  }
  function assetPrefix() {
    return isRootPage() ? "" : "../";
  }
  function getFocusables(container) {
    if (!container) return [];
    return Array.from(
      container.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
    ).filter((el) => {
      const cs = getComputedStyle(el);
      return cs.display !== "none" && cs.visibility !== "hidden" && el.offsetParent !== null;
    });
  }

  // ---------- Theme ----------
  function currentTheme() {
    return document.documentElement.dataset.theme || "light";
  }
  function isDarkTheme() {
    return DARK_THEMES.has(currentTheme());
  }
  (function restoreTheme() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) document.documentElement.dataset.theme = saved;
    } catch (_) {}
  })();

  function markThemeItem() {
    const cur = currentTheme();
    document.querySelectorAll(".theme-item").forEach((b) => {
      const active = b.dataset.t === cur;
      b.classList.toggle("on", active);
      b.setAttribute("role", "menuitemradio");
      b.setAttribute("aria-checked", active ? "true" : "false");
    });
  }
  function closeThemePop(restoreFocus) {
    const pop = document.getElementById("theme-pop");
    const btn = document.getElementById("theme-btn");
    if (pop && pop.classList.contains("open")) {
      pop.classList.remove("open");
      if (btn) {
        btn.setAttribute("aria-expanded", "false");
        if (restoreFocus) btn.focus();
      }
    }
  }
  function toggleThemePop(e) {
    if (e) e.stopPropagation();
    markThemeItem();
    const pop = document.getElementById("theme-pop");
    const btn = document.getElementById("theme-btn");
    if (!pop) return;
    const willOpen = !pop.classList.contains("open");
    pop.classList.toggle("open", willOpen);
    if (btn) btn.setAttribute("aria-expanded", willOpen ? "true" : "false");
    if (willOpen) {
      const activeItem = pop.querySelector(".theme-item.on") || pop.querySelector(".theme-item");
      if (activeItem) setTimeout(() => activeItem.focus(), 10);
    }
  }
  function setTheme(t) {
    document.documentElement.dataset.theme = t;
    try { localStorage.setItem(STORAGE_KEY, t); } catch (_) {}
    markThemeItem();
    closeThemePop(false);
    renderMermaid();
  }

  document.addEventListener("click", (e) => {
    const pop = document.getElementById("theme-pop");
    if (pop && pop.classList.contains("open") && !e.target.closest(".theme-wrap")) {
      closeThemePop(false);
    }
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      const pop = document.getElementById("theme-pop");
      if (pop && pop.classList.contains("open")) {
        e.preventDefault();
        closeThemePop(true);
      }
    }
  });

  // Expose theme globals for inline onclick handlers across 862 static pages
  window.currentTheme = currentTheme;
  window.isDarkTheme = isDarkTheme;
  window.markThemeItem = markThemeItem;
  window.toggleThemePop = toggleThemePop;
  window.setTheme = setTheme;

  // ---------- Mermaid (harmonized editorial palette) ----------
  const diagramSources = new Map();
  function initMermaid() {
    const isDark = isDarkTheme();
    const cs = getComputedStyle(document.documentElement);
    const cv = (n) => cs.getPropertyValue(n).trim();
    mermaid.initialize({
      startOnLoad: false,
      theme: "base",
      themeVariables: {
        darkMode: isDark,
        background: cv("--surface"),
        primaryColor: cv("--surface-2"),
        primaryTextColor: cv("--text"),
        primaryBorderColor: cv("--accent-strong"),
        secondaryColor: cv("--accent-soft"),
        secondaryTextColor: cv("--text"),
        secondaryBorderColor: cv("--border-strong"),
        tertiaryColor: cv("--surface"),
        tertiaryTextColor: cv("--text-muted"),
        tertiaryBorderColor: cv("--border"),
        lineColor: cv("--text-subtle"),
        textColor: cv("--text"),
        mainBkg: cv("--surface-2"),
        nodeBorder: cv("--border-strong"),
        clusterBkg: cv("--bg"),
        clusterBorder: cv("--border"),
        edgeLabelBackground: cv("--surface"),
        fontFamily: cv("--font-sans"),
        fontSize: "14px",
      },
    });
  }
  function notifyMermaidOffline() {
    document.querySelectorAll("figure.diagram").forEach((fig) => {
      if (fig.querySelector(".diagram-offline")) return;
      const note = document.createElement("figcaption");
      note.className = "diagram-caption diagram-offline";
      note.innerHTML =
        '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-warn"/></svg>' +
        "<span>图表未渲染：Mermaid 需要联网从 CDN 加载，以上为原始源码</span>";
      fig.appendChild(note);
    });
  }
  async function renderMermaid() {
    const els = document.querySelectorAll(".mermaid");
    if (!els.length) return;
    if (typeof mermaid === "undefined") {
      notifyMermaidOffline();
      return;
    }
    initMermaid();
    els.forEach((el) => {
      if (!diagramSources.has(el)) diagramSources.set(el, el.textContent.trim());
      el.textContent = diagramSources.get(el);
      el.removeAttribute("data-processed");
    });
    try {
      await mermaid.run({ nodes: els });
    } catch (e) {
      console.error(e);
    }
  }
  window.renderMermaid = renderMermaid;

  // ---------- Accessible Mobile TOC Drawer ----------
  let tocReturnFocusEl = null;
  function syncTocInteractivity() {
    const toc = document.getElementById("toc");
    const toggleBtn = document.getElementById("toc-toggle");
    if (!toc) return;
    const isMobile = window.matchMedia(MOBILE_MQ).matches;
    const isOpen = document.body.classList.contains("toc-open");
    if (!isMobile) {
      document.body.classList.remove("toc-open");
      toc.inert = false;
      toc.removeAttribute("aria-hidden");
      toc.removeAttribute("role");
      toc.removeAttribute("aria-modal");
      if (toggleBtn) toggleBtn.setAttribute("aria-expanded", "false");
    } else {
      toc.inert = !isOpen;
      toc.setAttribute("aria-hidden", isOpen ? "false" : "true");
      if (isOpen) {
        toc.setAttribute("role", "dialog");
        toc.setAttribute("aria-modal", "true");
      } else {
        toc.removeAttribute("role");
        toc.removeAttribute("aria-modal");
      }
      if (toggleBtn) toggleBtn.setAttribute("aria-expanded", isOpen ? "true" : "false");
    }
  }

  function openToc() {
    const toc = document.getElementById("toc");
    if (!toc) return;
    tocReturnFocusEl = document.activeElement instanceof HTMLElement ? document.activeElement : document.getElementById("toc-toggle");
    document.body.classList.add("toc-open");
    syncTocInteractivity();
    // Force layout so visibility: visible takes effect immediately before focus()
    void toc.offsetWidth;
    const target = toc.querySelector(".toc-close") || getFocusables(toc)[0];
    if (target) target.focus();
  }

  function closeToc(restoreFocus = true) {
    if (!document.body.classList.contains("toc-open")) return;
    document.body.classList.remove("toc-open");
    syncTocInteractivity();
    if (restoreFocus) {
      const back = tocReturnFocusEl || document.getElementById("toc-toggle");
      if (back && typeof back.focus === "function") back.focus();
    }
    tocReturnFocusEl = null;
  }

  document.addEventListener("keydown", (e) => {
    if (!document.body.classList.contains("toc-open")) return;
    if (e.key === "Escape") {
      e.preventDefault();
      closeToc(true);
      return;
    }
    if (e.key === "Tab") {
      const toc = document.getElementById("toc");
      const items = getFocusables(toc);
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });

  const mqObj = window.matchMedia(MOBILE_MQ);
  if (mqObj.addEventListener) mqObj.addEventListener("change", syncTocInteractivity);
  else if (mqObj.addListener) mqObj.addListener(syncTocInteractivity);

  window.openToc = openToc;
  window.closeToc = closeToc;

  // ---------- TOC Scrollspy ----------
  function setupTocSpy() {
    const links = document.querySelectorAll("#toc-nav a[href^='#']");
    if (!links.length) {
      const toc = document.getElementById("toc");
      if (toc) toc.style.display = "none";
      return;
    }
    const map = new Map();
    links.forEach((a) => {
      const id = a.getAttribute("href").slice(1);
      const el = document.getElementById(id);
      if (el) map.set(el, a);
      a.addEventListener("click", () => {
        if (window.matchMedia(MOBILE_MQ).matches) closeToc(false);
      });
    });
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          const link = map.get(en.target);
          if (!link) return;
          if (en.isIntersecting) {
            links.forEach((l) => l.classList.remove("active"));
            link.classList.add("active");
          }
        });
      },
      { rootMargin: "-70px 0px -70% 0px", threshold: 0 }
    );
    map.forEach((_, el) => obs.observe(el));
  }

  // ---------- Anchor Links & Code Copy ----------
  function injectAnchors() {
    document.querySelectorAll(".content h2[id], .content h3[id]").forEach((h) => {
      if (h.querySelector(".anchor")) return;
      const a = document.createElement("a");
      a.className = "anchor";
      a.href = "#" + h.id;
      a.setAttribute("aria-label", "章节永久链接");
      a.innerHTML = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-link"/></svg>';
      h.appendChild(a);
    });
  }

  function injectCopyButtons() {
    document.querySelectorAll(".content pre").forEach((pre) => {
      if (pre.classList.contains("mermaid")) return;
      if (pre.querySelector(".copy-btn")) return;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "copy-btn";
      btn.setAttribute("aria-label", "复制代码");
      btn.innerHTML = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-copy"/></svg>';
      btn.addEventListener("click", async () => {
        const code = pre.querySelector("code")?.textContent ?? pre.textContent;
        try {
          await navigator.clipboard.writeText(code);
          btn.classList.add("copied");
          btn.innerHTML = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-check"/></svg>';
          setTimeout(() => {
            btn.classList.remove("copied");
            btn.innerHTML = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-copy"/></svg>';
          }, 1500);
        } catch (e) {
          console.error(e);
        }
      });
      pre.appendChild(btn);
    });
  }

  // ---------- Scroll Progress ----------
  function setupScrollProgress() {
    const bar = document.getElementById("scroll-progress");
    if (!bar) return;
    const onScroll = () => {
      const h = document.documentElement.scrollHeight - document.documentElement.clientHeight;
      const p = h > 0 ? (document.documentElement.scrollTop / h) * 100 : 0;
      bar.style.width = p + "%";
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  // ---------- Reading History (localStorage) ----------
  function loadReadMap() {
    try {
      return JSON.parse(localStorage.getItem(READ_KEY) || "{}") || {};
    } catch (_) {
      return {};
    }
  }
  function saveReadArticle(book, file, title) {
    if (!book || !file || file === "index.html") return;
    try {
      const map = loadReadMap();
      if (!Array.isArray(map[book])) map[book] = [];
      if (!map[book].includes(file)) map[book].push(file);
      localStorage.setItem(READ_KEY, JSON.stringify(map));
      localStorage.setItem(
        LAST_READ_KEY,
        JSON.stringify({ book, file, title: title || file.replace(/\.html$/, ""), ts: Date.now() })
      );
    } catch (_) {}
  }

  // ---------- Context Detection for Subpages ----------
  function detectPageContext() {
    if (isRootPage()) return { kind: "root", book: "", file: "index.html" };
    let book = "";
    let file = "";
    try {
      const parts = decodeURIComponent(window.location.pathname).split("/").filter(Boolean);
      if (parts.length >= 2) {
        file = parts[parts.length - 1];
        book = parts[parts.length - 2];
      } else if (parts.length === 1) {
        if (parts[0].endsWith(".html")) file = parts[0];
        else { book = parts[0]; file = "index.html"; }
      }
    } catch (_) {}

    // Fallback from JSON-LD BreadcrumbList or back-home pill
    if (!book) {
      const back = document.querySelector(".doc-header .back-home");
      const m = back && back.textContent.match(/《([^》]+)》/);
      if (m) book = m[1];
    }
    if (!book) {
      const metaFirst = document.querySelector(".doc-meta .doc-meta-item");
      if (metaFirst && isBookSeriesPage()) book = metaFirst.textContent.trim();
    }

    const kind = isBookSeriesPage() ? "series" : file.startsWith("00") ? "guide" : "article";
    return { kind, book, file: file || "index.html" };
  }

  // ---------- Lazy Search Index Loader ----------
  let indexPromise = null;
  function loadSearchIndex() {
    if (window.EASYBOOK_SEARCH_INDEX) return Promise.resolve(window.EASYBOOK_SEARCH_INDEX);
    if (indexPromise) return indexPromise;
    indexPromise = new Promise((resolve) => {
      const s = document.createElement("script");
      s.src = assetPrefix() + "assets/search-index.js";
      s.onload = () => resolve(window.EASYBOOK_SEARCH_INDEX || { books: [], items: [] });
      s.onerror = () => resolve({ books: [], items: [] });
      document.head.appendChild(s);
    });
    return indexPromise;
  }

  // ---------- Editorial Enhancement for Subpages ----------
  function enhanceSubpageUI(ctx) {
    if (ctx.kind === "root") return;

    document.body.classList.add("reader", "reader-" + ctx.kind);
    // 1. Upgrade Topbar Brand into Clickable Breadcrumb
    const brand = document.querySelector(".topbar .brand");
    if (brand && !brand.querySelector(".brand-crumb")) {
      const toggle = brand.querySelector(".toc-mobile-trigger");
      const crumb = document.createElement("div");
      crumb.className = "brand-crumb";

      const homeLink = document.createElement("a");
      homeLink.className = "brand-home-link";
      homeLink.href = "../index.html";
      homeLink.innerHTML =
        '<svg class="icon" viewBox="0 0 24 24" width="18" height="18" style="color:var(--accent-strong)" aria-hidden="true"><use href="#i-book"/></svg>' +
        "<span>轻书 EasyBook</span>";
      crumb.appendChild(homeLink);

      if (ctx.book) {
        const sep = document.createElement("span");
        sep.className = "brand-sep";
        sep.setAttribute("aria-hidden", "true");
        sep.textContent = "/";
        crumb.appendChild(sep);

        if (ctx.kind === "series") {
          const cur = document.createElement("span");
          cur.className = "brand-book-current";
          cur.textContent = "《" + ctx.book + "》";
          crumb.appendChild(cur);
        } else {
          const bLink = document.createElement("a");
          bLink.className = "brand-book-link";
          bLink.href = "index.html";
          bLink.textContent = "《" + ctx.book + "》";
          crumb.appendChild(bLink);
        }
      }

      brand.innerHTML = "";
      if (toggle) brand.appendChild(toggle);
      brand.appendChild(crumb);
    }

    // 2. Replace generic English NOTES / PLAN eyebrows with Chinese reading labels
    const eyebrow = document.querySelector(".doc-header .doc-eyebrow");
    if (eyebrow) {
      const raw = eyebrow.textContent.trim().toUpperCase();
      if (raw === "NOTES" || raw === "PLAN" || raw === "GUIDE") {
        eyebrow.textContent =
          ctx.kind === "series" ? "系列目录" : ctx.kind === "guide" ? "系列导读" : "深度解读";
      }
    }

    if (eyebrow && ctx.kind === "article") {
      const ordinal = ctx.file.match(/^(\d+)｜/);
      if (ordinal) eyebrow.textContent = "第 " + Number(ordinal[1]) + " 篇";
    }

    // 3. Clean up raw .md filenames in doc-meta & footer
    const firstMeta = document.querySelector(".doc-header .doc-meta .doc-meta-item");
    if (firstMeta && /\.md\b/i.test(firstMeta.textContent)) {
      const icon = firstMeta.querySelector("svg");
      const label = ctx.book ? "《" + ctx.book + "》" : "轻书解读";
      firstMeta.textContent = "";
      if (icon) firstMeta.appendChild(icon);
      firstMeta.appendChild(document.createTextNode(" " + label));
    }
    const footerSpans = document.querySelectorAll(".doc-footer > span");
    footerSpans.forEach((sp) => {
      if (/^来源[:：].*\.md/i.test(sp.textContent.trim())) {
        sp.textContent = ctx.book ? "轻书 · EasyBook · 《" + ctx.book + "》" : "轻书 · EasyBook";
      }
    });

    // 4. Record read progress for articles & guides
    if (ctx.kind === "article" || ctx.kind === "guide") {
      const h1 = document.querySelector(".doc-title");
      saveReadArticle(ctx.book, ctx.file, h1 ? h1.textContent.trim() : "");
      injectArticlePager(ctx);
    }

    // 5. Enhance Book Series Page with Progress Bar & In-book Filter
    if (ctx.kind === "series") {
      enhanceSeriesPage(ctx);
    }
  }

  // ---------- Article Previous / Next Chapter Pager ----------
  async function injectArticlePager(ctx) {
    const footer = document.querySelector(".doc-footer");
    if (!footer || !ctx.book || document.querySelector(".eb-pager")) return;
    const data = await loadSearchIndex();
    const books = data.books || [];
    const items = data.items || [];
    const bi = books.findIndex((b) => b[0] === ctx.book);
    if (bi === -1) return;

    const bookItems = items.filter((it) => it[0] === bi);
    const curIdx = bookItems.findIndex((it) => it[3] === ctx.file);
    if (curIdx === -1) return;

    const prev = curIdx > 0 ? bookItems[curIdx - 1] : null;
    const next = curIdx < bookItems.length - 1 ? bookItems[curIdx + 1] : null;
    if (!prev && !next) return;

    const nav = document.createElement("nav");
    nav.className = "eb-pager";
    nav.setAttribute("aria-label", "上下篇导航");

    const prevHtml = prev
      ? '<a class="eb-pager-card is-prev" href="' + escapeHtml(encodeURI(prev[3])) + '">' +
          '<span class="eb-pager-dir">← 上一篇</span>' +
          '<span class="eb-pager-title">' + escapeHtml(prev[1]) + "</span>" +
        "</a>"
      : '<a class="eb-pager-card is-prev" href="index.html">' +
          '<span class="eb-pager-dir">← 返回目录</span>' +
          '<span class="eb-pager-title">《' + escapeHtml(ctx.book) + "》全部篇目</span>" +
        "</a>";

    const nextHtml = next
      ? '<a class="eb-pager-card is-next" href="' + escapeHtml(encodeURI(next[3])) + '">' +
          '<span class="eb-pager-dir">下一篇 →</span>' +
          '<span class="eb-pager-title">' + escapeHtml(next[1]) + "</span>" +
        "</a>"
      : '<a class="eb-pager-card is-next" href="index.html">' +
          '<span class="eb-pager-dir">本系列已读完 →</span>' +
          '<span class="eb-pager-title">回到《' + escapeHtml(ctx.book) + "》目录</span>" +
        "</a>";

    nav.innerHTML = '<div class="eb-pager-grid">' + prevHtml + nextHtml + "</div>";
    footer.parentNode.insertBefore(nav, footer);
  }

  // ---------- Book Series Page Enhancements ----------
  function enhanceSeriesPage(ctx) {
    const cards = Array.from(document.querySelectorAll(".card-grid .book-card"));
    if (!cards.length) return;
    const readMap = loadReadMap();
    const readSet = new Set(readMap[ctx.book] || []);
    let readCount = 0;

    cards.forEach((card) => {
      const href = card.getAttribute("href") || "";
      let decoded = href;
      try { decoded = decodeURIComponent(href); } catch (_) {}
      if (readSet.has(decoded) || readSet.has(href)) {
        readCount++;
        card.classList.add("is-read");
        const go = card.querySelector(".card-go");
        if (go && !go.querySelector(".read-badge")) {
          const badge = document.createElement("span");
          badge.className = "read-badge";
          badge.textContent = "已读 ✓";
          go.appendChild(badge);
        }
      }
    });

    const anchorEl = document.querySelector("a.index-cta") || document.querySelector(".index-lead");
    if (!anchorEl || document.querySelector(".eb-series-bar")) return;

    const bar = document.createElement("div");
    bar.className = "eb-series-bar";
    const pct = Math.round((readCount / cards.length) * 100);
    bar.innerHTML =
      '<div class="eb-series-filter">' +
        '<input id="series-search" type="search" placeholder="筛选本书 ' + cards.length + ' 篇解读问题…" autocomplete="off" aria-label="筛选本书解读" />' +
      "</div>" +
      '<div class="eb-series-progress" aria-label="本书阅读进度">' +
        "<span>已读 " + readCount + " / " + cards.length + "</span>" +
        '<span class="eb-progress-track"><span class="eb-progress-fill" style="width:' + pct + '%"></span></span>' +
      "</div>";

    const empty = document.createElement("div");
    empty.className = "eb-series-empty";
    empty.innerHTML = '<div>本书目录中没有匹配的篇目。</div><button type="button" id="series-clear-btn">清除筛选</button>';

    anchorEl.insertAdjacentElement("afterend", bar);
    const header = document.querySelector(".doc-header");
    if (header && anchorEl.matches("a.index-cta")) {
      const actions = document.createElement("div");
      actions.className = "series-actions";
      const jump = document.createElement("a");
      bar.id = "series-contents";
      jump.href = "#series-contents";
      jump.textContent = "查看篇目（" + cards.length + "）↓";
      anchorEl.title = anchorEl.textContent;
      anchorEl.textContent = "从第一篇开始阅读 →";
      actions.append(anchorEl, jump);
      header.append(actions);
    }
    bar.insertAdjacentElement("afterend", empty);

    const input = bar.querySelector("#series-search");
    const clearBtn = empty.querySelector("#series-clear-btn");
    const grids = Array.from(document.querySelectorAll(".card-grid"));
    let composing = false;

    function filterSeries() {
      const kw = input.value.trim().toLowerCase();
      const terms = kw ? kw.split(/\s+/).filter(Boolean) : [];
      let shown = 0;
      cards.forEach((c) => {
        const hay = c.textContent.toLowerCase();
        const ok = !terms.length || terms.every((t) => hay.includes(t));
        c.style.display = ok ? "" : "none";
        if (ok) shown++;
      });
      grids.forEach((g) => {
        const vis = Array.from(g.querySelectorAll(".book-card")).some((c) => c.style.display !== "none");
        g.style.display = vis ? "" : "none";
        const head = g.previousElementSibling;
        if (head && head.classList.contains("part-head")) head.style.display = vis ? "" : "none";
      });
      empty.style.display = terms.length && shown === 0 ? "block" : "none";
    }

    input.addEventListener("compositionstart", () => { composing = true; });
    input.addEventListener("compositionend", () => { composing = false; filterSeries(); });
    input.addEventListener("input", () => { if (!composing) filterSeries(); });
    clearBtn.addEventListener("click", () => {
      input.value = "";
      filterSeries();
      input.focus();
    });
  }

  // ---------- Global Quick Search Modal (Cmd/Ctrl+K or /) ----------
  function setupGlobalCommandSearch() {
    if (isRootPage()) {
      // On root page, Cmd/Ctrl+K or / focuses the main catalog search bar
      document.addEventListener("keydown", (e) => {
        const tag = (e.target && e.target.tagName) || "";
        const inField = tag === "INPUT" || tag === "TEXTAREA" || e.target?.isContentEditable;
        if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
          e.preventDefault();
          const inp = document.getElementById("catalog-search");
          if (inp) { inp.focus(); inp.select(); }
        } else if (e.key === "/" && !inField && !e.metaKey && !e.ctrlKey && !e.altKey) {
          e.preventDefault();
          const inp = document.getElementById("catalog-search");
          if (inp) inp.focus();
        }
      });
      return;
    }

    // Subpages: inject topbar search trigger + modal
    const actions = document.querySelector(".topbar-actions");
    if (!actions || document.getElementById("eb-cmdk-trigger")) return;

    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.id = "eb-cmdk-trigger";
    trigger.className = "eb-search-trigger";
    trigger.setAttribute("aria-label", "全站搜索书籍与解读（快捷键 / 或 Cmd+K）");
    trigger.title = "全站搜索（/ 或 ⌘K）";
    trigger.innerHTML =
      '<svg class="icon" viewBox="0 0 24 24" width="15" height="15" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>' +
      '<span class="eb-st-label">搜索全站</span><kbd>⌘K</kbd>';
    actions.insertBefore(trigger, actions.firstChild);

    const modal = document.createElement("div");
    modal.id = "eb-cmdk";
    modal.className = "eb-cmdk";
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.setAttribute("aria-label", "全站搜索书籍与解读");
    modal.innerHTML =
      '<div class="eb-cmdk-panel">' +
        '<div class="eb-cmdk-head">' +
          '<svg class="icon" viewBox="0 0 24 24" width="17" height="17" stroke-width="2" style="color:var(--text-subtle)" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>' +
          '<input type="search" class="eb-cmdk-input" id="eb-cmdk-input" placeholder="搜索全站书名或解读问题" autocomplete="off" aria-label="输入搜索关键词" />' +
          '<button type="button" class="eb-cmdk-close" id="eb-cmdk-close" aria-label="关闭搜索">✕</button>' +
        "</div>" +
        '<div class="eb-cmdk-body" id="eb-cmdk-body">' +
          '<div class="eb-cmdk-empty">输入关键词即可跨 44 本经典即时检索。</div>' +
        "</div>" +
        '<div class="eb-cmdk-foot">' +
          "<span>↑↓ 选择</span><span>Enter 打开</span><span>Esc 关闭</span>" +
        "</div>" +
      "</div>";
    document.body.appendChild(modal);

    const input = modal.querySelector("#eb-cmdk-input");
    const body = modal.querySelector("#eb-cmdk-body");
    const closeBtn = modal.querySelector("#eb-cmdk-close");
    let returnFocus = null;
    let activeIdx = -1;
    let composing = false;
    let cachedData = null;

    function renderResults(raw) {
      const kw = raw.trim().toLowerCase();
      const terms = window.easybookTerms(kw);
      activeIdx = -1;
      if (!terms.length) {
        body.innerHTML = '<div class="eb-cmdk-empty">输入书名、概念或问题关键词（如：黑天鹅、火鸡问题、熵增、重构）。</div>';
        return;
      }
      if (!cachedData) {
        body.innerHTML = '<div class="eb-cmdk-empty">正在加载全站索引…</div>';
        return;
      }
      const books = cachedData.books || [];
      const items = cachedData.items || [];
      const matches = items.filter((it) => {
        const bk = books[it[0]] || ["", ""];
        const hay = (bk[0] + " " + bk[1] + " " + (it[1] || "") + " " + (it[2] || "")).toLowerCase();
        return terms.every((t) => hay.includes(t));
      });
      if (!matches.length) {
        body.innerHTML = '<div class="eb-cmdk-empty">未找到与「' + escapeHtml(raw.trim()) + '」匹配的解读。</div>';
        return;
      }
      const slice = matches.slice(0, 18);
      const rows = slice.map((it, idx) => {
        const bk = books[it[0]] || ["", ""];
        const href = "../" + encodeURI(bk[0] + "/" + it[3]);
        return (
          '<a class="eb-cmdk-item' + (idx === 0 ? " is-active" : "") + '" href="' + escapeHtml(href) + '">' +
            '<span class="eb-cmdk-meta">' +
              '<span class="eb-cmdk-book">《' + escapeHtml(bk[0]) + "》</span>" +
              (bk[1] ? '<span class="eb-cmdk-cat">' + escapeHtml(bk[1]) + "</span>" : "") +
            "</span>" +
            '<span class="eb-cmdk-title">' + highlightText(it[1], terms) + "</span>" +
            (it[2] ? '<span class="eb-cmdk-desc">' + highlightText(it[2], terms) + "</span>" : "") +
          "</a>"
        );
      }).join("");
      activeIdx = 0;
      body.innerHTML =
        '<div class="eb-cmdk-status"><span>共匹配 ' + matches.length + " 篇解读</span><span>展示前 " + slice.length + " 条</span></div>" +
        rows;
    }

    async function openModal() {
      returnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : trigger;
      modal.classList.add("open");
      document.documentElement.style.overflow = "hidden";
      input.focus();
      input.select();
      if (!cachedData) {
        cachedData = await loadSearchIndex();
        if (input.value.trim()) renderResults(input.value);
      }
    }
    function closeModal() {
      if (!modal.classList.contains("open")) return;
      modal.classList.remove("open");
      document.documentElement.style.overflow = "";
      if (returnFocus && typeof returnFocus.focus === "function") returnFocus.focus();
      returnFocus = null;
    }

    trigger.addEventListener("click", openModal);
    closeBtn.addEventListener("click", closeModal);
    modal.addEventListener("click", (e) => { if (e.target === modal) closeModal(); });

    input.addEventListener("compositionstart", () => { composing = true; });
    input.addEventListener("compositionend", () => { composing = false; renderResults(input.value); });
    input.addEventListener("input", () => { if (!composing) renderResults(input.value); });

    modal.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeModal();
        return;
      }
      const links = Array.from(body.querySelectorAll(".eb-cmdk-item"));
      if (e.key === "ArrowDown" && links.length) {
        e.preventDefault();
        activeIdx = (activeIdx + 1) % links.length;
        links.forEach((el, i) => el.classList.toggle("is-active", i === activeIdx));
        links[activeIdx].scrollIntoView({ block: "nearest" });
      } else if (e.key === "ArrowUp" && links.length) {
        e.preventDefault();
        activeIdx = (activeIdx - 1 + links.length) % links.length;
        links.forEach((el, i) => el.classList.toggle("is-active", i === activeIdx));
        links[activeIdx].scrollIntoView({ block: "nearest" });
      } else if (e.key === "Enter" && !composing && activeIdx >= 0 && links[activeIdx]) {
        e.preventDefault();
        window.location.href = links[activeIdx].href;
      } else if (e.key === "Tab") {
        const items = getFocusables(modal);
        if (!items.length) return;
        const first = items[0], last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });

    document.addEventListener("keydown", (e) => {
      const tag = (e.target && e.target.tagName) || "";
      const inField = tag === "INPUT" || tag === "TEXTAREA" || e.target?.isContentEditable;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (modal.classList.contains("open")) closeModal();
        else openModal();
      } else if (e.key === "/" && !inField && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        openModal();
      }
    });
  }

  // ---------- In-doc Search (sidebar input, non-conflicting with global Cmd+K / /) ----------
  function setupDocSearch() {
    const input = document.getElementById("doc-find-input");
    const countEl = document.getElementById("doc-find-count");
    const prevBtn = document.getElementById("doc-find-prev");
    const nextBtn = document.getElementById("doc-find-next");
    const root = document.querySelector(".content");
    if (!input || !root) return;

    let marks = [];
    let idx = -1;

    function clearMarks() {
      root.querySelectorAll("mark.doc-find").forEach((m) => {
        const parent = m.parentNode;
        if (!parent) return;
        parent.replaceChild(document.createTextNode(m.textContent), m);
        parent.normalize();
      });
      marks = [];
      idx = -1;
      if (countEl) countEl.textContent = "";
    }

    function focusMark(nextIdx) {
      if (!marks.length) return;
      if (idx >= 0 && marks[idx]) marks[idx].classList.remove("current");
      idx = (nextIdx + marks.length) % marks.length;
      const el = marks[idx];
      el.classList.add("current");
      const det = el.closest("details");
      if (det) det.open = true;
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      if (countEl) countEl.textContent = (idx + 1) + "/" + marks.length;
    }

    function runSearch() {
      clearMarks();
      const q = input.value.trim();
      if (!q) return;
      const ql = q.toLowerCase();
      const qlen = q.length;
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
        acceptNode(node) {
          if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
          const p = node.parentElement;
          if (!p) return NodeFilter.FILTER_REJECT;
          if (p.closest("script, style, pre.mermaid, .mmd-bar, .mmd-ov, .copy-btn, .anchor, mark.doc-find, .eb-pager, .eb-series-bar")) {
            return NodeFilter.FILTER_REJECT;
          }
          return node.nodeValue.toLowerCase().includes(ql)
            ? NodeFilter.FILTER_ACCEPT
            : NodeFilter.FILTER_REJECT;
        },
      });
      const nodes = [];
      let n;
      while ((n = walker.nextNode())) nodes.push(n);
      nodes.forEach((textNode) => {
        const text = textNode.nodeValue;
        const lower = text.toLowerCase();
        let pos = 0;
        let hit = lower.indexOf(ql, pos);
        if (hit === -1) return;
        const frag = document.createDocumentFragment();
        while (hit !== -1) {
          if (hit > pos) frag.appendChild(document.createTextNode(text.slice(pos, hit)));
          const m = document.createElement("mark");
          m.className = "doc-find";
          m.textContent = text.slice(hit, hit + qlen);
          frag.appendChild(m);
          marks.push(m);
          pos = hit + qlen;
          hit = lower.indexOf(ql, pos);
        }
        if (pos < text.length) frag.appendChild(document.createTextNode(text.slice(pos)));
        textNode.parentNode.replaceChild(frag, textNode);
      });
      if (marks.length) focusMark(0);
      else if (countEl) countEl.textContent = "0/0";
    }

    input.addEventListener("input", runSearch);
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        focusMark(idx + (e.shiftKey ? -1 : 1));
      } else if (e.key === "Escape") {
        input.value = "";
        clearMarks();
        input.blur();
      }
    });
    if (prevBtn) prevBtn.addEventListener("click", () => focusMark(idx - 1));
    if (nextBtn) nextBtn.addEventListener("click", () => focusMark(idx + 1));
  }

  // ---------- Boot ----------
  document.addEventListener("DOMContentLoaded", () => {
    const themeBtn = document.getElementById("theme-btn");
    if (themeBtn) themeBtn.setAttribute("aria-expanded", "false");
    markThemeItem();
    syncTocInteractivity();
    injectAnchors();
    injectCopyButtons();
    renderMermaid();
    setupTocSpy();
    setupScrollProgress();
    enhanceSubpageUI(detectPageContext());
    setupGlobalCommandSearch();
    setupDocSearch();
  });
})();
