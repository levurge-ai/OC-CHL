# Offer Control™ Changelog (OC-CHL)

The source of [changelog.offercontrol.ai](https://changelog.offercontrol.ai): every Offer Control™ release, newest first.

It is its own site, and it is also built into the Offer Control™ docs and developer portal:

- [developers.offercontrol.ai/changelog](https://developers.offercontrol.ai/changelog)

- [docs.offercontrol.ai/changelog](https://docs.offercontrol.ai/changelog)

Subscribe: [RSS](https://changelog.offercontrol.ai/rss.xml) · For AI tools: [llms.txt](https://changelog.offercontrol.ai/llms.txt)

## How a release reads

Each release header shows the **version first**, then the **full date**: `v0.1.1 · November 17, 2026`.

The site has a product filter, product tags on each release, one page per release (`/post/<YYYY-MM-DD-slug>`) and an RSS feed.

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
