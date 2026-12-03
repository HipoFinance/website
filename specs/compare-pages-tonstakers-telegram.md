# Compare pages: Hipo vs Tonstakers and Hipo vs Telegram GRAM Staking

**Status:** implemented — published 2026-12-03 without step screenshots (Alireza's decision); they follow

## Goal

Two new English pages, one per protocol. Each compares that protocol's APY with Hipo's, says honestly
why moving to Hipo pays and what moving costs, and walks the reader through the move step by step.
`/vs/` does not change.

## In plain terms

People who stake GRAM elsewhere search for things like "Tonstakers APY", "unstake tsTON" or, since
2 December, "Telegram staking APY". Our outreach experiment showed that stakers who are already
moving their GRAM find Hipo on their own (about 1 in 75 within 30 days), while messaging them changed
nothing. So we want a page that such a person lands on and that answers their whole question: how
much more would I earn, is it worth the trouble, and exactly how do I do it.

We make two pages:

- **Hipo vs Tonstakers** (`/compare/tonstakers/`). Tonstakers is the largest liquid-staking protocol
  on TON. We already read its exchange rate from the chain every day for `/vs/`, so the page can show
  both protocols' APY measured the same way: what a holder actually earned over the last 30 days and
  the last year. Today that is about 17% at Hipo against about 12% at Tonstakers.
- **Hipo vs Telegram GRAM Staking** (`/compare/telegram/`). Telegram announced staking inside its
  wallet on 2 December 2026, at "about 16%". Nothing official has been published yet: no contract
  address, no fee, no help page. So for now this page shows Telegram's figure as *announced*, clearly
  labelled, next to Hipo's measured APY. Once we know Telegram's contract, we add it to the daily
  rate reader and the page switches to a measured figure.

Each page has the same parts: the two APYs and what they mean for 10,000 GRAM over a year; why Hipo
(0% protocol fee, the HPO boost, hGRAM you hold in your own wallet, open contracts); **what moving
costs** (you earn nothing for about one round, ~18 hours, while your GRAM is between protocols, plus
a little gas) and after how many days the higher APY has paid that back; the step-by-step guide with
screenshots; a few common questions; and a "Stake at Hipo" button.

The honesty matters most on the Telegram page: Hipo's lead there is only about 1–1.5 points and moves
from round to round. If, when the site is built, Hipo is not ahead, the page shows the numbers as they
are and drops the "pays back in N days" line rather than bend them.

The pages are English only at first, the way the blog is: no other-language URLs exist until we
translate. Nothing in the staking app, its transactions or `/vs/` changes.

Both pages are published together. The Telegram page goes out now, built on what Telegram has
announced, and says so: its APY is "about 16%, as announced", and the Telegram half of the guide is
written from the announcement, in words and without screenshots, under a note that we will add the
checked steps once we have them. The Hipo half of every guide (stake at Hipo) is checked as usual.
When Telegram publishes its own documents, or a wallet on our team gets the feature, we update the
page with real, checkable steps and, after 30 days of data, a measured APY.

What needs a person: Alireza follows every Tonstakers step with a real wallet and a small amount and
takes the screenshots (the test browser has no wallet). Nobody on our side can do this for Telegram
yet. Decisions are recorded in Open questions.

## Definitions

**Concepts**

- **Measured APY** — the yearly return a holder actually got, read from the protocol's exchange rate
  on chain at two dates, the same way for every protocol. It is the method of `/vs/` and the quarterly
  benchmark posts (see `specs/realized-apy-comparison.md`). It already has every fee taken out.
- **Announced APY** — the figure a protocol states itself. For Telegram it is "about 16%", from press
  reports of 2 December 2026, with no published method.
- **Round** — one TON validation round, about 18 hours (65,536 s). Rewards are booked once per round.
- **Wait route / instant route** — the two ways out of Tonstakers: *Maximum rewards* (the GRAM comes
  after the round ends; you hold an NFT receipt meanwhile) or *Instant* (paid now from the pool's free
  GRAM, if it has enough).
- **Compare page** — the name of the two new pages in this spec and of their URL folder, `/compare/`.
- GRAM, hGRAM, tsTON: see `src/i18n/GLOSSARY.md`.

**Formula parameters**

| Symbol | Meaning | Unit | Rounding / range |
|---|---|---|---|
| `r(D)` | exchange rate on day `D` at 00:00 UTC: staked ÷ supply, from `lst-rates` | GRAM per LST | full precision |
| `N` | window length: 30 or 365 | days | — |
| `APY_N` | measured APY over the last `N` days: `(r(D) / r(D−N))^(365/N) − 1` | % | shown to 1 decimal, half-up |
| `APY_H`, `APY_X` | Hipo's and the other protocol's APY used for the comparison | % | as above |
| `T` | idle time while switching: one round | days | 0.76 (65,536 s) |
| `C` | cost of the wait route: rewards missed while idle, `APY_X × T / 365` | fraction of the stake | — |
| `B` | days until the higher APY pays back `C`: `C / (APY_H − APY_X) × 365` | days | rounded **up** to a whole day; not shown when `APY_H ≤ APY_X` |

The 30-day figure is compounded to a year (`^(365/N)`) so it reads on the same scale as the yearly
one. The 365-day figure is exactly the `/vs/` definition. `B` ignores gas (well under 1 GRAM, fixed)
and the instant route's fee, which the page names in words instead (see Approach).

## Context

- `/vs/` is `src/pages/vs.astro` and `src/pages/[locale]/vs.astro` → `src/components/routes/VsRoute.astro`,
  on `LandingLayout`, in all 11 locales, strings in `src/i18n/<locale>/vs.json`.
- Daily exchange rates: baseline `src/data/lst-rates.json` (2024-09-12 → 2026-09-12; hipo, tonstakers,
  stakee, kton, bemo) plus the newer days from `https://gauge.hipo.finance/lst-rates` (checked live
  2026-12-03: 200 with samples), merged in `src/data/lst.ts`. The collector is in the gauge repo,
  `model/lst.go:41-45`. No Telegram contract is in either.
- `lst.ts` exposes only `growthSeries()`, sampled every 7 days, for `PROTOCOLS = ['hipo', ...COMPARED]`
  (`lst.ts:33`), and `lst-geometry.ts` iterates the global `COMPARED` (`:12`). Both serve `/vs/`.
- Hipo's live APY is `treasury.current_apy` from `gauge.hipo.finance/data` (`src/data/gauge.ts`,
  `vsValues()` at `:226-254`); `/vs/` shows it and refreshes it in the browser with `src/scripts/vs-data.js`.
