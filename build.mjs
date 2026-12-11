// Offer Control™ changelog (CHL): an independent site, like blog.offercontrol.ai, integrated into docs + developers.
// Code: APP 3. (OC™)-(APP™)-(GUI™)/(OC™)-(GUI™)-(CHL); public repo OC-CHL (offercontrol-ai + levurge-ai).
// ONE source (entries/*.md), three outputs:
//   1. changelog.offercontrol.ai = public/ (this site; Cloudflare Workers static assets)
//   2. developers.offercontrol.ai/changelog = <DOCS_ROOT>/1. (DOCs™)-(OC-DEVELOPERS)/src/pages/changelog.html (then that site's build)
//   3. docs.offercontrol.ai/changelog       = <DOCS_ROOT>/2. (DOCs™)-(OC-GUIDES)/content/changelog.mdx (then that site's build)
// If the docs sources are not next to this folder (e.g. a fresh clone), the copies are skipped and only the site builds.
// The copies are full copies, not redirects. Never edit them by hand: edit entries/, run `node build.mjs`.
//
// Design: Cloudflare's changelog layout (product filter on the left, newest first, product badges, one page per post, RSS),
// with Verdent's entry header: the VERSION first, then the FULL date with the full month ("v0.1.1 · November 17, 2026").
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
// The docs + developers sources live in the APP DOCs folder, two levels up from GUI/CHL.
const DOCS_ROOT = join(DIR, "..", "..", "7. (OC.™)-(APP™)-(DOCs™)");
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

// ---- changelog.offercontrol.ai ----------------------------------------------------------------------------------------
const head = (title, desc, path) => `<!doctype html>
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
<link rel="alternate" type="application/rss+xml" title="Offer Control™ Changelog" href="${SITE}/rss.xml">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 9 9'%3E%3Crect width='9' height='9' fill='%230b0b0b'/%3E%3Cpath fill='%23fff' d='M1 1h2v2H1zM6 1h2v2H6zM4 4h2v2H4zM1 6h2v2H1zM6 6h2v2H6z'/%3E%3C/svg%3E">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/site.css">
<!-- ADLT: oc-tracker first-party attribution (page views + ?oc= codes) -->
<script src="https://t.offercontrol.ai/oc.js" async></script>
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="top">
  <a class="brand" href="/"><span class="mark" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span>Offer Control™ <span class="dim">Changelog</span></a>
  <div class="top-r"><a class="mono toplink" href="https://docs.offercontrol.ai">Docs</a><a class="mono toplink" href="https://developers.offercontrol.ai">Developers</a><a class="mono toplink" href="/rss.xml">RSS</a><span class="mono badge">Beta</span></div>
</header>`;
const foot = `<footer><span>© 2026 Offers and Systems™ · All Rights Reserved</span><span class="mono"><a href="https://docs.offercontrol.ai/support">Support</a> · <a href="https://legal.offersandsystems.com/terms">Terms</a> · <a href="https://legal.offersandsystems.com/privacy">Privacy</a></span></footer>
<script src="/assets/site.js" defer></script>
</body>
</html>
`;

// Verdent header: version first, then the full date.
const stamp = (e) => `<div class="stamp"><a class="ver mono" href="/post/${e.slug}">v${esc(e.version)}</a><time datetime="${e.date}">${fullDate(e.date)}</time></div>`;
const badges = (e) => `<div class="tags">${e.products.map((p) => `<a class="tag mono" href="/?product=${key(p)}" data-p="${key(p)}">${esc(p)}</a>`).join("")}</div>`;
const article = (e, link = true) => `<article class="entry" id="v${e.version.replace(/\./g, "-")}" data-products="${e.products.map(key).join(" ")}">
  ${stamp(e)}
  <h2>${link ? `<a href="/post/${e.slug}">${esc(e.title)}</a>` : esc(e.title)}</h2>
  ${badges(e)}
  <div class="body">${md(e.body)}</div>
</article>`;

