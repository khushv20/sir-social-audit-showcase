#!/usr/bin/env python3
"""Build site/index.html (one self-contained file) and site/_headers from src/. Standard library only."""
import base64
import hashlib
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parent
SRC, SITE = ROOT / "src", ROOT / "site"


def read(name):
    return (SRC / name).read_text(encoding="utf-8")


def sha(text):
    return "'sha256-" + base64.b64encode(hashlib.sha256(text.encode("utf-8")).digest()).decode() + "'"


def policy(scripts):
    # connect-src and form-action 'none': the pages cannot send anything anywhere
    return ("default-src 'none'; script-src " + " ".join(scripts) + "; style-src 'unsafe-inline'; img-src data:; "
            "connect-src 'none'; form-action 'none'; base-uri 'none'")


def main():
    data, demo, history = ["\n" + read(f) for f in ("data.js", "demo.js", "history.js")]
    page = read("index.html")
    for mark, value in (
        ("<!--CSP-->", '<meta http-equiv="Content-Security-Policy" content="%s">' % policy([sha(data), sha(demo), sha(history)])),
        ("<!--CSS-->", "<style>\n" + read("styles.css") + "</style>"),
        ("<!--DATA-->", "<script>" + data + "</script>"),
        ("<!--JS-->", "<script>" + demo + "</script>"),
        ("<!--HISTORY-->", "<script>" + history + "</script>"),
    ):
        assert page.count(mark) == 1, mark
        page = page.replace(mark, value)
    (SITE / "index.html").write_text(page, encoding="utf-8")

    walk = read("walkthrough.html")
    scripts = [sha(s) for s in re.findall(r"<script>(.*?)</script>", walk, re.S)]
    meta = '<meta http-equiv="Content-Security-Policy" content="%s">' % policy(scripts)
    assert walk.count('<meta charset="utf-8">') == 1
    (SITE / "walkthrough.html").write_text(walk.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n' + meta), encoding="utf-8")
    scripts += [sha(data), sha(demo), sha(history)]
    (SITE / "_headers").write_text(
        "/*\n  Content-Security-Policy: %s; frame-ancestors 'none'\n  X-Content-Type-Options: nosniff\n"
        "  Referrer-Policy: no-referrer\n" % policy(scripts), encoding="utf-8")
    print("built", SITE / "index.html", len(page), "characters")


main()
