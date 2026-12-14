#!/usr/bin/env python3
"""docs/legal/*.md → docs/legal/site/*.html (스토어에 적을 공개 페이지용).

사용: python3 scripts/legal-html.py
'> 게시 전에 …' 같은 작성 안내(인용문)는 페이지에 넣지 않습니다.
"""
import html
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / 'docs' / 'legal'
OUT = SRC / 'site'


def inline(t: str) -> str:
    t = html.escape(t, quote=False)
    t = re.sub(r'\*\*(.+?)\*\*', r'<b>\1</b>', t)
    t = re.sub(r'`(.+?)`', r'<code>\1</code>', t)
    t = re.sub(r'(https://[^\s<)]+)', r'<a href="\1">\1</a>', t)
    return t


def convert(md: str) -> tuple[str, str]:
    lines = md.splitlines()
    out, title, i = [], '', 0
    while i < len(lines):
        ln = lines[i]
        if ln.startswith('> ') or not ln.strip():
            i += 1
            continue
        if ln.startswith('# '):
            title = ln[2:].strip()
            out.append(f'<h1>{inline(title)}</h1>')
        elif ln.startswith('## '):
            out.append(f'<h2>{inline(ln[3:])}</h2>')
        elif ln.startswith('### '):
            out.append(f'<h3>{inline(ln[4:])}</h3>')
        elif ln.startswith('|'):
            rows = []
            while i < len(lines) and lines[i].startswith('|'):
                if not re.match(r'^\|[\s\-|]+\|$', lines[i]):
                    rows.append([c.strip() for c in lines[i].strip('|').split('|')])
                i += 1
            head, *body = rows
            out.append('<table><thead><tr>' + ''.join(f'<th>{inline(c)}</th>' for c in head) + '</tr></thead><tbody>'
                       + ''.join('<tr>' + ''.join(f'<td>{inline(c)}</td>' for c in r) + '</tr>' for r in body) + '</tbody></table>')
            continue
        elif re.match(r'^(- |\d+\. )', ln):
            tag = 'ol' if ln[0].isdigit() else 'ul'
            items = []
            while i < len(lines) and re.match(r'^(- |\d+\. )', lines[i]):
                items.append(re.sub(r'^(- |\d+\. )', '', lines[i]))
                i += 1
            out.append(f'<{tag}>' + ''.join(f'<li>{inline(x)}</li>' for x in items) + f'</{tag}>')
            continue
        else:
            out.append(f'<p>{inline(ln)}</p>')
        i += 1
    return title, '\n'.join(out)


PAGE = """<!DOCTYPE html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title}</title>
<style>
body{{margin:0;font-family:-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Noto Sans KR",sans-serif;color:#1E1E1C;background:#fff;line-height:1.7}}
main{{max-width:720px;margin:0 auto;padding:32px 20px 64px}}
h1{{font-size:26px;line-height:1.3;margin:0 0 20px}}h2{{font-size:18px;margin:32px 0 8px}}
p,li{{font-size:15px}}ul,ol{{padding-left:22px}}
table{{border-collapse:collapse;width:100%;font-size:14px;margin:8px 0}}
th,td{{border:1px solid #ECECE8;padding:8px 10px;text-align:left;vertical-align:top}}th{{background:#F4F4F2}}
a{{color:#866000;word-break:break-all}}code{{background:#F4F4F2;padding:1px 4px;border-radius:4px}}
</style></head><body><main>
{body}
</main></body></html>
"""

OUT.mkdir(exist_ok=True)
for name in ('privacy', 'terms'):
    title, body = convert((SRC / f'{name}.md').read_text())
    (OUT / f'{name}.html').write_text(PAGE.format(title=html.escape(title), body=body))
    print(OUT / f'{name}.html')
