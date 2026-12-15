# Faster app page loads on slow phones

**Status:** implemented (approved by Behrang, Telegram msg 921, analytics delay on every page; amended during the build, see Approach)

## Goal

On a slow phone, the app pages (Borrowing, Club, Stats, Stake and the rest) should show their figures
about 1.5 s sooner. Today Borrowing and Club take 5.1 to 5.5 s, measured on hipo.finance on a simulated
slow phone with an empty cache. Behrang asked for it on 2026-12-15 (Telegram msgs 911 and 918).

## In plain terms

An app page needs three kinds of download before it can show its figures: the page itself, the app's
program files, and a few reads from the chain. On a slow connection, two other downloads take bandwidth
from the program files at the worst moment:

- **Google Analytics.** Its file is 181 KB, the largest one a page loads. It starts at once, beside the
  app's files.
- **Background page fetches.** The site fetches the other pages a reader can see links to (Stake, Home,
  Club, Stats, HPO, about 106 KB), so that tapping a tab opens at once. Today this starts 0.3 s after
  the page opens, while the app's own files are still on their way.

The app's files also arrive in about five steps. The browser learns the name of the next file only
when the one before it has arrived, so each step adds a round trip.

The change:

1. **Analytics waits.** Google Analytics loads once the page has finished loading and the browser is
   idle, a few seconds later than now. Each visit is still recorded, because the record is queued from
   the start and sent when the file arrives. A visitor who leaves before then is not counted.
2. **Background fetches wait.** The pages behind the visible links are fetched at the same moment as
   analytics, not 0.3 s after the page opens. A tap before then still gets a head start, because the
   fetch begins as the finger touches the link.
3. **The page names all its program files.** At build time each app page gets a list of the program
   files it will need, the page's own part and the chain code included, so the browser fetches them
   together instead of in steps.

Tested in the browser by changing the live page on the fly: with all three, Borrowing was complete in
3.5 to 3.7 s and Club in 3.7 to 3.9 s, two runs each. Analytics alone or fetches alone gave about 0.6 s
each. The list of files alone gave little, because the other two still took the bandwidth.

What stays the same: what the pages show, the Mini App, the tabs, and what analytics records for a
visit that lasts more than a few seconds. Nothing about money changes.

The main risk is a mistake in the file list, which is worked out at build time. A file missing from the
list costs only speed. A file listed but never used costs bandwidth, and the checks look for it. The
build stops if it cannot find a file it expects, so a wrong list cannot ship unnoticed.

It goes out in two pushes so that a fault has one cause: first analytics, then the fetches and the file
list.

No decisions needed beyond approving this; Open questions has one choice with a recommendation.

## Definitions

**Concepts**

- **Slow-phone profile:** the measuring set-up used here. Headless Chrome, 390 px wide, 150 ms added
  latency, 1.6 Mbit/s down, 750 kbit/s up, CPU slowed 4×, cache disabled. These are Lighthouse's mobile settings ("slow 4G" and a mid-range phone's CPU).
- **Content complete:** the moment the last loading placeholder (`animate-pulse`) leaves the page after
  the island has replaced the static shell. The scripts in Changes measure it.
- **Prefetch:** Astro's background fetch of a linked page (`<link rel="prefetch">`), which makes the
  later tap a cache hit. Its "viewport" strategy fetches links that stay in view for 300 ms. The "tap"
  strategy fetches on `touchstart` or `mousedown`.
- **Modulepreload:** `<link rel="modulepreload">` in the page's `<head>`, which tells the browser to
  fetch a JavaScript module now, before any script asks for it.
- **Chunk:** one of the hashed JavaScript files in `dist/_astro/` that the build splits the app into.
- **Page settled:** the window `load` event has fired and, on an app page (one with the island), the
  app has made its first chain read (`hipo:app-ready`, fired once by `Model.ts`; at once on `/defi/` and
  `/hpo/`, which read nothing). Or 10 s have passed since navigation, whichever comes first. Then the
  browser reports idle time (`requestIdleCallback`, at most 3 s later; a 1 s timer where that call does
  not exist). Amended during the build, see below.

## Context

- `src/components/Analytics.astro:19-50`: an inline script sets up `dataLayer` and `gtag('config', …)`,
  then appends `gtag/js` (async) at once. It is rendered in every page's `<head>` (`SEO.astro:133`,
  `starlight/Head.astro:40`, `404.astro:42`).
