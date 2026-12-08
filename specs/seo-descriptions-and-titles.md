# Unique page descriptions and titles for search

**Status:** implemented (approved 2026-12-08, Alireza; open questions settled as recommended: English-only length check, warn only)

## Goal

Give every English docs page its own search description, end the two duplicate "Unstaking" titles, fix
the FAQ description that copies the homepage's, shorten the two English descriptions that search
results cut off, and add a build check so missing or duplicate descriptions are caught from now on.
Step B of the SEO review of 2026-12-08 (step A is in `CHANGELOG.md` under that date).

## In plain terms

When Google lists a page, it shows the page's title and a short summary under it, the description.
Hipo writes that summary for most pages, but 30 of the 44 English docs pages have none, so they all
fall back to one sentence about the docs as a whole. With 10 translations that is 330 pages showing the
same summary. Google then writes its own snippet from the page text, usually a worse one, and pages that
look alike are more likely to be skipped. The FAQ page has the same problem in a small way: its summary
is the homepage's, word for word.

This change writes a short, specific summary for each of those 30 pages (drafts are below, to approve or
edit), gives the FAQ its own, and shortens the two English summaries that are long enough to be cut off
in results. Two docs pages are both called "Unstaking"; they get the names the docs menu already uses,
"How Unstaking Works" and "How to Unstake hGRAM", so search engines and readers can tell them apart.
Nothing else on the pages changes, and the menu stays as it is.

A check is added to the build. After the site is built, it looks at every page meant for search and
prints a warning for a page with no description, a description shared with another page in the same
language, or an English one over 160 characters. It warns rather than stops the build, as the blog's
title check already does.

As with every site change, English comes first. The other 10 languages follow only after you approve the
English, using the usual translation step. Until then the translated pages keep today's descriptions,
and the build shows them as "stale" warnings, which do not stop it.

The risk is low: only page summaries and two page titles change. If a summary is wrong, it is one line
to fix. Decisions needed are under Open questions.

## Definitions

**Concepts**

- **Description**: the `<meta name="description">` of a page. For docs it comes from the page's
  `description:` frontmatter; Starlight falls back to the site-wide one in `astro.config.mjs` when a page
  has none. For other pages it comes from the `seo.<page>.description` key of `src/i18n/<locale>/seo.json`.
- **Indexable page**: a built HTML page in the sitemap; redirect stubs, `noindex` pages, the 404 page
  and `/app/` are not.
- **Stale translation**: `check-i18n` flags a translated docs file or key whose English changed since it
  was translated (`scripts/check-i18n.mjs:14-16`); a warning, never an error.

## Context

- A live crawl of all 676 sitemap URLs on 2026-12-08 found 330 docs pages with Starlight's fallback
  description (`astro.config.mjs`, starlight `description`), 11 `/faq/` pages with the homepage's
  description (`src/i18n/en/seo.json:3,5`), and 51 descriptions over 165 characters, of which 2 are
  English (`/verify/` at 189, `seo.json:7`; `/docs/fees-and-gas/` at 168, its frontmatter) and 49 are
  translations.
- 30 English docs pages lack `description:` (list in the appendix); 14 have one.
- `src/content/docs/tutorials/unstaking.md` and `src/content/docs/introduction/how-does-hipo-work/unstaking.md`
  both have `title: 'Unstaking'`; the sidebar labels them "Unstake hGRAM" and "How Unstaking Works"
  (`astro.config.mjs:119-120`).
- The build already has post-build checks in `astro.config.mjs` (`assertSitemapWritten`), and the blog's
  over-long `seoTitle` warns instead of failing (`CHANGELOG.md:828`).

## Approach

1. Add `description:` frontmatter to the 30 English docs pages, with the approved text from the appendix.
2. Retitle the two pages: `introduction/how-does-hipo-work/unstaking.md` to "How Unstaking Works",
   `tutorials/unstaking.md` to "How to Unstake hGRAM". URLs and sidebar labels stay.
3. Set new values for `seo.faq.description` and `seo.verify.description`, and shorten the fees-and-gas
   description.
4. Add a post-build integration `warnSeoDescriptions()` in `astro.config.mjs`. It reads the URLs listed
   in the built sitemap chunks, reads each page's description from `dist/`, and prints one grouped
   warning block: pages with none, groups sharing one description within a locale, and English pages
   over 160 characters. The Starlight fallback text counts as "none" for docs pages.
5. After the English is approved: translate the new descriptions, the FAQ and verify keys and the two
   titles into the 10 released locales through the `locales` skill, then `--update-hashes`.

