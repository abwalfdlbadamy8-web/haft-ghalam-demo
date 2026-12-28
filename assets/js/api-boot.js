/* هفت قلم — دریافت دادهٔ زنده از سرور (اگر سایت روی سرور Node اجرا شده باشد)
   روی هاست استاتیک یا فایل محلی، این اسکریپت بی‌صدا رد می‌شود و سایت
   از دادهٔ داخلی (data.js + localStorage) استفاده می‌کند. */
(function () {
  if (!/^https?:/.test(location.protocol)) return;
  try {
    var xhr = new XMLHttpRequest();
    xhr.open("GET", "/api/boot.json", false); // همگام: فقط یک درخواست کوچک در شروع بارگذاری
    xhr.send(null);
    if (xhr.status === 200) {
      var payload = JSON.parse(xhr.responseText);
      if (payload && Array.isArray(payload.products)) {
        window.__HG_BOOT__ = payload;
        window.HG_LIVE = true;
      }
    }
  } catch (e) { /* سرور در دسترس نیست → حالت استاتیک */ }
})();
