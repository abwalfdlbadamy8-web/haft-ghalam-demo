/* ==========================================================================
   ماژول‌های سئو: متا، نامک، وبلاگ، تگ‌های عنوان، Alt، Sitemap، Robots،
   اسکیما، ریدایرکت و ۴۰۴، لینک‌سازی داخلی، اتصال ابزارها، کالاهای ناموجود
   ========================================================================== */
window.MODULES = window.MODULES || {};
const S = window.MODULES;

const seoLen = (txt, min, max) => {
  const n = (txt || "").length;
  const kind = n === 0 ? "" : (n < min ? "warn" : n > max ? "bad" : "ok");
  return UI.chip(UI.fa(n) + " کاراکتر", kind);
};

/* ------------------------------ متا تایتل/دیسکریپشن ------------------------ */
S["seo-meta"] = {
  title: "عنوان و توضیحات متا", icon: "🏷", group: "سئو",
  render() {
    const d = DB.data;
    const rows = [
      ...d.products.map(p => ({ kind: "محصول", id: "p" + p.id, ref: p, title: p.metaTitle, desc: p.metaDesc })),
      ...d.pages.map(p => ({ kind: "صفحه", id: "g" + p.id, ref: p, title: p.metaTitle, desc: p.metaDesc })),
      ...d.blog.map(b => ({ kind: "مقاله", id: "b" + b.id, ref: b, title: b.metaTitle, desc: b.metaDesc }))
    ];
    return `<div class="page"><div class="card">
      <div class="card-h"><h2>مدیریت متا</h2><span class="hint">عنوان ۵۰–۶۰ و توضیحات ۱۲۰–۱۶۰ کاراکتر</span><span class="spacer"></span>
        <button class="btn sm" data-act="auto">تولید خودکار برای همه</button></div>
      ${UI.table([
        { label: "نوع", render: r => UI.chip(r.kind, "info") },
        { label: "صفحه/محصول", render: r => `<b>${UI.esc(r.ref.name || r.ref.title)}</b>` },
        { label: "عنوان متا", render: r => `<div>${UI.esc(r.title || "—")}</div>${seoLen(r.title, 30, 65)}` },
        { label: "توضیحات متا", render: r => `<div class="tiny">${UI.esc((r.desc || "—").slice(0, 90))}</div>${seoLen(r.desc, 70, 165)}` },
        { label: "", render: r => `<button class="linkbtn" data-act="edit" data-id="${r.id}">ویرایش</button>` }
      ], rows)}</div></div>`;
  },
  mount(root) {
    root.onclick = e => {
      const b = e.target.closest("[data-act]"); if (!b) return;
      const d = DB.data;
      if (b.dataset.act === "auto") {
        d.products.forEach(p => { p.metaTitle = `${p.name} | خرید از هفت قلم`; p.metaDesc = `${(p.desc || "").slice(0, 110)} — ارسال سریع و ضمانت اصالت کالا.`.slice(0, 158); });
        d.pages.forEach(p => { p.metaTitle = `${p.title} | هفت قلم`; p.metaDesc = (p.metaDesc || p.body || "").slice(0, 155); });
        d.blog.forEach(x => { x.metaTitle = `${x.title} | وبلاگ هفت قلم`; x.metaDesc = (x.excerpt || "").slice(0, 155); });
        DB.save(); UI.toast("متا برای همه تولید شد"); window.App.reRender(); return;
      }
      if (b.dataset.act === "edit") {
        const key = b.dataset.id.slice(0, 1), id = b.dataset.id.slice(1);
        const coll = key === "p" ? "products" : key === "g" ? "pages" : "blog";
        const item = DB.find(coll, id);
        const fields = [
          { name: "metaTitle", label: "عنوان متا", value: item.metaTitle || "", help: "۵۰ تا ۶۰ کاراکتر" },
          { name: "metaDesc", label: "توضیحات متا", type: "textarea", full: true, rows: 3, value: item.metaDesc || "", help: "۱۲۰ تا ۱۶۰ کاراکتر" }
        ];
        if (coll === "blog") fields.splice(2, 0, { name: "slug", label: "نامک مقاله", value: item.slug });
        UI.modal({
          title: "سئوی " + (item.name || item.title), fields, wide: true,
          onSubmit: v => {
            DB.update(coll, item.id, { metaTitle: v.metaTitle, metaDesc: v.metaDesc, ...(v.slug ? { slug: v.slug } : {}) });
            UI.toast("متا ذخیره شد"); window.App.reRender();
          }
        });
      }
    };
  }
};

