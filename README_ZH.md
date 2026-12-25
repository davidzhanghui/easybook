<div align="center">
  <img src="docs/assets/app-icon.svg" width="84" height="84" alt="轻书 EasyBook" />
  <h1>轻书 · EasyBook</h1>
  <p><strong>一本书一个系列，每篇只回答一个核心问题（47 个系列 · 409 篇解读）</strong></p>
  <p>
    <a href="README.md">English</a> &nbsp;·&nbsp;
    <strong>简体中文</strong> &nbsp;·&nbsp;
    <a href="https://easybook.zkf15138.workers.dev/">产品主页与在线阅读（47 本 · 含 45s 宣传片）</a> &nbsp;·&nbsp;
    <a href="https://easy-series.zkf15138.workers.dev/">轻系列主页</a>
  </p>
  <p>
    <img src="https://img.shields.io/badge/收录书籍-47%20本-D97757?style=flat-square" alt="47 本" />
    <img src="https://img.shields.io/badge/深度解读-409%20篇-3d5c47?style=flat-square" alt="409 篇" />
    <img src="https://img.shields.io/badge/护眼配色-12%20套主题-33506e?style=flat-square" alt="12 套主题" />
    <img src="https://img.shields.io/badge/协议-MIT-4A4A45?style=flat-square" alt="MIT License" />
  </p>
</div>

---

## 为什么做轻书？

市面上大多数「几分钟读完一本书」会把整本书揉成一团含糊的金句——分不清哪些是书里真实的史料实验、哪些是作者自己的推论，又有哪些被后世学界推翻或存在争议。

**轻书（EasyBook）** 选择克制而结构化的拆书方式：

- **问题导向，一题一篇**：每篇文章的文件名就是一个核心问题（如 `01｜为什么偏偏是智人统治了地球`），单篇 5 分钟即可读透一个核心机制。
- **事实、观点与争议明确分层**：非虚构作品拆解「文本事实 / 作者观点 / 学界争议」，文学作品细读「情节 / 人物选择 / 冲突主题 / 叙事写法与多元解释」。
- **轻量共享静态网页**：全站 **457 个 HTML 页面**共享 `assets/` 下的主题样式、阅读脚本、Mermaid 工具栏与跨书检索索引，无 Google Fonts 外链阻塞，支持 12 套纸本护眼主题、侧栏目录跟踪、Mermaid 知识图谱与打印排版，双击 `index.html` 即可零依赖离线阅读。

---

## 实机截图与 45 秒宣传片

