// سبد خرید با localStorage — برای اتصال به سرور، این توابع را با API جایگزین کنید.
const Cart = (() => {
  const KEY = "haftghalam_cart";
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
  const save = items => localStorage.setItem(KEY, JSON.stringify(items));
  const count = () => load().reduce((s, i) => s + i.qty, 0);
  const total = () => load().reduce((s, i) => {
    const p = byId(i.id); return s + (p ? p.price * i.qty : 0);
  }, 0);
  const add = (id, qty = 1, option = "") => {
    const items = load();
    const found = items.find(i => i.id === Number(id) && i.option === option);
    if (found) found.qty += qty; else items.push({ id: Number(id), qty, option });
    save(items);
  };
  const setQty = (id, option, qty) => {
    let items = load();
    if (qty <= 0) items = items.filter(i => !(i.id === Number(id) && i.option === option));
    else items.forEach(i => { if (i.id === Number(id) && i.option === option) i.qty = qty; });
    save(items);
  };
  const remove = (id, option) => setQty(id, option, 0);
  const clear = () => save([]);
  return { load, save, count, total, add, setQty, remove, clear };
})();
