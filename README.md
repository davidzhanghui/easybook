<div align="center">
  <img src="docs/assets/app-icon.svg" width="84" height="84" alt="EasyBook 轻书" />
  <h1>EasyBook · 轻书</h1>
  <p><strong>47 Classics · 409 Deep Question-Driven Book Teardowns in Zero-Build Static HTML</strong></p>
  <p>
    <strong>English</strong> &nbsp;·&nbsp;
    <a href="README_ZH.md">简体中文</a> &nbsp;·&nbsp;
    <a href="https://easybook.zkf15138.workers.dev/">Homepage &amp; Reader (47 Books · 45s Film)</a> &nbsp;·&nbsp;
    <a href="https://easy-series.zkf15138.workers.dev/">Easy Series</a>
  </p>
  <p>
    <img src="https://img.shields.io/badge/Books-47-D97757?style=flat-square" alt="47 Books" />
    <img src="https://img.shields.io/badge/Essays-409-3d5c47?style=flat-square" alt="409 Essays" />
    <img src="https://img.shields.io/badge/Themes-12%20Palettes-33506e?style=flat-square" alt="12 Themes" />
    <img src="https://img.shields.io/badge/License-MIT-4A4A45?style=flat-square" alt="MIT License" />
  </p>
</div>

---

## Why EasyBook?

Most book summaries collapse a complex work into vague bullet points—blurring what the book actually says, what the author argues, and where critics disagree.

**EasyBook (轻书)** takes a structured, zero-bloat approach:

- **One Question Per Essay**: Every filename is the exact question it answers (`01｜...`). Read any piece standalone in 5 minutes without slogging through filler.
- **Explicit Separation of Layers**: Non-fiction teardowns separate **Textual Facts**, **Author Thesis**, and **Debates / Counter-arguments**; literary studies examine plot, character choices, rhetoric, and competing interpretations.
- **Zero-Build Static Pages with Shared Assets**: All **457 HTML pages** share lightweight stylesheets, reader scripts, Mermaid toolbar assets, and a cross-book search index under `assets/`—no blocking Google Fonts requests, 12 curated reading palettes, sidebar TOC scroll-spy, print CSS, and full offline `file://` support.

---

## Screenshots & 45s Product Film

