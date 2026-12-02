---
title: "We Sent 6,830 On-Chain Messages to GRAM Stakers. Here's What We Learned."
seoTitle: "On-Chain Outreach on TON: What 6,830 Messages Taught Us"
description: "Hipo sent 6,830 on-chain messages to GRAM stakers and compared deposits with random control groups. The messages produced no measurable lift."
publishedAt: 2026-12-02
author: "Hipo Team"
subtitle: "Two experiments, random control groups, and every deposit read from the chain. The messages showed no measurable lift, but the control groups showed who comes to Hipo on their own."
hero: "./cover.jpg"
heroAlt: "We Sent 6,830 On-Chain Messages. Here's What We Learned. A chain of blocks from hipofinance.ton carrying the messages \"0% protocol fee\" and \"Keep 100% of rewards\""
related:
  - gram-staking-benchmark-q3-2026
  - hipo-at-three-3rd-anniversary-report
  - why-hipo-apy-is-higher
---
Can a short on-chain message bring stakers from other protocols to Hipo, a [liquid staking](/blog/what-is-liquid-staking/) protocol on TON?

This autumn, we tested it with the same rule we use for our quarterly [GRAM staking benchmark](/blog/gram-staking-benchmark-q3-2026/): measure what actually happens, not what looks good. We sent 6,830 messages to wallets staking GRAM at Tonstakers and Stakee. Then we compared them with wallets picked at random that got nothing, and counted only real deposits on the chain.

**The short answer: we found no measurable lift.** The wallets we messaged deposited into Hipo no more often than the wallets we left alone. That does not prove on-chain messages can never work. But this campaign gave us no reason to continue, so we stopped it on 30 November.

The wallets we left alone turned out to be the most interesting part:

- **Wallets already moving their GRAM find Hipo on their own.** About 1 in 75 newcomers that had just unstaked elsewhere deposited into Hipo within 30 days, with no message at all. Among larger wallets simply holding tsTON, it was 1 in 1,275.
- **Past Hipo users come back on their own.** About 1 in 8 returned within 30 days, with or without a message.
- **Without a comparison group, we would have fooled ourselves.** In our second experiment, 15 wallets we messaged deposited into Hipo. That looks like success, until you see that 20 wallets we left alone did the same.

Below: how we ran it, what we found, what went wrong along the way, and what we are changing.

## What we did

Most marketing is judged by clicks and replies. We wanted a harder measure: did more people actually deposit into Hipo because of a message?

The only way to know is a control group. For every group of wallets we messaged, a random draw set aside a similar group that got nothing. We measured both the same way: did the wallet deposit at least 1 GRAM into Hipo within 30 days? If the messages work, the messaged wallets should deposit more often.

We ran two experiments:

- **Experiment 1: one message to holders (2–3 September).** 3,764 tsTON wallets that had never used Hipo received a single message.
- **Experiment 2: a message at the moment of choice (4 October – 30 November).** A program watched the chain. When a wallet staked more than 100 GRAM at Tonstakers or Stakee, or unstaked more than 100 tsTON or STAKED, it could get a message 1 to 5 minutes later, while its owner was likely still in their wallet. It sent 3,066 messages.

Each message was a 0.01 GRAM transfer with a short comment, sent from hipofinance.ton, a Hipo wallet listed on [hipo.finance/verify](/verify/). It linked to our comparison page, [hipo.finance/vs](/vs/). The channel is cheap: Experiment 2's 3,066 messages cost about 35 GRAM in total.

We tested two wordings. This is how they read on 2 September 2026, when Hipo's live APY was 17.05% ([why it is higher](/blog/why-hipo-apy-is-higher/)):

> **Plain:** Hipo takes a 0% protocol fee, so you keep 100% of GRAM staking rewards. Live APY 17.05%. Compare what you earn: hipo.finance/vs

> **With a GRAM example:** At Hipo's 17.05% APY with a 0% protocol fee, 1,000 GRAM earns about 171 GRAM a year. See the numbers: hipo.finance/vs

For larger holders, the GRAM example matched their balance (1,000, 5,000, 10,000 or 50,000 GRAM). Experiment 2 used the same two texts, with the APY live at the time of sending.

## What happened

None of the five comparisons showed a real lift. In four, the messaged wallets deposited at the same rate as the wallets we left alone, or less often. In the fifth, they did a little better, but not by enough to rule out luck.

| Experiment | Who | Messaged | Left alone | p-value |
| --- | --- | --- | --- | --- |
| 1. One message | Larger tsTON holders, plain wording | 0.31% (4 of 1,272) | 0.08% (1 of 1,275) | 0.19 |
| 1. One message | Larger tsTON holders, GRAM example | 0% (0 of 1,278) | 0.08% (1 of 1,275) | 1.00 |
| 1. One message | Small tsTON holders, GRAM example | 0% (0 of 1,214) | 0% (0 of 1,207) | 1.00 |
| 2. Minutes after a stake | Staked more than 100 GRAM | 0.56% (7 of 1,243) | 0.69% (9 of 1,300) | 0.75 |
| 2. Minutes after an unstake | Unstaked more than 100 tsTON or STAKED | 1.30% (8 of 616) | 1.80% (11 of 611) | 0.83 |

