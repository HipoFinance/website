---
title: 'Borrowing Auctions'
description: 'How validators borrow Hipo’s staked GRAM: validation rounds and why two of them overlap, the auction timeline, what a bid holds, the seat rate, how loans are chosen, and what happens to a bid that wins or loses.'
---

Hipo lends its stakers’ GRAM to validators, one TON validation round at a time. Who borrows it, and how much each validator gets, is decided by an auction in the treasury contract. Any validator can bid, and no one at Hipo picks the winners. You can follow the current auction and the running loans on the [borrowing page](/borrowing/).

The figures on this page are the contract’s settings on December 23, 2026. Some change from round to round, and the governor can change others; the borrowing page always shows the current ones.

## Validation rounds

TON’s validators are chosen in an election before each round. A round lasts about 18.2 hours. When it ends, the network keeps the stakes for about 9.1 more hours, in case a validator is fined, and then releases them.

A loan’s GRAM leaves the treasury about 2.5 hours before its round starts and comes back about 27.3 hours after the start, so it is away for about 30 hours. That is longer than one round. The pool therefore runs as two alternating halves: while one half is staked in the current round, the other is coming back from the round before or going out to the next one. Each GRAM is lent every other round.

The treasury keeps a separate record for each round, which goes through these stages:

1. **Open**: bids for the round are collected.
2. **Distributing**: the loans are being chosen and sent.
3. **Staked**: the stakes are with the network’s elector, and the round has not started.
4. **Validating**: the round is running.
5. **Held**: the round is over, and the network still holds the stakes.
6. **Recovering**: each loan’s stake is collected. Once every answer is in, the round’s loans are settled together.
7. **Burning**: the round is settled. The treasury burns the round’s bills and deletes its record.

The messages that move a round from one stage to the next can be sent by anyone, so the auction does not depend on Hipo’s own servers.

## The auction timeline

Each round has one auction, held during the round before it. Times are counted from the moment the round starts:

| When | What happens |
|---|---|
| About 18.2 hours before | The previous round starts, and bidding for this round opens. |
| About 9.1 hours before | The TON election for this round opens. |
| About 6.5 hours before | Bidding closes, 4 hours before the loans are chosen. |
| About 2.5 hours before | The treasury chooses the loans and sends their stakes to the elector. Losing bids are refunded. |
| About 2.3 hours before | The TON election ends. |
| Start | The round starts, and bidding for the next round opens. |
| About 18.2 hours after | The round ends, and the network holds the stakes. |
| About 27.3 hours after | The stakes come back, and the round’s loans are settled together. |

**Soft close.** A bid in the last 15 minutes before the close moves the close to 15 minutes after that bid, but never past the time the loans are chosen. If a round has no bids yet, it takes a first bid right up to that time.

**The decision window.** Anyone can send the message that chooses the loans, during a 10-minute window. If no one sends it in time, or the network’s election closes first, the next such message refunds every bid of the round instead.

## What a bid is

A validator bids by sending one message to the treasury. It holds:

- the **loan**: how much GRAM the validator wants to borrow;
- the **seat fee**: the total GRAM the validator offers to pay Hipo for that loan;
- the **collateral**: the validator’s own GRAM, attached to the message and staked together with the loan;
- the validator’s signed stake message for the election.

Each bid also pays a request fee of about 0.73 GRAM, which is not refunded. The validator’s reward share, the borrower fee and the pool floor are not part of the bid: the treasury fills them in when the bid arrives, and a bid keeps the values it was placed with.

Each address can have one bid per round. Sending a new bid replaces the old one, and a bid cannot be withdrawn. A change follows these rules:

- **The collateral can only grow.** What the change attaches is added to it, less the cost of the change.
- **A change costs about 0.02 GRAM**, not another request fee. If it moves the close, it also pays a part of the request fee for the time it adds, up to one full request fee in total.
- **The seat rate can never go down.** Bid only what you are willing to pay.
- **In the last 15 minutes before bidding closes**, every change must raise the seat rate by at least 1 GRAM per million GRAM lent. Each late bid moves the close, so this can last until the loans are chosen.
- **The loan can be made smaller**, except in the last 15 minutes before the loans are chosen.

