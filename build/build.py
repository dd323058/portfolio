import html
import json
import re
import struct
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TONES = {"yellow": 1, "teal": 2, "blue": 3, "lilac": 4}
RESERVED = {"top", "main", "projects", "about", "contact"}


class ContentError(Exception):
    pass


def text(value):
    value = re.sub(r"(?<=\w)'(?=\w)", "’", str(value or "").strip())
    return html.escape(value, quote=True)


def rich(value):
    return re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", text(value))


def unbroken(value):
    return re.sub(r"\w+(?:-\w+)+", r'<span class="nowrap">\g<0></span>', text(value))


def lines(items):
    return "\n".join(items)


def size(path):
    data = path.read_bytes()
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        kind = data[12:16]
        if kind == b"VP8 ":
            w, h = struct.unpack("<HH", data[26:30])
            return w & 0x3FFF, h & 0x3FFF
        if kind == b"VP8L":
            bits = struct.unpack("<I", data[21:25])[0]
            return (bits & 0x3FFF) + 1, (bits >> 14 & 0x3FFF) + 1
        if kind == b"VP8X":
            return int.from_bytes(data[24:27], "little") + 1, int.from_bytes(data[27:30], "little") + 1
    if data[:8] == b"\x89PNG\r\n\x1a\n":
        return struct.unpack(">II", data[16:24])
    if data[:2] == b"\xff\xd8":
        at = 2
        while at + 9 < len(data):
            if data[at] != 0xFF:
                break
            marker = data[at + 1]
            if marker == 0xFF:
                at += 1
                continue
            if 0xC0 <= marker <= 0xCF and marker not in (0xC4, 0xC8, 0xCC):
                h, w = struct.unpack(">HH", data[at + 5:at + 9])
                return w, h
            at += 2 + struct.unpack(">H", data[at + 2:at + 4])[0]
    raise ContentError(f"{path.name}: use a WebP, PNG or JPG image")


def image(src, alt=""):
    name = str(src or "").lstrip("/")
    path = (ROOT / name).resolve()
    if not path.is_relative_to(ROOT / "assets") or not path.is_file():
        raise ContentError(f"image not found: {src}")
    w, h = size(path)
    return f'<img src="{text(name)}" width="{w}" height="{h}" loading="lazy" alt="{text(alt)}">'


def title(value):
    words = str(value or "").split()
    if not words:
        raise ContentError("the title is empty")
    if len(words) == 1:
        return f"<span>{text(words[0])}</span>"
    splits = [(" ".join(words[:i]), " ".join(words[i:])) for i in range(1, len(words))]
    first, second = min(splits, key=lambda pair: max(map(len, pair)))
    return f"<span>{text(first)} </span><span>{text(second)}</span>"


def prose(value):
    out = []
    for block in re.split(r"\n\s*\n", str(value or "").replace("\r\n", "\n").strip()):
        bullets, plain = [], []

        def flush():
            if plain:
                out.append(f"          <p>{rich(' '.join(plain))}</p>")
                plain.clear()
            if bullets:
                out.append("          <ul>")
                out.extend(f"            <li>{rich(item)}</li>" for item in bullets)
                out.append("          </ul>")
                bullets.clear()

        for line in block.split("\n"):
            item = re.match(r"\s*[-*]\s+(.*)", line)
            if item:
                if plain:
                    flush()
                bullets.append(item[1])
            elif line.strip():
                if bullets:
                    flush()
                plain.append(line.strip())
        flush()
    return lines(out)


def section_text(s):
    return f"        <section>\n          <h3>{text(s['heading'])}</h3>\n{prose(s.get('body'))}\n        </section>"