Rejected: failing the build on a warning, because 300 translated docs pages would fail it until step 5
is done, and the blog check already chose warnings. Rejected: setting descriptions in a separate
lookup file instead of frontmatter, because Starlight reads frontmatter and translators already edit it.

## Changes

- `src/content/docs/**` (30 English files): a `description:` line each; two `title:` lines.
- `src/content/docs/fees-and-gas.md`: shortened `description:`.
- `src/i18n/en/seo.json`: `seo.faq.description`, `seo.verify.description`.
- `astro.config.mjs`: `warnSeoDescriptions()` integration, after `assertSitemapWritten()`.
- `CHANGELOG.md`: one entry.
- After approval of the English (step 5): the same files under the 10 locale folders, and each locale's
  `meta.json` hashes.

## Acceptance criteria

- [x] In `dist/`, each of the 44 English docs pages has a description that no other English page has, and
      none is the Starlight fallback sentence.
- [x] `dist/faq/index.html` and `dist/index.html` have different descriptions.
- [x] Every English indexable page's description is at most 160 characters.
- [x] No two English docs pages share a `<title>`; the two unstaking pages show "How Unstaking Works" and
      "How to Unstake hGRAM" as `<title>` prefix and `<h1>`, at their old URLs, with sidebar labels
      unchanged.
- [x] `npm run build` passes and prints the description warning block; with the English done, it lists no
      English page. Removing one English page's `description:` makes it appear in the block.
- [x] `npm run dev` shows the two retitled pages correctly (screenshot each).
- [x] After step 5: the build's warning block lists no page in any released locale, and `check-i18n`
      reports no stale docs entries.

## Risks & rollback

A wrong fact in a description shows in search results until the next crawl; it is fixed by editing one
line. The new check only prints, so it cannot break a deploy. The titles change the `<h1>` and the tab
title of two pages; their URLs do not change, so no link breaks. Rollback is a revert of the commit.

## Open questions

1. **The 49 long translated descriptions.** Google cuts descriptions by screen width, not a fixed
   number of characters, and German or Spanish text runs longer than English. Option a: leave them and
   check only English length (no work, some summaries cut off in those languages). Option b: shorten
   each in the translation step (49 more strings to rewrite and review). I recommend a: the cut-off part
   is the end of a sentence that is already useful, and the check can be widened later if Search Console
   shows a problem.
2. **Warn or fail.** I recommend warn now. Once all locales are clean (after step 5), failing on a
   missing or duplicate description would stop the problem coming back for good; that would be a small
   follow-up change.

## Appendix: the proposed English descriptions