/* --------------------------------- نامک URL -------------------------------- */
S["seo-slug"] = {
  title: "URL سئوپسند", icon: "🔗", group: "سئو",
  render() {
    const d = DB.data;
    const rows = [
      ...d.products.map(p => ({ coll: "products", item: p, label: p.name, url: `product.html?id=${p.id}`, slug: p.slug })),
      ...d.pages.map(p => ({ coll: "pages", item: p, label: p.title, url: `${p.slug}.html`, slug: p.slug })),
      ...d.blog.map(b => ({ coll: "blog", item: b, label: b.title, url: `blog/${b.slug}`, slug: b.slug }))
    ];
    const dup = rows.map(r => r.slug).filter((s, i, a) => a.indexOf(s) !== i);
    return `<div class="page"><div class="card">
      <div class="card-h"><h2>نامک‌ها (Slug)</h2>
        <span class="spacer"></span>${dup.length ? UI.chip(dup.length + " نامک تکراری", "bad") : UI.chip("بدون تکرار", "ok")}</div>
      ${UI.table([
        { label: "عنوان", render: r => UI.esc(r.label) },
        { label: "نامک فعلی", render: r => `<span class="mono" style="padding:2px 6px">/${UI.esc(r.slug)}</span>${dup.includes(r.slug) ? " " + UI.chip("تکراری", "bad") : ""}` },
        { label: "آدرس واقعی", render: r => `<span class="tiny muted">${UI.esc(r.url)}</span>` },
        { label: "", render: r => `<button class="linkbtn" data-act="edit" data-coll="${r.coll}" data-id="${r.item.id}">تغییر نامک</button>` }
      ], rows)}
      <p class="tiny muted" style="margin-top:10px">پس از تغییر نامک، یک ریدایرکت ۳۰۱ از آدرس قبلی ثبت کنید تا رتبهٔ گوگل از دست نرود.</p>
    </div></div>`;
  },
  mount(root) {
    root.onclick = e => {
      const b = e.target.closest("[data-act]"); if (!b) return;
      const item = DB.find(b.dataset.coll, b.dataset.id);
      UI.modal({
        title: "تغییر نامک",
        fields: [{ name: "slug", label: "نامک جدید", value: item.slug, help: "فقط حروف فارسی/انگلیسی، عدد و خط تیره" }],
        onSubmit: v => {
          const old = item.slug, slug = DB.slugify(v.slug);
          DB.update(b.dataset.coll, item.id, { slug });
          if (old && old !== slug) DB.add("seo_redirects", { from: "/" + old, to: "/" + slug, code: 301, active: true, hits: 0 });
          UI.toast("نامک تغییر کرد و ریدایرکت ثبت شد"); window.App.reRender();
        }
      });
    };
  }
};

/* ---------------------------------- وبلاگ --------------------------------- */
S.blog = {
  title: "وبلاگ و محتوا", icon: "📝", group: "سئو",
  render() {
    const d = DB.data;
    return `<div class="page"><div class="card">
      <div class="card-h"><h2>مقالات وبلاگ</h2><span class="spacer"></span><button class="btn primary sm" data-act="new">+ مقالهٔ جدید</button></div>
      ${UI.table([
        { label: "عنوان", render: b => `<b>${UI.esc(b.title)}</b><div class="tiny muted">/blog/${UI.esc(b.slug)}</div>` },
        { label: "نویسنده", render: b => UI.esc(b.author) },
        { label: "تاریخ", render: b => UI.date(b.date) },
        { label: "وضعیت", render: b => b.status === "published" ? UI.chip("منتشر شده", "ok") : UI.chip("پیش‌نویس", "warn") },
        { label: "", render: b => `<button class="linkbtn" data-act="edit" data-id="${b.id}">ویرایش</button>
            <button class="linkbtn" data-act="toggle" data-id="${b.id}">${b.status === "published" ? "پیش‌نویس" : "انتشار"}</button>
            <button class="linkbtn danger" data-act="del" data-id="${b.id}">حذف</button>` }
      ], d.blog)}</div></div>`;
  },
  mount(root) {
    root.onclick = e => {
      const b = e.target.closest("[data-act]"); if (!b) return;
      const act = b.dataset.act, id = b.dataset.id;
      if (act === "new" || act === "edit") {
        const p = act === "edit" ? DB.find("blog", id) : null;
        UI.modal({
          title: p ? "ویرایش مقاله" : "مقالهٔ جدید", wide: true,
          fields: [
            { name: "title", label: "عنوان مقاله", value: p?.title || "" },
            { name: "slug", label: "نامک", value: p?.slug || "" },
            { name: "author", label: "نویسنده", value: p?.author || "تیم محتوا" },
            { name: "status", label: "وضعیت", type: "select", options: [{ value: "draft", label: "پیش‌نویس" }, { value: "published", label: "منتشر شده" }], value: p?.status || "draft" },
            { name: "metaTitle", label: "عنوان متا", value: p?.metaTitle || "" },
            { name: "metaDesc", label: "توضیحات متا", value: p?.metaDesc || "" },
            { name: "coverAlt", label: "متن جایگزین تصویر (Alt)", value: p?.coverAlt || "" },
            { name: "excerpt", label: "خلاصه", type: "textarea", full: true, rows: 2, value: p?.excerpt || "" },
            { name: "body", label: "متن مقاله", type: "textarea", full: true, rows: 6, value: p?.body || "" }
          ],
          onSubmit: v => {
            const item = { title: v.title, slug: v.slug || DB.slugify(v.title), author: v.author, status: v.status, metaTitle: v.metaTitle, metaDesc: v.metaDesc, coverAlt: v.coverAlt, excerpt: v.excerpt, body: v.body, date: p?.date || DB.iso(new Date()) };
            p ? DB.update("blog", p.id, item) : DB.add("blog", item);
            UI.toast("مقاله ذخیره شد"); window.App.reRender();
          }
        });
      }
      if (act === "toggle") { const p = DB.find("blog", id); DB.update("blog", id, { status: p.status === "published" ? "draft" : "published" }); window.App.reRender(); }
      if (act === "del") UI.confirm("این مقاله حذف شود؟", () => { DB.remove("blog", id); UI.toast("حذف شد"); window.App.reRender(); });
    };
  }
};

