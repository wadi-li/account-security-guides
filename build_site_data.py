# -*- coding: utf-8 -*-
"""Генерирует assets/data.js для веб-страницы из content.py."""
import json, os
from content import PACKAGES, DATE, DATE_RU

ROOT = os.path.dirname(os.path.abspath(__file__))
KEYS = {"Microsoft_bezopasnost": "microsoft", "Google_bezopasnost": "google", "Ubuntu_bezopasnost": "ubuntu"}

data = {"date": DATE, "dateRu": DATE_RU, "packages": []}
for p in PACKAGES:
    base = f"{p['slug']}_v{p['version']}_{p.get('date', DATE)}"
    data["packages"].append({
        "id": KEYS[p["slug"]],
        "title": p["title"],
        "subtitle": p["subtitle"],
        "version": p["version"],
        "dateRu": p.get("date_ru", DATE_RU),
        "scope": p["scope"],
        "sections": [{"title": s["title"], "levels": [{"name": n, "items": it} for n, it in s["levels"]]}
                     for s in p["sections"]],
        "files": {ext: f"out/{base}.{ext}" for ext in ("pdf", "docx", "md")},
        "changelog": [{"v": v, "d": d, "t": t} for v, d, t in p["changelog"]],
        "sources": [{"name": n, "url": u} for n, u in p["sources"]],
    })

os.makedirs(os.path.join(ROOT, "assets"), exist_ok=True)
with open(os.path.join(ROOT, "assets", "data.js"), "w", encoding="utf-8") as f:
    f.write("window.GUIDES = " + json.dumps(data, ensure_ascii=False, indent=1) + ";\n")
print("assets/data.js written")
