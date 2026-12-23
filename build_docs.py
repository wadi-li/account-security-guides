"""Создаёт страницы дополнительных инструкций из Markdown."""
from pathlib import Path
from html import escape
import markdown

root = Path(__file__).resolve().parent
for name, title in [("fido2", "Ключ FIDO2"), ("vpn", "VPN"), ("inventory", "Список приложений")]:
    source = root / "docs" / (name + ".md")
    body = markdown.markdown(source.read_text(encoding="utf-8-sig"), extensions=["tables", "fenced_code"])
    page = f"""<!doctype html>
<html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{escape(title)}</title><link rel="stylesheet" href="../assets/style.css">
<style>main{{max-width:900px;margin:auto;padding:24px}}table{{display:block;overflow-x:auto;border-collapse:collapse}}td,th{{border:1px solid #888;padding:8px}}pre{{overflow:auto;padding:12px;background:#e8edf1;color:#18232b}}a{{text-decoration:underline}}</style>
</head><body><main><p><a href="../index.html#extra">← К памяткам</a></p>{body}</main></body></html>"""
    source.with_suffix(".html").write_text(page, encoding="utf-8")
