// Product filter (Cloudflare-style): /?product=<key> shows only that product's releases. Without JS every release shows.
(() => {
  const sel = new URLSearchParams(location.search).get("product") || "";
  const entries = document.querySelectorAll(".entry[data-products]");
  if (!entries.length) return;
  let shown = 0;
  entries.forEach((e) => { const on = !sel || e.dataset.products.split(" ").includes(sel); e.hidden = !on; if (on) shown++; });
  document.querySelectorAll(".filter a[data-p]").forEach((a) => {
    if (a.dataset.p === sel) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
  });
  const empty = document.querySelector(".empty"); if (empty) empty.hidden = shown > 0;
})();
