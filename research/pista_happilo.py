"""Save the current public Flipkart page for one Happilo pistachio product, plus a Happilo pista search."""
import pathlib, time
import requests

OUT = pathlib.Path("out"); OUT.mkdir(exist_ok=True)
s = requests.Session()
s.headers.update({"User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36",
                  "Accept-Language": "en-IN,en;q=0.9"})
urls = {"product": "https://www.flipkart.com/happilo-premium-californian-roasted-salted-pistachios/p/itmfghmzky29zdnx?pid=NDFG5YYRRXUKNGXZ",
        "search": "https://www.flipkart.com/search?q=happilo+pistachios"}
for name, url in urls.items():
    r = s.get(url, timeout=30)
    print(name, r.status_code, len(r.text), flush=True)
    (OUT / f"{name}.html").write_text(r.text, encoding="utf-8")
    time.sleep(3)