/* --------------------------- تگ‌های H1 تا H6 ------------------------------- */
S["seo-headings"] = {
  title: "تگ‌های عنوان", icon: "🔤", group: "سئو",
  render() {
    const h = DB.data.seo.headings;
    return `<div class="page"><div class="card">
      <div class="card-h"><h2>ساختار عنوان‌ها (H1–H6)</h2><span class="hint">هر صفحه فقط یک H1 داشته باشد</span></div>
      ${Object.entries(h).map(([page, val]) => `
        <div style="border-bottom:1px solid var(--adm-line);padding:12px 0">
          <div class="row" style="justify-content:space-between">
            <b>${page === "home" ? "صفحه اصلی" : page === "shop" ? "فروشگاه" : "صفحه محصول"}</b>
            ${val.h1 ? UI.chip("H1 دارد", "ok") : UI.chip("H1 ندارد", "bad")}
            <span class="spacer"></span>
            <button class="btn sm" data-act="edit" data-page="${page}">ویرایش</button>
          </div>
          <div class="stack" style="margin-top:8px">
            <div class="tiny"><span class="chip brand">H1</span> ${UI.esc(val.h1 || "—")}</div>
            ${(val.h2 || []).map(t => `<div class="tiny"><span class="chip">H2</span> ${UI.esc(t)}</div>`).join("")}
            ${(val.h3 || []).map(t => `<div class="tiny"><span class="chip">H3</span> ${UI.esc(t)}</div>`).join("")}
          </div>
        </div>`).join("")}
    </div></div>`;
  },
  mount(root) {
    root.onclick = e => {
      const b = e.target.closest("[data-act]"); if (!b) return;
      const page = b.dataset.page, v = DB.data.seo.headings[page];
      UI.modal({
        title: "عنوان‌های صفحه", wide: true,
        fields: [
          { name: "h1", label: "H1", value: v.h1 || "", full: true },
          { name: "h2", label: "تگ‌های H2 (هر خط یک مورد)", type: "textarea", full: true, rows: 3, value: (v.h2 || []).join("\n") },
          { name: "h3", label: "تگ‌های H3 (هر خط یک مورد)", type: "textarea", full: true, rows: 3, value: (v.h3 || []).join("\n") }
        ],
        onSubmit: val => {
          DB.data.seo.headings[page] = {
            h1: val.h1,
            h2: val.h2.split("\n").map(s => s.trim()).filter(Boolean),
            h3: val.h3.split("\n").map(s => s.trim()).filter(Boolean)
          };
          DB.save(); UI.toast("عنوان‌ها ذخیره شد"); window.App.reRender();
        }
      });
    };
  }
};

