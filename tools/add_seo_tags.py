#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""افزودن تگ‌های canonical و Open Graph با دامنهٔ رسمی به صفحات سایت."""
import pathlib, re

BASE = "https://haftqalamcosmetics.ir"
ROOT = pathlib.Path(__file__).resolve().parents[1]

PAGES = {
    "index.html": ("", "website"),
    "shop.html": ("shop.html", "website"),
    "product.html": ("product.html", "product"),
    "blog.html": ("blog.html", "website"),
    "brand-kit.html": ("brand-kit.html", "website"),
    "cart.html": ("cart.html", "website"),
    "login.html": ("login.html", "website"),
    "404.html": ("404.html", "website"),
    "admin.html": ("admin.html", "website"),
}

def get(pattern, text, default=""):
    m = re.search(pattern, text, re.I | re.S)
    return m.group(1).strip() if m else default

for name, (path, ogtype) in PAGES.items():
    f = ROOT / name
    if not f.exists():
        print("skip", name)
        continue
    s = f.read_text(encoding="utf-8")
    if "rel=\"canonical\"" in s:
        print("already", name)
        continue
    title = get(r"<title>(.*?)</title>", s, "هفت قلم")
    desc = get(r'<meta\s+name="description"\s+content="(.*?)"', s,
               "هفت قلم — فروشگاه لوازم آرایشی و بهداشتی؛ زیبایی از هفت قلم شروع می‌شود.")
    url = f"{BASE}/{path}"
    noindex = name in ("404.html", "admin.html", "cart.html", "login.html")
    block = [
        f'  <link rel="canonical" href="{url}">',
        f'  <meta property="og:locale" content="fa_IR">',
        f'  <meta property="og:site_name" content="هفت قلم">',
        f'  <meta property="og:type" content="{ogtype}">',
        f'  <meta property="og:url" content="{url}">',
        f'  <meta property="og:title" content="{title}">',
        f'  <meta property="og:description" content="{desc}">',
        f'  <meta property="og:image" content="{BASE}/assets/img/brand/og-cover.png">',
        f'  <meta name="twitter:card" content="summary_large_image">',
        f'  <meta name="twitter:title" content="{title}">',
        f'  <meta name="twitter:description" content="{desc}">',
    ]
    if noindex:
        block.append('  <meta name="robots" content="noindex, follow">')
    ins = "\n".join(block)
    # درج بعد از تگ theme-color یا manifest، وگرنه بعد از viewport
    m = re.search(r'(\s*<meta name="theme-color"[^>]*>)', s)
    if not m:
        m = re.search(r'(\s*<meta name="viewport"[^>]*>)', s)
    if not m:
        print("NO ANCHOR", name); continue
    s = s[:m.end()] + "\n" + ins + s[m.end():]
    f.write_text(s, encoding="utf-8")
    print("updated", name)