| Page (under `src/content/docs/`) or key | Description | Chars |
|---|---|---|
| brand-kit.md | Download the Hipo brand kit: logo, logotype and lockups in SVG and PNG, hGRAM and HPO token marks, app icons and the color palette for partners. | 144 |
| dao.md | How HPO holders vote on Hipo governance proposals, from tokenomics to ecosystem initiatives, and where to see past DAO decisions on ton.vote. | 141 |
| giveaways-and-prizes/hipo-club/hipo-club-season-2.md | Hipo Club Season 2 results: March to June 2025 dates, the 7,000,000 HPO DAO allocation, the XP and NFT reward split, and final claim stats. | 139 |
| giveaways-and-prizes/hipo-club/hipo-club-season-3.md | Hipo Club Season 3 results: July to November 2025 dates, the 3,774,659 HPO reward pool, the XP and NFT split, burned unclaimed HPO and final claim stats. | 153 |
| giveaways-and-prizes/hipo-gang.md | What Hipo Gang was: a tap-to-earn game on TON that airdropped HPO. See how it worked and why it ended in February 2025 in favor of Hipo Club. | 141 |
| giveaways-and-prizes/hipo-gang/hipo-gang-season-1.md | Hipo Gang Season 1 results: July 2024 to February 2025, 13,800,000 HPO DAO airdrop, user numbers, claim stats and the move to Hipo Club. | 136 |
| giveaways-and-prizes/hipo-incentive-programs.md | Overview of Hipo incentive programs: the TVL milestone staking airdrop, liquidity provider rewards and NFT airdrops, and which are paused or ended. | 147 |
| giveaways-and-prizes/hipo-nfts.md | What Hipo NFTs are, who received them, how to buy them on GetGems, and the benefits of holding them, including the December 2024 HPO airdrop. | 141 |
| giveaways-and-prizes/hipo-usd1-000-000-rewards-program.md | The Hipo $1M liquidity rewards program: which hGRAM and HPO pools earned rewards, how to take part, the December 2024 start and why it is paused. | 145 |
| giveaways-and-prizes/tvl-milestone-rewards.md | The Hipo TVL milestone staking airdrop: how 1% of HPO supply was set aside per milestone, the 500K and 1M GRAM milestones reached, and its end. | 143 |
| hipo-ambassadors-program.md | The Hipo Ambassadors Program: ways to contribute with content, events and community support, the hGRAM and NFT rewards, and why it is paused. | 141 |
| hipo-tokens/hipo-governance-token-hpo.md | What the HPO governance token is: Hipo's TON jetton with 1,000,000,000 total supply, its contract address, token utility and supply allocation. | 143 |
| hipo-tokens/hipo-governance-token-hpo/hpo-tokens-distribution.md | HPO token distribution: the supply split across community, liquidity, team, marketing, treasury and advisers, with the multisig wallet addresses. | 145 |
| hipo-tokens/hipo-staked-gram-hgram.md | What hGRAM is: the liquid token you get for staking GRAM with Hipo, how rewards raise its value against GRAM, and where to track your earnings. | 143 |
| hipo-tokens/hipo-staked-gram-hgram/hgram-use-cases.md | hGRAM use cases in DeFi on TON: provide liquidity, trade it on DEXs, hold it in supported wallets, and which other uses need third-party support. | 145 |
| introduction/advantages-of-hipo.md | Benefits of staking GRAM with Hipo: open source code, no minimum stake, HPO rewards, permissionless validator selection and competitive APY. | 140 |
| introduction/hipo-on-dune.md | Use the public Hipo Dune dashboard to see on-chain staking activity, holder trends and token flows, and how it differs from Hipo Stats. | 135 |
| introduction/hipo-rewards.md | How staking GRAM with Hipo pays out: base rewards in the hGRAM exchange rate, boosted HPO by Club level, and HPO profit sharing, with timing for each. | 150 |
| introduction/hipo-stats.md | What Hipo Stats shows: hGRAM price in USD and GRAM, Hipo TVL, hGRAM TVL on DEXs, hGRAM holders and APY, plus where to find the history charts. | 142 |
| introduction/how-does-hipo-work.md | How Hipo liquid staking works: stake GRAM, get hGRAM, unstake with Full or Instant, with step-by-step staking and how GRAM is lent to validators. | 145 |
| introduction/how-does-hipo-work/unstaking.md | How unstaking works in Hipo: what happens to your hGRAM, the difference between Full and Instant, and when your GRAM and rewards arrive. | 136 |
| introduction/how-does-hipo-work/validators.md | How Hipo lends staked GRAM to validators: the permissionless auction, automatic best-bid selection, smart contract safeguards and validator collateral. | 151 |
| introduction/liquid-staking.md | What liquid staking is on TON and how it keeps your staked GRAM usable in DeFi through a liquid token such as hGRAM while it still earns rewards. | 145 |
| legal-agreements/privacy-policy.md | Hipo privacy policy: what data is collected and how it is used, cookies and tracking, links to third-party sites, and how long data is kept. | 140 |
| legal-agreements/terms-of-use.md | Hipo terms of use: user conduct, intellectual property, limits of liability, indemnification, governing law and how disputes are resolved. | 138 |
| profit-sharing.md | How HPO profit sharing works: revenue paid to HPO holders after each validation round, why it is paused at a 0% fee and how to withdraw earlier revenue. | 152 |
| security/phishing-awareness-and-prevention.md | Spot and avoid phishing scams that target Hipo and TON users: what phishing is, its three stages, and tips to protect your wallet and seed phrase. | 146 |
| security/why-your-security-matters.md | Why security matters at Hipo: open source code, four independent audits, pre-deployment testing and other steps that protect staked GRAM on TON. | 144 |
| tutorials/staking.md | Step-by-step tutorial to stake GRAM with Hipo through the web app, Telegram Mini App or Hipo Club, with the balance, exchange rate and APY shown. | 145 |
| tutorials/unstaking.md | Tutorial to unstake hGRAM into GRAM: use the Hipo app with Full or Instant processing, or swap on a DEX, with the fee and timing trade-offs. | 140 |
| fees-and-gas.md (shortened) | What staking and unstaking with Hipo cost: no cut of your stake, a governance fee now at 0%, and a gas prepayment with the unused part refunded. | 144 |
| `seo.faq.description` | Answers on staking GRAM with Hipo: how hGRAM and rewards work, unstaking Full versus Instant, fees, APY, validators, HPO, Hipo Club and security. | 145 |
| `seo.verify.description` | Official Hipo wallet addresses, contracts, TON DNS names, Telegram channels and social accounts. Check here before trusting a message claiming to be Hipo. | 154 |

Every description uses only facts on its own page. One figure is rounded: Season 3's pool is
3,774,659.24 HPO on the page. "Seed phrase" stands for the page's "secret phrase", as the searched term.
