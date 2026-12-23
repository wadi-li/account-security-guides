# -*- coding: utf-8 -*-
import re, os, sys
from content import PACKAGES, DATE, DATE_RU

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "out")
os.makedirs(OUT, exist_ok=True)
TOKEN = re.compile(r"(\*\*[^*]+\*\*|`[^`]+`)")

def tokens(s):
    for part in TOKEN.split(s):
        if not part:
            continue
        if part.startswith("**"):
            yield "b", part[2:-2]
        elif part.startswith("`"):
            yield "c", part[1:-1]
        else:
            yield "t", part

def fname(p, ext):
    return f"{p['slug']}_v{p['version']}_{p.get('date', DATE)}.{ext}"

def vline(p):
    return f"Версия {p['version']} от {p.get('date_ru', DATE_RU)}"

# ---------------- Markdown ----------------
def build_md(p):
    L = [f"# {p['title']}", "", f"**{vline(p)}** · файл `{fname(p,'md')}`", "",
         p["subtitle"], "", f"> {p['scope']}", ""]
    for sec in p["sections"]:
        L += [f"## {sec['title']}", ""]
        for lvl, items in sec["levels"]:
            L += [f"### {lvl}", ""]
            L += [f"- [ ] {it}" for it in items]
            L.append("")
    L += ["## История версий", "", "| Версия | Дата | Изменения |", "|---|---|---|"]
    L += [f"| {v} | {d} | {t} |" for v, d, t in p["changelog"]]
    L += ["", "## Источники", ""]
    L += [f"- [{n}]({u})" for n, u in p["sources"]]
    L.append("")
    open(os.path.join(OUT, fname(p, "md")), "w", encoding="utf-8").write("\n".join(L))

# ---------------- DOCX ----------------
from docx import Document
from docx.shared import Pt, Cm, RGBColor
from docx.enum.text import WD_BREAK
from docx.oxml.ns import qn
from docx.oxml import OxmlElement
import docx.opc.constants as C

def add_runs(par, s, size=None):
    for kind, txt in tokens(s):
        r = par.add_run(txt)
        if kind == "b":
            r.bold = True
        if kind == "c":
            r.font.name = "Consolas"
            r._element.rPr.rFonts.set(qn("w:eastAsia"), "Consolas")
        if size:
            r.font.size = Pt(size)

def add_link(par, text, url):
    rid = par.part.relate_to(url, C.RELATIONSHIP_TYPE.HYPERLINK, is_external=True)
    h = OxmlElement("w:hyperlink"); h.set(qn("r:id"), rid)
    r = OxmlElement("w:r"); rp = OxmlElement("w:rPr")
    u = OxmlElement("w:u"); u.set(qn("w:val"), "single"); rp.append(u)
    col = OxmlElement("w:color"); col.set(qn("w:val"), "1F3A68"); rp.append(col)
    r.append(rp); t = OxmlElement("w:t"); t.text = text; r.append(t); h.append(r)
    par._p.append(h)

def field(par, instr):
    r = par.add_run()
    for tag, val in (("begin", None), ("instr", instr), ("separate", None), ("end", None)):
        if tag == "instr":
            e = OxmlElement("w:instrText"); e.set(qn("xml:space"), "preserve"); e.text = val
        else:
            e = OxmlElement("w:fldChar"); e.set(qn("w:fldCharType"), tag)
        r._r.append(e)

