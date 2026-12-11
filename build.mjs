// Offer Control™ changelog (CHL): an independent site, like blog.offercontrol.ai, integrated into docs + developers.
// Code: APP 3. (OC™)-(APP™)-(GUI™)/1. (OC-GUI™)-(WEB™)/(OC™)-(GUI™)-(CHL); public repo OC-CHL (offercontrol-ai + levurge-ai).
// ONE source (entries/*.md), three outputs:
//   1. changelog.offercontrol.ai = public/ (this site; Cloudflare Workers static assets)
//   2. developers.offercontrol.ai/changelog = <DOCS_ROOT>/1. (DOCs™)-(OC-DEVELOPERS)/src/pages/changelog.html (then that site's build)
//   3. docs.offercontrol.ai/changelog       = <DOCS_ROOT>/2. (DOCs™)-(OC-GUIDES)/content/changelog.mdx (then that site's build)
// If the docs sources are not next to this folder (e.g. a fresh clone), the copies are skipped and only the site builds.
// The copies are full copies, not redirects. Never edit them by hand: edit entries/, run `node build.mjs`.
//
// Design: almost identical to Cloudflare's developer changelog (own top bar, centered hero, product combobox + RSS buttons,
// timeline rail with a dot per entry, light/dark), with Verdent's principle in the left gutter: the VERSION first, then
// the FULL date with the full month (v0.1.1 / November 17, 2026). Own site, like blog.offercontrol.ai: not the docs shell.
// Versions: semver, 0.x during the beta. One entry = one version.
//
// Entry file: entries/YYYY-MM-DD-<slug>.md
//   ---
//   version: 0.1.1
//   date: 2026-11-17
//   title: Docs beta, search and llms.txt
//   products: Docs, Developers
//   ---
//   - **Added:** … (markdown: paragraphs, "- " lists, **bold**, `code`, [links](https://…), "### " sub-heads)
import { readFileSync, writeFileSync, readdirSync, mkdirSync, rmSync, copyFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const DIR = dirname(fileURLToPath(import.meta.url));
const SITE = "https://changelog.offercontrol.ai";
const OUT = join(DIR, "public");
// The docs + developers sources live in the APP DOCs folder (a folder ending "(DOCs™)" beside an ancestor of this one).
// Found by walking up, so moving CHL inside GUI (e.g. into 1. (OC-GUI™)-(WEB™)) never breaks the copies.
const findDocsRoot = () => {
  for (let d = DIR, i = 0; i < 6; i++, d = dirname(d)) {
    const hit = existsSync(dirname(d)) && readdirSync(dirname(d)).find((n) => n.endsWith("(DOCs™)"));
    if (hit) return join(dirname(d), hit);
  }
  return join(DIR, "__docs_not_found__");
};
const DOCS_ROOT = findDocsRoot();
const DEV_PAGE = join(DOCS_ROOT, "1. (DOCs™)-(OC-DEVELOPERS)", "src", "pages", "changelog.html");
const DOCS_PAGE = join(DOCS_ROOT, "2. (DOCs™)-(OC-GUIDES)", "content", "changelog.mdx");
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const key = (p) => p.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const fullDate = (iso) => { const [y, m, d] = iso.split("-").map(Number); return `${MONTHS[m - 1]} ${d}, ${y}`; };
const semver = (v) => v.split(".").map(Number);
const cmpVer = (a, b) => { const x = semver(a), y = semver(b); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i]; return 0; };

// ---- entries -------------------------------------------------------------------------------------------------------
function load() {
  const list = readdirSync(join(DIR, "entries")).filter((f) => f.endsWith(".md")).map((f) => {
    const raw = readFileSync(join(DIR, "entries", f), "utf8").replace(/\r\n/g, "\n");
    const m = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
    if (!m) throw new Error(`${f}: missing front matter`);
    const meta = Object.fromEntries(m[1].split("\n").filter(Boolean).map((l) => { const i = l.indexOf(":"); return [l.slice(0, i).trim(), l.slice(i + 1).trim()]; }));
    for (const k of ["version", "date", "title", "products"]) if (!meta[k]) throw new Error(`${f}: front matter needs "${k}"`);
    if (!/^\d+\.\d+\.\d+$/.test(meta.version)) throw new Error(`${f}: version must be semver like 0.1.1 (no "v")`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(meta.date)) throw new Error(`${f}: date must be YYYY-MM-DD`);
    const slug = f.replace(/\.md$/, "");
    return { ...meta, slug, products: meta.products.split(",").map((s) => s.trim()).filter(Boolean), body: m[2].trim() };
  });
  const seen = new Set();
  for (const e of list) { if (seen.has(e.version)) throw new Error(`version ${e.version} is used twice`); seen.add(e.version); }
  return list.sort((a, b) => cmpVer(b.version, a.version));
}