/* ------------------------------- متن Alt تصویر ---------------------------- */
S["seo-alt"] = {
  title: "متن جایگزین تصاویر", icon: "🖼", group: "سئو",
  render() {
    const d = DB.data;
    const missing = d.products.filter(p => !p.alt).length;
    return `<div class="page"><div class="card">
      <div class="card-h"><h2>متن Alt تصاویر محصولات</h2><span class="spacer"></span>
        ${missing ? UI.chip(missing + " بدون Alt", "bad") : UI.chip("همه کامل", "ok")}
        <button class="btn sm" data-act="auto">تولید خودکار</button></div>
      ${UI.table([
        { label: "تصویر", render: p => `<img src="${placeholder(p, 90)}" alt="${UI.esc(p.alt)}" style="width:42px;height:42px;border-radius:9px;object-fit:cover">` },
        { label: "محصول", render: p => UI.esc(p.name) },
        { label: "متن Alt", render: p => p.alt ? UI.esc(p.alt) : UI.chip("خالی", "bad") },
        { label: "", render: p => `<button class="linkbtn" data-act="edit" data-id="${p.id}">ویرایش</button>` }
      ], d.products)}</div></div>`;
  },
  mount(root) {
    root.onclick = e => {
      const b = e.target.closest("[data-act]"); if (!b) return;
      if (b.dataset.act === "auto") {
        DB.data.products.forEach(p => p.alt = p.alt || `${p.name} — ${p.brand} — خرید از هفت قلم`);
        DB.save(); UI.toast("متن Alt تولید شد"); window.App.reRender(); return;
      }
      const p = DB.productById(b.dataset.id);
      UI.modal({
        title: "متن Alt — " + p.name,
        fields: [{ name: "alt", label: "متن جایگزین", type: "textarea", full: true, rows: 2, value: p.alt || "", help: "توضیح کوتاه و توصیفی از تصویر" }],
        onSubmit: v => { DB.update("products", p.id, { alt: v.alt }); UI.toast("ذخیره شد"); window.App.reRender(); }
      });
    };
  }
};

/* -------------------------------- Sitemap --------------------------------- */
S["seo-sitemap"] = {
  title: "نقشهٔ سایت", icon: "🗺", group: "سئو",
  render() {
    const d = DB.data, base = "https://haftqalamcosmetics.com";
    const urls = [
      { loc: base + "/", pri: "1.0", freq: "daily" },
      ...d.categories.map(c => ({ loc: `${base}/shop.html?cat=${c.id}`, pri: "0.8", freq: "weekly" })),
      ...d.products.map(p => ({ loc: `${base}/product.html?id=${p.id}`, pri: "0.7", freq: "weekly" })),
      ...d.pages.filter(p => p.status === "published").map(p => ({ loc: `${base}/${p.slug}.html`, pri: "0.5", freq: "monthly" })),
      ...d.blog.filter(b => b.status === "published").map(b => ({ loc: `${base}/blog/${b.slug}`, pri: "0.6", freq: "monthly" }))
    ];
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(u => `  <url>\n    <loc>${u.loc}</loc>\n    <lastmod>${DB.iso(new Date())}</lastmod>\n    <changefreq>${u.freq}</changefreq>\n    <priority>${u.pri}</priority>\n  </url>`).join("\n")}
</urlset>`;
    return `<div class="page"><div class="card">
      <div class="card-h"><h2>Sitemap.xml</h2><span class="hint">${UI.fa(urls.length)} آدرس</span><span class="spacer"></span>
        <button class="btn sm" data-act="copy">کپی</button>
        <button class="btn primary sm" data-act="dl">دانلود sitemap.xml</button></div>
      <div class="mono">${UI.esc(xml.slice(0, 2200))}${xml.length > 2200 ? "\n..." : ""}</div>
    </div>
    <div class="card"><div class="card-h"><h2>فهرست آدرس‌ها</h2></div>
      ${UI.table([
        { label: "آدرس", render: u => `<span class="tiny mono" style="padding:3px 6px">${UI.esc(u.loc)}</span>` },
        { label: "تناوب", render: u => UI.chip(u.freq, "info") },
        { label: "اولویت", cls: "num", render: u => u.pri }
      ], urls)}
    </div></div>`;
  },
  mount(root) {
    root.onclick = e => {
      const b = e.target.closest("[data-act]"); if (!b) return;
      const box = root.querySelector(".mono");
      if (b.dataset.act === "copy") { navigator.clipboard?.writeText(box.textContent); UI.toast("XML کپی شد"); }
      if (b.dataset.act === "dl") {
        const base = "https://haftqalamcosmetics.com", d = DB.data;
        const urls = [base + "/", ...d.products.map(p => `${base}/product.html?id=${p.id}`), ...d.pages.map(p => `${base}/${p.slug}.html`), ...d.blog.filter(b => b.status === "published").map(b => `${base}/blog/${b.slug}`)];
        const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `  <url><loc>${u}</loc><lastmod>${DB.iso(new Date())}</lastmod></url>`).join("\n")}\n</urlset>`;
        UI.download("sitemap.xml", xml, "application/xml");
      }
    };
  }
};