- `astro.config.mjs:444-456`: `prefetch: { prefetchAll: true, defaultStrategy: 'viewport' }`, chosen so
  that the tab bar prefetches on touch screens (the comment explains the INP reason). Astro's code is
  `node_modules/astro/dist/prefetch/index.js`. `prefetch(url)`, exported by `astro:prefetch`, skips URLs
  it has already fetched, as well as slow (2g, save-data) and offline connections.
- `BorrowersLoader.tsx:11` and `ClubLoader.tsx:12` lazy-load `BorrowersPage` and `ClubPage`.
  `Model.ts:400` loads `./chain` (120 KB) when the page needs the chain. That is every app page except
  `/defi/` and `/hpo/` (`.claude/rules/app.md`).
- The island is an `<astro-island component-url="/_astro/AppIsland.<hash>.js"
  renderer-url="/_astro/client.<hash>.js">`. Nothing in the HTML names its imports or the lazy chunks.
- The live waterfall on the slow-phone profile (Borrowing): `client.oGuWE5JD.js` and
  `AppIsland.C9hWl3XE.js` finish at about 3.0 s, sharing the line with `gtag/js` (0.21 to 3.50 s) and
  five prefetched pages (1.31 to 3.06 s). Then the shared chunks (3.03 s), `BorrowersPage` (3.33 s),
  `chain` (3.40 to 4.26 s) and three rounds of chain reads (4.32 to 5.12 s). Club is the same shape
  with `ClubPage` (55 KB).
- `AppLayout.astro:229`: the stale-deploy reload listens for `vite:preloadError` and island hydration
  errors (`specs/stale-page-reload.md`). A modulepreload link that 404s fires neither, so an old page
  behaves as it does today.
- An existing integration in `astro.config.mjs` already uses `astro:build:done` (`assertSitemapWritten`),
  so a second one fits the same pattern.

## Approach

**Amendment during the build (2026-12-15).** The first build used "load, then idle" alone. Measured
against today's code, that gained about 1 s, short of the targets: `load` fires at about 2.2 s on the
slow-phone profile, before the 120 KB chain chunk has arrived (a modulepreload does not hold `load`
back), so analytics and the prefetch still competed with it. Waiting for the app's first chain read on
app pages met the targets. The 10 s cap was added because the HPO page's videos hold its `load` event
back to about 18 s on a slow phone. Push 1 therefore carries the `hipo:app-ready` signal in `Model.ts`
as well as the analytics change.

**Push 1, analytics.** In `Analytics.astro`, keep the `dataLayer`, `gtag('js')` and `gtag('config')`
lines where they are, so the page view is queued at once. Append the `gtag/js` script only once the page
has settled. The swap listener stays as it is.

**Push 2, prefetch and file list.**

- Prefetch: set `defaultStrategy: 'tap'`. Add a page-stage script (`src/scripts/prefetch-when-settled.ts`,
  injected for every page by a small integration, the way Astro injects its own prefetch init). Once the
  page has settled, and after each later `astro:page-load`, it watches the page's same-origin links that
  Astro would prefetch. When a link has been in view for 300 ms, it calls `prefetch(href)` from
  `astro:prefetch`. That is the viewport strategy started later, and Astro's own checks (already fetched,
  slow connection, `data-astro-prefetch="false"`) still apply.
- File list: an integration `hipo:modulepreload`, in `astro:build:done`, reads every chunk in
  `dist/_astro/` and builds the graph of static imports (`from"./x.js"`, `import"./x.js"`). For each HTML
  file that has the app island, it writes `<link rel="modulepreload">` tags right after the stylesheet link for:
  - the static closure of the island's `component-url` and `renderer-url`;
  - the closure of `chain.<hash>.js`, on every app page except `/defi/` and `/hpo/` in any locale;
  - the closure of `BorrowersPage.<hash>.js` on `/borrowing/` pages, and of `ClubPage.<hash>.js` on
    `/club/` and its tab pages (`/club/rewards/`, `/club/friends/`, `/club/community/`).
  The build fails if the island's URLs, or exactly one chunk for each of `chain`, `BorrowersPage` and
  `ClubPage`, cannot be found. TonConnect, the Telegram SDK, the Club's socket and mock code, and
  `telegramLogin` are left out. They load only on a press, in the Mini App, or later.

Rejected:

- Dropping analytics or prefetch entirely: each gains about 0.6 s, but analytics is the site's only
  traffic measure, and prefetch keeps tab taps instant (the INP reason in `astro.config.mjs`).
- A fixed delay (for example 3 s) for analytics and prefetch: on a fast phone it waits for nothing, and
  on a slow one it can still fire before the app's files are in.
- Vite's `build.modulePreload` setting: it covers a chunk's own dynamic imports at call time, which is
  already the step we wait on. It cannot name the island's files in the HTML.

