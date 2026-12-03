# Compare pages, update 1: Telegram's pool, stronger wording, /compare/telegram-staking/

**Status:** implemented — built and checked locally 2026-12-03; not pushed, gauge not deployed

Follows `specs/compare-pages-tonstakers-telegram.md` (implemented, live since 2026-12-03).

## Goal

Three changes asked for by Alireza on 2026-12-03:

1. Name Telegram's pool, `EQCPzr5yEMsRQXs4NJv9rOKPcTuhFHnnRIPWEbyH_2uV8r3f`, and show its APY as Tonviewer
   estimates it (about 8% today), with Tonviewer as the source.
2. Use stronger, bold wording on both pages ("more profitable", "more rewards"), built from the figures.
3. Move the Telegram page to `/compare/telegram-staking/`.

## In plain terms

**The pool is Telegram's.** Its token is "Telegram Staked Gram" (stGram), with its picture hosted on
telegram.org, which only Telegram can do. It was created on 27 November, runs the same pool contract as
Tonstakers, and holds about 9.3 million GRAM.

**Telegram's APY on the page.** Tonviewer, the TON explorer, shows "Estimated APY 8.06%" for this pool.
The page will show it as "about 8.1%, Tonviewer's estimate", with the date and a link to the pool on
Tonviewer. The figure is read from Tonviewer's data service (tonapi, which Tonviewer is built on) at each
build, every 6 hours, so it follows Tonviewer rather than going stale. If it cannot be read, the page
falls back to the announced "about 16%", labelled as such. The announced 16% stays as a second line in
the table either way. The short measurement since launch is not shown (Alireza's decision).

One thing to know: Tonviewer's 8% is an estimate of what the pool will pay from now on, not what it has
paid. Its first five rounds paid about 17% a year, while few deposits had arrived. Since the
announcement deposits nearly doubled, and the pool lends out only part of them, so the forward rate is
lower. The label says "estimate", as Tonviewer's own does.

**Stronger wording.** Each page gets an opening line with bold words, from the figures at each build.
Tonstakers today:

> Looking for a **more profitable** alternative to Tonstakers? Hipo paid **16.6%** a year over the last
> 30 days, against **11.9%** at Tonstakers: **39% more rewards** on the same GRAM, and your hGRAM
> stays liquid.

Telegram today:

> Looking for a **more profitable** alternative to Telegram GRAM Staking? Hipo paid **16.6%** a year
> over the last 30 days, against about **8.1%** estimated by Tonviewer for Telegram's pool: about **twice
> the rewards** on the same GRAM.

The bold claims appear only when Hipo is ahead in the figures on that page; otherwise a plain line with
the facts. "Up to" is dropped from the sample, because the gap is a measured one, not a maximum.

**New address.** `/compare/telegram-staking/`, with the old `/compare/telegram/` redirecting to it.

**Also proposed:** the gauge starts recording the pool now, one line in its list, so that 30 days of
Telegram's own measured data exist by early January. Nothing on the page uses it yet; switching to the
measured figure later is a separate decision.

**Risk.** Low. The main risk is a claim the data does not back, which the "only when ahead" rule guards
against. Undo by reverting the commit.

**Decisions needed:** see Open questions.

## Definitions

**Concepts**

- **Telegram's pool**: the contract above; its token is **stGram** (master
  `0:59a68c9f29d93a333252dd1f6c6fbcb9ac6bc5ac975147d8ac7d662c0f30d49d`).
- **Tonviewer's estimate**: the `apy` field of `https://tonapi.io/v2/staking/pool/<pool>`, shown by
  Tonviewer as "Estimated APY". A percentage, e.g. `8.0815` = 8.08%.
- **Lead**: Hipo's APY is higher than the other's in the figures as shown, rounded to one decimal.
- **Reward gap**: from the figures as shown, `ratio = apyH / apyX`. Below 2: `floor((ratio − 1) × 100)`%
  ("39% more rewards"). From 2: "N times the rewards", N = `ratio` rounded down to one decimal ("2.0
  times"). Followed by the extra GRAM a year on 10,000 GRAM at today's rates (Alireza, 2026-12-03:
  option B plus D). Both figures are taken in whole tenths of a percent, exactly as displayed, so
  float error cannot move a step. A gap under 1%, or no extra GRAM, gets the neutral line (code
  review, 2026-12-03).

## Context

- Tonviewer page for the pool (read 2026-12-03): "Estimated APY 8.06%", implementation "Tonstakers",
  total pool stake 9,346,873 GRAM. tonapi `staking/pool` gave `apy` 8.0815 on the same day.