/* --------------------------------- Robots --------------------------------- */
S["seo-robots"] = {
  title: "Robots.txt", icon: "🤖", group: "سئو",
  render() {
    return `<div class="page"><div class="card">
      <div class="card-h"><h2>مدیریت Robots.txt</h2><span class="spacer"></span>
        <button class="btn sm" data-act="check">بررسی</button>
        <button class="btn primary sm" data-act="save">ذخیره</button>
        <button class="btn sm" data-act="dl">دانلود</button></div>
      <textarea id="robots-box" rows="10" style="width:100%;font-family:ui-monospace,monospace;direction:ltr;text-align:left;padding:12px;border:1px solid var(--adm-line);border-radius:12px;font-size:12.5px;line-height:1.9">${UI.esc(DB.data.seo.robots)}</textarea>
      <div id="robots-result" style="margin-top:10px"></div>
      <div class="hl" style="margin-top:12px">پیشنهاد: مسیرهای مدیریتی، سبد خرید و صفحات نتیجهٔ جستجو باید بسته باشند تا محتوای تکراری ایندکس نشود.</div>
    </div></div>`;
  },
  mount(root) {
    root.onclick = e => {
      const b = e.target.closest("[data-act]"); if (!b) return;
      const val = root.querySelector("#robots-box").value;
      if (b.dataset.act === "save") { DB.data.seo.robots = val; DB.save(); UI.toast("Robots.txt ذخیره شد"); }
      if (b.dataset.act === "dl") UI.download("robots.txt", val);
      if (b.dataset.act === "check") {
        const issues = [];
        if (/Disallow:\s*\/\s*$/m.test(val)) issues.push("کل سایت بسته است (Disallow: /) — خطرناک برای سئو");
        if (!/Sitemap:/i.test(val)) issues.push("خط Sitemap ثبت نشده است");
        if (!/Disallow:\s*\/admin/i.test(val)) issues.push("پنل مدیریت بسته نشده است");
        root.querySelector("#robots-result").innerHTML = issues.length
          ? `<div class="stack">${issues.map(i => `<div class="row">${UI.chip("هشدار", "warn")} <span class="tiny">${UI.esc(i)}</span></div>`).join("")}</div>`
          : `<div class="row">${UI.chip("سالم", "ok")} <span class="tiny">مشکلی پیدا نشد.</span></div>`;
      }
    };
  }
};

/* --------------------------------- اسکیما --------------------------------- */
S["seo-schema"] = {
  title: "اسکیمای ساختاری", icon: "🧩", group: "سئو",
  render() {
    const sc = DB.data.seo.schema, p = DB.data.products[0];
    const jsonld = {
      "@context": "https://schema.org",
      ...(sc.product ? { "@type": "Product", name: p?.name, description: p?.desc, brand: { "@type": "Brand", name: p?.brand }, offers: { "@type": "Offer", price: p?.price, priceCurrency: "IRR", availability: "https://schema.org/InStock" } } : {}),
      ...(sc.review ? { aggregateRating: { "@type": "AggregateRating", ratingValue: p?.rating || 4.8, reviewCount: 42 } } : {}),
      ...(sc.faq ? { mainEntity: sc.faqItems.map(f => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) } : {})
    };
    return `<div class="page"><div class="card">
      <div class="card-h"><h2>اسکیما (JSON-LD)</h2><span class="spacer"></span><button class="btn primary sm" data-act="dl">دانلود schema.json</button></div>
      <div class="stack">
        ${[["product", "Product — مشخصات محصول"], ["review", "Review / AggregateRating — امتیاز و نظرات"], ["faq", "FAQ — پرسش‌های متداول"], ["localBusiness", "LocalBusiness — اطلاعات فروشگاه"]].map(([k, l]) =>
          `<label class="switch"><input type="checkbox" data-sc="${k}" ${sc[k] ? "checked" : ""}> ${l}</label>`).join("")}
      </div>
      <div class="card-h" style="margin-top:16px"><h2>پرسش‌های متداول</h2><span class="spacer"></span><button class="btn sm" data-act="add-faq">+ پرسش</button></div>
      <div class="stack">
        ${sc.faqItems.map((f, i) => `<div style="border:1px solid var(--adm-line);border-radius:12px;padding:10px">
          <b class="tiny">${UI.esc(f.q)}</b>
          <div class="tiny muted">${UI.esc(f.a)}</div>
          <button class="linkbtn danger" data-act="del-faq" data-i="${i}">حذف</button></div>`).join("")}
      </div>
      <div class="mono" style="margin-top:14px">${UI.esc(JSON.stringify(jsonld, null, 2))}</div>
    </div></div>`;
  },
  mount(root) {
    root.onclick = e => {
      const b = e.target.closest("[data-act]");
      if (b?.dataset.act === "dl") {
        const sc = DB.data.seo.schema, p = DB.data.products[0];
        UI.download("schema.json", JSON.stringify({ "@context": "https://schema.org", "@type": "Product", name: p?.name, offers: { "@type": "Offer", price: p?.price, priceCurrency: "IRR" } }, null, 2), "application/json");
      }
      if (b?.dataset.act === "add-faq") {
        UI.modal({
          title: "پرسش متداول",
          fields: [{ name: "q", label: "پرسش", full: true }, { name: "a", label: "پاسخ", type: "textarea", full: true }],
          onSubmit: v => { DB.data.seo.schema.faqItems.push({ q: v.q, a: v.a }); DB.save(); window.App.reRender(); }
        });
      }
      if (b?.dataset.act === "del-faq") { DB.data.seo.schema.faqItems.splice(Number(b.dataset.i), 1); DB.save(); window.App.reRender(); }
    };
    root.querySelectorAll("[data-sc]").forEach(c => c.onchange = () => {
      DB.data.seo.schema[c.dataset.sc] = c.checked; DB.save(); UI.toast("ذخیره شد"); window.App.reRender();
    });
  }
};