> **统一产品主页与 45 秒宣传片**：访问 **[easybook.zkf15138.workers.dev](https://easybook.zkf15138.workers.dev/)** 可直接检索全部 47 本书目、实时切换 12 套纸本护眼主题、进入任意篇目阅读，并观看 1080p 宣传片（[`docs/assets/easybook-promo.mp4`](docs/assets/easybook-promo.mp4)）。

<p align="center">
  <img src="docs/screenshots/catalog-light.png" width="48%" alt="轻书总目录浅色主题" />
  &nbsp;
  <img src="docs/screenshots/catalog-themes.png" width="48%" alt="轻书 12 套护眼配色切换" />
</p>
<p align="center">
  <img src="docs/screenshots/book-series.png" width="48%" alt="单本书籍系列卡片目录" />
  &nbsp;
  <img src="docs/screenshots/article-detail.png" width="48%" alt="解读正文与 Mermaid 工具条" />
</p>

---

## 核心特性

- **横跨七大领域 47 本经典（409 篇精读）**：覆盖 AI 与智能、人类大历史、生命与进化、经济与社会、心理与思维、文学与政治寓言、软件工程。
- **固定 `00｜系列拆解与目录` 导读**：每本书先建立全书核心问题表、Mermaid 知识地图、推荐星级与循序渐进阅读顺序。
- **12 套纸本护眼配色**：内置暖阳、墨绿、酒红、藏蓝、赭石、紫檀、松烟、孔雀 8 套浅色纸张与暗夜、夜读、暮蓝、深林 4 套深色夜间模式，偏好自动保存在本地。
- **Mermaid 图表交互工具栏（`tools/mmd_tools.html`）**：支持「图表 / 代码」一键切换、复制源码、导出 SVG / `.mmd`，点击放大支持滚轮缩放与拖拽平移，并随当前阅读主题自动换色。
- **Markdown + HTML 双文件并存**：每篇解读同时保留可编辑 `.md` 原稿与开箱即读的独立 `.html`。
- **全自动站点流水线（`tools/` + CI）**：自动抽离共享静态资源、生成全站搜索索引（`assets/search-index.js`）、补齐品牌图标、返回胶囊、动态 OG 封面、JSON-LD 结构化数据、`sitemap.xml`、`robots.txt` 与 `404.html`，并由 GitHub Actions 自动巡检校验。

---

## 系统架构

```mermaid
flowchart LR
  MD["Markdown 解读原稿 (*.md)<br/>00 导读 + 分篇提问解读"] -->|"静态导出"| RAW["裸 HTML 页面"]
  CONF["tools/books.json<br/>领域分类与卡片摘要"] --> POST["tools/postprocess.py<br/>顶栏图标 · 返回胶囊 · 同步目录"]
  MMD["tools/mmd_tools.html<br/>图表/源码/下载/放大弹窗"] --> POST
  RAW --> POST
  POST -->|"重排 47 本卡片与计数"| INDEX["根目录 index.html<br/>（47 个系列 · 409 篇解读）"]
  POST --> SEO["tools/seo.py<br/>JSON-LD · OG 封面 · sitemap.xml"]
  SEO --> SITE["纯静态站点（457 URLs）<br/>easybook.zkf15138.workers.dev"]
```

---

## 收录书籍（47 本）

| 分类 | 书目 |
|---|---|
| AI 与智能 | AI文明史·前史 · 智人之上 · 智能简史 · 芯片战争 |
| 人类大历史 | 人类简史 · 未来简史 · 今日简史 · 枪炮病菌与钢铁 · 大灭绝时代 |
| 生命与进化 | 人体简史 · 基因传 · 复杂生命的起源 · 王立铭进化论讲义 · 生命是什么 · 生命进化的跃升 · 癌症传 · 细胞传 · 自私的基因 · 遗传的革命 |
| 经济与社会 | 原则 · 国家为什么会失败 · 大国大城 · 置身事内 · 薛兆丰经济学讲义 · 贫穷的本质 · 随机漫步的傻瓜 · 黑天鹅 · 反脆弱 · 非对称风险 · 巴黎，资本之都的诞生 · 世界的逻辑 · 马克思与《资本论》 |
| 心理与思维 | 亲密关系 · 影响力 · 权力的48条法则 · 思考，快与慢 · 被讨厌的勇气 · 信号与噪声 · 教养的迷思 |
| 文学与政治寓言 | 一九八四 · 动物农庄 · 双城记 · 远大前程 · 卡拉马佐夫兄弟 |
| 工程与技术 | 重构-改善既有代码的设计 · 点石成金 · 设计心理学 |

---

## 目录结构

```text
easybook/
├── index.html                  # 总目录（47 个系列 · 409 篇解读）
├── assets/                     # 共享样式/脚本、Mermaid 工具、检索索引、SVG 图标与动态 OG 封面
├── docs/                       # 1080p 宣传视频、实机截图、图标与三比例封面资源
├── tools/                      # 站点自动化后处理与 SEO 脚本
│   ├── books.json              # 书目分类与卡片简介映射
│   ├── mmd_tools.html          # Mermaid 图表工具条与放大弹窗注入片段
│   ├── postprocess.py          # 裸 HTML -> 站点标准形态 + 目录/README 同步
│   └── seo.py                  # Meta / Open Graph / JSON-LD / sitemap / 404 生成
├── <书名目录>/                  # 共 47 个书籍目录（如 人类简史/、黑天鹅/、一九八四/）
│   ├── index.html              # 该书系列卡片目录页
│   ├── 00｜系列拆解与目录.md/.html
│   └── 01｜*.md / *.html       # 独立提问与分层解读文章
├── README.md                   # 英文文档
├── README_ZH.md                # 简体中文文档（本文件）
├── wrangler.jsonc              # Cloudflare Workers Static Assets 配置（根目录全站文库）
└── LICENSE                     # MIT 开源协议
```

---

## 快速开始

### 1. 本地阅读（零依赖）

```bash
git clone https://github.com/davidzhanghui/easybook.git
cd easybook

open index.html                 # macOS 直接在浏览器打开总目录
python3 -m http.server 8000     # 或启动静态服务访问 http://localhost:8000
```

### 2. 新增或修订书目后重跑站点流水线

工具脚本依赖 Python 3 与 Pillow（使用项目 `venv` 虚拟环境）：

```bash
python3 -m venv .venv && source .venv/bin/activate
pip install pillow

# 补齐站点标准元素并同步目录与 README
python3 tools/postprocess.py 黑天鹅          # 指定书目，不指定则处理全部
python3 tools/postprocess.py --check        # 只检查缺项，不写盘

# 重新注入 SEO 并生成 sitemap.xml / robots.txt / 404.html / assets/og-cover.png
BASE_URL=https://easybook.zkf15138.workers.dev python3 tools/seo.py
```

---

## 开源协议

本项目脚本、`docs/` 展示资源与全部原创拆书解读文稿均采用 [MIT License](LICENSE) 开源发布。书中引用与讨论的原著观点及原文版权归原出版方与作者所有。

---

属于 **[轻系列 · Easy Series](https://easy-series.zkf15138.workers.dev/)**。
