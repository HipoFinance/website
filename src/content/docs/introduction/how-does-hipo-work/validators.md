---
title: 'Validators'
description: "How Hipo lends staked GRAM to validators: the permissionless seat fee auction, automatic best-bid selection, smart contract safeguards and validator collateral."
---

## Lending GRAM Tokens to Validators

1. **Permissionless Validator Model**: Hipo lends staked GRAM to validators through an open model — any validator can bid, with no approval from Hipo.
2. **Validator Auction Model**: in each validation round validators bid to borrow staked GRAM by submitting the seat fee per GRAM lent that they will pay Hipo. Hipo's contracts rank the bids by seat fee per GRAM lent and lend to the highest first. Stakers get the protocol-set reward share of each loan's reward, and never less than a pool floor per GRAM lent. Until the December 2026 recovery release the governor sets it (570 GRAM per million GRAM lent since December 17, 2026); from the release the treasury works it out from the rates that recent loans earned, and an elected loan that earned close to the best yield pays at least nine tenths of it. Their APY does not rise when validators outbid each other: it follows the network reward, the reward share and the pool floor. The live auction and the running loans are on the [borrowing page](/borrowing/).
3. **Secure Process**: All processes, including borrowing staked GRAM and distribution of rewards, are safely executed through Hipo's smart contracts. The protocol has undergone [security audits](https://github.com/HipoFinance/audits) to ensure the integrity and safety of user funds.
4. **Validator Collateral**: a borrowing validator must lock GRAM of its own covering the pool floor, the borrower fee burn, the seat fee and the maximum slashing penalty for the round. The network keeps a penalty out of the stake it returns, so the reward is smaller before it is split. Until the December 2026 recovery release the pool's share shrinks with it, but never below the pool floor, which the collateral covers. From the release, if an elected loan's reward falls short of the round's best yield by more than a small tolerance, the treasury charges the gap to the borrower's collateral, up to one network fine, so the pool's share stays what it would have been. A loss larger than the collateral is counted as a deficit instead of lowering the exchange rate.

<figure><img src="/docs/images/introduction-how-does-hipo-work-validators-1.jpg" alt="Diagram: the Hipo protocol lends GRAM to a validator, which validates on TON and returns the GRAM plus staking rewards."></figure>
