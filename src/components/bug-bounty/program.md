Hipo pays security researchers who find and privately report bugs in its liquid staking contracts on
TON. A critical bug can earn up to **$100,000**, paid in HPO.

| Severity | Reward                                                        |
| -------- | ------------------------------------------------------------- |
| Critical | 10% of the funds at risk, at least $10,000 and up to $100,000 |
| High     | up to $5,000                                                  |
| Medium   | up to $500                                                    |

Rewards are set in US dollars and paid in HPO. The HPO for the rewards of 2027 is set aside in a public
wallet, so anyone can check that the program is funded.

## Scope

In scope are the Hipo contracts deployed on TON mainnet, with the code published in
[HipoFinance/contract](https://github.com/HipoFinance/contract):

- the treasury, `EQCLyZHP4Xe8fpchQz76O-_RmUhaVc_9BAoGyJrwJrcbz2eZ`
- the parent, which is the hGRAM jetton master, `EQDPdq8xjAhytYqfGSX8KcFWIReCufsB9Wdg0pLlYSO_h76w`
- the wallet, loan, bill and collection contracts, which are deployed per user or per round from the
  treasury and the parent

A bug counts only in the code that runs on mainnet when it is reported. Code in the repository that is
not deployed yet is out of scope.

Out of scope:

- the website, the staking app, Hipo's servers, bots and data services
- contracts Hipo does not run, such as DEX pools, the TON elector and TON itself
- validator software, including the borrowers' own programs
- attacks that need the governor's or the halter's key, unless the key can do more harm than its
  documented role allows. Such a report is rated at most Medium.
- findings in the published audits in [HipoFinance/audits](https://github.com/HipoFinance/audits), and
  issues already reported to Hipo. We tell you when a report is a duplicate, and of which report.
- best-practice advice with no concrete attack, and gas optimisations
- attacks that cost the attacker more than they cost others, as below

### Attacks that cost the attacker more than they cost others

An attack is out of scope when the loss it causes others is less than twice what it costs the attacker.

- **The attacker's cost** is everything spent and not recovered: fees, lost collateral, and rewards the
  attacker's own coins give up.
- **The loss to others** is what stakers, borrowers or the protocol lose, including rewards they would
  have earned.

For example, an attack that costs the attacker 1,000 GRAM and costs stakers 1,500 GRAM earns no reward.
If it costs stakers 2,000 GRAM or more, it is rated by the severity rules below.

We have received several reports where an attacker pays to lower other people's rewards for a round.
The effect is real, but the attacker loses more than the stakers do and gains nothing from it, so we do
not treat it as a bug. Cheap griefing stays in scope: an attack that costs a few GRAM in fees and makes
stakers miss a round's rewards is rated Medium.

## Severity

**Critical.** Stakers or the protocol can lose principal, or funds can be frozen for good. Examples:
GRAM taken from the treasury, hGRAM minted without a deposit, an exchange-rate change that lets an
attacker take other stakers' coins.

**High.** Rewards can be stolen, funds can be frozen for longer than one validation round, or a
borrower's collateral can be taken without cause.

**Medium.** A bounded leak of value, a rare case where a staker or a borrower loses funds, or griefing
that costs stakers a round's rewards.

A valid report below Medium earns no reward. It is credited by name in the hall of fame below.

Hipo's team sets the severity and the amount, and explains the decision in its reply. The critical reward
is 10% of the funds directly at risk when the report arrives, within the limits in the table. An
exceptional critical report may be rewarded above the maximum, at the team's discretion.

## How rewards are paid

- **In HPO only.** The dollar reward is divided by the average HPO price over the 30 days before the
  reward is fixed. The price comes from Hipo's own price data, computed from the chain, which
  [hipo.finance/hpo](https://hipo.finance/hpo/) also shows. We send the price used with the payment.
- **When the amount is fixed.** On the day the fix is live on mainnet, or on the day of the verdict when
  no contract change is needed.
- **Up to $5,000 at once.** A reward above $5,000 is paid in 12 equal monthly parts, starting within 14
  days of the day the amount is fixed. The HPO amount is fixed once, on that day, and the parts are not
  priced again. HPO trades in small pools, and a large amount cannot be sold quickly at the listed
  price. Paying in parts keeps each part closer to what the pools can absorb.
- **To a TON address** that the researcher gives in the report.
- **From the bounty wallet**, `address to be added`. It holds 26,000,000 HPO for the rewards of 2027,
  about $111,000 at the price when this page was written: one maximum critical reward and about $11,000
  for other reports.

## Rules

1. Report privately to `security@hipo.finance`. Do not open a public issue, post about the bug or tell
   anyone else until it is fixed and Hipo agrees to the disclosure.
2. Include a proof of concept that runs on `@ton/sandbox` against the deployed code, with the steps to
   run it and the loss it shows.
3. Never test on mainnet, never touch other people's funds, and never try to trick Hipo's team or users.
4. One root cause earns one reward. When several people report the same bug, the first complete report
   by the time it reached us is rewarded.
5. Hipo's team members, its contractors and the auditors of the reported code are not eligible.
6. Hipo may refuse a reward when a rule above was broken, or when the law does not allow the payment.

## What happens after a report

- We confirm that the report arrived within 3 working days.
- We send a verdict, with the severity, within 14 days, or tell you why we need longer.
- We fix a confirmed bug as fast as its severity needs. A contract change on mainnet goes through Hipo's
  governance, so it can take a few weeks.
- You may publish your write-up once the fix is live and we have agreed on the date. Hipo credits you by
  the name you choose.

## Yearly review

This program runs for 2027 and is reviewed each December: the amounts, the scope and the size of the
bounty wallet. A change applies to reports received after it is published on this page.

## Hall of fame

Researchers whose reports were valid, with the year:

- 2026: Andrei O ([X](https://x.com/nodrey01), [GitHub](https://github.com/aao056))
- 2026: idrisoyit