- stGram metadata (tonapi `jettons/0:59a6…d49d`): name "Telegram Staked Gram", image on telegram.org,
  admin = the pool. First pool transaction 2026-11-27 12:47 UTC.
- The site is rebuilt every 6 hours (`deploy.yml`), so a build-time read stays current within that.
- `CompareRoute.astro` holds the `TELEGRAM` config (announced 0.16, date, sources).
- Redirects are meta-refresh stubs from `redirects` in `astro.config.mjs`.

## Approach

- **Read at build**: a `telegramEstimate()` in `src/data/lst.ts` (or beside it) fetches tonapi's
  `staking/pool/<pool>` once per build, with a timeout, and returns `{ apy, readAt }` or `undefined`.
  It accepts only a finite `apy` between 0 and 100. It never throws.
- **Telegram table**: "APY now" row is Hipo's 30-day figure against "about 8.1%, Tonviewer's estimate"
  (or the announced fallback); a row "APY announced by Telegram": about 16%. The earned row uses the
  same figure the APY row shows, marked "estimate". Fee row: "0% today, read from the contract".
- **Payback and lead** use the shown Telegram figure (Tonviewer's, or the announced one as fallback).
- **Sources**: pool and stGram addresses linked to Tonviewer, how we know they are Telegram's, and the
  three news reports for the announced figure.
- **Opening line**: `compare.<p>.hero.pitch` (with lead) and `compare.<p>.hero.pitchNeutral`
  (without), filled with the two APYs and the reward gap, bold through `<strong>`.
- **URL**: rename `src/pages/compare/telegram.astro` → `telegram-staking.astro`; add
  `'/compare/telegram/': '/compare/telegram-staking/'` to `redirects`; update `llms.txt`, internal links
  and the changelog. The redirect stub must not be in the sitemap.
- **Gauge** (if approved): one row in `gauge/model/lst.go`,
  `{Id: "telegram", Address: "EQCPzr5y…V8r3f", Method: "get_pool_full_data", Layout: LstLayoutWhalesPool}`.

Rejected: showing the measured figure since launch (Alireza: no).

## Changes

- `src/data/lst.ts`: `telegramEstimate()`.
- `src/components/routes/CompareRoute.astro`: Telegram figure source, table rows, pitch line.
- `src/i18n/en/compare.json`: pitch keys, Tonviewer labels, sources text with the addresses; SEO
  description no longer says "about 16%" alone.
- `src/pages/compare/telegram.astro` → `telegram-staking.astro`; `astro.config.mjs` redirect;
  `public/llms.txt`; `CHANGELOG.md`.
- `gauge/model/lst.go` and its `CHANGELOG.md` (if approved; deploy on Alireza's go).

## Acceptance criteria

- [x] `/compare/telegram-staking/` returns 200 and shows Telegram's APY as Tonviewer's estimate, equal
      to tonapi's `apy` at build time rounded to one decimal, with the date and a Tonviewer link.
- [x] `/compare/telegram/` redirects to it and is not in the sitemap.
- [x] With tonapi unreachable at build (e.g. a wrong host forced by an env switch), the build passes
      and the page shows the announced figure, labelled as announced.
- [x] The bold pitch shows only when Hipo leads in the rounded figures on that page; with
      `COMPARE_FORCE_NO_LEAD=1` both pages show the neutral line.
- [x] The reward gap shown follows the Definitions rule from the page's own figures.
- [x] `npm run build` and the i18n selftest pass; gauge `go build`, `go test ./...` pass.
- [x] The gauge's `/lst-rates` lists `telegram` after its deploy: first sample 2026-12-03 (deployed 15:31 UTC).

## Risks & rollback

- Tonviewer's estimate can jump between builds; the page shows the date it was read.
- If tonapi changes its response, the fallback shows the announced figure and the build log warns.
- Rollback: revert the website commit (the redirect goes with it), and the gauge row.

## Open questions

Decided 2026-12-03 ("go as your recommendation"): the gauge row is added; the gap wording is B plus D
(above). The questions as they were asked:

1. **Gauge recording.** Add the one gauge row now, so Telegram's own 30-day figure can exist by early
   January? It needs a gauge deploy on your go. **Recommend yes**: it costs one line, and without it
   there is no measured figure to switch to later.
2. **Telegram pitch wording at a gap of 100% or more.** "about **twice** the rewards" today (16.6% vs
   8.1% is 104% more). **Recommend** "twice" over "104% more", because it reads as a fact, not a sales
   number.
