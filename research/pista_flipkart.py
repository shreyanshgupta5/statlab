"""Save public Flipkart search and product pages for pistachios (raw HTML, parsed offline).
Popularity-sorted search, top products only, slow request rate."""
import pathlib, re, time
import requests

OUT = pathlib.Path("out"); (OUT / "search").mkdir(parents=True, exist_ok=True); (OUT / "product").mkdir(exist_ok=True)
H = {"User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36",
     "Accept-Language": "en-IN,en;q=0.9"}
s = requests.Session(); s.headers.update(H)


def get(url):
    for _ in range(2):
        try:
            r = s.get(url, timeout=30)
            if r.status_code == 200:
                return r.text
            print("status", r.status_code, url[:100], flush=True)
        except Exception as e:  # noqa: BLE001
            print("error", type(e).__name__, url[:100], flush=True)
        time.sleep(8)
    return ""


items = {}
for q in ["pista", "pistachio", "roasted salted pista"]:
    for page in (1, 2, 3):
        url = f"https://www.flipkart.com/search?q={q.replace(' ', '+')}&sort=popularity&page={page}"
        html = get(url)
        (OUT / "search" / f"{q.replace(' ', '_')}_{page}.html").write_text(html, encoding="utf-8")
        for link, item in re.findall(r'href="(/[^"]+/p/(itm[0-9a-z]+)\?[^"]*)"', html):
            items.setdefault(item, (link.split("&amp;")[0].replace("&amp;", "&"), q, page))
        print(q, page, len(html), len(items), flush=True)
        time.sleep(2)
for n, (item, (link, q, page)) in enumerate(list(items.items())[:60]):
    html = get("https://www.flipkart.com" + link)
    (OUT / "product" / f"{n:02d}_{item}.html").write_text(html, encoding="utf-8")
    time.sleep(1.5)
print("saved products", min(60, len(items)))
