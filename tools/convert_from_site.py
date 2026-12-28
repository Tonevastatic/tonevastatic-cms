"""
One-time conversion of the published website (the WordPress export) into the
content files the new editor uses.

Usage: python3 tools/convert_from_site.py OLD_SITE_DIR NEW_REPO_DIR

Reads every page of OLD_SITE_DIR (bg/... and en/...), and writes:
  content/pages/<slug>.json      one file per page, Bulgarian and English together
  content/sections/<slug>.json   the menu sections, in menu order
  content/settings/home.json     home page post
  content/settings/footer.json   footer: fellow artists, social links, email
  content/settings/contact.json  contact page text
  content/settings/site.json     default page descriptions
  images/<file>                  every image a page uses, full size, once
and prints a report of anything unusual.

File format (the editor's "single file" format): {"bg": {...}, "en": {...}}.
Fields that are the same in both languages (section, address, pictures,
settings) are stored under "bg" only; the shared images and videos ("shared")
are stored under both.
"""
import json
import os
import re
import shutil
import sys
import urllib.parse

from bs4 import BeautifulSoup, NavigableString

OLD, NEW = sys.argv[1], sys.argv[2]
LANGS = ("bg", "en")
REPORT = []


def note(page, text):
    REPORT.append(f"{page}: {text}")


# ---------------------------------------------------------------- reading

def soup_of(lang, path):
    f = os.path.join(OLD, lang, path, "index.html") if path else os.path.join(OLD, lang, "index.html")
    if not os.path.exists(f):
        return None
    return BeautifulSoup(open(f, encoding="utf-8"), "lxml")


def site_path(page_dir, url):
    """A link or image address in a page, as a path from the site root."""
    url = urllib.parse.unquote(url.split("#")[0].split("?")[0])
    return os.path.normpath(os.path.join(page_dir, url)).replace(os.sep, "/")


SIZED = re.compile(r"-\d+x\d+(\.\w+)$")


def image_key(path):
    """wp-content/uploads/2026/12/medea-1-1024x682.webp -> the full-size file of that image."""
    base = SIZED.sub(r"\1", path)
    plain = re.sub(r"-scaled(\.\w+)$", r"\1", base)
    for candidate in (plain, base, re.sub(r"(\.\w+)$", r"-scaled\1", plain)):
        if os.path.exists(os.path.join(OLD, candidate)):
            return candidate
    # only a smaller size was published: use the largest one there is
    folder, name = os.path.split(plain)
    stem, ext = os.path.splitext(name)
    sizes = []
    for n in os.listdir(os.path.join(OLD, folder)):
        m = re.match(re.escape(stem) + r"-(\d+)x(\d+)" + re.escape(ext) + "$", n)
        if m:
            sizes.append((int(m.group(1)), n))
    if sizes:
        return os.path.join(folder, max(sizes)[1]).replace(os.sep, "/")
    return path


IMAGES = {}  # site path of the full-size file -> name in images/


def image(page_dir, url):
    """Copy an image into images/ (once) and return its path for the content files."""
    key = image_key(site_path(page_dir, url))
    if key not in IMAGES:
        name = os.path.basename(key)
        name = re.sub(r"-scaled(\.\w+)$", r"\1", name)
        taken = set(IMAGES.values())
        stem, ext = os.path.splitext(name)
        n = 2
        while name in taken:
            name = f"{stem}-{n}{ext}"
            n += 1
        IMAGES[key] = name
    return "/images/" + IMAGES[key]


def inner_html(el):
    return "".join(str(c) for c in el.contents).strip()


def is_empty(el):
    return not el.get_text(strip=True) and not el.find(["img", "iframe"])


def video_url(iframe):
    src = iframe.get("src", "")
    m = re.search(r"youtube\.com/embed/([\w-]+)(?:\?start=(\d+))?", src)
    if m:
        start = m.group(2)
        return f"https://www.youtube.com/watch?v={m.group(1)}" + (f"&t={start}" if start and start != "0" else "")
    m = re.search(r"player\.vimeo\.com/video/(\d+)", src)
    if m:
        return f"https://vimeo.com/{m.group(1)}"
    m = re.search(r"facebook\.com/plugins/video\.php\?href=([^&]+)", src)
    if m:
        return urllib.parse.unquote(m.group(1))
    return src


