#!/usr/bin/env python3
"""将 easybook 全部或指定书籍目录的 Markdown 渲染为 HTML + 书籍目录页 index.html。

底层复用自研 david-md2html 引擎，保持书卷气的干净排版（不做机械小节套框），
并为每篇正文自动生成底部「上一篇 / 下一篇」连读导航条。

用法（需使用含 markdown 包的 venv，例如 ~/.agents/skills/david-md2html/scripts/.venv/bin/python）：
    python tools/build_books.py               # 渲染全部书籍目录
    python tools/build_books.py 一九八四 动物农庄
"""
import argparse
import html as ihtml
import importlib.util
import json
import os
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_MD2HTML_DIR = Path(
    os.environ.get("DAVID_MD2HTML_DIR", str(Path.home() / ".agents" / "skills" / "david-md2html"))
)


def load_engine(skill_dir: Path):
    engine_path = skill_dir / "scripts" / "md2html.py"
    if not engine_path.exists():
        raise FileNotFoundError(f"未找到 david-md2html 引擎：{engine_path}")
    spec = importlib.util.spec_from_file_location("david_md2html_engine", engine_path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def parse_md_meta(md_path: Path):
    """提取首行 H1、紧随其后的题记 blockquote（作为副标题与卡片摘要）、以及剩余正文。"""
    raw = md_path.read_text(encoding="utf-8")
    lines = raw.splitlines()
    title = md_path.stem
    subtitle = ""
    i = 0
    while i < len(lines) and not lines[i].strip():
        i += 1
    if i < len(lines) and lines[i].startswith("# "):
        title = lines[i][2:].strip()
        i += 1
    while i < len(lines) and not lines[i].strip():
        i += 1
    if i < len(lines) and lines[i].lstrip().startswith(">"):
        q_lines = []
        while i < len(lines) and lines[i].lstrip().startswith(">"):
            q_lines.append(re.sub(r"^\s*>\s?", "", lines[i]))
            i += 1
        q_text = " ".join(x.strip() for x in q_lines if x.strip())
        subtitle = re.sub(r"^\*\*(.*)\*\*$", r"\1", q_text).strip()
        while i < len(lines) and not lines[i].strip():
            i += 1
    body_md = "\n".join(lines[i:])
    if not subtitle:
        m = re.search(r"^(?!#|>|```|[-*]\s)(.+)$", body_md, re.M)
        if m:
            plain = re.sub(r"\*\*|__|`|\*|\[([^\]]+)\]\([^)]+\)", r"\1", m.group(1)).strip()
            subtitle = plain[:90] + ("…" if len(plain) > 90 else "")
    return title, subtitle, body_md


def render_clean_body(engine, body_md: str):
    """调用 david-md2html 转换正文，保留普通 blockquote 书卷样式，仅显式 [!TYPE] 转 callout。"""
    import markdown
    from markdown.extensions.toc import slugify as _slugify

    def _slug(value, separator):
        return _slugify(value, separator, unicode=True) or "sec"

    labels = engine.LANG_LABELS["zh"]
    md_text = engine.split_adjacent_blockquotes(body_md)
    md = markdown.Markdown(
        extensions=["extra", "sane_lists", "toc"],
        extension_configs={"toc": {"toc_depth": "2-3", "permalink": False, "slugify": _slug}},
    )
    html_body = md.convert(md_text)
    html_body = re.sub(r"(?:<p>)?\s*<!-- BQ-SEP -->\s*(?:</p>)?\n?", "", html_body)
    html_body = engine.transform_mermaid(html_body)
    html_body = html_body.replace(
        '<figcaption class="diagram-caption">Diagram</figcaption>',
        '<figcaption class="diagram-caption">示意图</figcaption>',
    )

    def _only_github_admonition(m):
        inner = m.group(1).strip()
        am = re.match(
            r"^\s*<p>\s*\[!(NOTE|INFO|TIP|IMPORTANT|DECISION|WARNING|WARN|CAUTION|DANGER|SUCCESS)\]\s*(?:<br\s*/?>|\n)?",
            inner,
            re.I,
        )
        if not am:
            return m.group(0)
        return engine.transform_blockquotes(m.group(0), labels)

    html_body = re.sub(r"<blockquote>(.*?)</blockquote>", _only_github_admonition, html_body, flags=re.S)
    html_body = engine.wrap_tables(html_body)
    html_body = engine.upgrade_standalone_images(html_body)
    html_body, toc_html = engine.ensure_heading_ids_and_toc(html_body)
    return html_body, toc_html


def build_pager_html(articles_meta, idx):
    prev_item = articles_meta[idx - 1] if idx > 0 else None
    next_item = articles_meta[idx + 1] if idx + 1 < len(articles_meta) else None
    cards = []
    if prev_item:
        cards.append(
            f'<a class="eb-pager-card is-prev" href="{ihtml.escape(prev_item["html_name"])}">'
            f'<span class="eb-pager-dir">← 上一篇</span>'
            f'<span class="eb-pager-title">{ihtml.escape(prev_item["title"])}</span></a>'
        )
    else:
        cards.append(
            '<a class="eb-pager-card is-prev" href="index.html">'
            '<span class="eb-pager-dir">← 返回目录</span>'
            '<span class="eb-pager-title">回到本系列导读页</span></a>'
        )
    if next_item:
        cards.append(
            f'<a class="eb-pager-card is-next" href="{ihtml.escape(next_item["html_name"])}">'
            f'<span class="eb-pager-dir">下一篇 →</span>'
            f'<span class="eb-pager-title">{ihtml.escape(next_item["title"])}</span></a>'
        )
    else:
        cards.append(
            '<a class="eb-pager-card is-next" href="index.html">'
            '<span class="eb-pager-dir">本系列已读完 →</span>'
            '<span class="eb-pager-title">返回本系列导读页</span></a>'
        )
    return '\n<nav class="eb-pager" aria-label="上下篇导航">\n  <div class="eb-pager-grid">\n    ' + "\n    ".join(cards) + "\n  </div>\n</nav>\n"


def build_book_index_cards(articles_meta):
    first_href = ihtml.escape(articles_meta[0]["html_name"])
    first_title = ihtml.escape(articles_meta[0]["title"])
    cards = []
    for i, item in enumerate(articles_meta, 1):
        cards.append(
            f'<a class="book-card" href="{ihtml.escape(item["html_name"])}">\n'
            f'  <span class="card-top"><span class="card-num">{i:02d}</span>'
            f'<span class="stars">~{item["mins"]} 分钟</span></span>\n'
            f'  <span class="card-title">{ihtml.escape(item["title"])}</span>\n'
            f'  <span class="card-q">{ihtml.escape(item["subtitle"])}</span>\n'
            f'  <span class="card-go">阅读本篇 →</span>\n'
            f'</a>'
        )
    return (
        f'\n<p class="index-lead">本系列共 {len(articles_meta)} 篇深度专论，可按顺序通读，也可直奔你最关切的切口。</p>\n'
        f'<a class="index-cta" href="{first_href}">从第一篇开始阅读：{first_title} →</a>\n'
        '<div class="part-head"><span class="part-no">全系列篇目</span>'
        '<h2 id="book-articles">本系列文章</h2></div>\n'
        '<div class="card-grid">\n' + "\n".join(cards) + "\n</div>\n"
    )


def render_book(engine, template_str: str, book_dir: Path, cat_name: str):
    md_files = sorted(book_dir.glob("*.md"))
    guide_mds = [p for p in md_files if p.name.startswith("00")]
    essay_mds = [p for p in md_files if not p.name.startswith(("00", "_", "."))]
    if not guide_mds or not essay_mds:
        print(f"[SKIP] {book_dir.name}: guide={len(guide_mds)}, essays={len(essay_mds)}")
        return 0

    articles_meta = []
    for p in essay_mds:
        title, subtitle, body_md = parse_md_meta(p)
        mins = engine.estimate_read_minutes(body_md, "zh")
        articles_meta.append({
            "md_path": p,
            "html_name": p.with_suffix(".html").name,
            "title": title,
            "subtitle": subtitle,
            "body_md": body_md,
            "mins": mins,
        })

    book_title = book_dir.name.replace("《", "〈").replace("》", "〉")
    rendered_count = 0

    for idx, item in enumerate(articles_meta):
        body_html, toc_html = render_clean_body(engine, item["body_md"])
        body_html += build_pager_html(articles_meta, idx)
        html_out = engine.assemble_page(
            template=template_str,
            body_html=body_html,
            toc_html=toc_html,
            title=item["title"],
            subtitle=item["subtitle"],
            doc_type=f"《{book_title}》",
            source_name=item["md_path"].name,
            lang="zh",
            theme="light",
            minutes=item["mins"],
            no_toc=False,
        )
        html_out = html_out.replace('placeholder="搜索正文… ( / )"', 'placeholder="搜索本篇正文…"')
        out_path = item["md_path"].with_suffix(".html")
        out_path.write_text(html_out, encoding="utf-8")
        errs = engine.check_html(out_path)
        if errs:
            print(f"[WARN] {out_path}: {errs}")
        rendered_count += 1

    guide_md = guide_mds[0]
    g_title, g_sub, g_body_md = parse_md_meta(guide_md)
    g_mins = engine.estimate_read_minutes(g_body_md, "zh")
    g_body_html, _ = render_clean_body(engine, g_body_md)

    cards_html = build_book_index_cards(articles_meta)
    m_sec = re.search(r'<h2\s+id="[^"]*">[^<]*(?:篇目|目录)[^<]*</h2>', g_body_html)
    if m_sec:
        next_h2 = re.search(r"<h2\b", g_body_html[m_sec.end():])
        if next_h2:
            end_pos = m_sec.end() + next_h2.start()
            g_body_html = g_body_html[:m_sec.start()] + cards_html + g_body_html[end_pos:]
        else:
            g_body_html = g_body_html[:m_sec.start()] + cards_html
    else:
        g_body_html = cards_html + g_body_html

    g_body_html = re.sub(r'(<h[23])\s+id="[^"]*"', r"\1", g_body_html)
    g_body_html, g_toc_html = engine.ensure_heading_ids_and_toc(g_body_html)

    idx_html = engine.assemble_page(
        template=template_str,
        body_html=g_body_html,
        toc_html=g_toc_html,
        title=g_title,
        subtitle=g_sub,
        doc_type=cat_name or "书籍导读",
        source_name=guide_md.name,
        lang="zh",
        theme="light",
        minutes=g_mins,
        no_toc=False,
    )
    idx_html = idx_html.replace('placeholder="搜索正文… ( / )"', 'placeholder="搜索本页正文…"')
    idx_out = book_dir / "index.html"
    idx_out.write_text(idx_html, encoding="utf-8")
    errs = engine.check_html(idx_out)
    if errs:
        print(f"[WARN] {idx_out}: {errs}")
    rendered_count += 1
    print(f"[OK] {book_dir.name}: {len(articles_meta)} essays + index.html")
    return rendered_count


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("books", nargs="*", help="指定书名目录；省略则处理 tools/books.json 中全部书目")
    ap.add_argument("--md2html-skill", default=str(DEFAULT_MD2HTML_DIR))
    args = ap.parse_args()

    skill_dir = Path(args.md2html_skill)
    engine = load_engine(skill_dir)
    template_str = (skill_dir / "assets" / "template.html").read_text(encoding="utf-8")

    books_conf = json.loads((ROOT / "tools" / "books.json").read_text(encoding="utf-8"))
    targets = args.books if args.books else [k for k in books_conf if not k.startswith("_")]

    total = 0
    for b in targets:
        d = ROOT / b
        if not d.is_dir():
            print(f"[WARN] directory not found: {b}")
            continue
        cat = books_conf.get(b, {}).get("cat", "书籍导读")
        total += render_book(engine, template_str, d, cat)
    print(f"Done: rendered {total} HTML pages.")


if __name__ == "__main__":
    main()