def section_decisions(s):
    if not s["items"]:
        raise ContentError("add at least one decision")
    first, *rest = s["items"]
    shot = f"            {image(s['image'], s.get('alt'))}\n" if s.get("image") else ""
    others = lines(f"            <li><strong>{text(i['title'])}</strong> {rich(i['text'])}</li>" for i in rest)
    others = f"\n          <ul>\n{others}\n          </ul>" if rest else ""
    return f"""        <section class="decisions">
          <h3>{text(s['heading'])}</h3>
          <div class="feature">
{shot}            <p><strong>{text(first['title'])}</strong> {rich(first['text'])}</p>
          </div>{others}
        </section>"""


def section_steps(s):
    tag, kind = ("ol", "diagram") if s.get("connected") else ("ul", "diagram pairs")
    items = lines(f"            <li><strong>{text(i['title'])}</strong> {rich(i['text'])}</li>" for i in s["items"])
    return f"""        <figure class="{kind}">
          <figcaption>{text(s['caption'])}</figcaption>
          <{tag}>
{items}
          </{tag}>
        </figure>"""


def section_images(s):
    layout = s.get("layout") or "screens"
    if layout not in {"screens", "wide", "phones", "strip", "dark"}:
        raise ContentError(f"unknown image layout: {layout}")
    shots = lines(f"          {image(i['image'], i.get('alt'))}" for i in s["images"])
    kind = "dark" if layout == "dark" else f"shots {layout}"
    return f"""        <figure class="{kind}">
{shots}
          <figcaption>{text(s['caption'])}</figcaption>
        </figure>"""


def squares(filled, total):
    def draw(numbers):
        return "".join(f"M{i % 10} {i // 10}h.86v.86h-.86z" for i in numbers)

    rest = f'<path class="off" d="{draw(range(filled, total))}"/>' if total > filled else ""
    return f'<svg viewBox="0 0 10 {-(-total // 10)}" aria-hidden="true" focusable="false"><path d="{draw(range(filled))}"/>{rest}</svg>'


def section_numbers(s):
    items = []
    for i in s["items"]:
        filled = int(i["squares"])
        total = max(filled, int(i.get("total") or 0))
        if not 1 <= total <= 200:
            raise ContentError("a number chart needs between 1 and 200 squares")
        items.append(f"            <li>{squares(filled, total)}<strong>{text(i['value'])}</strong> {rich(i['text'])}</li>")
    return f"""        <figure class="numbers">
          <figcaption>{text(s['caption'])}</figcaption>
          <ul>
{lines(items)}
          </ul>
        </figure>"""


SECTIONS = {
    "text": section_text,
    "decisions": section_decisions,
    "steps": section_steps,
    "images": section_images,
    "numbers": section_numbers,
}


def facts(items, indent):
    return lines(f"{indent}<div><dt>{text(i['label'])}</dt><dd>{text(i['value'])}</dd></div>" for i in items or [])


def media(p):
    return "media-tablet" if p.get("device") == "tablet" else "media-phones"


def scene(p, i):
    shots = lines(f"          {image(src)}" for src in p["card_images"])
    tags = lines(f"            <li>{text(tag)}</li>" for tag in p.get("tags") or [])
    tags = f'\n          <ul class="tags" aria-label="Topics">\n{tags}\n          </ul>' if tags else ""
    return f"""      <article class="scene tone-{p['tone']}" aria-labelledby="project-{i}" data-words="{text(p['tiles'])}">
        <h3 id="project-{i}">{title(p['title'])}</h3>
        <div class="media {media(p)}">
{shots}
        </div>
        <div class="scene-text">
          <p class="lead">{unbroken(p['summary'])}</p>{tags}
          <a class="btn" href="#{p['slug']}" aria-haspopup="dialog">View case study<span class="visually-hidden">: {text(p['title'])}</span></a>
        </div>
      </article>"""


