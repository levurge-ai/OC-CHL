# Offer Control™ Changelog (OC-CHL)

The source of [changelog.offercontrol.ai](https://changelog.offercontrol.ai): every Offer Control™ release, newest first.

It is its own site, and it is also built into the Offer Control™ docs and developer portal:

- [developers.offercontrol.ai/changelog](https://developers.offercontrol.ai/changelog)

- [docs.offercontrol.ai/changelog](https://docs.offercontrol.ai/changelog)

Subscribe: [RSS](https://changelog.offercontrol.ai/rss/index.xml) · For AI tools: [llms.txt](https://changelog.offercontrol.ai/llms.txt)

## How a release reads

The changelog is its own site with its own top bar, like the Offer Control™ blog.

Each release shows its **version first**, then the **full date** (`v0.1.1` over `November 17, 2026`) in the left gutter of a timeline. On narrow screens they sit on one line above the title.

The home page has a searchable product filter (`/?product=<product>`) and buttons for RSS. Each release has product tags and its own page (`/post/<YYYY-MM-DD-slug>`) with **Copy as Markdown** and **View as Markdown** (`/post/<slug>.md`). Light and dark themes follow the system, with a toggle.

RSS: every product at `/rss/index.xml`, or one product at `/rss/<product>.xml` (list at `/rss/`).

## Versions

[Semantic versioning](https://semver.org). Versions are `0.x` during the beta. One release = one version; the build fails if a version repeats.

## Add a release

1. Add `entries/YYYY-MM-DD-<slug>.md`:

   ```md
   ---
   version: 0.1.2
   date: 2026-12-11
   title: Short title of the release
   products: Docs, Developers
   ---
   - **Added:** what's new.
   - **Fixed:** what was fixed.
   ```

2. Run `node build.mjs`. It writes the site to `public/`. When the docs and developer portal sources sit next to this folder, it also writes their changelog pages; otherwise it skips them.

3. Preview with `npm run serve` (port 8790).

## Hosting

Static files on Cloudflare Workers (`wrangler.jsonc`). No server code.

© 2026 Offers and Systems™ · All Rights Reserved