def text_html(el):
    """Paragraphs of a text column, without empty ones."""
    parts = []
    for c in el.find_all(recursive=False):
        if c.name == "p" and is_empty(c):
            continue
        parts.append(str(c))
    return "".join(parts)


def column_blocks(page, el):
    """The blocks in one column of a two-column row."""
    if "video-wrapper" in (el.get("class") or []):
        return [{"type": "video", "urls": [video_url(el.find("iframe"))]}]
    blocks = []
    for c in el.find_all(recursive=False):
        cls = c.get("class") or []
        if c.name == "ul":
            blocks.append({"type": "list", "text": f"<ul>{inner_html(c)}</ul>"})
        elif c.name == "p":
            if is_empty(c):
                continue
            if blocks and blocks[-1]["type"] == "text" and blocks[-1].get("style", "normal") == "normal":
                blocks[-1]["text"] += str(c)
            else:
                blocks.append({"type": "text", "style": "normal", "text": str(c)})
        elif c.name == "div" and "prose" in cls:
            blocks.extend(column_blocks(page, c))
        else:
            note(page, f"kept as HTML inside a column: <{c.name} class={cls}>")
            blocks.append({"type": "html", "html": str(c)})
    return blocks


def blocks_of(page, lang, entry, page_dir):
    """The blocks of one language of a page, from its <div class="entry">."""
    blocks, sponsors = [], []
    for c in entry.find_all(recursive=False):
        cls = c.get("class") or []
        if c.name == "h1":
            continue
        if c.name == "h2":
            blocks.append({"type": "heading", "style": "subtitle" if "subtitle" in cls else "normal", "text": inner_html(c)})
        elif c.name == "p" and "description" in cls:
            blocks.append({"type": "text", "style": "description", "text": f"<p>{inner_html(c)}</p>"})
        elif c.name == "p" and "sponsor-name" in cls:
            blocks.append({"type": "text", "style": "small", "text": f"<p>{inner_html(c)}</p>"})
        elif c.name == "p":
            if not is_empty(c):
                blocks.append({"type": "text", "style": "normal", "text": str(c)})
        elif c.name == "div" and "prose" in cls:  # text, or the intro of a series
            html = text_html(c)
            if html:
                blocks.append({"type": "text", "style": "normal", "text": html})
        elif c.name == "div" and "cards" in cls:
            continue  # cards of the sub-pages: drawn from the pages themselves
        elif c.name == "div" and "gallery-component-wrapper" in cls:
            imgs = c.select("img[data-album-image]")
            blocks.append({"type": "gallery", "layout": "mosaic", "columns": 3, "place": "left",
                           "images": [image(page_dir, i.get("data-full") or i["src"]) for i in imgs]})
        elif c.name == "div" and "grid" in cls and "c2" in cls:
            cols = c.find_all(recursive=False)
            if len(cols) == 1 and cols[0].find("ul", class_="authors") and len(cols[0].find_all(recursive=False)) == 1:
                blocks.append({"type": "list", "text": f"<ul>{inner_html(cols[0].find('ul'))}</ul>"})
            else:
                parts = [column_blocks(page, col) for col in cols]
                blocks.append({"type": "columns", "left": parts[0] if parts else [], "right": parts[1] if len(parts) > 1 else []})
                if len(cols) > 2:
                    note(page, f"{lang}: a row with {len(cols)} columns, the extra ones dropped")
        elif c.name == "div" and "grid" in cls and "c3" in cls and c.find("iframe"):
            blocks.append({"type": "video", "urls": [video_url(i) for i in c.find_all("iframe")]})
        elif c.name == "div" and "top-margin" in cls and c.find("iframe"):
            blocks.append({"type": "video", "urls": [video_url(i) for i in c.find_all("iframe")]})
        elif c.name == "div" and "sponsor" in cls:
            img = c.find("img")
            sponsors.append({"type": "sponsor",
                             "logo": image(page_dir, img["src"]) if img else "",
                             "lines": [inner_html(p) for p in c.find_all("p")]})
        elif c.name == "hr":
            blocks.append({"type": "separator"})
        elif c.name == "figure" and c.find("img"):
            img = c.find("img")
            blocks.append({"type": "image", "image": image(page_dir, img["src"]), "size": "large", "place": "center"})
        elif c.name == "div" and "grid" in cls and not c.get_text(strip=True) and not c.find(["img", "iframe"]):
            continue  # an empty grid of an empty section
        else:
            note(page, f"{lang}: kept as HTML: <{c.name} class={cls}>")
            blocks.append({"type": "html", "html": str(c)})
    return blocks + sponsors