The treasury refuses a change that breaks these rules. The attached GRAM comes back less a little gas, and the earlier bid stays as it was. After the close, the treasury accepts no bid and no change at all.

The treasury keeps at most 100 bids per round. When a new bid makes it 101, the lowest-ranked bid is dropped at once, even if that is the new one: it gets its collateral back, and its request fee is kept.

The treasury refuses a bid when:

- it does not come from a basechain address;
- the signed stake message sets a maximum stake factor below the network’s (4.5 now);
- its seat rate is below the minimum seat rate, now 50 GRAM per million GRAM lent;
- its seat rate is 3,906.25 GRAM per million or more (a loan’s seat fee must be under 1/256 of the loan);
- the loan is under 700,000 GRAM;
- the loan plus the collateral is more than the stake ceiling, or less than the network’s minimum stake (about 300,001 GRAM). The ceiling is the least of 4.5 times the minimum loan, the network’s maximum stake and a maximum stake that the governor sets: 3,000,000 GRAM now;
- the collateral does not cover the pool floor, the 1 GRAM burn floor, the seat fee and the largest fine the network can take (101 GRAM now);
- the treasury is stopped.

For example, a bid for a 900,000 GRAM loan with a 46.8 GRAM seat fee needs at least 555.4521 + 1 + 46.8 + 101 = 704.2521 GRAM of collateral. The 555.4521 is the pool floor: 617.169 GRAM per million on 900,000 GRAM, rounded up. The floor follows the rates that recent loans earned, so it changes from round to round.

## Seat rate

The seat rate is a bid’s seat fee divided by its loan, written as GRAM per million GRAM lent. A seat fee of 100 GRAM on a loan of 1,000,000 GRAM is a seat rate of 100 GRAM per million; the same fee on 2,000,000 GRAM is 50 per million.

- **It ranks the bids.** The highest seat rate is served first.
- **It has a minimum.** The governor sets the minimum seat rate, now 50 GRAM per million. A bid below it is refused.
- **It is paid to Hipo, after the pool.** At settlement, the seat fee comes after the pool’s share and the burn, so it never reduces what stakers receive.
- **It counts the loan only.** A top-up, described below, pays no seat fee, so a winner with a top-up pays its seat fee on the loan it asked for.
- **Its minimum does not move during bidding.** The governor can change the minimum seat rate only between the close and the start of a round.

Validators bid only on the seat rate. The pool’s own income from a loan is set by the reward share and the pool floor, which no bid can change, so validators outbidding each other does not change stakers’ APY.

## How loans are chosen

**How much the round can lend.** The treasury starts from its balance and keeps back a storage reserve, all collateral, the request fees and the GRAM set aside for pending unstakes. It then caps a round at about two thirds of the GRAM that this round and the round before it hold together, so the two halves of the pool stay close in size.

**The order.** Bids are ranked by seat rate, highest first. On a tie the smaller loan goes first (loans are compared in steps of about 1,100 GRAM), then the lower address.

**The walk.** The treasury goes down the list:

- a bid that fits in what is left is lent in full;
- the first bid that does not fit gets what is left, if that is at least the minimum loan of 700,000 GRAM. Its pool floor and seat fee are scaled down to the part it gets, and nothing is left after it;
- if what is left is under the minimum loan, that bid is refunded, and normally so is every bid below it, since none of them can be smaller than the minimum loan.

**The top-up.** If GRAM is left after the walk, it is spread over the winners in proportion to their loans. A loan’s top-up is at most the loan itself, and the loan, top-up and collateral together stay within the stake ceiling. The top-up is staked and earns rewards with the loan, but it pays no seat fee and is not covered by the pool floor.

## If a bid wins

The treasury creates a loan contract for the borrower on the masterchain and sends it the loan, the top-up and the collateral. That contract can only pass the stake to the network’s elector, ask for it back, and return the result to the treasury. The borrower never holds the loan, so it cannot move it anywhere else.