A conversion is a deposit of at least 1 GRAM into the Hipo treasury within 30 days. The two larger-holder rows share one control group. The unstake figures are as of 30 November 2026 (see below); all other rows are final.

**How to read the p-value:** it tells you how easily luck alone could produce a gap this size. Below 0.05 would be good evidence that the message helped. A higher value does not prove the message did nothing. It means we cannot tell its effect apart from chance.

The best result was the plain message to larger holders: 4 deposits against 1. That is 3 more than the control, short of the 5 we had set in advance as the bar for continuing, and the p-value was 0.19. In Experiment 2, both messaged groups did slightly worse than the wallets we left alone. One caveat: on 30 November, 370 wallets in the unstake experiment were still inside their 30-day window, so those figures can still move a little. They cannot change the result: even if 3 more messaged wallets and no control wallets deposited, the two groups would only be level.

The wording did not matter either. The version with a GRAM example did no better than the plain one: it had no deposits in Experiment 1, and in Experiment 2 the two texts were within chance of each other (p = 0.30).

### Why didn't good timing help?

We expected Experiment 2 to do better, because it reached people at the moment they were choosing a protocol. It did not. We have two guesses. Someone who has just staked has already made a choice, and a short message does not reopen it. And an unasked-for transfer with a link looks a lot like the scams TON users are right to ignore. This data cannot tell us which mattered more.

## What the wallets we left alone taught us

The control groups were meant to be a baseline. They turned out to be the most useful thing we got: a clean look at who comes to Hipo without being asked.

### Wallets already moving their GRAM find Hipo on their own

Here is how many newcomers to Hipo deposited within 30 days, with no message:

| Wallets | Deposited into Hipo | About |
| --- | --- | --- |
| Just unstaked from another protocol | 8 of 595 | 1 in 75 |
| Just staked at another protocol | 8 of 1,282 | 1 in 160 |
| Larger tsTON holders, simply holding | 1 of 1,275 | 1 in 1,275 |
| Small tsTON holders, simply holding | 0 of 1,207 | none |

![Dot grids per 1,275 newcomers who deposited into Hipo within 30 days with no message: about 17 among wallets that had just unstaked elsewhere, 8 among those that had just staked elsewhere, and 1 among larger holders simply holding](./wallets-on-the-move.jpg)

A wallet that had just unstaked was roughly 17 times as likely to come to Hipo as a larger holder sitting still. One that had just staked was about 8 times as likely. Treat these as rough sizes: the "holding" figure rests on a single deposit, measured a month earlier, and the "unstaked" figure is as of 30 November. The pattern is clear, though. People who are moving their GRAM look around, and some of them find Hipo without being asked.

### Past Hipo users come back on their own

Experiment 2 also reached 67 past Hipo users who had staked or unstaked elsewhere. Eight returned to Hipo within 30 days: 4 of the 33 we messaged and 4 of the 34 we left alone. That is about 1 in 8 either way. The group is small, so read it as a sign, not a precise rate.

### Without control groups, we would have fooled ourselves

Our decision rule assumed that almost no one comes to Hipo on their own. That was nearly true for wallets that were simply holding. It was not true for wallets in motion.

In Experiment 2, 15 wallets we messaged deposited into Hipo. On its own, that looks like a working campaign. But 20 wallets we left alone also deposited, out of a group about the same size. Our own readout script fell into exactly this trap (more on that below). Every marketing test we run from now on starts with a control group.

![Bar chart, Experiment 2: 15 of 1,859 messaged wallets (0.81%) deposited into Hipo within 30 days, against 20 of 1,911 wallets left alone (1.05%)](./messaged-vs-left-alone.jpg)

## What went wrong along the way

Three things did not go to plan. None of them changes the result, but you should be able to judge that for yourself.

### 1. The program did not stop when it should have

**What happened.** The plan said to stop adding wallets once a group reached 1,300, or on 15 November, whichever came first. We never wrote that stop into the code, so the program kept going until we switched it off on 30 November.

**What we did.** The results above use only the wallets inside the plan. We kept the extra wallets, but separately.

**Why it matters.** Among the extra stake-trigger wallets, the messaged group shows 8 deposits out of 1,291, against 2 out of 1,269 left alone (on 30 November, with many 30-day windows still open). That looks better for the messages. It is also exactly the kind of number you find only after looking at the data, which is why we fixed the plan in advance. Put the planned and extra stake-trigger wallets together, and it is 15 deposits (7 + 8) against 11 (9 + 2): within chance.