// ---- tiny markdown (only what entries use) ---------------------------------------------------------------------------
const inline = (s) => esc(s)
  .replace(/`([^`]+)`/g, "<code>$1</code>")
  .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
  .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2">$1</a>');
function md(src) {
  const out = []; let list = null, para = [];
  const flushP = () => { if (para.length) out.push(`<p>${inline(para.join(" "))}</p>`); para = []; };
  const flushL = () => { if (list) out.push(`<ul>${list.map((x) => `<li>${inline(x)}</li>`).join("")}</ul>`); list = null; };
  for (const line of src.split("\n")) {
    if (/^- /.test(line)) { flushP(); (list ||= []).push(line.slice(2)); }
    else if (/^### /.test(line)) { flushP(); flushL(); out.push(`<h4>${inline(line.slice(4))}</h4>`); }
    else if (!line.trim()) { flushP(); flushL(); }
    else if (list && /^\s+/.test(line)) list[list.length - 1] += " " + line.trim();
    else { flushL(); para.push(line.trim()); }
  }
  flushP(); flushL();
  return out.join("\n");
}

// ---- changelog.offercontrol.ai (its own site, like blog.) --------------------------------------------------------------
// Product tag colors: one hue per product, stable across builds (light + dark tints come from CSS via --h).
const HUES = { api: 250, developers: 290, docs: 152, app: 30, cli: 200, sdk: 330 };
const hue = (p) => HUES[key(p)] ?? ([...key(p)].reduce((a, c) => a + c.charCodeAt(0), 0) * 47) % 360;

const ICON = {
  sun: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
  moon: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>',
  rss: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 11a9 9 0 0 1 9 9M4 4a16 16 0 0 1 16 16"/><circle cx="5" cy="19" r="1.2" fill="currentColor"/></svg>',
  chev: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>',
  x: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>',
  back: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>',
  copy: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/></svg>',
  md: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6"/></svg>',
};
const MARK = '<span class="mark" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span>';

const page = ({ title, desc, path, body }) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${SITE}${path}">
<link rel="canonical" href="${SITE}${path}">
<link rel="alternate" type="application/rss+xml" title="Offer Control™ Changelog" href="${SITE}/rss/index.xml">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 9 9'%3E%3Crect width='9' height='9' fill='%230b0b0b'/%3E%3Cpath fill='%23fff' d='M1 1h2v2H1zM6 1h2v2H6zM4 4h2v2H4zM1 6h2v2H1zM6 6h2v2H6z'/%3E%3C/svg%3E">
<script>(()=>{try{const t=localStorage.getItem("chl-theme");const d=t?t==="dark":matchMedia("(prefers-color-scheme: dark)").matches;document.documentElement.classList.toggle("dark",d)}catch(e){}})()</script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/site.css">
<!-- ADLT: oc-tracker first-party attribution (page views + ?oc= codes) -->
<script src="https://t.offercontrol.ai/oc.js" async></script>
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="nav">
  <div class="nav-l">
    <a class="brand" href="/">${MARK}<span>Offer Control™</span></a>
    <nav class="nav-links" aria-label="Offer Control™ sites"><a href="https://docs.offercontrol.ai">Docs</a><a href="https://developers.offercontrol.ai">Developers</a><a href="/" aria-current="page">Changelog</a></nav>
  </div>
  <div class="nav-r">
    <button class="icon-btn theme" type="button" aria-label="Switch theme">${ICON.sun}${ICON.moon}</button>
  </div>
</header>
<main id="main">
  <header class="hero">
    <h1>Changelog</h1>
    <p>New updates and improvements to Offer Control™.</p>
  </header>
${body}
</main>
<footer class="foot"><span>© 2026 Offers and Systems™ · All Rights Reserved</span><span><a href="https://docs.offercontrol.ai/support">Support</a><a href="https://legal.offersandsystems.com/terms">Terms</a><a href="https://legal.offersandsystems.com/privacy">Privacy</a></span></footer>
<script src="/assets/site.js" defer></script>
</body>
</html>
`;

