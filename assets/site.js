// Offer Control™ Changelog: theme toggle, product combobox (/?product=<key>), Copy as Markdown.
// Without JS every release shows and the noscript links filter by product.
(() => {
  const root = document.documentElement;

  // theme: system by default, the toggle remembers a choice
  document.querySelector(".theme")?.addEventListener("click", () => {
    const dark = !root.classList.contains("dark");
    root.classList.toggle("dark", dark);
    try { localStorage.setItem("chl-theme", dark ? "dark" : "light"); } catch (e) {}
  });

  // copy as markdown (post pages)
  const copyBtn = document.querySelector(".copy-md");
  copyBtn?.addEventListener("click", async () => {
    const label = copyBtn.querySelector("span");
    try {
      const md = await fetch(copyBtn.closest("[data-md]").dataset.md).then((r) => r.text());
      await navigator.clipboard.writeText(md);
      label.textContent = "Copied";
    } catch (e) { label.textContent = "Copy failed"; }
    setTimeout(() => (label.textContent = "Copy as Markdown"), 1600);
  });

  // product filter
  const combo = document.querySelector(".combo");
  if (!combo) return;
  const names = Object.fromEntries(JSON.parse(combo.dataset.products));
  const input = combo.querySelector(".combo-in"), list = combo.querySelector(".combo-list");
  const clear = combo.querySelector(".combo-x"), open = combo.querySelector(".combo-open");
  const opts = [...list.querySelectorAll("li")];
  let sel = new URLSearchParams(location.search).get("product") || "";
  if (sel && !names[sel]) sel = "";
  let active = -1;

  const apply = () => {
    let shown = 0;
    document.querySelectorAll(".entry[data-products]").forEach((e) => {
      const on = !sel || e.dataset.products.split(" ").includes(sel);
      e.hidden = !on; if (on) shown++;
    });
    const empty = document.querySelector(".feed .empty"); if (empty) empty.hidden = shown > 0;
    input.value = sel ? names[sel] : "All products";
    clear.hidden = !sel;
    opts.forEach((o) => o.classList.toggle("cur", o.dataset.k === sel));
  };
  const show = (on) => { list.hidden = !on; input.setAttribute("aria-expanded", String(on)); if (!on) { active = -1; mark(); } };
  const visible = () => opts.filter((o) => !o.hidden);
  const mark = () => visible().forEach((o, i) => o.setAttribute("aria-selected", String(i === active)));
  const filter = (q) => { q = q.trim().toLowerCase(); opts.forEach((o) => (o.hidden = !!q && !o.textContent.toLowerCase().includes(q))); active = -1; mark(); };
  const pick = (k) => {
    sel = k; apply(); show(false);
    const url = new URL(location.href);
    if (k) url.searchParams.set("product", k); else url.searchParams.delete("product");
    history.replaceState(null, "", url);
  };

  input.addEventListener("focus", () => { input.select(); filter(""); show(true); });
  input.addEventListener("input", () => { filter(input.value); show(true); });
  input.addEventListener("keydown", (ev) => {
    const v = visible();
    if (ev.key === "ArrowDown") { ev.preventDefault(); show(true); active = Math.min(active + 1, v.length - 1); mark(); }
    else if (ev.key === "ArrowUp") { ev.preventDefault(); active = Math.max(active - 1, 0); mark(); }
    else if (ev.key === "Enter") { ev.preventDefault(); const o = v[active] || v[0]; if (o) pick(o.dataset.k); input.blur(); }
    else if (ev.key === "Escape") { show(false); apply(); input.blur(); }
  });
  input.addEventListener("blur", () => setTimeout(() => { show(false); apply(); }, 120));
  list.addEventListener("mousedown", (ev) => { const o = ev.target.closest("li"); if (o) { ev.preventDefault(); pick(o.dataset.k); input.blur(); } });
  open.addEventListener("click", () => (list.hidden ? input.focus() : (show(false), input.blur())));
  clear.addEventListener("click", () => pick(""));
  apply();
})();
