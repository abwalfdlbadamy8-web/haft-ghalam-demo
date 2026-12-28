/* هفت قلم — ابزارهای رابط کاربری پنل مدیریت */
window.UI = (() => {
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fa = n => Number(n || 0).toLocaleString("fa-IR");
  const money = n => fa(n) + " تومان";
  const date = d => {
    if (!d) return "-";
    try { return new Date(d).toLocaleDateString("fa-IR", { year: "numeric", month: "long", day: "numeric" }); }
    catch { return d; }
  };
  const chip = (text, kind = "") => `<span class="chip ${kind}">${esc(text)}</span>`;
  const pct = (a, b) => b ? Math.round((a / b) * 100) : 0;

  /* ---------- جدول ---------- */
  function table(cols, rows, emptyText = "موردی وجود ندارد.") {
    const head = cols.map(c => `<th>${esc(c.label)}</th>`).join("");
    const body = rows.length
      ? rows.map(r => `<tr>${cols.map(c => `<td class="${c.cls || ""}">${c.render ? c.render(r) : esc(r[c.key] ?? "-")}</td>`).join("")}</tr>`).join("")
      : `<tr><td colspan="${cols.length}"><div class="empty">${esc(emptyText)}</div></td></tr>`;
    return `<div class="tbl-wrap"><table class="tbl"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`;
  }

  /* ---------- فیلدهای فرم ---------- */
  function field(f, v) {
    const val = v ?? f.value ?? "";
    const wrap = (inner) => `<label class="field ${f.full ? "full" : ""}"><span>${esc(f.label)}</span>${inner}${f.help ? `<small>${esc(f.help)}</small>` : ""}</label>`;
    if (f.type === "textarea") return wrap(`<textarea name="${f.name}" rows="${f.rows || 3}" placeholder="${esc(f.placeholder || "")}">${esc(val)}</textarea>`);
    if (f.type === "select") return wrap(`<select name="${f.name}">${(f.options || []).map(o => `<option value="${esc(o.value)}" ${String(o.value) === String(val) ? "selected" : ""}>${esc(o.label)}</option>`).join("")}</select>`);
    if (f.type === "checkbox") return `<label class="switch full"><input type="checkbox" name="${f.name}" ${val ? "checked" : ""}> ${esc(f.label)}</label>`;
    return wrap(`<input type="${f.type || "text"}" name="${f.name}" value="${esc(val)}" placeholder="${esc(f.placeholder || "")}" ${f.min !== undefined ? `min="${f.min}"` : ""} ${f.step ? `step="${f.step}"` : ""}>`);
  }
  const formHtml = (fields, values = {}) => `<div class="form-grid">${fields.map(f => field(f, values[f.name])).join("")}</div>`;

  /* ---------- مودال ---------- */
  let lastFocus = null;
  function closeModal() {
    const bd = document.getElementById("adm-modal");
    if (!bd) return;
    bd.classList.remove("show"); bd.innerHTML = "";
    if (lastFocus) { try { lastFocus.focus(); } catch (e) {} }
  }
  function modal({ title, body, fields = [], values = {}, wide = false, submitLabel = "ذخیره", cancelLabel = "انصراف", onSubmit, extraButtons = "" }) {
    const bd = document.getElementById("adm-modal");
    lastFocus = document.activeElement;
    bd.innerHTML = `<div class="modal ${wide ? "wide" : ""}" role="dialog" aria-modal="true">
      <h3>${esc(title)}</h3>
      <form id="adm-modal-form">${fields.length ? formHtml(fields, values) : ""}${body || ""}
        <div class="foot">
          ${onSubmit ? `<button class="btn primary" type="submit">${esc(submitLabel)}</button>` : ""}
          ${extraButtons}
          <button class="btn" type="button" data-close>${esc(cancelLabel)}</button>
        </div>
      </form></div>`;
    bd.classList.add("show");
    bd.querySelectorAll("[data-close]").forEach(b => b.onclick = closeModal);
    bd.onclick = e => { if (e.target === bd) closeModal(); };
    const form = bd.querySelector("#adm-modal-form");
    form.onsubmit = e => {
      e.preventDefault();
      const fd = new FormData(form), out = {};
      for (const [k, v] of fd.entries()) out[k] = v;
      form.querySelectorAll('input[type=checkbox]').forEach(c => out[c.name] = c.checked);
      if (onSubmit && onSubmit(out, form) !== false) closeModal();
    };
    const first = form.querySelector("input,select,textarea");
    if (first) setTimeout(() => first.focus(), 60);
    return bd;
  }
  function confirmBox(message, onYes, label = "تأیید و حذف") {
    modal({
      title: "تأیید عملیات", body: `<p class="hl">${esc(message)}</p>`, cancelLabel: "انصراف",
      extraButtons: `<button class="btn danger" type="button" id="adm-confirm-yes">${esc(label)}</button>`,
      onSubmit: null
    });
    document.getElementById("adm-confirm-yes").onclick = () => { closeModal(); onYes(); };
  }

  /* ---------- توست ---------- */
  let toastTimer;
  function toast(msg) {
    let t = document.getElementById("adm-toast");
    if (!t) { t = document.createElement("div"); t.id = "adm-toast"; document.body.appendChild(t); }
    t.textContent = msg; t.classList.add("show");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("show"), 2400);
  }

  /* ---------- دانلود ---------- */
  function download(filename, content, mime = "text/plain;charset=utf-8") {
    const blob = new Blob([content], { type: mime });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
    toast("فایل دانلود شد: " + filename);
  }

  /* ---------- نمودار ---------- */
  function bars(series, labelFn = s => s.label || s.date) {
    const max = Math.max(...series.map(s => s.total), 1);
    return `<div class="bars">${series.map(s => `
      <div class="b" title="${esc(money(s.total))}">
        <i style="height:${Math.max(4, Math.round((s.total / max) * 100))}%"></i>
        <small>${esc(labelFn(s))}</small>
      </div>`).join("")}</div>`;
  }

  const optionsHtml = (list, val) => list.map(o => `<option value="${esc(o.value)}" ${String(o.value) === String(val) ? "selected" : ""}>${esc(o.label)}</option>`).join("");
  const statusChip = st => ({ active: chip("فعال", "ok"), inactive: chip("غیرفعال", ""), draft: chip("پیش‌نویس", "warn"), published: chip("منتشر شده", "ok") }[st] || chip(st));

  return { esc, fa, money, date, chip, pct, table, formHtml, field, modal, closeModal, confirm: confirmBox, toast, download, bars, optionsHtml, statusChip };
})();