/* --------------------------- ریدایرکت ۳۰۱ و ۴۰۴ --------------------------- */
S["seo-redirects"] = {
  title: "ریدایرکت و ۴۰۴", icon: "↪️", group: "سئو",
  render() {
    const seo = DB.data.seo;
    const redirects = seo.redirects || [];
    return `<div class="page">
      <div class="card">
        <div class="card-h"><h2>ریدایرکت‌های ۳۰۱</h2><span class="spacer"></span><button class="btn primary sm" data-act="new">+ ریدایرکت</button></div>
        ${UI.table([
          { label: "از", render: r => `<span class="mono" style="padding:2px 6px">${UI.esc(r.from)}</span>` },
          { label: "به", render: r => `<span class="mono" style="padding:2px 6px">${UI.esc(r.to)}</span>` },
          { label: "کد", render: r => UI.chip(r.code, "info") },
          { label: "بازدید", cls: "num", render: r => UI.fa(r.hits) },
          { label: "وضعیت", render: r => r.active ? UI.chip("فعال", "ok") : UI.chip("غیرفعال", "") },
          { label: "", render: r => `<button class="linkbtn" data-act="toggle" data-id="${r.id}">${r.active ? "غیرفعال" : "فعال"}</button>
              <button class="linkbtn danger" data-act="del" data-id="${r.id}">حذف</button>` }
        ], redirects)}
      </div>
      <div class="card" style="margin-top:16px">
        <div class="card-h"><h2>خطاهای ۴۰۴</h2><span class="hint">آدرس‌هایی که کاربر به آن‌ها برخورده است</span></div>
        ${UI.table([
          { label: "آدرس", render: n => `<span class="mono" style="padding:2px 6px">${UI.esc(n.path)}</span>` },
          { label: "تعداد بازدید", cls: "num", render: n => UI.fa(n.hits) },
          { label: "آخرین", render: n => UI.date(n.date) },
          { label: "وضعیت", render: n => n.handled ? UI.chip("رسیدگی شده", "ok") : UI.chip("رسیدگی نشده", "warn") },
          { label: "", render: n => `<button class="linkbtn" data-act="fix" data-id="${n.id}">ساخت ریدایرکت</button>
              <button class="linkbtn" data-act="handled" data-id="${n.id}">رسیدگی شد</button>` }
        ], seo.notFound)}
      </div>
    </div>`;
  },
  mount(root) {
    root.onclick = e => {
      const b = e.target.closest("[data-act]"); if (!b) return;
      const seo = DB.data.seo, act = b.dataset.act, id = b.dataset.id;
      const saveSeo = () => DB.save();
      if (act === "new") {
        UI.modal({
          title: "ریدایرکت جدید",
          fields: [{ name: "from", label: "از آدرس", placeholder: "/old-page" }, { name: "to", label: "به آدرس", placeholder: "/shop.html" },
            { name: "code", label: "کد", type: "select", options: [{ value: "301", label: "301 — دائمی" }, { value: "302", label: "302 — موقت" }] }],
          onSubmit: v => { seo.redirects.push({ id: DB.nextId(seo.redirects), from: v.from, to: v.to, code: Number(v.code), active: true, hits: 0 }); saveSeo(); UI.toast("ریدایرکت ثبت شد"); window.App.reRender(); }
        });
      }
      if (act === "toggle") { const r = seo.redirects.find(x => String(x.id) === id); r.active = !r.active; saveSeo(); window.App.reRender(); }
      if (act === "del") { seo.redirects = seo.redirects.filter(x => String(x.id) !== id); saveSeo(); window.App.reRender(); }
      if (act === "handled") { const n = seo.notFound.find(x => String(x.id) === id); n.handled = true; saveSeo(); window.App.reRender(); }
      if (act === "fix") {
        const n = seo.notFound.find(x => String(x.id) === id);
        UI.modal({
          title: "ریدایرکت برای " + n.path,
          fields: [{ name: "to", label: "به آدرس", value: "/shop.html" }],
          onSubmit: v => {
            seo.redirects.push({ id: DB.nextId(seo.redirects), from: n.path, to: v.to, code: 301, active: true, hits: n.hits });
            n.handled = true; saveSeo(); UI.toast("ریدایرکت ساخته شد"); window.App.reRender();
          }
        });
      }
    };
  }
};