> **Unified Homepage & 45s Promo Film**: Visit **[easybook.zkf15138.workers.dev](https://easybook.zkf15138.workers.dev/)** to search all 47 books live, switch between 12 eye-care themes, and watch the 1080p promo film ([`docs/assets/easybook-promo.mp4`](docs/assets/easybook-promo.mp4)).

<p align="center">
  <img src="docs/screenshots/catalog-light.png" width="48%" alt="EasyBook Light Catalog" />
  &nbsp;
  <img src="docs/screenshots/catalog-themes.png" width="48%" alt="EasyBook 12 Themes Selector" />
</p>
<p align="center">
  <img src="docs/screenshots/book-series.png" width="48%" alt="Book Series Card Grid" />
  &nbsp;
  <img src="docs/screenshots/article-detail.png" width="48%" alt="Essay Reader & Mermaid Toolbar" />
</p>

---

## Key Features

- **47 Books · 409 Essays Across 7 Domains**: Covers AI & Intelligence, Big History, Life & Evolution, Economics & Society, Psychology & Thinking, Literary & Political Allegory, and Software Engineering.
- **Structured `00｜Series Guide`**: Every book starts with a full introduction, core question matrix, Mermaid knowledge map, recommended reading order, and per-essay star ratings.
- **12 Built-In Reading Palettes**: 8 warm paper light palettes (*Warm Light*, *Moss*, *Claret*, *Indigo*, *Umber*, *Mulberry*, *Graphite*, *Teal*) and 4 low-glare dark palettes (*Dark*, *Midnight*, *Dusk*, *Forest*), persisted in `localStorage`.
- **Interactive Mermaid Knowledge Maps (`tools/mmd_tools.html`)**: Toggle between rendered SVG diagrams and Mermaid source, copy code, download `.svg`/`.mmd`, or open a pan-and-zoom lightbox synced to the active theme.
- **Markdown + HTML Dual Storage**: Both editable `.md` manuscripts and standalone `.html` reader pages live side by side in each book folder.
- **Automated Post-Processing, Search Index & CI (`tools/`)**: Externalizes shared CSS/JS, builds `assets/search-index.js` for instant cross-book essay search, injects canonical/Open Graph/Twitter/JSON-LD metadata, generates a dynamic OG cover, `sitemap.xml`, `robots.txt`, `404.html`, syncs both README tables, and validates every page via GitHub Actions.

---

## Architecture

```mermaid
flowchart LR
  MD["Markdown Manuscripts (*.md)<br/>00 Guide + Question Essays"] -->|"HTML Export"| RAW["Bare HTML Pages"]
  CONF["tools/books.json<br/>Domain & Card Metadata"] --> POST["tools/postprocess.py<br/>Brand Icon · Nav · Footer"]
  MMD["tools/mmd_tools.html<br/>Chart/Code/Download/Zoom"] --> POST
  RAW --> POST
  POST -->|"Sync Cards & Counts"| INDEX["Root index.html<br/>(47 Series · 409 Essays)"]
  POST --> SEO["tools/seo.py<br/>JSON-LD · OG Cover · Sitemap"]
  SEO --> SITE["Static Output (457 URLs)<br/>easybook.zkf15138.workers.dev"]
```

---

## Cataloged Books (47 Books)

| Domain | Books |
| :--- | :--- |
| **AI & Intelligence (4)** | `AI文明史·前史` · `智人之上` · `智能简史` · `芯片战争` |
| **Big History (5)** | `人类简史` · `未来简史` · `今日简史` · `枪炮病菌与钢铁` · `大灭绝时代` |
| **Life & Evolution (10)** | `人体简史` · `基因传` · `复杂生命的起源` · `王立铭进化论讲义` · `生命是什么` · `生命进化的跃升` · `癌症传` · `细胞传` · `自私的基因` · `遗传的革命` |
| **Economics & Society (13)** | `原则` · `国家为什么会失败` · `大国大城` · `置身事内` · `薛兆丰经济学讲义` · `贫穷的本质` · `随机漫步的傻瓜` · `黑天鹅` · `反脆弱` · `非对称风险` · `巴黎，资本之都的诞生` · `世界的逻辑` · `马克思与《资本论》` |
| **Psychology & Thinking (7)** | `亲密关系` · `影响力` · `权力的48条法则` · `思考，快与慢` · `被讨厌的勇气` · `信号与噪声` · `教养的迷思` |
| **Literature & Allegory (5)** | `一九八四` · `动物农庄` · `双城记` · `远大前程` · `卡拉马佐夫兄弟` |
| **Software Engineering (3)** | `重构-改善既有代码的设计` · `点石成金` · `设计心理学` |

---

## Project Structure

```text
easybook/
├── index.html                  # Master book directory (47 Series · 409 Essays)
├── assets/                     # Shared CSS/JS, Mermaid tools, search index, SVG icons & dynamic OG cover
├── docs/                       # 1080p promo video, screenshots, app icon & social covers
├── tools/
│   ├── books.json              # Book categories & curated summary blurbs
│   ├── mmd_tools.html          # Mermaid toolbar & pan/zoom viewer injection
│   ├── postprocess.py          # Site wrapper, card catalog & README sync
│   └── seo.py                  # Meta tags, JSON-LD, sitemap.xml, robots.txt & 404 generator
├── <Book Name>/                # 47 book directories (e.g., 人类简史/, 黑天鹅/, 一九八四/)
│   ├── index.html              # Series card index page
│   ├── 00｜系列拆解与目录.md/.html
│   └── 01｜*.md / *.html       # Standalone question-driven essays
├── README.md                   # English documentation
├── README_ZH.md                # Simplified Chinese documentation
├── wrangler.jsonc              # Cloudflare Workers Assets config (root static library)
└── LICENSE                     # MIT License
```

---

## Quick Start

### 1. Read Locally (Zero Dependencies)

```bash
git clone https://github.com/davidzhanghui/easybook.git
cd easybook

# Open directly or launch a local static server
python3 -m http.server 8000
```

### 2. Regenerate Navigation, Mermaid Tools & SEO (After Adding/Editing Books)

```bash
python3 -m venv .venv && source .venv/bin/activate
pip install pillow

# Wrap new HTML files and sync master index.html + README tables
python3 tools/postprocess.py
python3 tools/postprocess.py --check

# Rebuild canonical/OG/JSON-LD, sitemap.xml, robots.txt, and 404.html
BASE_URL=https://easybook.zkf15138.workers.dev python3 tools/seo.py
```

---

## License

Released under the [MIT License](LICENSE) for all scripts in `tools/`, showcase assets, and original study essays. All referenced works remain the copyright of their respective authors and publishers.

---

Part of **[Easy Series · 轻系列](https://easy-series.zkf15138.workers.dev/)**.
