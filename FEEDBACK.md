# Bloxchain builder feedback

From building Nexora's governed tester escrow on Base Sepolia with `@bloxchain/sdk` 2.0.2 and `@bloxchain/contracts` 2.0.0. Nexora pays testers USDC from a BasicAccount. The agent holds Broadcaster plus a custom `PAYOUT_AGENT` role, and the human owner reviews refunds through the time-locked path. Details are in [docs/bloxchain.md](docs/bloxchain.md).

> Status: the integration typechecks. The read-only `01-mint.ts --dry-run` passes against Base Sepolia, and offline policy planning, batch encoding and error decoding pass. Notes from the first live run go in the last section.

## What worked well

- **The official address catalog.** `official-deployed-addresses.json`, shipped inside `@bloxchain/contracts`, plus `resolveOfficialNetwork`, `assertNetworkIsOfficial`, `getOfficialBasicMint` and `getOfficialAddress`. Nothing had to be hard-coded or copied from a web page, and the dry run could prove that every address has code and that `BasicFactory.implementation()` matches.
- **`basicFactorySendGasLimit`.** A catalog gas limit for the mint, instead of a bare estimate, avoided a class of out-of-gas failures on a large clone-and-initialize call.
- **Custom errors with a single error ABI** (`ALL_ERROR_ABI`). A simulated call decodes straight to `TargetNotWhitelisted(target, selector)`, `NoPermission(account)` or `BeforeReleaseTime(release, now)`. That made the "rejected on-chain" demo easy to explain.
- **Two separate gates.** The whitelist (which contract) and RBAC (who may do what) are independent. A whitelisted target with no role grant fails with `NoPermission`, which shows clearly that whitelisting is not permission.
- **Batched policy changes.** One owner signature applies the whole guard batch or role batch in one transaction, so setup took two transactions, not dozens.

## Friction and suggestions

1. **No amount or recipient constraint in the guard.** This was our biggest gap. The guard checks the target and selector but never decodes calldata, so a payout role can send any amount of a whitelisted token to anyone. For agent payouts we wanted rules like "transfer ≤ 10 USDC per call" or "≤ 50 USDC per day per role", plus optionally a recipient allowlist. We enforce a cap in our own code, but that is exactly the off-chain check the protocol is meant to replace. A built-in parameter-bounds or rate-limit hook for common ERC-20 selectors would close the gap.
2. **Grants are needed on both the execution selector and the handler selector.** A signer needs its action on `transfer(address,uint256)` *and* on the handler (`requestAndApproveExecution` / `executeWithTimeLock`). Missing the handler grant fails with a generic permission error. A helper such as "grant role R the payout capability for selector S", which writes both entries, or a clearer error naming the missing handler, would save time.
3. **The outer transaction can succeed while the inner call fails.** The Account catches a failing token call, marks the record `FAILED`, and the outer receipt still says `success`. That is correct, but it is a footgun for anyone who checks only the receipt. A prominent note in the quick-start, or a default `assertInnerSucceeded` in the SDK's send helpers, would help. We call `waitForTransactionAndAssertInner` and also check the token's `Transfer` event.
4. **The shortest time lock is 1 day.** The BasicAccount accepts 1–90 days. That fits production, but it makes a same-day hackathon demo of "wait, then approve" impossible. A test-network-only shorter minimum, or a documented demo recipe, would help. We also found that a signed approval (owner signs, broadcaster submits) skips the release time by design. That is useful, but surprising until you read the contract, so it deserves a line in the review-before-settle docs.
5. **The SDK is ESM-only.** A Next.js project that compiles scripts as CommonJS needed a nested `package.json` with `"type": "module"` before `tsx` would run the scripts. A CJS build, or a note in the install docs, would avoid this.
6. **Signer and broadcaster keys.** The docs recommend separate keys for signing and submitting. For a single agent that means two hot keys. A short explanation of the threat model, and what a combined key loses, would help builders make the trade-off on purpose. We used one key and documented it.
7. **Handler grants are permanent while the role exists.** Removing an agent means revoking its wallet, or deleting the whole role. Worth calling out in the RBAC docs, so builders design roles with that in mind.
8. **Platform UI on testnets.** We could not confirm the Bloxchain Platform URL for a Base Sepolia account. A documented deep-link pattern (`/workspace/<chainId>/<account>`?) would let apps link to the account's governance view.

## Docs we relied on

- docs.bloxchain.app/developers, the SDK type definitions and the contract source in github.com/PracticalParticle/Bloxchain-Protocol. The type definitions were the most reliable reference for function signatures and action enums.

## Notes from the live run

> Team: add what happened on the first real mint, configure, payout and rejection runs (gas used, anything that differed from the docs).
