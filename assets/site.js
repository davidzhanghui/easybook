/* EasyBook shared reader script */
    // ---------- Theme ----------
    const STORAGE_KEY = "md2html-theme";
    const DARK_THEMES = new Set(["dark", "midnight", "dusk", "forest"]);
    function currentTheme() { return document.documentElement.dataset.theme || "light"; }
    function isDarkTheme() { return DARK_THEMES.has(currentTheme()); }
    (function restoreTheme() {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) document.documentElement.dataset.theme = saved;
    })();
    function markThemeItem() {
      document.querySelectorAll(".theme-item").forEach(b =>
        b.classList.toggle("on", b.dataset.t === currentTheme()));
    }
    function toggleThemePop(e) {
      e.stopPropagation();
      markThemeItem();
      document.getElementById("theme-pop").classList.toggle("open");
    }
    function setTheme(t) {
      document.documentElement.dataset.theme = t;
      localStorage.setItem(STORAGE_KEY, t);
      markThemeItem();
      const pop = document.getElementById("theme-pop");
      if (pop) pop.classList.remove("open");
      renderMermaid();
    }
    document.addEventListener("click", e => {
      const pop = document.getElementById("theme-pop");
      if (pop && pop.classList.contains("open") && !e.target.closest(".theme-wrap"))
        pop.classList.remove("open");
    });
    document.addEventListener("keydown", e => {
      if (e.key === "Escape") {
        const pop = document.getElementById("theme-pop");
        if (pop) pop.classList.remove("open");
      }
    });

    // ---------- Mermaid ----------
    const diagramSources = new Map();
    function initMermaid() {
      const isDark = isDarkTheme();
      const cs = getComputedStyle(document.documentElement);
      const cv = n => cs.getPropertyValue(n).trim();
      mermaid.initialize({
        startOnLoad: false,
        theme: isDark ? "dark" : "default",
        themeVariables: {
          primaryColor: cv("--accent-soft"),
          primaryTextColor: cv("--text"),
          primaryBorderColor: cv("--accent"),
          lineColor: cv("--text-subtle"),
          secondaryColor: cv("--surface-2"),
          tertiaryColor: cv("--surface"),
          fontFamily: "Inter, system-ui, sans-serif",
        },
      });
    }
    function notifyMermaidOffline() {
      // mermaid.min.js 走 CDN；离线/被墙时把原因说清楚，而不是只留一段灰掉的源码。
      document.querySelectorAll("figure.diagram").forEach(fig => {
        if (fig.querySelector(".diagram-offline")) return;
        const note = document.createElement("figcaption");
        note.className = "diagram-caption diagram-offline";
        note.innerHTML = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-warn"/></svg>'
          + "<span>图表未渲染：Mermaid 需要联网从 CDN 加载，以上为原始源码</span>";
        fig.appendChild(note);
      });
    }
    async function renderMermaid() {
      if (typeof mermaid === "undefined") { notifyMermaidOffline(); return; }
      initMermaid();
      const els = document.querySelectorAll(".mermaid");
      els.forEach(el => {
        if (!diagramSources.has(el)) diagramSources.set(el, el.textContent.trim());
        el.textContent = diagramSources.get(el);
        el.removeAttribute("data-processed");
      });
      try { await mermaid.run({ nodes: els }); } catch (e) { console.error(e); }
    }
    // ---------- TOC drawer (mobile) ----------
    function openToc()  { document.body.classList.add("toc-open"); }
    function closeToc() { document.body.classList.remove("toc-open"); }
    document.addEventListener("keydown", e => {
      if (e.key === "Escape" && document.body.classList.contains("toc-open")) closeToc();
    });

    // ---------- TOC scrollspy ----------
    function setupTocSpy() {
      const links = document.querySelectorAll("#toc-nav a[href^='#']");
      if (!links.length) {
        const toc = document.getElementById("toc");
        if (toc) toc.style.display = "none";
        return;
      }
      const map = new Map();
      links.forEach(a => {
        const id = a.getAttribute("href").slice(1);
        const el = document.getElementById(id);
        if (el) map.set(el, a);
        a.addEventListener("click", () => {
          if (window.matchMedia("(max-width: 900px)").matches) closeToc();
        });
      });
      const obs = new IntersectionObserver((entries) => {
        entries.forEach(en => {
          const link = map.get(en.target);
          if (!link) return;
          if (en.isIntersecting) {
            links.forEach(l => l.classList.remove("active"));
            link.classList.add("active");
          }
        });
      }, { rootMargin: "-80px 0px -70% 0px", threshold: 0 });
      map.forEach((_, el) => obs.observe(el));
    }

    // ---------- Anchor links on h2/h3 ----------
    function injectAnchors() {
      document.querySelectorAll(".content h2[id], .content h3[id]").forEach(h => {
        if (h.querySelector(".anchor")) return;
        const a = document.createElement("a");
        a.className = "anchor";
        a.href = "#" + h.id;
        a.setAttribute("aria-label", "Permalink");
        a.innerHTML = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-link"/></svg>';
        h.appendChild(a);
      });
    }

    // ---------- Copy-to-clipboard on <pre> ----------
    function injectCopyButtons() {
      document.querySelectorAll(".content pre").forEach(pre => {
        if (pre.classList.contains("mermaid")) return;
        if (pre.querySelector(".copy-btn")) return;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "copy-btn";
        btn.setAttribute("aria-label", "Copy code");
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
          } catch (e) { console.error(e); }
        });
        pre.appendChild(btn);
      });
    }

    // ---------- Scroll progress ----------
    function setupScrollProgress() {
      const bar = document.getElementById("scroll-progress");
      if (!bar) return;
      const onScroll = () => {
        const h = document.documentElement.scrollHeight - document.documentElement.clientHeight;
        const p = h > 0 ? (document.documentElement.scrollTop / h * 100) : 0;
        bar.style.width = p + "%";
      };
      window.addEventListener("scroll", onScroll, { passive: true });
      onScroll();
    }

    // ---------- Boot ----------
    document.addEventListener("DOMContentLoaded", () => {
      markThemeItem();
      injectAnchors();
      injectCopyButtons();
      renderMermaid();
      setupTocSpy();
      setupScrollProgress();
    });
  