/* ---------------------------- لینک‌سازی داخلی ----------------------------- */
S["seo-links"] = {
  title: "لینک‌سازی داخلی", icon: "🕸", group: "سئو",
  render() {
    const links = DB.data.seo.internalLinks || [];
    return `<div class="page"><div class="card">
      <div class="card-h"><h2>لینک‌های داخلی</h2><span class="hint">اتصال محصولات، دسته‌ها و مقالات</span><span class="spacer"></span>
        <button class="btn primary sm" data-act="new">+ لینک جدید</button></div>
      ${UI.table([
        { label: "از", render: l => `<span class="tiny mono">${UI.esc(l.from)}</span>` },
        { label: "به", render: l => `<span class="tiny mono">${UI.esc(l.to)}</span>` },
        { label: "متن لنگر (Anchor)", render: l => UI.esc(l.anchor) },
        { label: "وضعیت", render: l => l.active ? UI.chip("فعال", "ok") : UI.chip("پیش‌نویس", "") },
        { label: "", render: l => `<button class="linkbtn" data-act="toggle" data-id="${l.id}">${l.active ? "غیرفعال" : "فعال"}</button>
            <button class="linkbtn danger" data-act="del" data-id="${l.id}">حذف</button>` }
      ], links)}</div></div>`;
  },
  mount(root) {
    root.onclick = e => {
      const b = e.target.closest("[data-act]"); if (!b) return;
      const links = DB.data.seo.internalLinks, id = b.dataset.id;
      if (b.dataset.act === "new") {
        UI.modal({
          title: "لینک داخلی جدید",
          fields: [
            { name: "from", label: "صفحهٔ مبدأ", placeholder: "product:serm-vitc" },
            { name: "to", label: "صفحهٔ مقصد", placeholder: "blog:routine-3-step" },
            { name: "anchor", label: "متن لنگر", placeholder: "روتین پوستی" }
          ],
          onSubmit: v => { links.push({ id: DB.nextId(links), from: v.from, to: v.to, anchor: v.anchor, active: true }); DB.save(); window.App.reRender(); }
        });
      }
      if (b.dataset.act === "toggle") { const l = links.find(x => String(x.id) === id); l.active = !l.active; DB.save(); window.App.reRender(); }
      if (b.dataset.act === "del") { DB.data.seo.internalLinks = links.filter(x => String(x.id) !== id); DB.save(); window.App.reRender(); }
    };
  }
};

/* ------------------- اتصال به Search Console و Analytics ------------------- */
S["seo-integrations"] = {
  title: "اتصال ابزارها", icon: "🔌", group: "سئو",
  render() {
    const a = DB.data.seo.analytics;
    const snippet = `<!-- Google tag (gtag.js) -->\n<script async src="https://www.googletagmanager.com/gtag/js?id=${a.ga4}"><\/script>\n<script>\n  window.dataLayer = window.dataLayer || [];\n  function gtag(){dataLayer.push(arguments);}\n  gtag('js', new Date());\n  gtag('config', '${a.ga4}');\n<\/script>\n<meta name="google-site-verification" content="${a.verification.replace("google-site-verification=", "")}" />`;
    return `<div class="page"><div class="card">
      <div class="card-h"><h2>Google Analytics و Search Console</h2><span class="spacer"></span><button class="btn primary sm" data-act="save">ذخیره</button></div>
      <div class="form-grid">
        <label class="field"><span>شناسهٔ GA4</span><input id="ga4" value="${UI.esc(a.ga4)}" placeholder="G-XXXXXXX"></label>
        <label class="field"><span>شناسهٔ Tag Manager</span><input id="gtm" value="${UI.esc(a.gtm)}" placeholder="GTM-XXXXXXX"></label>
        <label class="field"><span>دامنهٔ Search Console</span><input id="gsc" value="${UI.esc(a.gsc)}"></label>
        <label class="field"><span>کد تأیید گوگل</span><input id="ver" value="${UI.esc(a.verification)}"></label>
      </div>
      <div class="card-h" style="margin-top:16px"><h2>کد آمادهٔ درج در &lt;head&gt;</h2><span class="spacer"></span><button class="btn sm" data-act="copy">کپی</button></div>
      <div class="mono" id="snippet">${UI.esc(snippet)}</div>
      <div class="hl" style="margin-top:12px">پس از انتشار سایت، آدرس sitemap.xml را در Search Console ثبت کنید و داده‌های GA4 را با کد خرید (purchase) در صفحهٔ تشکر متصل کنید.</div>
    </div></div>`;
  },
  mount(root) {
    root.onclick = e => {
      const b = e.target.closest("[data-act]"); if (!b) return;
      if (b.dataset.act === "save") {
        const a = DB.data.seo.analytics;
        a.ga4 = root.querySelector("#ga4").value; a.gtm = root.querySelector("#gtm").value;
        a.gsc = root.querySelector("#gsc").value; a.verification = root.querySelector("#ver").value;
        DB.save(); UI.toast("ذخیره شد"); window.App.reRender();
      }
      if (b.dataset.act === "copy") { navigator.clipboard?.writeText(root.querySelector("#snippet").textContent); UI.toast("کد کپی شد"); }
    };
  }
};