def build_docx(p):
    d = Document()
    st = d.styles["Normal"]; st.font.name = "Calibri"; st.font.size = Pt(10.5)
    for s in d.sections:
        s.page_height, s.page_width = Cm(29.7), Cm(21.0)
        s.left_margin = s.right_margin = Cm(2); s.top_margin = s.bottom_margin = Cm(1.8)
        hp = s.header.paragraphs[0]
        hp.text = f"{p['title']} · {vline(p)}"; hp.runs[0].font.size = Pt(8.5)
        fp = s.footer.paragraphs[0]
        r = fp.add_run(f"{fname(p,'docx')} · стр. "); r.font.size = Pt(8.5)
        field(fp, "PAGE")
    for lvl in ("Title", "Heading 1", "Heading 2"):
        d.styles[lvl].font.color.rgb = RGBColor(0x1A, 0x1A, 0x1A)
    d.add_paragraph(p["title"], style="Title")
    vp = d.add_paragraph(); rr = vp.add_run(vline(p)); rr.bold = True
    d.add_paragraph(p["subtitle"])
    sp = d.add_paragraph(); add_runs(sp, p["scope"], 9.5)
    for i, sec in enumerate(p["sections"]):
        if i == 1:
            d.add_paragraph().add_run().add_break(WD_BREAK.PAGE)
        d.add_heading(sec["title"], level=1)
        for lvl, items in sec["levels"]:
            d.add_heading(lvl, level=2)
            for it in items:
                par = d.add_paragraph()
                par.paragraph_format.left_indent = Cm(0.6)
                par.paragraph_format.first_line_indent = Cm(-0.6)
                par.paragraph_format.space_after = Pt(2)
                par.add_run("☐  ")
                add_runs(par, it)
    d.add_heading("История версий", level=1)
    t = d.add_table(rows=1, cols=3); t.style = "Table Grid"
    for c, h in zip(t.rows[0].cells, ("Версия", "Дата", "Изменения")):
        c.text = h; c.paragraphs[0].runs[0].bold = True
    for v, dt, tx in p["changelog"]:
        cells = t.add_row().cells
        cells[0].text, cells[1].text, cells[2].text = v, dt, tx
    d.add_heading("Источники", level=1)
    for n, u in p["sources"]:
        par = d.add_paragraph(style="List Bullet"); par.add_run(n + ": "); add_link(par, u, u)
    cp = d.core_properties
    cp.title = p["title"]; cp.subject = vline(p); cp.version = p["version"]
    cp.revision = int(p["version"].replace(".", "")); cp.keywords = f"v{p['version']}"
    d.save(os.path.join(OUT, fname(p, "docx")))

# ---------------- PDF ----------------
from reportlab.lib.pagesizes import A4
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import (BaseDocTemplate, PageTemplate, Frame, Paragraph,
                                Spacer, KeepInFrame, FrameBreak, Table, TableStyle)
from reportlab.lib import colors
from xml.sax.saxutils import escape

FD = os.environ.get("DEJAVU_FONT_DIR", "/usr/share/fonts/truetype/dejavu/").rstrip("/\\") + os.sep
regular = "DejaVuSansCondensed.ttf" if os.path.isfile(FD + "DejaVuSansCondensed.ttf") else "DejaVuSans.ttf"
bold = "DejaVuSansCondensed-Bold.ttf" if os.path.isfile(FD + "DejaVuSansCondensed-Bold.ttf") else "DejaVuSans-Bold.ttf"
pdfmetrics.registerFont(TTFont("DV", FD + regular))
pdfmetrics.registerFont(TTFont("DVB", FD + bold))
pdfmetrics.registerFont(TTFont("DVM", FD + "DejaVuSansMono.ttf"))
from reportlab.pdfbase.pdfmetrics import registerFontFamily
registerFontFamily("DV", normal="DV", bold="DVB", italic="DV", boldItalic="DVB")

def rl(s):
    out = []
    for kind, txt in tokens(s):
        e = escape(txt)
        if kind == "b": out.append(f"<b>{e}</b>")
        elif kind == "c": out.append(f'<font face="DVM" size="7.6">{e}</font>')
        else: out.append(e)
    return "".join(out)