def same_gallery(a, b):
    return a["type"] == "gallery" and b["type"] == "gallery" and a["images"] == b["images"]


# ---------------------------------------------------------------- the pages

def page_dirs():
    out = []
    for root, _, files in os.walk(os.path.join(OLD, "bg")):
        if "index.html" in files:
            out.append(os.path.relpath(root, os.path.join(OLD, "bg")).replace(os.sep, "/").replace(".", ""))
    return sorted(out, key=lambda p: (p.count("/"), p))


def card_order(lang, path):
    """The order of the cards on a section or series page: [child path, ...]."""
    s = soup_of(lang, path)
    return [site_path(os.path.join(lang, path), a["href"]).split("/", 1)[1].rsplit("/index.html", 1)[0]
            for a in s.select("main .cards a.card")]


def meta(s, name, attr="name"):
    m = s.find("meta", attrs={attr: name})
    return m.get("content", "").strip() if m else ""


def main():
    os.makedirs(os.path.join(NEW, "content", "pages"), exist_ok=True)
    os.makedirs(os.path.join(NEW, "content", "sections"), exist_ok=True)
    os.makedirs(os.path.join(NEW, "content", "settings"), exist_ok=True)

    dirs = page_dirs()
    sections = [p for p in dirs if p and "/" not in p and p != "contact"]
    home = {lang: soup_of(lang, "") for lang in LANGS}
    default_desc = {lang: meta(home[lang], "description") for lang in LANGS}

    # menu order of the sections
    nav = [a["href"].split("/")[0] for a in home["bg"].select("nav.main-navigation a")]
    sections.sort(key=lambda s: nav.index(s) if s in nav else 99)

    slugs = {}  # old path ("stage/medea") -> file name of the page
    used = set()
    for p in dirs:
        if p.count("/") >= 1:
            name = p.split("/")[-1]
            if name in used:  # the same address in another section, e.g. ecorche
                name = f"{name}-{p.split('/')[0]}"
            used.add(name)
            slugs[p] = name

    for order, sec in enumerate(sections, 1):
        data = {lang: {"title": soup_of(lang, sec).find("main").find("h1").get_text(strip=True)} for lang in LANGS}
        data["bg"].update({"order": order, "hidden": False})
        json.dump(data, open(os.path.join(NEW, "content", "sections", sec + ".json"), "w", encoding="utf-8"), ensure_ascii=False, indent=2)

    count = 0
    for p in dirs:
        if p.count("/") < 1 or p == "contact":
            continue
        section, rest = p.split("/", 1)
        parent_path = p.rsplit("/", 1)[0]
        parent = slugs.get(parent_path) if parent_path.count("/") >= 1 else None
        per_lang = {}
        for lang in LANGS:
            s = soup_of(lang, p)
            if s is None:
                note(p, f"no {lang} page")
                continue
            m = s.find("main")
            entry = m.select_one(".entry") or m.find("section")
            body = " ".join(s.find("body").get("class", []))
            desc = meta(s, "description")
            per_lang[lang] = {
                "title": m.find("h1").get_text(strip=True),
                "description": "" if desc == default_desc[lang] else desc,
                "blocks": blocks_of(p, lang, entry, os.path.join(lang, p)),
                "_narrow": "page-template-detail" in body,
                "_card": meta(s, "og:image", "property"),
            }
        bg, en = per_lang["bg"], per_lang.get("en")

        # galleries at the end that are the same in both languages: shared
        shared = []
        if en:
            while bg["blocks"] and en["blocks"]:
                a, b = bg["blocks"][-1], en["blocks"][-1]
                if a["type"] == "sponsor" or b["type"] == "sponsor":
                    break
                if not same_gallery(a, b):
                    break
                shared.insert(0, bg["blocks"].pop())
                en["blocks"].pop()
            # sponsors go after the shared part anyway; keep them in each language

        # the page's place in its section or series
        listing = card_order("bg", parent_path)
        order = listing.index(p) + 1 if p in listing else 999
        if order == 999:
            note(p, "not listed on its section page")

        card = bg["_card"]
        out = {"bg": {
            "title": bg["title"],
            "section": section,
            **({"parent": parent} if parent else {}),
            "order": order,
            "draft": False,
            "narrow": bg["_narrow"],
            "card_image": image(os.path.join("bg", p), card) if card and "social-fallback" not in card else "",
            "description": bg["description"],
            "blocks": bg["blocks"],
            "shared": shared,
        }}
        if slugs[p] != p.split("/")[-1]:
            out["bg"]["url"] = p.split("/")[-1]
        if en:
            out["en"] = {"title": en["title"], "description": en["description"], "blocks": en["blocks"], "shared": shared}
        json.dump(out, open(os.path.join(NEW, "content", "pages", slugs[p] + ".json"), "w", encoding="utf-8"), ensure_ascii=False, indent=2)
        count += 1

    # ------------------------------------------------ settings
    foot = {lang: home[lang].find("footer") for lang in LANGS}
    artists = []
    for i, a in enumerate(foot["bg"].select("#artists-menu a")):
        en_a = foot["en"].select("#artists-menu a")
        artists.append({"name_bg": a.get_text(strip=True), "name_en": en_a[i].get_text(strip=True) if i < len(en_a) else a.get_text(strip=True), "url": a["href"]})
    contact = {lang: soup_of(lang, "contact") for lang in LANGS}
    email = contact["bg"].select_one("form[data-to]")["data-to"]
    settings = {
        "footer": {"artists_label_bg": foot["bg"].select_one(".artists-toggle").get_text(strip=True),
                   "artists_label_en": foot["en"].select_one(".artists-toggle").get_text(strip=True),
                   "artists": artists,
                   "facebook": (foot["bg"].select_one('a[aria-label="Facebook"]') or {}).get("href", ""),
                   "instagram": (foot["bg"].select_one('a[aria-label="Instagram"]') or {}).get("href", ""),
                   "email": email,
                   "show_upload": True},
        "contact": {lang: {"title": contact[lang].find("main").find("h1").get_text(strip=True),
                           "text": inner_html(contact[lang].select_one(".contact-note"))} for lang in LANGS},
        "site": {"description_bg": default_desc["bg"], "description_en": default_desc["en"]},
        "home": {"featured": "", "image": ""},
    }
    for name, data in settings.items():
        json.dump(data, open(os.path.join(NEW, "content", "settings", name + ".json"), "w", encoding="utf-8"), ensure_ascii=False, indent=2)

    # ------------------------------------------------ images
    os.makedirs(os.path.join(NEW, "images"), exist_ok=True)
    total = 0
    for key, name in IMAGES.items():
        shutil.copy2(os.path.join(OLD, key), os.path.join(NEW, "images", name))
        total += os.path.getsize(os.path.join(OLD, key))
    print(f"{len(sections)} sections, {count} pages, {len(IMAGES)} images ({total / 1e6:.0f} MB)")
    print("\n".join(REPORT) or "nothing unusual")


main()
