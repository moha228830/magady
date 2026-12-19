"""Extract the Shopivet homepage content from the saved HTML into a JSON file
the Next.js components read. Run from the project root:

    python scripts/extract-shopivet.py

Input : docs/research/shopivet/sections/*.html (split from home-desktop.html)
Output: src/components/sites/shopivet/content.json
        docs/research/shopivet/asset-map.json (remote URL -> local path)
"""
import json
import re
from pathlib import Path
from urllib.parse import urlparse

from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parent.parent
SEC = ROOT / "docs/research/shopivet/sections"
OUT = ROOT / "src/components/sites/shopivet/content.json"
ASSET_MAP = ROOT / "docs/research/shopivet/asset-map.json"
PREFIX = "/ar-gcc"

assets: dict[str, str] = {}


def soup(name_part):
    f = next(SEC.glob(f"*{name_part}*.html"))
    s = BeautifulSoup(f.read_text(encoding="utf-8"), "html.parser")
    for t in s(["style", "script"]):
        t.decompose()
    return s


def txt(el):
    return re.sub(r"\s+", " ", el.get_text(" ")).strip() if el else ""


def local_href(href):
    """Keep internal links internal (strip the /ar-gcc market prefix)."""
    if not href:
        return "#"
    if href.startswith(PREFIX):
        href = href[len(PREFIX):] or "/"
    return href


def asset(url, folder, width=None):
    """Register a remote image and return its local public path."""
    if not url:
        return None
    if url.startswith("//"):
        url = "https:" + url
    u = urlparse(url)
    base = Path(u.path).name
    clean = f"{u.scheme}://{u.netloc}{u.path}"
    if width:
        clean += f"?width={width}"
    local = f"/sites/shopivet/{folder}/{base}"
    assets[clean] = local
    return local


def node(li):
    """A menu <li>: either a plain <a>, or <details><summary data-url> with a child <ul>."""
    summ = li.find("summary")
    if summ is not None and summ.find_parent("li") is li:
        head = summ.select_one(".hdt-category-dropdown-item__heading") or summ.select_one(".hdt-menu-link-text") or summ
        title = txt(head)
        href = local_href(summ.get("data-url"))
        sub = summ.find_next_sibling() and summ.parent.find("ul")
        item = {"title": title, "href": href}
        if sub:
            item["children"] = [node(c) for c in sub.find_all("li", recursive=False)]
        return item
    a = li.find("a")
    return {"title": txt(a) if a else txt(li), "href": local_href(a.get("href")) if a else "#"}


def menu(ul):
    return [node(li) for li in ul.find_all("li", recursive=False)]


def header():
    s = soup("header_menu")
    cats = s.find("ul", class_="hdt-categories-list")
    animals = []
    for li in cats.find_all("li", recursive=False):
        n = node(li)
        img = li.find("img")
        n["icon"] = asset(img.get("src"), "menu") if img else None
        animals.append(n)
    nav = menu(s.find("ul", class_="hdt-nav__ul"))
    logo = next(i for i in s.find_all("img") if "logo" in (i.get("src") or ""))
    flag = next((i for i in s.find_all("img") if "kingdom" in (i.get("src") or "")), None)
    return {"logo": asset(logo["src"], "brand", 300), "flag": asset(flag["src"], "brand") if flag else None,
            "animals": animals, "nav": nav}


def animals_list(key):
    s = soup(key)
    out = []
    for it in s.select(".hdt-collection-item"):
        img = it.find("img")
        a = it.find("a", href=True)
        title = txt(it.select_one("[class*=title]")) or (img.get("alt") if img else "")
        out.append({"title": title, "href": local_href(a["href"]) if a else "#",
                    "image": asset(img.get("src"), "collections", 256) if img else None})
    heading = txt(s.select_one("h2"))
    return {"heading": heading, "items": out}


def health():
    s = soup("health01")
    return {"heading": txt(s.select_one(".svhp-head h2")), "sub": txt(s.select_one(".svhp-head p")),
            "all": {"title": txt(s.select_one(".svhp-all")), "href": local_href(s.select_one(".svhp-all")["href"])},
            "items": [{"title": txt(a.span), "href": local_href(a["href"]), "image": asset(a.img["src"], "health", 160)}
                      for a in s.select(".svhp-tile")]}