// Verdent: the version first, then the full date (full month). Sits in Cloudflare's left date gutter on wide screens.
const meta = (e) => `<div class="meta"><span class="ver">v${esc(e.version)}</span><time datetime="${e.date}">${fullDate(e.date)}</time></div>`;
const tags = (e) => `<div class="tags">${e.products.map((p) => `<a class="tag" style="--h:${hue(p)}" href="/?product=${key(p)}">${esc(p)}</a>`).join("")}</div>`;
const entry = (e) => `<article class="entry" id="v${e.version.replace(/\./g, "-")}" data-products="${e.products.map(key).join(" ")}">
  ${meta(e)}<span class="dot" aria-hidden="true"></span>
  <div class="entry-c">
    <a class="title-link" href="/post/${e.slug}"><h2>${esc(e.title)}</h2></a>
    ${tags(e)}
    <div class="prose">${md(e.body)}</div>
  </div>
</article>`;
const entryMd = (e) => `# v${e.version} · ${fullDate(e.date)}\n\n## ${e.title}\n\nProducts: ${e.products.join(", ")}\n\n${e.body}\n\nSource: ${SITE}/post/${e.slug}\n`;

function site(entries) {
  rmSync(OUT, { recursive: true, force: true });
  for (const d of ["assets", "post", "rss"]) mkdirSync(join(OUT, d), { recursive: true });
  for (const f of ["site.css", "site.js"]) copyFileSync(join(DIR, "assets", f), join(OUT, "assets", f));
  const products = [...new Set(entries.flatMap((e) => e.products))].sort();

  const controls = `<div class="controls">
    <div class="combo" data-products='${esc(JSON.stringify(products.map((p) => [key(p), p])))}'>
      <input class="combo-in" type="text" role="combobox" aria-expanded="false" aria-controls="combo-list" aria-label="Filter changelog by product" placeholder="Search products…" value="All products" autocomplete="off">
      <button class="combo-x" type="button" aria-label="Clear" hidden>${ICON.x}</button>
      <button class="combo-open" type="button" aria-label="Show options" tabindex="-1">${ICON.chev}</button>
      <ul class="combo-list" id="combo-list" role="listbox" hidden>
        <li role="option" data-k="">All products</li>
        ${products.map((p) => `<li role="option" data-k="${key(p)}">${esc(p)}</li>`).join("\n        ")}
      </ul>
      <noscript><nav class="combo-fallback">${["", ...products].map((p) => `<a href="/${p ? `?product=${key(p)}` : ""}">${p ? esc(p) : "All products"}</a>`).join(" · ")}</nav></noscript>
    </div>
    <div class="feeds"><a class="btn-ghost" href="/rss/">View RSS feeds</a><a class="btn" href="/rss/index.xml">${ICON.rss}Subscribe to RSS</a></div>
  </div>`;

  writeFileSync(join(OUT, "index.html"), page({
    title: "Changelog · Offer Control™",
    desc: "New updates and improvements to Offer Control™: every release with its version and full date.",
    path: "/",
    body: `  ${controls}
  <div class="feed">
${entries.map(entry).join("\n")}
    <p class="empty" hidden>No releases for this product yet.</p>
  </div>`,
  }));

  for (const e of entries) {
    writeFileSync(join(OUT, "post", `${e.slug}.md`), entryMd(e));
    writeFileSync(join(OUT, "post", `${e.slug}.html`), page({
      title: `${e.title} · Changelog · Offer Control™`,
      desc: `v${e.version} · ${fullDate(e.date)}: ${e.title}.`,
      path: `/post/${e.slug}`,
      body: `  <div class="controls one"><div class="feeds"><a class="btn-ghost" href="/rss/">View RSS feeds</a><a class="btn" href="/rss/index.xml">${ICON.rss}Subscribe to RSS</a></div></div>
  <article class="post" data-md="/post/${e.slug}.md">
    <a class="back" href="/">${ICON.back}Back to all posts</a>
    ${meta(e)}
    <h1 class="post-title">${esc(e.title)}</h1>
    ${tags(e)}
    <div class="actions"><button class="act copy-md" type="button">${ICON.copy}<span>Copy as Markdown</span></button><a class="act" href="/post/${e.slug}.md">${ICON.md}View as Markdown</a></div>
    <div class="prose">${md(e.body)}</div>
  </article>`,
    }));
  }

  writeFileSync(join(OUT, "404.html"), page({ title: "Not found · Changelog · Offer Control™", desc: "This page doesn't exist.", path: "/404",
    body: `  <div class="feed"><p class="empty">This page doesn't exist. <a href="/">See every release</a></p></div>` }));

  // RSS: one feed for everything (+ the old /rss.xml address) and one per product, like Cloudflare.
  const rfc = (iso) => new Date(`${iso}T12:00:00Z`).toUTCString();
  const feed = (list, name, path) => `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>
<title>${esc(name)}</title><link>${SITE}/</link><description>New updates and improvements to Offer Control™.</description><language>en</language>
<atom:link href="${SITE}${path}" rel="self" type="application/rss+xml"/>
${list.map((e) => `<item><title>${esc(`v${e.version}: ${e.title}`)}</title><link>${SITE}/post/${e.slug}</link><guid isPermaLink="true">${SITE}/post/${e.slug}</guid><pubDate>${rfc(e.date)}</pubDate>${e.products.map((p) => `<category>${esc(p)}</category>`).join("")}<description>${esc(md(e.body))}</description></item>`).join("\n")}
</channel></rss>
`;
  writeFileSync(join(OUT, "rss", "index.xml"), feed(entries, "Offer Control™ Changelog", "/rss/index.xml"));
  writeFileSync(join(OUT, "rss.xml"), feed(entries, "Offer Control™ Changelog", "/rss.xml"));
  for (const p of products) writeFileSync(join(OUT, "rss", `${key(p)}.xml`), feed(entries.filter((e) => e.products.includes(p)), `Offer Control™ Changelog: ${p}`, `/rss/${key(p)}.xml`));
  writeFileSync(join(OUT, "rss", "index.html"), page({ title: "RSS feeds · Changelog · Offer Control™", desc: "Subscribe to every Offer Control™ release, or to one product.", path: "/rss/",
    body: `  <div class="feed"><article class="post">
    <a class="back" href="/">${ICON.back}Back to all posts</a>
    <h1 class="post-title">RSS feeds</h1>
    <div class="prose"><p>Add a feed to your reader to get every release as it ships.</p><ul>
      <li><a href="/rss/index.xml">All products</a>: <code>${SITE}/rss/index.xml</code></li>
      ${products.map((p) => `<li><a href="/rss/${key(p)}.xml">${esc(p)}</a>: <code>${SITE}/rss/${key(p)}.xml</code></li>`).join("\n      ")}
    </ul></div></article></div>` }));

  writeFileSync(join(OUT, "llms.txt"), `# Offer Control™ Changelog\n\n> New updates and improvements to Offer Control™, newest first. Versions are semver (0.x during the beta). Every release is also at ${SITE}/post/<slug>.md\n\n${entries.map((e) => `## v${e.version} · ${fullDate(e.date)} · ${e.title}\nProducts: ${e.products.join(", ")}\n\n${e.body}\n`).join("\n")}`);
  writeFileSync(join(OUT, "robots.txt"), `User-agent: *\nAllow: /\n`);
}

// ---- copies on developers + docs (same entries, each site's own markup) ------------------------------------------------
const NOTE = "GENERATED from the CHL site (GUI (OC™)-(GUI™)-(CHL), repo OC-CHL) entries/ by its build.mjs. Do not edit here.";
function devCopy(entries) {
  writeFileSync(DEV_PAGE, `<!-- title: Changelog | description: Every Offer Control™ release, newest first: the version, the date and what changed. -->
<!-- ${NOTE} -->
<div class="mono eyebrow">Resources</div>
<h1>Changelog</h1>
<p class="lede">Every release, newest first: the version, the date and what changed. Breaking changes and deprecations are marked and emailed to affected key owners. Also at <a href="${SITE}">changelog.offercontrol.ai</a> (<a href="${SITE}/rss.xml">RSS</a>).</p>
${entries.map((e) => `
<h2 id="v${e.version.replace(/\./g, "-")}"><span class="mono badge">v${esc(e.version)}</span> ${fullDate(e.date)}</h2>
<h3>${esc(e.title)}</h3>
<p class="mono">${e.products.map(esc).join(" · ")}</p>
${md(e.body)}`).join("\n")}
`);
}
function docsCopy(entries) {
  writeFileSync(DOCS_PAGE, `---
title: "Changelog"
description: "Every Offer Control™ release, newest first: the version, the date and what changed."
---

<!-- ${NOTE} -->

Also at [changelog.offercontrol.ai](${SITE}) ([RSS](${SITE}/rss.xml)).
${entries.map((e) => `
## v${e.version} · ${fullDate(e.date)}

### ${e.title}

*${e.products.join(" · ")}*

${e.body}
`).join("")}`);
}

const entries = load();
site(entries);
const only = process.argv.includes("--site-only");
if (!only) {
  if (existsSync(dirname(DEV_PAGE))) devCopy(entries); else console.warn("developers source not found, copy skipped");
  if (existsSync(dirname(DOCS_PAGE))) docsCopy(entries); else console.warn("docs source not found, copy skipped");
}
console.log(`changelog: ${entries.length} releases, latest v${entries[0].version} (${fullDate(entries[0].date)})${only ? "" : existsSync(dirname(DEV_PAGE)) && existsSync(dirname(DOCS_PAGE)) ? "; developers + docs copies written (now run their builds)" : "; copies skipped"}`);
