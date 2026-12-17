# Dependency update: security fixes, then Astro 7

**Status:** implemented

## Goal

Clear the npm audit findings that a fix exists for, in two deploys: first the updates that stay
within the versions `package.json` already allows, then the move to Astro 7 with Starlight 0.43, which
the rest of the fixes need. Visitors should see no difference.

## In plain terms

The site is built from about 30 libraries, and those pull in hundreds more. `npm audit` lists 25
known problems in them today (2 critical, 13 high). Most are in tools that run only while the site
is built on GitHub, or while a developer runs it on their own machine. A few ship to visitors:
the HTTP library the staking app uses to talk to the TON servers is one.

We do it in two steps, each its own deploy, so a fault has one cause.

**Step 1, small updates.** Every library moves to its newest version within the range we already
allow, and npm's automatic audit fix replaces the vulnerable sub-libraries. This clears one of
the two critical findings (in the development server, which on a shared machine could let someone
reach a developer's files) and most of the high ones, including the HTTP library the app ships. The
other critical finding is Astro's own, fixed in step 2.
The wallet libraries (TonConnect, the TON libraries and our SDK) stay exactly where they are.

**Step 2, Astro 7.** Astro, the framework the site is built with, fixed several cross-site
scripting bugs only in version 7. Our pages are static and contain only our own text, so those
bugs cannot be triggered on hipo.finance today, but staying on an unsupported version means every
future fix is out of reach. The documentation (Starlight) must move with it. Astro 7 changes some
defaults: how Markdown is processed, how much whitespace is removed from pages, how CSS is
minified and how Starlight's styles are scoped. For each we keep the old behaviour where it is
one setting, and check the rest page by page with before and after screenshots.

What stays the same: every page, the staking app, the docs, the blog, Google Analytics and the
translations. Nothing about staking amounts or transactions changes.

The main risk is a page that looks slightly different (spacing, a style that no longer applies),
or a docs feature that breaks, such as search or the phone menu. Screenshots of the same pages
before and after catch the first; clicking through catches the second. Undoing either step is one
revert and a deploy.

Decisions needed: see Open questions.

## Definitions

**Concepts**

- **In range**: a version that the `^` or `~` range in `package.json` already accepts, for example
  `@astrojs/sitemap` 3.7.8 for `^3.7.3`. Moving to it changes `package-lock.json` only.
- **Audit fix**: `npm audit fix` without `--force`. It changes only the lock file, and only to
  versions in range.
- **Ships to visitors**: code that ends up in `dist/_astro/*.js` and runs in a browser, as opposed
  to code that runs only during `npm run build` or `npm run dev`.
- **Starlight overrides**: our replacements for Starlight components, in `src/components/starlight/`.
- **Wallet libraries**: `@tonconnect/ui`, `@ton/core`, `@ton/crypto`, `@ton/ton`,
  `@hipo-finance/sdk`, `@twa-dev/sdk`. They build, sign or send the staking transactions.

## Context

- `package.json` pins `astro` to `^6.4.7` (6.4.8 installed, the last 6.x) and
  `@astrojs/starlight` to `^0.40.0`. `.claude/rules/docs.md:14` says 0.41 and later need Astro 7, and
  `.claude/rules/docs.md:21` says the docs frame leans on 0.40 internals and must be re-checked at
  this bump.
- `npm audit` (2026-12-16): 25 findings. With an in-range fix: `vite` 7.3.5 (critical; the dev
  server), `axios` 1.18.0 (high; under `@ton/ton`, and it ships to visitors in
  `dist/_astro/chain.*.js`), `devalue`, `postcss`, `source-map-js`, `js-yaml`, `smol-toml`, `svgo`,
  `nanoid`, `browserslist`, `follow-redirects`, `semver` and others. Only with a major update:
  `astro` (critical: eight XSS, image and path advisories, fixed in 7.4.7 and later), `sharp`
  0.34.5 (high; libvips CVEs, fixed in 0.35.6), `esbuild` (low; Windows dev server), and Starlight,
  which follows Astro. With no fix: `zod` 3 under `@ton/ton`.
- Astro 7.5.2 needs Node 22.23.4 or later and uses Vite 8. CI uses `node-version: 22`
  (`.github/workflows/deploy.yml:53`, `:108`; `pr-build.yml:34`), which takes the newest 22.x;
  `package.json` says `>=22.12.0`.
- Astro 7 changes, from the v7 upgrade guide and the 7.0.0 changelog:
  - Sätteri is the default Markdown processor. Our five rehype plugins and one remark plugin
    (`astro.config.mjs:490`) keep working only with `markdown: { processor: unified() }` from
    `@astrojs/markdown-remark`, installed separately.
  - `compressHTML` defaults to `'jsx'`, which removes whitespace between inline elements; `true`
    keeps the v6 output.
  - Vite 8 minifies CSS with Lightning CSS, and without `vite.build.cssTarget` it can drop vendor
    prefixes such as `-webkit-backdrop-filter`.
  - A Rust compiler: unclosed tags are errors, and invalid nesting is no longer corrected.
  - Removed `astro:transitions` constants. We use the event names as strings only.
- Starlight changes:
  - 0.41 needs Astro 7.
  - 0.42 changes the `PageFrame` and mobile menu markup, needs Chromium 116+, Safari 17+ and
    Firefox 125+, and removes `data-mobile-menu-expanded`.
  - 0.43 stops forcing the `where` style scoping (the default becomes `attribute`, which is
    more specific), removes the global API that ThemeSelect overrides used, and moves to i18next 27.
  - We override `PageFrame` (`src/components/starlight/PageFrame.astro`), `ThemeProvider` and
    `ThemeSelect` (which renders nothing), and five more components. Our PageFrame does not render
    Starlight's mobile menu toggle; it has its own Contents button (`PageFrame.astro:57`).
- `@astrojs/react` 7 uses `@vitejs/plugin-react` 6 with Oxc and drops the `babel` option. We call
  `react()` with no options (`astro.config.mjs`).
- The Partytown analytics (`src/components/Analytics.astro`) depends on how the ClientRouter re-runs
  scripts after a swap (`data-astro-exec`); Astro 7.x changelogs list ClientRouter fixes, none to
  that behaviour that we found, so it is re-checked below.

## Approach

**Step 1 (deploy 1).**

- Run `npm update` for every package except the wallet libraries. Run `npm audit fix` without
  `--force`.
- The lock file changes. `package.json` changes only where a minimum is raised to what is now
  installed.
- `axios` moves within 1.x under `@ton/ton`. In the app it carries only reads from the TON servers;
  every transaction goes to the user's wallet through TonConnect (`Model.ts:3229`), which stays
  where it is.

**Step 2 (deploy 2).**

- Upgrade `astro` to 7.5.x, `@astrojs/starlight` to 0.43.x, `@astrojs/react` to 7.1.x and `sharp` to
  0.35.x, and add `@astrojs/markdown-remark`. `@astrojs/check` 0.9.12 is already its newest version.
- Remove the `overrides: { vite: '^7' }` in `package.json` (added 2026-06-23, in e28a41d), which
  holds Vite at 7 while Astro 7 needs Vite 8; npm cannot resolve the upgrade while it is there.
- Re-resolve only the Astro family in the lock (Astro, its integrations, Vite, esbuild, Rollup):
  delete their entries and let npm fill them in. A fresh lock would also have moved TonConnect to
  5.0.4.
- Keep v6 behaviour where it is one setting:
  - `markdown.processor: unified()`, so our plugins run unchanged;
  - `compressHTML: true`;
  - `scopedStyleStrategy: 'where'`, so Starlight's specificity stays the same;
  - `vite.build.cssTarget` set to the browsers we support (the guide's list:
    `['chrome111', 'edge111', 'firefox114', 'safari16.4', 'ios16.4']`).
- Raise the Node floor in `package.json` to 22.23.4. CI keeps `node-version: 22`, which uses the
  runner's cached 22.x (22.23.5 at the step 1 deploy).
- Fix what the Rust compiler rejects.
- Re-check each Starlight override against 0.43's source.
- Update `.claude/rules/docs.md` and `AGENTS.md` ("Astro 6").

Rejected:

- **One deploy for both steps.** A fault would have two possible causes, against the team's
  one-change-per-deploy rule.
- **Taking Sätteri now.** It would mean porting six Markdown plugins at the same time as the
  framework change. It can be its own change later.

Out of scope, each a later change of its own:

- `prettier-plugin-astro` 1.x: it reformats 40 `.astro` files, and whitespace moved in a template
  can change the page, so it is a formatting-only change of its own;
- the wallet library majors (`@tonconnect/ui` 6, `@ton/crypto` 4);
- `mobx` 7 and `mobx-react-lite` 5;
- `typescript` 7.

`zod` 3 under `@ton/ton` has no fix; it validates the TON servers' responses in the browser.

## Changes

Step 1:

- `package-lock.json`: in-range updates and the audit fix.
- `package.json`: raised minimums, if any (none were needed).
- `src/components/app/shell/ShellIcon.astro`: the `zap` and `circle-help` paths, which lucide-react
  1.93 redraws.
- `CHANGELOG.md`: entry.

Step 2:

- `package.json`, `package-lock.json`: the majors above, plus `@astrojs/markdown-remark`, and
  `engines.node`.
- `astro.config.mjs`: `markdown.processor`, `compressHTML`, `scopedStyleStrategy`,
  `vite.build.cssTarget`.
- `src/components/starlight/*.astro`: nothing; the overrides do not use what 0.42 and 0.43 changed
  (the menu toggle markup, the theme pickers' global API), and the docs checks below pass.
- No `.astro` file needed a fix: the Rust compiler rejected nothing.
- `.claude/rules/docs.md`, `AGENTS.md`: versions and notes.
- `CHANGELOG.md`: entry.

## Acceptance criteria

Step 1:

- [x] `npm audit` lists no `vite`, `axios`, `devalue` or `postcss` finding; the only critical one left is `astro`.
- [x] `git diff` shows no version change for the wallet libraries in `package-lock.json`.
- [x] `npm run build` passes, and the i18n self-test passes.
- [x] Screenshots of `/`, `/faq/`, `/stake/`, `/stats/`, `/hpo/`, `/docs/`, one docs page, `/blog/`
      and one post, phone and desktop, in light and dark, match the build before the step, pixel for
      pixel except live figures.
- [x] `/stake/` loads its live figures (TVL, APY), and a wallet connect dialog opens (no
      transaction sent).

Step 2:

- [x] `npm audit` lists no `astro`, `sharp`, `esbuild` or Starlight finding; what remains is
      listed in the changelog entry with the reason.
- [x] `npm run build` passes in CI on the new Node version (run 50000126766, Node 22.23.5).
- [x] The same screenshots, in `en` and `fa` (RTL), match step 1's. Each difference is explained
      and, if visible, shown to Behrang before the push.
- [x] Docs: search finds a word from a page, the phone Contents button opens and closes the menu,
      the sidebar keeps its open groups after a page change, and the light and dark code blocks
      follow the system setting.
- [x] Every Markdown plugin still applies: blog heading anchors, responsive blog images, the
      table scroll wrapper, the docs home cards, YouTube facades, and localized links in a
      translated docs page.
- [x] In-app page changes in the dApp keep the island alive (no wallet reconnect), and the GA hit
      count is one page view per swap with one Partytown worker (the `ga-count` check from
      `specs/analytics-off-the-main-thread.md`).
- [x] The Telegram Mini App view (`?tma=1`) renders and its tabs work.
- [x] `sitemap-index.xml` lists the same files as before, and `/blog/rss.xml` is unchanged except
      dates.
- [x] The total size of `dist/_astro/*.js` sent for `/stake/` does not grow by more than 5%.

## Risks & rollback

- **A style changes.** Most likely sources: specificity in the docs, CSS minification, or
  whitespace. Detected by the screenshot comparison before the push.
- **A docs feature breaks** (search, menu, sidebar state). Detected by the docs criteria.
- **CI's Node is older than Astro needs.** The build fails in CI and nothing deploys; the live
  site stays as it was.
- **The analytics or the app's island misbehave after a swap.** Detected by the GA and island
  checks.
- **Older browsers.** Starlight 0.42 drops Safari before 17 (September 2023) for the docs; the
  docs phone menu may not open there. The rest of the site keeps its current browser range
  through `cssTarget`.
- **Rollback.** `git revert` of the step's commit and a push; a lock-file-only step reverts
  cleanly. Old `/_astro/` files stay served for 24 hours after a deploy (the asset carry-over), so
  a revert does not break open pages.

## Open questions

- **Browser range for `cssTarget`.** The upgrade guide's list (Chrome and Edge 111, Firefox 114,
  Safari and iOS 16.4) matches what Starlight 0.41 supported and is about three and a half years
  back. Recommendation: use it. A wider range keeps more vendor prefixes, at a few bytes of CSS.
- **Starlight's browser floor (Safari 17 for the docs phone menu).** Recommendation: accept it.
  It affects only the docs menu on iPhones not updated since 2023, and our own Contents button
  may not depend on it; the check above will tell.
