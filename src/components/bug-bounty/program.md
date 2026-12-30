Hipo pays security researchers who find and privately report bugs in its liquid staking contracts on
TON. A critical bug can earn up to **$15,000**, paid in HPO.

| Severity | Reward                                                      |
| -------- | ----------------------------------------------------------- |
| Critical | 10% of the funds at risk, at least $3,000 and up to $15,000 |
| High     | up to $1,500                                                |
| Medium   | up to $300                                                  |
| Low      | no reward, credit by name                                   |

Rewards are set in US dollars and paid in HPO, up to 10,000,000 HPO in total for 2027.

## Scope

In scope are the Hipo contracts deployed on TON mainnet, with the code published in
[HipoFinance/contract](https://github.com/HipoFinance/contract):

- the treasury, `EQCLyZHP4Xe8fpchQz76O-_RmUhaVc_9BAoGyJrwJrcbz2eZ`
- the parent, which is the hGRAM jetton master, `EQDPdq8xjAhytYqfGSX8KcFWIReCufsB9Wdg0pLlYSO_h76w`
- the wallet, loan, bill and collection contracts, which are deployed per user or per round from the
  treasury and the parent

A bug counts only in the code that runs on mainnet when it is reported: the version whose code hash the
contract has on chain. Code in the repository that is not deployed yet, and older versions, are out of
scope.

Out of scope:

- the website, the staking app, Hipo's servers, bots and data services, and our email and DNS
  settings. We do not reply to reports about missing headers, email records or similar settings.
- the HPO jetton and the burner contract
- contracts Hipo does not run, such as DEX pools, the TON elector and TON itself
- attacks that need control of the TON network: its configuration, its validators' consensus, or a
  faked response from a node
- validator software, including the borrowers' own programs
- the governor's and the halter's documented powers, such as upgrading code or setting fees. Trusting
  these roles is a design choice. An attack that needs one of their keys is out of scope, unless the key
  can do more harm than its documented role allows. Such a report is rated at most Medium.
- a user losing only their own funds by sending a message that no Hipo app sends
- findings in the published audits in [HipoFinance/audits](https://github.com/HipoFinance/audits),
  issues already reported to Hipo, and issues Hipo's team already knew of, as our records dated before
  your report show. We tell you when a report is a duplicate, and of which report.
- best-practice advice with no concrete attack, and gas optimisations

## Severity

**Critical.** Stakers or the protocol can lose principal, or funds can be frozen for good. Examples:
GRAM taken from the treasury, hGRAM minted without a deposit, an exchange-rate change that lets an
attacker take other stakers' coins.

**High.** Rewards can be stolen, funds can be frozen for longer than one validation round, or a
borrower's collateral can be taken without cause.

**Medium.** A bounded leak of value, a rare case where a staker or a borrower loses funds, or griefing
that costs stakers a round's rewards.

**Low.** A valid issue below Medium, and every costly attack as described below. A Low report earns no
reward. It is credited by name in the list of known findings in
[HipoFinance/audits](https://github.com/HipoFinance/audits), once it is fixed.

### Costly attacks

An attack is Low when the loss it causes others is less than twice what it costs the attacker.

- **The attacker's cost** is everything spent and not recovered: fees, lost collateral, and rewards the
  attacker's own coins give up.
- **The loss to others** is what stakers, borrowers or the protocol lose, including rewards they would
  have earned.

For example, an attack that costs the attacker 1,000 GRAM and costs stakers 1,500 GRAM is Low. If it
costs stakers 2,000 GRAM or more, it is rated by the rules above.

We have received several reports where an attacker pays to lower other people's rewards for a round.
The effect is real, but the attacker loses more than the stakers do and gains nothing from it, so such a
report is Low. Cheap griefing is rated higher: an attack that costs a few GRAM in fees and makes
stakers miss a round's rewards is Medium.

### How the team decides

Hipo's team sets the severity and the amount, and explains the decision in its reply. The critical reward
is 10% of the funds directly at risk when the report arrives, within the limits in the table. Funds at
risk are what the attack can really take or freeze, given the capital, the timing and the conditions it
needs, not the whole pool by default. An exceptional critical report may be rewarded above the maximum, at the team's discretion.

## How rewards are paid

- **In HPO only.** The dollar reward is divided by the average HPO price over the 30 days before the
  reward is fixed. The price comes from Hipo's own price data, computed from the chain, which
  [hipo.finance/hpo](https://hipo.finance/hpo/) also shows. We send the price used with the payment.
- **When the amount is fixed.** On the day the fix is live on mainnet, or on the day of the verdict when
  no contract change is needed.
- **Up to $1,500 at once.** A larger reward is paid at $1,500 a month, starting within 14 days of the day
  the amount is fixed, so the maximum of $15,000 takes ten months. The HPO amount is fixed once, on that
  day, and the parts are not priced again.
- **To a TON address** that the researcher gives in the report.
- **From the Treasury allocation of HPO**, a
  [public multisig wallet](/docs/hipo-tokens/hipo-governance-token-hpo/hpo-tokens-distribution/), so
  anyone can see the payments on chain.

### Yearly limit

All rewards of 2027 together are limited to 10,000,000 HPO, about $63,000 at the price of late December 2026. If the limit runs out, the program pauses, this page says so, and HPO holders vote on a new limit.
What the program does not use stays in the Treasury allocation.

### Selling HPO

HPO trades in small pools, so a large sale moves the price. In late December 2026 the pools together held
about $10,500 on the side that pays a seller. Selling $1,500 of HPO in one go would have lowered the price
by about 23%, and selling $5,000 by about 54%. Paying in parts keeps each part closer to what the pools can
absorb. Please consider this before you report: when and how to sell is up to you, and Hipo does not make up
the difference.

## Rules

1. Report privately by email to `security@hipo.finance`, in English. Reports sent through Telegram, X,
   GitHub or any other channel are not eligible. Do not open a public issue, post about the bug or tell
   anyone else until it is fixed and Hipo agrees to the disclosure.
2. Include a proof of concept: a test file that runs with `npx jest <your file>` in a clone of
   [HipoFinance/contract](https://github.com/HipoFinance/contract) on `@ton/sandbox`, against the
   deployed version, and checks the loss with numbers. A report without one that runs is closed with a
   short reply.
3. AI tools are fine, but check every claim against the code yourself. A report whose claims do not
   match the code is closed with a short reply.
4. Never test on mainnet, never touch other people's funds, and never try to trick Hipo's team or users.
5. One root cause earns one reward, and several effects of one cause are one report. When several people
   report the same bug, the first complete report by the time its email reached us is rewarded.
6. A demand for payment, a deadline, or a threat to publish ends the right to a reward.
7. You may ask once for a review of the verdict, with new evidence. After that the decision is final.
8. Hipo's team members, its contractors and the auditors of the reported code are not eligible.
9. Hipo may refuse a reward when a rule above was broken, or when the law does not allow the payment.

## What happens after a report

- We confirm that the report arrived within 7 days.
- We send a verdict, with the severity, within 30 days, or tell you why we need longer.
- We fix a confirmed bug as fast as its severity needs. A contract change on mainnet goes through Hipo's
  governance, so it can take a few weeks.
- You may publish your write-up once the fix is live and we have agreed on the date. Hipo credits you by
  the name you choose.

## Yearly review

This program runs until the end of 2027 and is reviewed each December: the amounts, the scope and the
yearly limit. Hipo may also change or end it at any other time. A report keeps the terms that were on
this page on the day it arrived.
