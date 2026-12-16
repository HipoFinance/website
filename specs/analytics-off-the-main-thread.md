# Google Analytics off the main thread

**Status:** implemented

## Goal

Run Google's gtag.js in a background worker instead of on the page's main thread, so a slow phone
stops spending about 0.7 s of CPU on it on every page while keeping the same GA4 property, page
views and events.

## In plain terms

Every page on hipo.finance loads Google Analytics' script, gtag.js. It is 181 KB, the largest file
any page loads, and on a slow phone it keeps the processor busy for about 0.7 s. The script already
waits until the page has loaded, so it doesn't delay what the visitor sees. But a tap made during
that time answers late, and the busy time comes back on every first visit.

The change runs the same Google script in a background thread with Partytown, a small open-source
library made for this. The page itself stays free. The script still sends the same page views and
events to the same GA4 property, so reports keep working.

What changes for visitors: nothing visible. What changes in GA: nothing, if it works. The risk is
in the details that run differently in a background thread:

- **Page changes inside the app.** Moving between Stake, Stats and the other app pages happens
  without a page load. Since yesterday's fix, GA's own history tracking counts those after the
  script has loaded. In a worker it may not see them. Then our own code sends those page views,
  as it already does in the first seconds.
- **Browsers that can't run it.** Partytown needs a service worker, a small helper file the browser
  installs for the site. Some in-app browsers (Telegram on iPhone) may not allow one. Partytown then
  runs the script the normal way after a timeout, so those visitors are counted as today.
- **A service worker on the site.** It is new for hipo.finance. Partytown's only answers requests
  under `/~partytown/` and caches nothing else, so it can't break other pages or serve stale ones.

If the counts go wrong, the fix is to revert one commit. Until the check below passes, the change
is not pushed.

Decisions needed: see Open questions.

## Definitions

**Concepts**

- **Main thread**: the one thread where a page's own scripts, layout and taps run. Work there makes
  the page slow to answer.
- **Worker**: a background thread; work there does not block taps.
- **Partytown**: the `@qwik.dev/partytown` library (1.0.6, December 2026, MIT, no dependencies of its
  own; Builder.io handed it to the QwikDev organisation, and `@builder.io/partytown` is the old name).
  Scripts marked `type="text/partytown"` run in a worker. Their use of `document` goes back to the main
  thread through a service worker; the page's own globals are not visible there. A function named in
  its `forward` list, here `hipoGaDrain`, is a stub on the page whose calls reach the worker's function
  of that name, with their arguments copied.
- **Service worker**: a script the browser installs for a path of the site and that can answer that
  path's requests. Partytown's lives at `/~partytown/partytown-sw.js`, scope `/~partytown/`.
- **Swap**: an in-app page change made by Astro's ClientRouter, with no document load.
- **Hit**: one request to `www.google-analytics.com/g/collect`; a page view is a hit with
  `en=page_view`.