- The site is rebuilt every 6 hours by `deploy.yml`'s schedule, so build-time figures are at most a
  few hours behind the gauge.
- English-only pages: the blog's way. No `[locale]` route twin, `localized={false}` on layout, banner,
  header and footer (`src/layouts/BlogLayout.astro:64-75`), the namespace in `ENGLISH_ONLY_NAMESPACES`
  (`scripts/check-i18n.mjs:44`), SEO strings in the page's own namespace.
- JSON-LD: `src/components/pages/jsonLd.ts` has `webPageNode()` and `faqPageJsonLd()`.
- Sitemap: a new top-level page falls into `<locale>-site` by itself (`astro.config.mjs:53-58`).
  `src/data/lastmod.mjs`'s `ENGLISH_ONLY` map (`:69`) is keyed by the first URL segment.
- There is no reusable numbered-steps component. The nearest is the "how" carousel in
  `src/components/Landing.astro:198-230`.
- Facts on Tonstakers' unstake: its help page `tonstakers.com/faq/en/article/withdrawing-ton-from-liquid-staking`
  (Instant vs Maximum rewards, NFT receipt, don't transfer the NFT). Its fee on rewards is not stated
  consistently: its own FAQ says "only transaction fees", aggregators say 16%.

## Approach

**One route component, two pages.** `src/pages/compare/tonstakers.astro` and `src/pages/compare/telegram.astro`
each render `CompareRoute.astro` with a `protocol` prop. The component has fixed sections; protocol-specific
text and screenshots come from the namespace and `public/images/compare/<protocol>/`.

Sections, top to bottom:

1. **Hero** — "Hipo vs Tonstakers" / "Hipo vs Telegram GRAM Staking"; the two APYs side by side, each
   labelled *measured, last 30 days* or *announced*, and "as of <date>".
2. **The comparison** — a small table: measured APY over 30 days and 365 days (Tonstakers); GRAM earned
   by 10,000 GRAM over the last 365 days at each (Tonstakers: from `r`; Telegram: from the announced
   rate, labelled as an estimate); Hipo's protocol fee 0%. We state no fee figure for the other
   protocol, since the measured APY already includes it and we could not confirm their fee. A
   "How we measure" note with the contract addresses and getters, as `/vs/` does.
3. **Why move** — four short cards: 0% protocol fee; HPO boost through Hipo Club; hGRAM is a jetton in
   your own wallet, usable in DeFi; open-source contracts and audits. The claims are only those `/vs/`
   already makes (its Trust section, `VsRoute.astro:456-484`); nothing about the other protocol beyond
   the numbers.
4. **What moving costs** — the idle round, gas, and on the instant route the fee or discount the other
   protocol shows on its screen; then "At today's rates the difference pays this back in about `B` days",
   left out when `APY_H ≤ APY_X`. The page recommends the wait route unless you need the GRAM now.
5. **How to move** — numbered steps with a screenshot each. Tonstakers: open the Tonstakers app →
   Unstake → choose amount → Maximum rewards (recommended) or Instant → confirm in wallet → wait for the
   GRAM (Maximum rewards: after the round ends; keep the NFT) → open `hipo.finance/stake/` with the same
   wallet → stake → hGRAM arrives. **Telegram:** for now, a short text-only part 1 built from the
   announcement ("in Telegram's wallet, open staking and withdraw; Telegram says there is no lock-up"),
   under a visible note: "Based on Telegram's announcement of 2 December 2026. We'll add checked
   step-by-step screenshots once the feature is available to us." It names no button, screen or
   waiting time that the announcement does not state. Part 2, staking at Hipo, is the same checked
   steps and screenshots as on the Tonstakers page. When the steps are checked, the text and the note
   are replaced; the page shows a "last updated" date.
6. **Common questions** — 4–5 items (Is my GRAM safe while switching? Do I lose rewards? How long does it
   take? Can I go back? What fee does Hipo take?), also as FAQPage JSON-LD.
7. **Call to action** — "Stake at Hipo" to `/stake/`, and a link to `/vs/` for the full comparison.

**Data.** A new function in `lst.ts`, `measuredApy(id, days)`, reads the same merged daily samples and
returns `APY_N` and the two dates. `growthSeries()`, `COMPARED` and `lst-geometry.ts` are not touched,
so `/vs/` cannot change. The 10,000-GRAM line uses `r` directly. All figures are computed at build time;
no browser refresh (a 6-hour rebuild is fresh enough for rates measured over 30 days or more).

**Telegram data, later.** When Telegram's contract is known from an official source, it is added to the
gauge collector (a small change in the gauge repo, with its own plan) and, if it is TON's reference
liquid-staking contract as reported, it answers `get_pool_full_data` like Tonstakers. The page switches
from *announced* to *measured* once 30 days of samples exist. A config value in the route, not new code,
makes that switch.

**English only.** The `compare` namespace goes in `ENGLISH_ONLY_NAMESPACES`; no `[locale]` twin; `localized={false}`.
No link in the site header or footer, because those labels live in `site.json`, which every locale must
translate. The pages are reached from search, from blog posts and from our own posts until they are
translated.

**Amended 2026-12-03, approved by Alireza.** The 365-day window still holds the months before April
2026, when staking on TON paid about 3% a year (Hipo 30-day APY ~3.3% Oct 2025–Mar 2026, 16–17% from
May 2026). So the Telegram page compares like with like: the "10,000 GRAM in a year" row uses today's
rate for both (Hipo's 30-day APY against the announced 16%, both marked estimate), and it has no
365-day row. The Tonstakers page keeps both windows and adds a note under the table saying why the
365-day figures are lower.

**Search (added 2026-12-03 at Alireza's request).** Each page targets what people type: "Telegram GRAM
Staking" (+ APY, withdraw) and "Tonstakers" (+ APY, unstake tsTON).

- Title and description open with that phrase: "Telegram GRAM Staking APY vs Hipo: Compare and Move",
  "Tonstakers APY vs Hipo: Compare and Move Your tsTON". The H1 holds the protocol name.
- The guide heading names the action people search for: "How to unstake tsTON and move to Hipo",
  "How to move from Telegram GRAM Staking to Hipo" (per-protocol keys).
- JSON-LD: the WebPage node carries `dateModified` (the build's data date `D`) next to the FAQPage. FAQ
  rich results are shown by Google today only for government and health sites, so the FAQPage is for
  meaning, not for a search snippet; HowTo rich results are retired, so no HowTo markup.
- `public/llms.txt` gets one line pointing comparison questions about these two protocols to the pages.
- Internal links count for ranking, and the pages have none yet (no header or footer link while they
  are English-only). Links from the English-only blog are allowed without translation: a link in
  `staking-on-ton`, `why-hipo-apy-is-higher` and `gram-staking-benchmark-q3-2026` where they mention
  the protocol. **Needs Alireza's go**, as a blog change.
- A short news post on the blog about Telegram's staking, linking to the page, would meet the news
  searches of this week. **Needs Alireza's go**; it is content, not part of this build.
- After the push: submit both URLs in Search Console (a person does it).
- Russian pages later will reach much of Telegram's audience; that is the translation step.

Rejected:

- **`/vs/tonstakers/` as the URL.** It reads well, but `lastmod.mjs` keys pages by first segment and `vs`
  is already a translated route there, so the English-only page would get `/vs/`'s dates or need a special
  case. `/compare/` has no such clash, and the title still says "Hipo vs Tonstakers".
- **A direct tsTON → hGRAM swap on a DEX as a route.** One transaction, but the price depends on pool depth
  we cannot promise. Can be added later as a note.
- **An interactive calculator.** A build-time example for 10,000 GRAM answers the question. A stake input
  would need a new script, and `/vs/` already has one.

## Changes

- `src/pages/compare/tonstakers.astro`, `src/pages/compare/telegram.astro` — thin route files.
- `src/components/routes/CompareRoute.astro` — the page, on `LandingLayout` with `localized={false}`,
  JSON-LD from `webPageNode()` + `faqPageJsonLd()`.
- `src/components/compare/Steps.astro` — numbered steps with image, caption and alt text, mobile-first,
  both colour schemes, RTL-safe for later.
- `src/data/lst.ts` — add `measuredApy(id, days)`. Nothing else in the file changes.
- `src/i18n/en/compare.json` — every string, SEO title and description included; `src/i18n/t.ts` adds the
  `compare` namespace to `NAMESPACES`.
- `scripts/check-i18n.mjs` — `compare` in `ENGLISH_ONLY_NAMESPACES`.
- `src/i18n/registry.mjs` — `compare` in `RESERVED_SEGMENTS`.
- `src/data/lastmod.mjs` — `ENGLISH_ONLY`: `compare` → `src/i18n/en/compare.json`.
- `public/images/compare/tonstakers/*.webp`, `public/images/compare/telegram/*.webp` — screenshots taken by
  a person, wallet addresses and balances blurred.
- `public/llms.txt` — one line linking the two pages.
- `CHANGELOG.md` — one entry.

## Acceptance criteria

- [x] `npm run build` passes, the `check-i18n` gate included; `node --experimental-strip-types scripts/i18n-selftest.mjs` passes.
- [x] `dist/compare/tonstakers/index.html` and `dist/compare/telegram/index.html` exist; no `dist/<locale>/compare/` exists for any other locale.
- [x] With the gauge fetch failing (offline build), `dist/vs/index.html` and every `dist/<locale>/vs/index.html` are byte-identical to the same build from `main`.
- [x] Tonstakers' 30-day and 365-day APY shown on the page match a hand computation of `(r(D)/r(D−N))^(365/N) − 1` from the dataset for the same dates, to 0.1 point; same for Hipo.
- [x] The Telegram figure carries the word "announced" and its source and date wherever it appears; no sentence calls it measured.
- [x] With `APY_H ≤ APY_X` forced in a test build, the payback line is absent and nothing claims Hipo earns more.
- [ ] Each step of the Tonstakers guide, and each Hipo staking step on both pages, was followed by Alireza with a real wallet and a small amount on a stated date, and each screenshot matches what the app showed.
- [x] The Telegram unstake part shows the "based on Telegram's announcement" note, has no screenshots, and every statement in it can be traced to a cited announcement report; the page lists those sources.
- [x] At 360 px and at 1440 px, in light and dark mode, the pages have no horizontal scroll and the steps and table are readable (Playwright screenshots, local preview).
- [ ] The page source holds one FAQPage JSON-LD block, and Google's Rich Results Test accepts it.
- [x] The sitemap lists `https://hipo.finance/compare/tonstakers/` and `/compare/telegram/` in `sitemap-en-site-0.xml` with a `lastmod`, and no other-locale URL for them.
- [x] `/vs/`, the header and the footer show no new link.
- [x] Each page's `<title>` and meta description start with the protocol's search phrase, the H1 names the protocol, and the WebPage JSON-LD has `dateModified`.

## Risks & rollback

- **Unverified Telegram facts.** The feature is days old, with no official text yet; the reports
  come from press coverage of the 2 December presentation, and The Defiant calls the launch unverified.
  Mitigation: every Telegram figure and step is labelled "as announced", with source and date; the
  guide names nothing the announcement does not state, so a reader is sent to Telegram's own screens
  rather than told wrong buttons. The page is updated when Telegram publishes documents or we can check
  the steps ourselves. Detection: someone re-reads the Telegram sources weekly until then (an open item
  in the changelog entry).
- **Hipo's lead over Telegram is thin.** A reader who switches for 1 point may see Hipo below Telegram
  some months. The page shows both windows and the payback line disappears when the lead does.
- **Naming a competitor.** Factual comparison by name only, no Telegram or Tonstakers logo, no wording
  that suggests a partnership.
- **Stale numbers.** The gauge tail failing leaves figures at the last sample; the "as of" date shows it.
  The same failure already affects `/vs/`.
- Rollback: delete the two route files and push; nothing else depends on them. The `/vs/` and app code
  are not touched.

## Open questions

None open. Decided by Alireza on 2026-12-03:

1. **URL:** `/compare/tonstakers/` and `/compare/telegram/`.
2. **Release order:** both pages together. The Telegram page goes out on what Telegram has announced,
   labelled as such, and is updated with checked data later.
3. **Hands-on check:** Alireza checks Tonstakers and the Hipo staking steps. Telegram's steps wait until
   a team wallet has the feature or Telegram publishes its own guide.
4. **Languages:** English first; translations later, in a separate change.
5. **Telegram's APY:** shown as announced ("about 16%") until 30 days of measured data exist.