def case(p, i, total, after):
    shots = lines(f"          {image(s['image'], s.get('alt'))}" for s in p["cover_images"])
    body = []
    for n, s in enumerate(p.get("sections") or [], 1):
        kind = s.get("_block")
        if kind not in SECTIONS:
            raise ContentError(f"section {n}: unknown type {kind}")
        try:
            body.append(SECTIONS[kind](s))
        except KeyError as missing:
            raise ContentError(f"section {n} ({kind}): fill in {missing}") from None
        except (ContentError, ValueError, TypeError) as problem:
            raise ContentError(f"section {n} ({kind}): {problem}") from None
    rows = facts(p.get("facts"), "          ")
    details = f'        <dl class="facts">\n{rows}\n        </dl>\n' if rows else ""
    follow = "" if after is p else f"""
      <a class="case-next tone-{after['tone']}" href="#{after['slug']}" data-next>
        <span class="btn">Next case study</span>
        <span class="case-next-title">{title(after['title'])}</span>
      </a>"""
    return f"""  <dialog class="case tone-{p['tone']}" id="{p['slug']}" aria-labelledby="case-{i}">
    <div class="case-page">
      <header class="case-cover">
        <h2 id="case-{i}" tabindex="-1">{title(p['title'])}</h2>
        <div class="case-intro">
          <p class="lead">{unbroken(p['summary'])}</p>
        </div>
{details}        <div class="media {media(p)}">
{shots}
        </div>
      </header>
      <div class="case-bar">
        <p>case study {i} of {total}</p>
        <a href="#projects" data-close>Close</a>
      </div>
      <div class="case-text">
{lines(body)}
      </div>{follow}
    </div>
  </dialog>"""


def load():
    projects = []
    for path in sorted((ROOT / "content/projects").glob("*.json")):
        p = json.loads(path.read_text(encoding="utf-8"))
        if p.get("hidden"):
            continue
        p["slug"] = path.stem
        if not re.fullmatch(r"[a-z0-9]+(-[a-z0-9]+)*", path.stem) or path.stem in RESERVED or re.match(r"(project|case|tile)-\w+$", path.stem):
            raise ContentError(f"{path.name}: rename the file with small letters, numbers and hyphens")
        if p.get("colour") not in TONES:
            raise ContentError(f"{path.name}: choose a colour")
        p["tone"] = TONES[p["colour"]]
        if not re.fullmatch(r"[A-Z0-9]{1,9}( [A-Z0-9]{1,9}){0,3}", p.get("tiles") or ""):
            raise ContentError(f"{path.name}: tile words need capital letters, up to 4 words of 9 letters")
        projects.append(p)
    if not projects:
        raise ContentError("at least one project must be visible")
    return sorted(projects, key=lambda p: (p.get("order") or 999, p["slug"]))


def build():
    projects = load()
    site = json.loads((ROOT / "content/site.json").read_text(encoding="utf-8"))
    if not re.fullmatch(r"https://[^\s\"<>]+", site["linkedin"]):
        raise ContentError("the LinkedIn address must start with https://")
    scenes, cases = [], []
    for i, p in enumerate(projects, 1):
        try:
            scenes.append(scene(p, i))
            cases.append(case(p, i, len(projects), projects[i % len(projects)]))
        except KeyError as missing:
            raise ContentError(f"{p['slug']}: fill in {missing}") from None
        except (ContentError, TypeError) as problem:
            raise ContentError(f"{p['slug']}: {problem}") from None
    parts = {
        "statement": text(site["statement"]),
        "projects": lines(scenes),
        "about_lead": text(site["about_lead"]),
        "about_text": prose(site["about_text"]).replace("          <", "            <"),
        "about_facts": facts(site["about_facts"], "              "),
        "contact_text": text(site["contact_text"]),
        "linkedin": text(site["linkedin"]),
        "cases": lines(cases),
    }
    page = (ROOT / "build/template.html").read_text(encoding="utf-8")
    page = re.sub(r"\{\{(\w+)\}\}", lambda m: parts[m[1]], page)
    (ROOT / "index.html").write_text(page, encoding="utf-8")
    print(f"index.html built with {len(projects)} projects")


if __name__ == "__main__":
    try:
        build()
    except (ContentError, json.JSONDecodeError, KeyError) as problem:
        sys.exit(f"::error::{problem}")