- **Settled**: the moment `Analytics.astro` already waits for before loading gtag.js (load event, the
  app's first chain read or 10 s, then idle time).

## Context

- `src/components/Analytics.astro` is the only GA tag. It is rendered from `SEO.astro`,
  `starlight/Head.astro` and `404.astro`. It defines `window.dataLayer` and `window.gtag`, queues
  the first page view by hand, appends gtag.js once the page has settled, and sends a page view on
  each swap until gtag.js has run (`gtagRan`). After that, GA4's "page changes based on browser
  history events" counts swaps (changelog 2026-12-15, 70efe2f).
- `src/components/app/analytics.ts` (`track`) and `src/components/blog/Tracking.astro` send custom
  events through `window.gtag`: `wallet_connect`, `stake_initiated`, `stake_confirmed`,
  `unstake_confirmed`, `blog_cta_click`, `blog_scroll_75`, `blog_outbound_click`.
- Measured 2026-12-16 on the slow-phone profile (150 ms latency, 1.6 Mbit/s, CPU 4×, no cache),
  long-task time over 25 s with and without gtag.js blocked: home 999 → 284 ms, `/faq/` 1221 → 261
  ms, `/stake/` 1122 → 551 ms.
- `googletagmanager.com/gtag/js` answers with `access-control-allow-origin: https://hipo.finance`, so
  a worker may fetch it directly, with no proxy.
- GitHub Pages sets no COOP/COEP headers, so Partytown's Atomics mode is unavailable and it uses its
  service-worker mode.

## Approach

Keep `Analytics.astro` as the one place GA lives, and change how it loads gtag.js:

1. Copy Partytown's lib files into `dist/~partytown/` at build time, with a small integration of our
   own (`src/integrations/partytown.mjs`). The `@astrojs/partytown` integration was not used: it adds
   its snippet to every page, including pages and hosts that send nothing.
2. `window.gtag` on the page only queues: each call is kept as JSON, so `track` and the blog events
   need no change. Forwarding `dataLayer.push` or `gtag` itself does not work: the worker gets the
   arguments as a plain array, and gtag.js ignores a dataLayer entry that is not a real `arguments`
   object (seen in the first build: no hit at all).
3. At settled, two `text/partytown` scripts are added, then Partytown's loader is fetched from
   `/~partytown/partytown.js` (config `forward: ['hipoGaDrain']`, `sandboxParent: 'html'`, set as
   `window.partytown`; inlined in every page it added about 60 ms to the home page's first paint).
   The first script builds `dataLayer` and `gtag` where it runs and defines `hipoGaDrain(calls)`,
   which replays queued calls into them. The second is gtag.js. The page sends its queue through the
   forwarded `hipoGaDrain` once the loader has run. If the loader fails to load, gtag.js loads on the
   page. The settle gate stays, because the download still competes with the app's own files.
4. Partytown's hidden iframe and the scripts we add go in `<html>`, outside `<head>` and `<body>`. The
   ClientRouter replaces `<body>` on each swap, and the worker died with it (seen in the first build:
   no hits after a swap). It also removes from `<head>` what the new page lacks, and Partytown reads
   each script only when the worker is ready for it, seconds later (found in review). Each added
   script carries `data-astro-exec`, the ClientRouter's mark for a script that has run: without it
   the router ran the Partytown snippet again after a swap, which started a second worker without
   gtag.js and lost every hit in about half the slow-phone runs (seen in testing). The gtag.js
   script has no `async`, because Partytown runs async scripts after the others.
5. Page views on swaps: ours on every swap, with the page swapped from as `page_referrer`, and the
   GA4 setting "page changes based on browser history events" turned off (Behrang's choice,
   2026-12-16). Leaving the swaps after gtag.js to that setting, as the first deploy did, lost both
   swaps of a visit in 3 of 19 slow-phone runs on the live site: GA4 in the worker sometimes missed
   them, for a reason not found.
6. Without a service worker, Partytown's fallback runs the same three scripts on the page. The first
   one then reads the page's whole queue itself, so calls forwarded to a worker that never started
   are not lost. Inside an iframe (Telegram's web clients), where Partytown forwards nothing, gtag.js
   is loaded on the page as today.

Rejected:

- **A small hand-written GA4 sender** in place of gtag.js (about 2 KB, posting to `g/collect`
  directly). It removes the 181 KB as well. But it speaks an undocumented protocol that Google can
  change silently, it drops enhanced measurement and engagement time unless re-built, and the one
  maintained-looking library (`@minimal-analytics/ga4`) was last published in 2022.
- **Loading gtag.js later**, on the first tap or scroll. The 0.7 s would then land exactly when the
  visitor is interacting, which is worse for responsiveness than today.

## Changes

- `package.json`: add `@qwik.dev/partytown`, pinned to 1.0.6.
- `src/integrations/partytown.mjs` (new) and `astro.config.mjs`: copy the lib files after the build.
- `src/components/Analytics.astro`: the queue, the three `text/partytown` scripts and the snippet,
  the iframe path, and the swap rule from step 5; comments updated.
- `src/integrations/modulepreload.mjs`, `src/scripts/prefetch-when-settled.ts`: no change expected;
  checked that they don't touch `/~partytown/`.
- `CHANGELOG.md`; a line in `.claude/rules/app.md` on where GA runs.

## Acceptance criteria

All checked in a headless browser against the built site served as `hipo.finance`, with a CDP count
of `g/collect` hits, and again on the live site after the push.

- [x] Long-task time on the slow-phone profile (median of five, 25 s window) drops on `/`, `/faq/`
      and `/stake/` by at least 400 ms each against the current build, and first paint is no later
      than 50 ms.
- [x] A document load sends exactly one `page_view` hit, carrying `ep.hipo_platform` and the page's
      own `dl` and `dt`.
- [x] Each swap among `/stake/`, `/unstake/`, `/stats/` sends exactly one `page_view` hit with the
      new page's `dl`, both before and after gtag.js has loaded.
- [x] `track('wallet_connect', …)` called from the page console sends one hit with
      `en=wallet_connect`, and a blog post's 75% scroll sends `en=blog_scroll_75`.
- [x] With service workers unavailable (CDP `ServiceWorker` bypass, or a browser profile that blocks
      them), the page still sends its `page_view` hit, within the fallback timeout.
- [x] Off `hipo.finance` (local preview on another host) nothing registers a service worker and no
      hit is sent.
- [x] The service worker's scope is `/~partytown/` and no request outside it is answered by it
      (checked through CDP's `ServiceWorker` domain and the network log).
- [x] The Telegram Mini App view (`?tma=1`) sends its page view with `hipo_platform=telegram_mini_app`.
- [x] After the push, GA4 Realtime shows page views from the live site within minutes (Behrang checks
      in GA admin). Checked 2026-12-16 after 47fadef, with the history setting off: switching between
      `/fa/stake/` and `/fa/unstake/` on a phone showed both pages, one user, 11 and 13 views.

## Risks & rollback

- **Counts drift** (missing or doubled page views): detected by the hit counts above before the
  push, and by GA Realtime and the daily page-view trend after it. Rollback: revert the commit. A
  visitor's browser may keep the installed service worker for a while, but its scope is only
  `/~partytown/`, which nothing requests once the snippet is gone, so pages work as before.
- **A browser where the worker never starts**: Partytown's fallback runs gtag.js on the main thread,
  which is today's behaviour.
- **Partytown slows the page instead**: its proxy turns each `document` read in gtag.js into a
  round trip. The first criterion catches it; if the gain is under 400 ms, the change is dropped.

## Open questions

- **GA4 admin setting.** "Page changes based on browser history events" is off since 2026-12-16; our
  code counts every swap. Turned back on, each swap after gtag.js has run counts twice.
- **Partytown's maintainers.** It moved from Builder.io to the QwikDev organisation (eight
  maintainers). If it is abandoned, the fallback still sends hits from the main thread, so the site
  keeps working as today. Accepted by Behrang on 2026-12-16, pinned to one version.