def build_pdf(p):
    W, H = A4
    M = 12 * mm
    path = os.path.join(OUT, fname(p, "pdf"))
    S = dict(
        title=ParagraphStyle("t", fontName="DVB", fontSize=15, leading=18),
        sub=ParagraphStyle("s", fontName="DV", fontSize=9, leading=11.5),
        scope=ParagraphStyle("sc", fontName="DV", fontSize=8.3, leading=10.5),
        h1=ParagraphStyle("h1", fontName="DVB", fontSize=11, leading=13.5, spaceBefore=5, spaceAfter=2,
                          textColor=colors.white, backColor=colors.black, borderPadding=(2, 3, 2, 3)),
        h2=ParagraphStyle("h2", fontName="DVB", fontSize=9.4, leading=11.5, spaceBefore=4, spaceAfter=1),
        it=ParagraphStyle("it", fontName="DV", fontSize=8.6, leading=10.6, leftIndent=11, firstLineIndent=-11, spaceAfter=1.2),
        small=ParagraphStyle("sm", fontName="DV", fontSize=7, leading=8.6),
        smallb=ParagraphStyle("smb", fontName="DVB", fontSize=7.6, leading=9.2, spaceBefore=4),
    )

    def deco(c, doc):
        c.saveState()
        c.setFont("DV", 7.5)
        c.drawString(M, H - 8 * mm, f"{p['title']}")
        c.drawRightString(W - M, H - 8 * mm, vline(p))
        c.setLineWidth(0.4); c.line(M, H - 9.3 * mm, W - M, H - 9.3 * mm)
        c.line(M, 9.5 * mm, W - M, 9.5 * mm)
        side = "Лист 1 — основная инструкция" if doc.page == 1 else "Лист 2 (оборот) — дополнительные разделы"
        c.drawString(M, 6.5 * mm, f"{fname(p,'pdf')} · {side}")
        c.drawRightString(W - M, 6.5 * mm, f"стр. {doc.page}/2")
        c.restoreState()

    fr = Frame(M, 11 * mm, W - 2 * M, H - 22 * mm, leftPadding=0, rightPadding=0, topPadding=0, bottomPadding=0)
    doc = BaseDocTemplate(path, pagesize=A4, pageTemplates=[PageTemplate(frames=[fr], onPage=deco)],
                          title=f"{p['title']} v{p['version']}", author="LV System", subject=vline(p))

    def sec_flow(sec):
        f = [Paragraph(escape(sec["title"]), S["h1"])]
        for lvl, items in sec["levels"]:
            f.append(Paragraph(escape(lvl), S["h2"]))
            f += [Paragraph("☐ " + rl(it), S["it"]) for it in items]
        return f

    head = [Paragraph(escape(p["title"]), S["title"]),
            Paragraph(f"<b>{escape(vline(p))}</b> · {escape(p['subtitle'])}", S["sub"]), Spacer(1, 3)]
    box = Table([[Paragraph(rl(p["scope"]), S["scope"])]], colWidths=[W - 2 * M])
    box.setStyle(TableStyle([("BOX", (0, 0), (-1, -1), 0.6, colors.black),
                             ("LEFTPADDING", (0, 0), (-1, -1), 5), ("RIGHTPADDING", (0, 0), (-1, -1), 5),
                             ("TOPPADDING", (0, 0), (-1, -1), 3), ("BOTTOMPADDING", (0, 0), (-1, -1), 4)]))
    page1 = head + [box] + sec_flow(p["sections"][0])
    page2 = []
    for sec in p["sections"][1:]:
        page2 += sec_flow(sec)
    page2.append(Paragraph("История версий", S["smallb"]))
    page2 += [Paragraph(f"<b>v{v}</b> ({escape(d)}): {escape(t)}", S["small"]) for v, d, t in p["changelog"]]
    page2.append(Paragraph("Источники", S["smallb"]))
    page2 += [Paragraph(f'{escape(n)}: <link href="{u}">{escape(u)}</link>', S["small"]) for n, u in p["sources"]]
    fw, fh = W - 2 * M, H - 22 * mm
    story = [KeepInFrame(fw, fh, page1, mode="shrink"), FrameBreak(),
             KeepInFrame(fw, fh, page2, mode="shrink")]
    doc.build(story)

# python build.py            — все пакеты
# python build.py microsoft  — только указанные
only = [a.lower() for a in sys.argv[1:]]
for p in PACKAGES:
    if only and not any(p["slug"].lower().startswith(a) for a in only):
        continue
    build_md(p); build_docx(p); build_pdf(p)
print("done")
