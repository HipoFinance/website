# Bug bounty page: a designed layout

**Status:** implemented (approved by Behrang, 2026-12-31)

## Goal

`/bug-bounty/` becomes easy to scan: a researcher sees the rewards, the scope and how to report in the first
minute, and the full rules are still on the page. The layout ideas come from Milad's prototype of 2026-12-18.

## In plain terms

Today the page is one long column of text. We keep what it says and give it a layout. It opens with the top
reward and a few key facts. Below that come reward cards, the scope in two lists (what counts and what does
not), the severity levels, four steps for reporting, how payment works, the rules, and a timeline of what
happens after a report.

Milad's file was made from an older draft, so none of its numbers are used. The page keeps the terms of
December 30: $3,000 to $15,000 for Critical, up to $1,500 for High, up to $300 for Medium, and at most
10,000,000 HPO for all of 2027. The look is Hipo's own: our header, footer, fonts and colours, in dark and light.

One text gets shorter. The part about selling HPO becomes:

> HPO trades in small pools, so a large sale moves the price. In late December 2026, selling $1,500 of HPO in one
> go would have lowered it by about 23%. When and how to sell is up to you, and Hipo does not make up the
> difference.

The page stays a hidden draft. The notice that HPO holders have not approved it stays at the top, search engines
are told to skip it, and no page links to it. The DAO vote is a separate step, after this text is final.

The main risk is losing or changing a rule while moving the text into cards. We check this by comparing the old
and new text rule by rule. No decisions needed.

## Definitions

**Concepts**

- **Prototype**: Milad's `hipo-bug-bounty-redesign.html`, made with ChatGPT. It is a source of layout ideas only.
- **Terms**: every amount, limit, deadline and rule on the page. They are the ones in
  `src/components/bug-bounty/program.md` at commit `5d8bb23`.
- **Draft notice**: the box at the top saying that HPO holders have not approved the program.

## Context

- `src/pages/bug-bounty.astro` renders a title, the draft notice and `program.md` inside the blog's `Prose`, in a
  760px column. It uses `BlogLayout` with `noindex` and no closing staking card. The page is English-only.
- `astro.config.mjs:559` keeps the page out of the sitemap.
- The site already has the pieces: `rounded-card` cards on `bg-surface`, numbered steps
  (`src/components/compare/Steps.astro`), and the small coral label above a heading
  (`src/components/pages/BorrowersPage.astro`).
- On 2026-12-17 the team removed a hall of fame from this page. Credit goes to the known-findings list in
  `HipoFinance/audits`. The prototype's "Bug bounty history" section is close to that idea.

## Approach

One static Astro component holds the page, with no client JavaScript. The amounts that appear in more than one
place live in one small file, so a card and a rule cannot disagree.

Sections, in order:

1. Draft notice, unchanged.
2. Opening: title, one sentence, the top reward "up to $15,000, paid in HPO", a button to the contract repository,
   and a link to "How to report".
3. Key facts: TON mainnet contracts, paid in HPO, receipt within 3 days, verdict within 14 days (7 and 30 until 2027-01-01).
4. Rewards: four cards (Critical, High, Medium, Low), then the 2027 limit.
5. Scope: "In scope" with the two addresses, and "Out of scope" with all of today's items, never collapsed.
6. Severity: the four definitions, costly attacks with the example, and how the team decides.
7. How to report: four steps (find, write the proof of concept, email it, review and payment), with the address
   `security@hipo.finance` as an email link.
8. How rewards are paid: today's list, the yearly limit, and the short note on selling HPO.
9. Rules: all nine, numbered as today.
10. What happens after a report: receipt, verdict, fix, disclosure.
11. Yearly review.

Design rules: colour, radius and text-size tokens only; one warm coral wash, in the opening; severity shown by its
name and never by colour alone; running text stays in a readable column inside a wider page.

Not taken from the prototype: its numbers, violet theme, header, footer and mobile menu, the "funding wallet" box
(rewards come from the Treasury allocation), and slogans such as "Meaningful rewards for real impact".

Rejected: keeping `program.md` and adding cards above it. It is less work, but the rewards and steps would appear
twice and the page would be longer than now.

## Changes

- `src/components/bug-bounty/terms.ts`: new, the shared amounts, limits and deadlines.
- `src/components/bug-bounty/BugBounty.astro`: new, the sections above.
- `src/pages/bug-bounty.astro`: renders the new component. Title, description, `noindex` and the notice stay.
- `src/components/bug-bounty/program.md`: deleted, since its text moves into the component.
- `CHANGELOG.md`: one entry.

## Acceptance criteria

- [x] A list of every term in `program.md` at `5d8bb23` is matched to its place on the built page. The only text
      that lost content is "Selling HPO".
- [x] The built page contains none of the prototype's old terms: `100,000`, `$10,000`, `$5,000`, `$500`,
      `26,000,000`, `12 equal`.
- [x] Both contract addresses match `program.md` character for character.
- [x] The draft notice is the first content on the page, the page has `noindex`, and it is not in any sitemap file.
- [x] No horizontal scroll at 320, 390 and 1280px.
- [x] Text contrast is at least 4.5:1 in dark and light.
- [x] One `h1`, headings in order, and every link reachable by keyboard with a visible focus ring.
- [x] No raw hex colour in the new files, and `npm run build` passes.
- [x] Before and after screenshots, phone and desktop, dark and light, are approved by Behrang before any commit.

## Risks & rollback

- A rule changes meaning while its text moves. The term-by-term check covers this. It matters because HPO holders
  will vote on this text.
- Rollback is a revert of one commit. The page is unlinked and hidden from search, so few people would notice.

## Open questions

None. Decided by Behrang on 2026-12-31:

1. The "Bug bounty history" section is left out until the first reward is paid.
2. `security@hipo.finance` works: mail is forwarded to Behrang and Milad, and test emails arrived. The page links the
   address as an email link.