def products(key):
    s = soup(key)
    out = []
    for c in s.select("hdt-card-product"):
        a = c.select_one(".hdt-card-product__title")
        img = c.select_one("img.hdt-card-product__media--main") or c.find("img")
        hover = c.select("img")[1] if len(c.select("img")) > 1 and "media--hover" in " ".join(c.select("img")[1].get("class", [])) else None
        price = c.select_one("hdt-price .hdt-money")
        compare = c.select_one("hdt-compare-at-price .hdt-money")
        badge = c.select_one(".hdt-badge__on-sale [percent]")
        rating = c.select_one(".jdgm-prev-badge")
        moq = c.select_one(".sv-moq-slot")
        out.append({
            "title": txt(a), "href": local_href(a["href"]),
            "handle": moq.get("data-handle") if moq else None,
            "vendor": moq.get("data-vendor") if moq else None,
            "image": asset(img.get("src"), "products", 720) if img else None,
            "hoverImage": asset(hover.get("src"), "products", 720) if hover else None,
            "price": txt(price), "compareAt": txt(compare) if compare else None,
            "salePercent": int(txt(badge)) if badge else None,
            "rating": float(rating["data-average-rating"]) if rating and rating.get("data-average-rating") else None,
            "reviews": int(rating["data-number-of-reviews"]) if rating and rating.get("data-number-of-reviews") else 0,
        })
    view_all = s.select_one(".hdt-view-all-btn, a[class*=view-all]")
    return {"heading": txt(s.select_one("h2")), "items": out,
            "viewAll": {"title": txt(view_all), "href": local_href(view_all["href"])} if view_all else None}


def blog():
    s = soup("blog_post")
    out = []
    for a in s.select("article.hdt-main-article-item"):
        img = a.find("img")
        t = a.select_one(".hdt-article-title a")
        out.append({"title": txt(t), "href": local_href(t["href"]),
                    "date": txt(a.select_one("time")), "datetime": a.select_one("time")["datetime"],
                    "excerpt": txt(a.select_one(".hdt-article-content")),
                    "image": asset(img.get("src"), "blog", 800) if img else None})
    return {"heading": txt(s.select_one("h2")), "items": out}


def rescue():
    s = soup("w3zmcA")
    img = s.find("img")
    return {"pill": txt(s.select_one(".svrb-pill")), "heading": txt(s.select_one("h2")), "body": txt(s.select_one(".svrb-txt p")),
            "points": [txt(li) for li in s.select(".svrb-pts li")],
            "cta": {"title": txt(s.select_one(".svrb-btn")), "href": local_href(s.select_one(".svrb-btn")["href"])},
            "image": asset(img["src"], "home", 1000), "imageAlt": img.get("alt")}


def footer():
    s = soup("footer_KwXhWr")
    cols = []
    for h in s.select("[class*=footer] h3, [class*=footer] h4, .hdt-footer-heading, [class*=heading]"):
        title = txt(h)
        if not title or any(c["title"] == title for c in cols):
            continue
        block = h.find_parent(class_=re.compile("block|col")) or h.parent
        links = [{"title": txt(a), "href": local_href(a["href"])} for a in block.find_all("a", href=True) if txt(a)]
        cols.append({"title": title, "links": links})
    social = [{"name": (a.get("aria-label") or txt(a) or urlparse(a["href"]).netloc), "href": a["href"]}
              for a in s.select("a[href*='facebook'],a[href*='twitter'],a[href*='instagram'],a[href*='youtube'],a[href*='tiktok'],a[href*='snapchat']")]
    apps = [{"href": a["href"], "image": asset(a.find("img")["src"], "footer") if a.find("img") else None}
            for a in s.select("a[href*='play.google'],a[href*='apps.apple']")]
    imgs = [asset(i.get("src"), "footer") for i in s.find_all("img")]
    about = txt(s.select_one("[class*=address], [class*=contact], .hdt-rte"))
    s2 = soup("footer_ziwVXA")
    return {"columns": cols, "social": social, "apps": apps, "images": imgs, "about": about,
            "copyright": txt(s2), "raw_text": txt(s)[:1500]}


def brands():
    d = animals_list("8k9KQD")
    for i in d["items"]:
        if i["image"]:
            i["image"] = i["image"].replace("/collections/", "/brands/")
    for k, v in list(assets.items()):
        if v.startswith("/sites/shopivet/collections/") and any(v.endswith(Path(i["image"]).name) for i in d["items"] if i["image"]):
            assets[k] = v.replace("/collections/", "/brands/")
    return d


content = {
    "header": header(),
    "animals": animals_list("KkeNn6"),
    "health": health(),
    "deals": products("jKaKPA"),
    "dogFood": products("QHHNpM"),
    "catFood": products("hCg9zW"),
    "rescue": rescue(),
    "horseHealth": products("LE6dyA"),
    "brands": brands(),
    "blog": blog(),
    "footer": footer(),
}
OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text(json.dumps(content, ensure_ascii=False, indent=1), encoding="utf-8")
ASSET_MAP.write_text(json.dumps(assets, ensure_ascii=False, indent=1), encoding="utf-8")
print("assets:", len(assets))
for k, v in content.items():
    if isinstance(v, dict) and "items" in v:
        print(k, len(v["items"]), v.get("heading"))