### 2. Our sending wallet ran out of GRAM four times

**What happened.** On 2 November, 6–7 November, 20–21 November and from 28 November on, the wallet that sent the messages was empty. Some wallets picked for a message got nothing.

**What we did.** We kept them in the messaged group anyway. Once a wallet is assigned to a group, it stays there, so we cannot quietly choose which wallets count.

**Why it barely matters.** The planned stake groups were full by 30 October, before the first gap, and 99% of them got their message. In the unstake group, 12 of 616 wallets missed theirs. That is too few to change the result.

### 3. Our readout script gave the wrong verdict

**What happened.** For the stake trigger, the script printed "signal but underpowered — re-run larger". It looked only at the 7 deposits in the messaged group and ignored the 9 in the group we left alone. Separately, our weekly status file cut the report off after 40 lines, so the actual tests never reached our weekly updates.

**How we caught it.** We checked the output against the written plan, which says to judge the difference between the two groups. That difference was negative.

## How we kept the test fair

For readers who want to check our work:

- **Random groups.** In Experiment 1, larger holders (more than 1,000 tsTON) were split by a random draw into three groups of about 1,275: plain wording, GRAM example, and control. Small holders (1–100 tsTON) were split into two: GRAM example and control. In Experiment 2, a coin flip put each wallet in "message" or "control" the moment it was detected, and a second flip picked the wording.
- **A plan written first.** We fixed the groups, the measure, the test and the decision rule before the first message: on 1 September for Experiment 1 and on 4 October for Experiment 2. We judge the results by that plan, and we report above where we strayed from it.
- **One measure, read from the chain.** A deposit of at least 1 GRAM into the Hipo treasury within 30 days of entering the experiment. The same on-chain query for every group. No clicks, no replies.
- **One test.** Fisher's exact test, one-sided, at the 5% level: did the messaged group deposit more often than its control?
- **A rule for stopping.** Fewer than 5 deposits above the control meant the channel was dead, and we would not retry it with new wording.
- **Who took part.** Experiment 1: tsTON wallets that had never deposited into Hipo, never held hGRAM and never appeared in hGRAM's transfer history. Experiment 2 left out exchanges and other contracts, current hGRAM holders, and every wallet from Experiment 1. Past Hipo users were included and tagged, so we could look at them separately.

### Limits of this test

- **Wallets are not people.** One person can hold several wallets, and they can land in different groups. That can hide a small effect, but it cannot create one.
- **We counted depositors, not GRAM.** One control wallet in the unstake experiment deposited about 1.95 million GRAM, and the single control deposit in Experiment 1 was 102,347 GRAM. Counting wallets keeps one large deposit from deciding the result.
- **Different months.** Experiment 1 ran in September, and Experiment 2 in October and November, so comparisons between the two are rough.
- **One channel, one audience.** We tested messages to Tonstakers and Stakee wallets. The result says nothing about other channels or other audiences.

## What we are doing next

We have stopped on-chain outreach. Under the rule we set before the test, we will not retry it with new wording.

The experiment changed how we think about reaching stakers. People who are already moving their GRAM look around and compare. Past users come back when they are ready. And a message from a stranger runs into a trust problem before it can say anything. So we are putting our marketing effort where those lessons point:

- **HPO: more reasons to choose Hipo when people compare.** Wallets in motion are comparing what each protocol offers. HPO, our governance token, which stakers earn through Hipo Club, is part of what Hipo offers beyond the APY. We will put more work into HPO's utility and the fundamentals behind its market performance.
- **Ecosystem products: more reasons to come back and stay.** About 1 in 8 past users returned on their own. Products closely tied to Hipo make the ecosystem more useful, and give past and current stakers more reasons to stay close.
- **Community: trust built where people already are.** We received no complaints about the messages, but the one question they raised in our chat was whether they were a scam. Trust is built in a community, not in a wallet comment. We will give our community more resources, to make it more active and engaged.

## FAQ

**I received a message from hipofinance.ton. Was it really from Hipo?**

Yes. It was part of these experiments, sent by the Hipo team from a wallet listed on our [Verify page](/verify/). The message did not ask you to reply, connect your wallet or sign a transaction.

Still, it is wise to be careful with unasked-for messages. Check the full sender address against the project's own verify page, and never sign a transaction or connect your wallet just because a message includes a link.

**Will Hipo send messages like this again?**

No. We stopped on 30 November 2026. The results did not meet the bar we set in advance, so we will not repeat this campaign with new wording.

## Thank you

If you received one of our messages: thank you for your patience. You were part of an honest test, and it gave us a clear answer about this approach.

As always, the numbers you can trust are the ones on the chain. Compare what each protocol actually pays in our [latest GRAM staking benchmark](/blog/gram-staking-benchmark-q3-2026/), or [stake GRAM with Hipo](/stake/).