/* ------------------ کالاهای ناموجود و جایگزین آن‌ها ------------------------ */
S["seo-oos"] = {
  title: "کالاهای ناموجود", icon: "🚫", group: "سئو",
  render() {
    const out = DB.outOfStock(), low = DB.lowStock();
    const others = DB.data.products.filter(p => p.stock > 0);
    return `<div class="page">
      <div class="card">
        <div class="card-h"><h2>محصولات ناموجود</h2><span class="hint">برای حفظ رتبهٔ صفحه، جایگزین معرفی کنید</span></div>
        ${UI.table([
          { label: "محصول", render: p => `<b>${UI.esc(p.name)}</b><div class="tiny muted">/${UI.esc(p.slug)}</div>` },
          { label: "قیمت", cls: "num", render: p => UI.fa(p.price) },
          { label: "جایگزین", render: p => p.alternative ? UI.esc(DB.productById(p.alternative)?.name || "—") : UI.chip("تعیین نشده", "warn") },
          { label: "", render: p => `<button class="linkbtn" data-act="alt" data-id="${p.id}">تعیین جایگزین</button>
              <button class="linkbtn" data-act="restock" data-id="${p.id}">شارژ موجودی</button>` }
        ], out, "همهٔ محصولات موجود هستند 🎉")}
      </div>
      <div class="card">
        <div class="card-h"><h2>محصولات کم‌موجود</h2></div>
        ${UI.table([
          { label: "محصول", render: p => UI.esc(p.name) },
          { label: "موجودی", render: p => UI.chip(UI.fa(p.stock) + " عدد", "warn") },
          { label: "", render: p => `<button class="linkbtn" data-act="restock" data-id="${p.id}">شارژ موجودی</button>` }
        ], low, "موردی نیست.")}
      </div>
      <div class="card">
        <div class="card-h"><h2>پیشنهاد جایگزین برای صفحهٔ ۴۰۴ محصول</h2></div>
        <div class="grid g3">
          ${others.slice(0, 3).map(p => `<div style="border:1px solid var(--adm-line);border-radius:14px;padding:10px">
            <img src="${placeholder(p, 200)}" alt="" style="width:100%;height:90px;object-fit:cover;border-radius:10px">
            <b class="tiny">${UI.esc(p.name)}</b>
            <div class="tiny muted">${UI.fa(p.price)} تومان</div>
          </div>`).join("")}
        </div>
      </div>
    </div>`;
  },
  mount(root) {
    root.onclick = e => {
      const b = e.target.closest("[data-act]"); if (!b) return;
      const p = DB.productById(b.dataset.id);
      if (b.dataset.act === "alt") {
        UI.modal({
          title: "جایگزین برای " + p.name,
          fields: [{ name: "alternative", label: "محصول جایگزین", type: "select", options: [{ value: "", label: "— بدون جایگزین —" }, ...DB.data.products.filter(x => x.id !== p.id).map(x => ({ value: x.id, label: x.name }))], value: p.alternative || "" }],
          onSubmit: v => { DB.update("products", p.id, { alternative: v.alternative ? Number(v.alternative) : null }); UI.toast("جایگزین ثبت شد"); window.App.reRender(); }
        });
      }
      if (b.dataset.act === "restock") {
        UI.modal({
          title: "شارژ موجودی — " + p.name,
          fields: [{ name: "qty", label: "تعداد ورودی", type: "number", min: 1, value: 10 }],
          onSubmit: v => {
            DB.update("products", p.id, { stock: p.stock + Number(v.qty) });
            DB.add("stockMoves", { pid: p.id, type: "in", qty: Number(v.qty), reason: "شارژ موجودی", date: DB.iso(new Date()), by: DB.session.get()?.name || "مدیر" });
            UI.toast("موجودی شارژ شد"); window.App.reRender();
          }
        });
      }
    };
  }
};