The borrower runs the validator for the round. When the stakes come back, the treasury settles the round’s loans together, so a borrower is paid minutes after its own stake returns. If the elector cannot yet pay back one loan of the round, every loan of that round waits (see below). The reward is what came back minus the loan, the top-up, the collateral and a small recovery fee. It is paid out in this order:

1. **The pool’s share**: the reward minus the borrower’s reward share (2.745% now), or the pool floor if that is more. It is capped at the reward plus the collateral. The pool floor is worked out by the treasury, not set by the governor: it is the pool’s share of the higher of the last two rates that settled loans earned, per GRAM lent. It moves when a round settles, by at most 25% up or 10% down, and the governor can reset it. A bid keeps the floor it was placed with. An elected loan whose reward is within one fine of the round’s best yield pays at least nine tenths of the floor rather than all of it (see below).
2. **The borrower fee**: half of the borrower’s reward share now, and at least 1 GRAM, sent to a burner that buys HPO and burns it.
3. **The seat fee**: paid to Hipo, from what is left.
4. **The rest**: whatever is left, including what remains of the collateral, goes back to the borrower.

**If the borrower is fined**, the network keeps the fine out of what it returns, so the reward is smaller before it is split. The treasury compares each elected loan’s reward with the best reward per GRAM staked among the round’s elected loans. If a loan’s reward falls short of that by more than a tolerance of 2 GRAM plus 1 GRAM per million staked, the treasury charges the gap to the borrower’s collateral, up to one network fine. The pool’s share and the burn then stay what they would have been without the fine. The pool floor is waived for an elected loan that is short by no more than the tolerance or one fine, but such a loan still pays at least nine tenths of the floor.

If the fine is larger than the whole reward, the loss comes out of the collateral first, and the pool floor, the burn floor and the seat fee are then paid from what is left of it. Any part of the loss the collateral cannot cover is added to the treasury’s deficit counter. The exchange rate of hGRAM does not drop for it, but the loss is real: the treasury’s balance stays short until the governor tops it up and clears the counter.

**If the borrower is not elected**, the elector returns the stake together with everyone else’s, at the usual time. The borrower still pays the pool floor, the 1 GRAM burn floor and the seat fee from its collateral, so holding a loan that earns nothing costs the borrower.

**If the elector cannot pay a stake back yet**, the treasury puts the loan back and waits, instead of booking a loss. While the round is recovering, the halter or governor can ask the elector again, and pays for that message. The round’s other loans wait for their payouts until the last one answers. Only the governor can give up on a round; after that, a loan the elector still cannot pay back settles as a loss.

## If a bid loses

A bid that wins no loan gets its full collateral back, sent right after the loans are chosen, normally about 2.5 hours before the round starts. The request fee is kept. A bid the treasury refuses when it arrives bounces back at once, minus the network’s gas, if it was sent as a bounceable message.

## Who sets the rules

The governor can change the minimum seat rate only between the close and the start of a round, so a change applies from the next auction. The address that receives seat fees can be changed at any time. The governor can change the reward share and the borrower fee at any time, and a change applies only to bids made after it. The governor alone sets the minimum loan and the maximum stake, together and except between the close and the start of a round. The pool floor has no setting: it follows the rates that loans earned, and the governor can reset those rates. The halter can change the cap that keeps the two halves of the pool close in size, and can restart a stuck recovery or settlement.

## Taking part

Hipo’s open-source [borrower program](https://github.com/HipoFinance/borrower) bids for a validator each round. It sends nothing until the validator sets the most it agrees to pay per million GRAM lent. Its README explains how bids are ranked and how to price one. For the safeguards around lending, see [Validators & the Marketplace](/docs/introduction/how-does-hipo-work/validators/).

New releases, treasury upgrades and rule changes are posted in the borrowers’ Telegram channel, [@HipoBorrowers](https://t.me/HipoBorrowers). Ask your questions in the borrowers’ group, [@HipoBorrowersChat](https://t.me/HipoBorrowersChat), where each message costs 1 Telegram Star to keep out spam.