## Changes

- `src/components/Analytics.astro`: append `gtag/js` once the page has settled; update the comment.
- `src/components/app/Model.ts`: `signalAppReady()`, fired after the first successful `readLastBlock`
  and at init on `/defi/` and `/hpo/`.
- `astro.config.mjs`: `defaultStrategy: 'tap'` and its comment; add the prefetch-script integration
  and `hipo:modulepreload`, or import them from a new `src/integrations/modulepreload.mjs`.
- `src/scripts/prefetch-when-settled.ts` (new): the deferred viewport prefetch.
- `src/integrations/modulepreload.mjs` (new): the chunk graph and the HTML rewrite, with the
  build-failing checks.
- `.claude/rules/app.md`: one paragraph on the file list and the deferred prefetch.
- `CHANGELOG.md`: one entry per push.

## Acceptance criteria

Measured with the scratch scripts `waterfall.mjs` and `variant.mjs` on the slow-phone profile, three runs
each, median. Before a push, the local preview is measured. After a push, hipo.finance is.

- [x] Content complete on `/borrowing/` ≤ 4.0 s and on `/club/` ≤ 4.2 s (today 5.1 to 5.3 s and 5.3 to
      5.5 s), after both pushes.
- [x] `/stats/` and `/stake/` are no slower than today on the slow-phone profile, and no page is slower
      on an unthrottled run (Borrowing today: 1.9 s).
- [x] `gtag/js` starts once the page has settled on every kind of page (landing, app, docs, 404), and
      never later than about 10 s plus idle. After push 1 on hipo.finance, a `g/collect` page-view
      request is still sent. A ClientRouter swap still sends one page view. (The first draft asked for
      the hit within 6 s; GA itself sends it about 8.7 s after navigation today on this profile, so that
      bound was wrong.)
- [x] No prefetch request before the page has settled. After that, the in-view tab links are fetched,
      and a tab tap then loads its document from cache (no new document request in the waterfall).
- [x] Every app page in every released locale has modulepreload links. `/defi/` and `/hpo/` have no
      `chain` link, `/borrowing/` has `BorrowersPage` and `/club/` and its tab pages have `ClubPage`. No other page has any.
- [x] Each `_astro` file is fetched once per page load (no duplicates from the preload), and every listed
      chunk is used on that page (no unused download).
- [x] The build fails with a clear message when a named chunk is missing. Checked by renaming the match
      pattern once.
- [x] Mini App unchanged: the `?tma=1` flow (Stats, the borrowing link, tabs, HPO) works on the preview.
- [x] `check-i18n`, both self-tests and `npm run build` pass.

## Risks & rollback

- Analytics counts slightly fewer very short visits. Visible in GA as a small drop in page views and
  bounces after push 1. Rollback: revert push 1.
- A tab tapped in the first seconds is a little slower than today, since the fetch starts at the touch
  and not in advance. That costs about one page fetch, on the first tap only.
- A wrong file list costs speed or bandwidth, not function: the browser still loads what the code
  imports. The build checks stop a missing chunk name. Rollback: revert push 2.
- On an open page left from before a deploy, the preload links 404 like the island's own files. The
  stale-page reload works as today.

## Open questions

- **Apply the analytics delay to every page, or only to the app pages?** The landing pages and docs load
  little JavaScript, so they gain less. Applying it everywhere keeps one rule and one behaviour in GA,
  and the landing page still gains about 181 KB of bandwidth on a slow phone, which helps its images and
  fonts. Applying it only to app pages keeps the landing page's short visits counted. Recommendation:
  every page, for one consistent count.

## Results (2026-12-15)

Slow-phone profile, hipo.finance mapped to the local build in headless Chrome, median of three; "before"
is a build of 04bd6b6, the code before this change, served the same way.

| Page | Before | After |
| --- | --- | --- |
| Borrowing | 5.14 s | 3.73 s |
| Club | 5.30 s | 3.93 s |
| Stats | 4.51 s | 3.72 s |
| Stake | 3.1 to 3.6 s | 2.5 s |

Unthrottled, no page got slower (Borrowing 0.98 to 0.94 s, Club 1.15 s both, Stats 0.82 to 0.64 s).
The prefetch criterion's second half (a tab tap served from cache) could not be checked locally,
because Chrome does not cache responses under a certificate error, and before and after behaved the
same there. On hipo.finance after push 2 (69e2514) it holds: a tap on Stake from Stats loaded the
document from the prefetch cache.

Live on hipo.finance after both pushes, same profile, median of three: Borrowing 3.82 s, Club 3.89 s,
Stats 3.96 s.