function site(entries) {
  rmSync(OUT, { recursive: true, force: true });
  mkdirSync(join(OUT, "assets"), { recursive: true });
  mkdirSync(join(OUT, "post"), { recursive: true });
  for (const f of ["site.css", "site.js"]) copyFileSync(join(DIR, "assets", f), join(OUT, "assets", f));
  const products = [...new Set(entries.flatMap((e) => e.products))].sort();
  const count = (p) => entries.filter((e) => e.products.includes(p)).length;
  const filter = `<aside class="side"><div class="mono grp">Products</div><ul class="filter">
    <li><a href="/" data-p="" aria-current="page">All products <span class="n">${entries.length}</span></a></li>
    ${products.map((p) => `<li><a href="/?product=${key(p)}" data-p="${key(p)}">${esc(p)} <span class="n">${count(p)}</span></a></li>`).join("\n    ")}
  </ul>
  <div class="mono grp">Subscribe</div><ul><li><a href="/rss.xml">RSS feed</a></li></ul>
  <div class="mono grp">Also on</div><ul><li><a href="https://docs.offercontrol.ai/changelog">docs.offercontrol.ai</a></li><li><a href="https://developers.offercontrol.ai/changelog">developers.offercontrol.ai</a></li></ul></aside>`;
  const latest = entries[0];
  writeFileSync(join(OUT, "index.html"), `${head("Changelog · Offer Control™", "Every Offer Control™ release, newest first: the version, the date and what changed in the app, the API and the docs.", "/")}
<div class="shell">
  ${filter}
  <main id="main" class="doc">
    <div class="mono eyebrow">Changelog</div>
    <h1>What's new in Offer Control™</h1>
    <p class="lede">Every release, newest first: the version, the date and what changed. Current version: <strong>v${esc(latest.version)}</strong>, ${fullDate(latest.date)}.</p>
    <p class="empty" hidden>No releases for this product yet.</p>
${entries.map((e) => article(e)).join("\n")}
  </main>
</div>
${foot}`);
  for (const e of entries) {
    writeFileSync(join(OUT, "post", `${e.slug}.html`), `${head(`v${e.version} · ${e.title} · Offer Control™ Changelog`, `${fullDate(e.date)}: ${e.title}.`, `/post/${e.slug}`)}
<div class="shell one">
  <main id="main" class="doc">
    <a class="mono back" href="/">← All releases</a>
${article(e, false)}
  </main>
</div>
${foot}`);
  }
  writeFileSync(join(OUT, "404.html"), `${head("Not found · Offer Control™ Changelog", "This page doesn't exist.", "/404")}
<div class="shell one"><main id="main" class="doc"><h1>Not found</h1><p class="lede"><a href="/">See every release</a></p></main></div>
${foot}`);
  const rfc = (iso) => new Date(`${iso}T12:00:00Z`).toUTCString();
  writeFileSync(join(OUT, "rss.xml"), `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>
<title>Offer Control™ Changelog</title><link>${SITE}/</link><description>Every Offer Control™ release, newest first.</description><language>en</language>
<atom:link href="${SITE}/rss.xml" rel="self" type="application/rss+xml"/>
${entries.map((e) => `<item><title>${esc(`v${e.version}: ${e.title}`)}</title><link>${SITE}/post/${e.slug}</link><guid isPermaLink="true">${SITE}/post/${e.slug}</guid><pubDate>${rfc(e.date)}</pubDate>${e.products.map((p) => `<category>${esc(p)}</category>`).join("")}<description>${esc(md(e.body))}</description></item>`).join("\n")}
</channel></rss>
`);
  writeFileSync(join(OUT, "llms.txt"), `# Offer Control™ Changelog\n\n> Every Offer Control™ release, newest first. Versions are semver (0.x during the beta).\n\n${entries.map((e) => `## v${e.version} · ${fullDate(e.date)} · ${e.title}\nProducts: ${e.products.join(", ")}\n\n${e.body}\n`).join("\n")}`);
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
console.log(`changelog: ${entries.length} releases, latest v${entries[0].version} (${fullDate(entries[0].date)})${only ? "" : "; developers + docs copies written (now run their builds)"}`);
