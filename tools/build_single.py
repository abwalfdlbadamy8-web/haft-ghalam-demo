#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""ساخت «نسخهٔ تک‌فایلِ آفلاین» از سایت هفت قلم.

همهٔ CSS، فونت، لوگوها و تصاویر را داخل یک فایل HTML جاسازی (base64) می‌کند و
شش صفحه (خانه، فروشگاه، محصول، سبد، ورود، پنل) را با یک نوار تب در همان یک فایل می‌آورد.

طرز استفاده (از ریشهٔ پروژه):
    python3 tools/build_single.py

خروجی:
    preview/haft-ghalam-preview.html

نیاز: فقط Python 3 (بدون کتابخانهٔ بیرونی)."""

import base64, json, mimetypes, pathlib, re, html as htmlmod

ROOT = pathlib.Path(__file__).resolve().parent.parent          # ریشهٔ پروژه
OUT = ROOT / 'preview' / 'haft-ghalam-preview.html'
OUT.parent.mkdir(parents=True, exist_ok=True)

PAGES = ['index', 'shop', 'product', 'cart', 'login', 'admin', 'panel', 'blog']
JSFILES = ['config', 'data', 'cart', 'layout', 'main',
           'admin/db', 'admin/ui', 'admin/modules-shop', 'admin/modules-growth',
           'admin/modules-seo', 'admin/modules-settings', 'admin/app']

# ---------- collect & inline assets ----------
refs = set()
def scan(text):
    for m in re.finditer(r'assets/(?:img|fonts)/[\w./\-\[\]]+\.(?:png|jpg|jpeg|svg|webp|woff2)', text):
        refs.add(m.group(0))

sources = {}
for p in PAGES:
    sources[f'page:{p}'] = (ROOT / f'{p}.html').read_text(encoding='utf-8')
for f in JSFILES:
    sources[f'js:{f}'] = (ROOT / f'assets/js/{f}.js').read_text(encoding='utf-8')
sources['css'] = (ROOT / 'assets/css/style.css').read_text(encoding='utf-8')
sources['css-admin'] = (ROOT / 'assets/css/admin.css').read_text(encoding='utf-8')
for s in sources.values():
    scan(s)

DATA = {}
for ref in sorted(refs):
    path = ROOT / ref
    if not path.exists():
        print('MISSING', ref)
        continue
    mime = mimetypes.guess_type(path.name)[0] or 'application/octet-stream'
    if path.suffix == '.woff2':
        mime = 'font/woff2'
    DATA[ref] = f'data:{mime};base64,' + base64.b64encode(path.read_bytes()).decode()

def inline_assets(text):
    for ref, uri in DATA.items():
        text = text.replace(ref, uri)
    return text

# ---------- CSS ----------
css = sources['css']
css = css.replace("../fonts/Vazirmatn-Variable.woff2", DATA.get('assets/fonts/Vazirmatn-Variable.woff2', ''))
css = inline_assets(css)
css_admin = inline_assets(sources['css-admin'])
css = css + "\n/* ---- admin ---- */\n" + css_admin

# ---------- JS ----------
js = {}
for f in JSFILES:
    s = sources[f'js:{f}']
    s = inline_assets(s)
    if f == 'main':
        s = s.replace('new URLSearchParams(location.search)', 'new URLSearchParams(window.__QS||location.search)')
        s = re.sub(r'location\.href\s*=\s*([^;]+);', r'__NAV(\1);', s)
    if f == 'admin':
        s = s.replace('location.reload();', '__NAV("admin.html");')
    js[f] = s

# ---------- pages ----------
page_store = {}
for p in PAGES:
    s = sources[f'page:{p}']
    s = inline_assets(s)
    s = re.sub(r'<link rel="stylesheet" href="assets/css/style\.css">', '<!--CSS-->', s)
    s = re.sub(r'<link rel="stylesheet" href="assets/css/[\w\-]+\.css">', '<!--CSS-->', s)
    s = re.sub(r'<script src="assets/js/([\w/\-]+)\.js"></script>', r'<!--JS:\1-->', s)
    # favicon links keep working because icons are data URIs now
    page_store[p] = s

# ---------- shell ----------
def js_str(s):
    return json.dumps(s).replace('</script', '<\\/script').replace('</SCRIPT', '<\\/SCRIPT')

pages_json = json.dumps(page_store, ensure_ascii=False).replace('</script', '<\\/script')
js_json = json.dumps(js, ensure_ascii=False).replace('</script', '<\\/script')
css_json = js_str(css)

SHELL = """<!doctype html>
<html lang="fa" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>هفت قلم — پیش‌نمایش کامل سایت</title>
<style>
  *{box-sizing:border-box}
  html,body{margin:0;height:100%;background:#f6ece7;font-family:Tahoma,"Segoe UI",sans-serif;color:#241e28}
  #bar{display:flex;align-items:center;gap:10px;padding:8px 14px;background:#241a1c;color:#f7ece8;direction:rtl;flex-wrap:wrap}
  #bar b{font-size:14px;letter-spacing:.2px;color:#f2d9cf}
  #bar .hint{font-size:11.5px;color:#c8b3ad;margin-inline-start:auto}
  #tabs{display:flex;gap:6px;overflow-x:auto;padding:6px 12px;background:#2f2225;direction:rtl}
  #tabs button{white-space:nowrap;border:1px solid #55403f;background:transparent;color:#edded8;border-radius:999px;padding:7px 14px;font-family:inherit;font-size:13px;cursor:pointer;transition:.15s}
  #tabs button:hover{background:#3d2c2f}
  #tabs button.on{background:linear-gradient(135deg,#7a2f37,#a8545c);border-color:transparent;color:#fff;font-weight:700}
  #frame{display:block;width:100%;border:0;height:calc(100vh - 92px);background:#fff}
  @media(max-width:640px){#bar .hint{display:none}}
</style>
</head>
<body>
<div id="bar">
  <b>پیش‌نمایش کامل سایت هفت قلم</b>
  <span class="hint">این فایل آفلاین است — همه‌چیز داخل خودش ذخیره شده</span>
</div>
<div id="tabs">
  <button data-go="index.html" class="on">صفحه اصلی</button>
  <button data-go="shop.html">فروشگاه</button>
  <button data-go="product.html?id=2">صفحه محصول</button>
  <button data-go="cart.html">سبد خرید</button>
  <button data-go="login.html">ورود / ثبت‌نام</button>
  <button data-go="blog.html">وبلاگ</button>
  <button data-go="admin.html">پنل مدیریت</button>
</div>
<iframe id="frame"></iframe>

<script>
const CSS = __CSS__;
const PAGES = __PAGES__;
const JS = __JS__;

const SHIM = `
<script>
(function(){
  try { window.localStorage.getItem('__t'); } catch(e) {
    const mem = {};
    const fake = {
      getItem: k => (k in mem ? mem[k] : null),
      setItem: (k,v) => { mem[k] = String(v); },
      removeItem: k => { delete mem[k]; },
      clear: () => { for (const k in mem) delete mem[k]; },
      key: i => Object.keys(mem)[i] ?? null,
      get length(){ return Object.keys(mem).length; }
    };
    try { Object.defineProperty(window, 'localStorage', { value: fake, configurable: true }); } catch(err) {}
  }
  window.__QS = window.__QS || "";
  window.__NAV = function(href){ try { parent.postMessage({ t:'nav', href: String(href) }, '*'); } catch(e){} };
})();
<\\/script>`;

const HOOK = `
<script>
document.addEventListener('click', function(e){
  const a = e.target.closest && e.target.closest('a[href]');
  if (!a) return;
  const h = a.getAttribute('href') || '';
  if (!h || h.charAt(0) === '#' || /^(https?:|mailto:|tel:|javascript:)/i.test(h)) return;
  if (!/\\.html/i.test(h)) return;
  e.preventDefault();
  parent.postMessage({ t:'nav', href: h }, '*');
}, true);
document.addEventListener('submit', function(e){
  if (e.defaultPrevented) return;
  const f = e.target;
  if (!f || f.tagName !== 'FORM') return;
  const action = f.getAttribute('action') || 'index.html';
  if (!/\\.html/i.test(action)) return;
  e.preventDefault();
  const fd = new FormData(f);
  const q = new URLSearchParams();
  fd.forEach((v,k) => q.append(k, v));
  const s = q.toString();
  parent.postMessage({ t:'nav', href: action + (s ? ('?' + s) : '') }, '*');
}, false);
window.addEventListener('error', function(ev){ try { parent.postMessage({ t:'err', msg: String(ev.message) }, '*'); } catch(e){} });
<\\/script>`;

function buildDoc(key, search) {
  let html = PAGES[key];
  if (!html) return '<p style="font-family:Tahoma;padding:20px">صفحه پیدا نشد: ' + key + '</p>';
  const qs = (search || '').replace(/^\\?/, '');
  html = html.replace('<!--CSS-->', '<style>' + CSS + '</style>');
  html = html.replace(/<!--JS:([\\w\\/\\-]+)-->/g, (m, name) => '<script>' + (JS[name] || '') + '<\\/script>');
  html = html.replace(/<head([^>]*)>/i, '<head$1>' + SHIM + '<script>window.__QS = "?' + qs + '";<\\/script>');
  html = html.replace('</body>', HOOK + '</body>');
  return html;
}

let current = 'index';
function go(href) {
  const raw = String(href || 'index.html');
  const [file, search] = raw.split('?');
  let key = file.replace(/\\.html.*$/, '').replace(/^.*\\//, '') || 'index';
  if (key === '' || key === 'index') key = 'index';
  if (!PAGES[key]) key = 'index';
  current = key;
  document.getElementById('frame').srcdoc = buildDoc(key, search);
  document.querySelectorAll('#tabs button').forEach(b => {
    const t = b.getAttribute('data-go').split('?')[0].replace('.html','');
    b.classList.toggle('on', t === key);
  });
  try { window.scrollTo(0,0); } catch(e){}
}

document.getElementById('tabs').addEventListener('click', e => {
  const b = e.target.closest('button[data-go]');
  if (b) go(b.getAttribute('data-go'));
});

window.addEventListener('message', e => {
  const d = e.data || {};
  if (d.t === 'nav') go(d.href);
  if (d.t === 'err' && window.console) console.log('preview:', d.msg);
});

function fitFrame() {
  const tabs = document.getElementById('tabs');
  const h = window.innerHeight - tabs.getBoundingClientRect().bottom;
  document.getElementById('frame').style.height = Math.max(240, Math.round(h)) + 'px';
}
window.addEventListener('resize', fitFrame);
window.addEventListener('load', fitFrame);
fitFrame();

go('index.html');
</script>
</body>
</html>
"""

out = (SHELL
       .replace('__CSS__', css_json)
       .replace('__PAGES__', pages_json)
       .replace('__JS__', js_json))
OUT.write_text(out, encoding='utf-8')
print('written', OUT, f'{len(out)/1024:.0f} KB', '| inlined assets:', len(DATA))
