# ParticleCS Bloxchain Protocol: one-day hackathon feasibility (ETHGlobal "Agentic Markets", 2026-12-06)

Research done 2026-12-06 from the GitHub repo (shallow clone at `main`, last push 2026-12-04), the npm registry, and docs.bloxchain.app (GitBook `.md` exports). No transactions were sent. Short version: Bloxchain is technically solid and has unusually honest, agent-aware docs, plus an official "agent signs, human broadcasts" pattern that fits the prize brief closely. The catch is the onboarding: three separate locks, several footguns, and a timelock-path flow that has no public end-to-end example. Expect about 4–6 focused hours for a convincing minimal slice. That is a big share of a 12-hour window where Hedera is the main target.

---

## 1. How a governed Account works, and what exactly produces an on-chain "rejected" action

### Takeaway
A `BasicAccount` is an EIP-1167 clone that combines SecureOwnable, RuntimeRBAC and GuardController behind one address. It starts as a locked "vault" that refuses everything. A call goes through only when three things all hold: (a) a function schema exists, (b) the `(selector, target)` pair is whitelisted, and (c) the caller's role holds the right action on the execution selector. Rejections are named reverts: `TargetNotWhitelisted`, `NoPermission`, `BeforeReleaseTime`, `ConflictingMetaTxPermissions`. A request can also be "held" as a PENDING time-locked record and then cancelled (CANCELLED).

### Cited Findings
- **Composition.** A BasicAccount clone is an Account-pattern blox (SecureOwnable + RuntimeRBAC + GuardController behind one address). There is no separate BasicAccount client; you point the SDK's `SecureOwnable`, `RuntimeRBAC` and `GuardController` wrappers at the clone address. — [getting-started.md §2](https://github.com/PracticalParticle/Bloxchain-Protocol/blob/main/docs/getting-started.md)
- **Protected roles.** Owner, Broadcaster (1–3) and Recovery are set at deploy. Custom roles are user-defined runtime roles. Role-config batches cannot add or revoke wallets on protected roles (`CannotModifyProtected`), so any "manager/operator/agent" persona must be a runtime role created with `CREATE_ROLE`, then `ADD_WALLET`, then `ADD_FUNCTION_TO_ROLE`, in that order within the batch. — [docs: For AI agents](https://docs.bloxchain.app/developers/for-ai-agents.md); [five-things §5](https://github.com/PracticalParticle/Bloxchain-Protocol/blob/main/docs/five-things-the-revert-will-teach-you.md)
- **Timelock bounds.** BasicAccount timelock must be between 1 day and 90 days: `MIN_TIME_LOCK_PERIOD = 1 days`, `MAX_TIME_LOCK_PERIOD = 90 days`, otherwise it reverts `InvalidTimeLockPeriod`. — [BasicAccount.sol](https://github.com/PracticalParticle/Bloxchain-Protocol/blob/main/contracts/account/BasicAccount.sol)
- **The three locks.** (1) `initialize` runs atomically inside the factory mint. (2) A guard batch registers schemas and whitelists the target; without it you get `TargetNotWhitelisted`. (3) A role batch grants a role an action on the execution selector and handler; without it you get `NoPermission(caller)`. "Whitelist is not permission": `initialize` already registers the `transfer(address,uint256)` schema, but no role holds any action on it. — [getting-started.md §7](https://github.com/PracticalParticle/Bloxchain-Protocol/blob/main/docs/getting-started.md)
- **Three execution paths.** All three still check the whitelist and permissions:
  - *Delayed release:* `executeWithTimeLock` creates a PENDING record. After `releaseTime`, an approver calls `approveTimeLockExecution(txId)`. Approving early reverts `BeforeReleaseTime(releaseTime, currentTime)`.
  - *Signed approval:* an on-chain request plus an off-chain signed approval via `approveTimeLockExecutionWithMetaTx`.
  - *One signature:* `requestAndApproveExecution(metaTx)`, where the owner or a signer signs and a broadcaster submits.

  Only Delayed release waits for the time lock. The meta-approve path deliberately skips `releaseTime`. — [guard-controller.md](https://github.com/PracticalParticle/Bloxchain-Protocol/blob/main/docs/guard-controller.md); [five-things "Meta-approve is not the timelock"](https://github.com/PracticalParticle/Bloxchain-Protocol/blob/main/docs/five-things-the-revert-will-teach-you.md); [For AI agents](https://docs.bloxchain.app/developers/for-ai-agents.md)
- **Cancellation.** `cancelTimeLockExecution(txId)` and `cancelTimeLockExecutionWithMetaTx` exist in the SDK. A delayed request has no expiry: it waits for approval or cancellation. — [SDK GuardController.tsx](https://github.com/PracticalParticle/Bloxchain-Protocol/blob/main/sdk/typescript/contracts/core/GuardController.tsx); [Limits and defaults](https://docs.bloxchain.app/resources/limits-and-defaults.md)
- **Two-party meta-tx is structural.** A single `(role, selector)` grant may not hold both a meta-sign action (`SIGN_META_*`) and a meta-execute action (`EXECUTE_META_*`); trying reverts `ConflictingMetaTxPermissions(selector)`. Signer and submitter must be different roles. — [five-things](https://github.com/PracticalParticle/Bloxchain-Protocol/blob/main/docs/five-things-the-revert-will-teach-you.md)
- **What the guard checks.** It checks only `(target, selector)` and never decodes calldata. A whitelisted `transfer` therefore means any amount to any recipient; "do not describe a whitelist ... as a spend limit". On-account spend ceilings are "tracked as their own protocol work and are not part of the guard today". — [five-things "What the guard does not see"](https://github.com/PracticalParticle/Bloxchain-Protocol/blob/main/docs/five-things-the-revert-will-teach-you.md)
- **Default owner permissions.** The default definitions give OWNER grants on the handler selectors: `executeWithTimeLock`, `approveTimeLockExecution`, `cancelTimeLockExecution` and their meta variants. They are defined in `GuardControllerDefinitions.getRolePermissions()` with `EXECUTE_WITH_TIMELOCK_SELECTOR` etc. — [GuardControllerDefinitions.sol](https://github.com/PracticalParticle/Bloxchain-Protocol/blob/main/contracts/core/execution/lib/definitions/GuardControllerDefinitions.sol)
- **Grant revocability.** 27 of the 30 schemas registered at deploy are non-revocable. Every grant on them is permanent unless the custom role is deleted. Only `NATIVE_TRANSFER`, `ERC20_TRANSFER` and `ATTACHED_PAYMENT_RECIPIENT` grants are revocable. — [Limits and defaults](https://docs.bloxchain.app/resources/limits-and-defaults.md)
- **"Mined" is not "succeeded".** A config batch can mine `success`, burn 2M gas and grant nothing. Read the inner `TxStatus`. `waitForTransactionAndAssertInner` throws on a FAILED inner record. — [getting-started.md §8](https://github.com/PracticalParticle/Bloxchain-Protocol/blob/main/docs/getting-started.md)

### Inferences
- **Rejection options for the demo, from most to least convincing:**
  - **(i) Held then cancelled.** The agent calls `executeWithTimeLock` and a PENDING tx mines. The human calls `cancelTimeLockExecution` and it mines as CANCELLED. You get two explorer links and a clean review-before-settle story.
  - **(ii) Disallowed target.** The agent-signed transfer of a non-whitelisted token reverts `TargetNotWhitelisted`.
  - **(iii) Agent tries to widen its own access.** The agent signs a guard or role config batch and gets `NoPermission`.
  - **(iv) Early approve.** A direct approve before release reverts `BeforeReleaseTime`.
- **Amount caps.** Because the guard does not decode amounts, "large spend goes to review" cannot be enforced by amount on-chain without extending the contract. The honest on-chain split is by selector or path:
  - *Routine:* ERC-20 `transfer` on whitelisted token(s). The agent role holds `SIGN_META_REQUEST_AND_APPROVE`; a broadcaster or policy service submits.
  - *Sensitive:* e.g. native ETH transfers or a second selector. The agent role holds only `EXECUTE_TIME_DELAY_REQUEST`, so its requests always wait for an owner approve or cancel.
  - An off-chain amount cap in the broadcaster service is fine, as long as it is described as a mitigation and not the invariant.
- **A 1-day minimum timelock means you cannot show "wait, then approve directly" in the video.** Show instead: request (PENDING), then either cancel, or owner meta-approve (Signed approval path, which skips the wait by design), or a direct approve that reverts `BeforeReleaseTime`.

### Gaps
- No public end-to-end example of the Delayed release path. The Foundry tests `test_ApproveTimeLockExecution_AfterTimelock` and `test_CancelTimeLockExecution_Authorized` are stubs that only assert a revert without setup ([GuardController.t.sol](https://github.com/PracticalParticle/Bloxchain-Protocol/blob/main/test/foundry/unit/GuardController.t.sol)), and the SDK sanity scripts don't call `executeWithTimeLock`.
- Exact grants a custom AGENT role needs to call `executeWithTimeLock` for an ERC-20 transfer were not verified on chain. My best reading: a grant on `0xa9059cbb` with `EXECUTE_TIME_DELAY_REQUEST` and `handlerForSelectors: [EXECUTE_WITH_TIMELOCK_SELECTOR]`, possibly plus a grant on the handler selector itself. Use `resolveHandlerForSelectors` and `flowReadiness` to confirm.
- Docs conflict on native-transfer recipients. One passage says allowlists restrict them; another says "Native transfers may name any non-zero payee". Both are on [For AI agents](https://docs.bloxchain.app/developers/for-ai-agents.md).

---

## 2. What the SDK exposes, and the quickest path: mint → grant agent a limited role → allowed call → rejected or held call

### Takeaway
`@bloxchain/sdk` 2.0.2 is native-ESM TypeScript on top of viem (peer `viem ^2.49.4`, Node ≥ 18.20.5). It has high-level wrappers (`BasicFactory`, `GuardController`, `RuntimeRBAC`, `SecureOwnable`, `MetaTransactionSigner`), batch encoders, and diagnostics (`flowReadiness`, `explainError`, `waitForTransactionAndAssertInner`). The fastest route is the official walkthrough "Your first governed action from code", which does exactly mint → whitelist + grant → allowed transfer → rejected transfer, adapted to Base Sepolia and a custom AGENT role.

### Cited Findings
- **Package and runtime.** npm `@bloxchain/sdk` latest is 2.0.2 (published 2026-12-02), with peerDependencies `viem ^2.49.4` and `@bloxchain/contracts ^2.0.0`. `@bloxchain/contracts` latest is 2.0.0 (2026-12-02) and depends on OpenZeppelin 5.6.1. The package is native ESM and needs Node ≥ 18.20.5 for JSON import attributes. — [npm registry @bloxchain/sdk](https://registry.npmjs.org/@bloxchain%2Fsdk); [npm registry @bloxchain/contracts](https://registry.npmjs.org/@bloxchain%2Fcontracts); [SDK README](https://github.com/PracticalParticle/Bloxchain-Protocol/blob/main/sdk/typescript/README.md)
- **Wrapper methods** (SDK source):

  | Wrapper | Methods |
  |---|---|
  | `BasicFactory` | `cloneBlox`, `cloneBloxDeterministic`, `predictClone`, `isClone`, `isAccount`, `implementation`, `cloneAddressFromReceipt` |
  | `GuardController` | `executeWithTimeLock`, `approveTimeLockExecution`, `approveTimeLockExecutionWithMetaTx`, `cancelTimeLockExecution`, `cancelTimeLockExecutionWithMetaTx`, `requestAndApproveExecution`, `guardConfigBatchRequestAndApprove`, `executeWithPayment`, `getFunctionWhitelistTargets` |
  | `RuntimeRBAC` | `roleConfigBatchRequestAndApprove` |
  | `BaseStateMachine` (inherited) | `createMetaTxParams`, `generateUnsignedMetaTransactionForNew/ForExisting`, `getPendingTransactions`, `getTransaction`, `getActiveRolePermissions`, `hasRole`, `getTimeLockPeriodSec`, `waitForTransactionAndAssertInner` |

  — [SDK source](https://github.com/PracticalParticle/Bloxchain-Protocol/tree/main/sdk/typescript)
- **Helpers:**
  - Batch encoders `encodeCreateRole`, `encodeAddWallet`, `encodeAddFunctionToRole`, `resolveHandlerForSelectors`, `roleConfigBatchExecutionParams` (in `lib/definitions/RuntimeRBACDefinitions.ts`), and `encodeAddTargetToWhitelist`, `guardConfigBatchExecutionParams` (in `lib/definitions/GuardControllerDefinitions.ts`).
  - `flowReadiness` / `formatFlowReadiness`, `txIdFromReceipt`, `readInnerOutcomes`.
  - `resolveOfficialNetwork`, `getOfficialBasicMint`, `basicFactorySendGasLimit`, `assertOwnedAccount`.

  — [SDK source](https://github.com/PracticalParticle/Bloxchain-Protocol/tree/main/sdk/typescript)
- **Official mint snippet.**
  ```ts
  const network = resolveOfficialNetwork(official, chain.id);
  const { factory } = getOfficialBasicMint(network);
  new BasicFactory(publicClient, ownerWallet, factory, chain, basicFactorySendGasLimit(network))
    .cloneBlox({ initialOwner, broadcaster, recovery, timeLockPeriodSec: 86_400n }, { from: owner });
  // then factory.cloneAddressFromReceipt(receipt)
  ```
  The mint reverts `RestrictedOwner` unless `initialOwner == msg.sender`. — [getting-started.md §1](https://github.com/PracticalParticle/Bloxchain-Protocol/blob/main/docs/getting-started.md)
- **Governed transfer snippet.** `guardController.createMetaTxParams(account, GUARD_CONTROLLER_FUNCTION_SELECTORS.REQUEST_AND_APPROVE_EXECUTION_SELECTOR, TxAction.SIGN_META_REQUEST_AND_APPROVE, 3600n /*duration*/, 0n, signer)` → `generateUnsignedMetaTransactionForNew(signer, token, 0n, 300_000n, keccak256(toBytes('ERC20_TRANSFER')), EngineBlox.ERC20_TRANSFER_SELECTOR, argsWithoutSelector, metaTxParams)` → `new MetaTransactionSigner(publicClient, signerWallet, account, chain).signMetaTransactionWithWallet(unsigned)` → `new GuardController(publicClient, broadcasterWallet, account, chain).requestAndApproveExecution(signed, { from: broadcaster })`. Calling it with a non-whitelisted token "reverts TargetNotWhitelisted". — [getting-started.md "First governed action"](https://github.com/PracticalParticle/Bloxchain-Protocol/blob/main/docs/getting-started.md)
- **Grant encoding.** Role grants use `encodeAddFunctionToRole(publicClient, rbacDefinitions, ROLE, { functionSelector, grantedActionsBitmap: 1 << TxAction.X, handlerForSelectors: [REQUEST_AND_APPROVE_EXECUTION_SELECTOR] })`. Custom roles use `encodeCreateRole(publicClient, rbacDefinitions, 'NAME', maxWallets)` and `encodeAddWallet(...)`. — [five-things](https://github.com/PracticalParticle/Bloxchain-Protocol/blob/main/docs/five-things-the-revert-will-teach-you.md)
- **Public walkthrough.** "Your first governed action from code" uses Sepolia with two funded wallets (owner, broadcaster), a recovery address, `TOKEN_ADDRESS` and `OTHER_TOKEN_ADDRESS`. Steps: mint → rejected transfer on the fresh account → guard batch (`encodeAddTargetToWhitelist` via `guardConfigBatchRequestAndApprove`) + role batch (`roleConfigBatchRequestAndApprove` with `encodeAddFunctionToRole`) → allowed transfer (`readInnerOutcomes` shows COMPLETED) → rejected transfer of the other token (`TargetNotWhitelisted`). Its "Go further" section suggests creating a separate role for an agent key. No starter template repo is offered. — [docs: sdk-first-governed-action](https://docs.bloxchain.app/get-started/sdk-first-governed-action)
- **Runnable reference script.** `scripts/sanity-sdk/provision-account.ts` (1,066 lines, `npm run provision:account -- --account 0x.. --token 0x..`) is idempotent and supports `--offline` and `--dry-run`. It requires a repo checkout and is not shipped in npm. — [getting-started.md](https://github.com/PracticalParticle/Bloxchain-Protocol/blob/main/docs/getting-started.md); [provision-account.ts](https://github.com/PracticalParticle/Bloxchain-Protocol/blob/main/scripts/sanity-sdk/provision-account.ts)
- **Signing pitfall.** The walkthrough says the contract builds the EIP-712 digest, so the owner must not use viem's `signMessage`. Use `MetaTransactionSigner.signMetaTransactionWithWallet`. — [docs: sdk-first-governed-action](https://docs.bloxchain.app/get-started/sdk-first-governed-action). This is **contradicted** by older examples that do use `walletClient.signMessage({ message: { raw: metaTx.message } })`: [guard-controller.md](https://github.com/PracticalParticle/Bloxchain-Protocol/blob/main/docs/guard-controller.md), [runtime-rbac.md](https://github.com/PracticalParticle/Bloxchain-Protocol/blob/main/docs/runtime-rbac.md).
- **Readers need a role.** Registry reads are role-gated. A reader built without a wallet client gets `NoPermission(0x0)`, so build readers with a wallet that holds a role, or use `setReadSender()` / `readAs`. — [five-things](https://github.com/PracticalParticle/Bloxchain-Protocol/blob/main/docs/five-things-the-revert-will-teach-you.md); [SDK README](https://github.com/PracticalParticle/Bloxchain-Protocol/blob/main/sdk/typescript/README.md)
- **Agent pattern.** The docs describe an "authorize, then broadcast" agent pattern: the agent holds a requester-only custom role, signs a meta-tx off-chain, and writes a `.bloxmeta.json`. A person imports it in the Platform (Approvals → Import signed file), checks the decoded preview, and executes with a Broadcaster wallet. The docs warn: "Do not design a flow in which an agent holds the Broadcaster role in order to skip the review step." — [Agent-assisted requests](https://docs.bloxchain.app/guides/agent-assisted-requests.md); [For AI agents](https://docs.bloxchain.app/developers/for-ai-agents.md)

### Inferences
- **Concrete minimal script plan** (TypeScript + viem, `chain = baseSepolia`):
  1. **Mint.** `00-mint.ts` mints with `cloneBlox` from OWNER. Save the account address.
  2. **Fund.** `01-fund.ts` deploys two mock ERC-20s (ALLOWED, OTHER). The repo has `contracts/examples/extra/BasicERC20.sol`, or use any OZ ERC20. Mint tokens to the account.
  3. **Guard batch.** `02-guard.ts`: `ADD_TARGET_TO_WHITELIST(0xa9059cbb, ALLOWED)`, owner-signed and broadcaster-submitted.
  4. **Role batch.** `03-roles.ts`: `CREATE_ROLE('TREASURY_AGENT', 1n)`, `ADD_WALLET(agent)`, `ADD_FUNCTION_TO_ROLE(TREASURY_AGENT, transfer, SIGN_META_REQUEST_AND_APPROVE, handler=REQUEST_AND_APPROVE_EXECUTION_SELECTOR)`, plus BROADCASTER `EXECUTE_META_REQUEST_AND_APPROVE` on transfer. Run `flowReadiness` before sending anything.
  5. **Allowed.** `04-allowed.ts`: the agent signs a transfer of ALLOWED and the broadcaster submits. COMPLETED.
  6. **Rejected.** `05-rejected.ts`: the agent signs a transfer of OTHER and gets `TargetNotWhitelisted`. Also try an agent-signed role batch and get `NoPermission`.
  7. **Optional hold.** `06-hold.ts`: grant TREASURY_AGENT `EXECUTE_TIME_DELAY_REQUEST` on a sensitive selector. The agent calls `executeWithTimeLock`, the record shows PENDING via `getPendingTransactions`, and the owner calls `cancelTimeLockExecution` (CANCELLED) or meta-approves.
- **Getting a mined reverted tx for the video.** viem/SDK writes may simulate first and throw before broadcasting, which yields a decoded revert but no explorer link. To capture an on-chain failed tx hash, send the encoded call with `walletClient.sendTransaction` and an explicit `gas`, skipping simulation. Showing the decoded `explainError` output next to it is a good complement.

### Gaps
- I did not confirm whether the GuardController/RuntimeRBAC write wrappers simulate before sending, or whether they expose a `simulationMode` knob like `BasicFactory` does.
- `RoleConfigActionType` / `GuardConfigActionType` enum export paths were not confirmed in `index.tsx` by grep. The docs import them from `@bloxchain/sdk`.

---

## 3. Can it run from a no-UI script, and from the bloxchain.app web UI?

### Takeaway
Yes on both counts. Everything is scriptable with viem keys, and there are no Bloxchain API keys. The Bloxchain Platform (bloxchain.app) is a free browser client with no sign-in. It can deploy accounts, manage roles, signers, permissions, gates and allowlists, and import or execute agent-signed `.bloxmeta.json` files. That makes it useful as the human reviewer console in the demo. However, parts of the Platform docs say it runs on Sepolia only.

### Cited Findings
- **No API keys.** "There are no Bloxchain API keys. The SDK uses viem clients and the caller's own keys." Free use needs no sign-in, and the account list lives in the browser. — [For AI agents](https://docs.bloxchain.app/developers/for-ai-agents.md)
- **Platform-to-chain mapping:**
  - Accounts > Deploy = BasicFactory mint.
  - Accounts > Import = nothing on chain.
  - Signers/Roles = RuntimeRBAC batches.
  - Policies > Actions/Manage permissions/Gates = RuntimeRBAC.
  - Policies > Allowlists = GuardController whitelists.
  - Approvals > Import signed file = submit a `.bloxmeta.json`.
  - Account links look like `https://bloxchain.app/workspace/<chainId>/<address>`.

  — [For AI agents](https://docs.bloxchain.app/developers/for-ai-agents.md)
- **Platform deploy flow.** The deploy dialog locks the network to the wallet's active chain and needs an EOA owner, 1–3 broadcasters (only the first is set on-chain at deploy), a recovery address and a 1–90 day timelock. A new account lands in the "Vault" state with "Setup needs attention". — [Platform: Deploy a smart account](https://docs.bloxchain.app/platform-guide/accounts/deploy.md)
- **Network support conflict.** "Limits and defaults" lists Supported network = "**Sepolia**, chain 11155111 — The network the Platform runs on today" ([Limits and defaults](https://docs.bloxchain.app/resources/limits-and-defaults.md)). That **conflicts** with "Supported networks", which lists all 16 networks (Base Sepolia, Arc testnet, etc.) as "Supported" in the on-device product ([Supported networks](https://docs.bloxchain.app/introduction/supported-networks.md)). The deploy guide is also written for Sepolia.

### Inferences
- **Setup speed.** The Platform UI could speed up role and allowlist setup, but each Platform edit is itself an owner-signed batch, and the scripted path is reproducible for the README. Recommendation: script everything, and use the Platform only as the human "review and broadcast" console and for screen-recording PENDING/CANCELLED items.
- **Base Sepolia check.** Before relying on the Platform with Base Sepolia, open `https://bloxchain.app/workspace/84532/<account>` after minting by script. This takes about 5 minutes. If it doesn't load, fall back to a tiny local reviewer CLI or page.

### Gaps
- bloxchain.app is a JavaScript SPA; WebFetch returned only the title. Base Sepolia support in the live Platform was not verified.

---

## 4. Docs quality, maturity signals, pitfalls, and which testnet is cheapest and most reliable

### Takeaway
Maturity signals are strong for a small team. The core is audited by Nethermind, CI is extensive, and docs are frequent and very candid. The ecosystem is small: 14 stars, 1 fork, essentially one main developer. The big pitfall is gas. On Sepolia (Glamsterdam) the mint uses about 76.7M gas with a 100M limit; on Base Sepolia it uses about 16.3M under the 2^24 cap. **Use Base Sepolia.** Arbitrum Sepolia and Robinhood testnet need raised gas overlays, and Arc testnet uses USDC as gas.

### Cited Findings
- **Repo activity.** Created 2025-03-15, last push 2026-12-04. 14 stars, 1 fork, 0 open issues. 100+ commits since 2026-11-01. Contributors: JaCoderX 1,085 commits, then ElectroCoderX 25, KeyMasterCS 15. Releases `sdk-v2.0.0/2.0.1/2.0.2` and `contracts-v2.0.0` all landed on 2026-12-02, after `sdk-v1.4.0` on 2026-11-05. — [GitHub repo](https://github.com/PracticalParticle/Bloxchain-Protocol) (gh API)
- **Release cadence.** npm history: 1.0.0 on 2026-06-03, 1.1.0 in Sep, 1.2.0 in Oct, 1.4.0 in Nov, 2.0.x on Dec 2. — [npm registry](https://registry.npmjs.org/@bloxchain%2Fsdk)
- **Audit scope.** Nethermind NM_0828 covers `contracts/core/`. It explicitly does *not* cover `contracts/account/` and `contracts/factory/` (BasicAccount and BasicFactory), the SDK, or examples. — [audits/README.md](https://github.com/PracticalParticle/Bloxchain-Protocol/blob/main/audits/README.md)
- **Tooling.** The repo has CodeQL, Scorecard, Slither/Mythril requirement sets, a large Foundry fuzz and invariant suite, release-please, and `AGENTS.md` / `.cursorrules` for coding agents. — [repo tree](https://github.com/PracticalParticle/Bloxchain-Protocol)
- **Agent-readable docs.** The docs are published with `llms.txt` and a GitBook MCP endpoint (`https://docs.bloxchain.app/~gitbook/mcp`), plus copy-paste "prompt templates" for coding agents. — [llms.txt](https://docs.bloxchain.app/llms.txt); [For AI agents](https://docs.bloxchain.app/developers/for-ai-agents.md)
- **Official addresses.** `official-deployed-addresses.json` (updated 2026-12-02), catalog `createx-v1.1.0`, uses the same address on every network:

  | Contract | Address |
  |---|---|
  | BasicFactory | `0xd0b7fb73518a6f02a06213c909ecb9f410c48da8` |
  | BasicAccount (template) | `0xcd82b509a099b69e612ebc8c20bbe9f900b17402` |
  | EngineBlox | `0x3500b5a7b73d691b32cec7bb7346dc16e78808a3` |
  | SecureOwnableDefinitions | `0x45daf8a1ad56f9d6095df38e562dddcdbc2652e7` |
  | RuntimeRBACDefinitions | `0xebf95ea80e5a5576f49b1458babbe5694e01c895` |
  | GuardControllerDefinitions | `0xc3978841885f8c6f7b408b7264c63842d66d0b2c` |

  — [official-deployed-addresses.json](https://github.com/PracticalParticle/Bloxchain-Protocol/blob/main/official-deployed-addresses.json)
- **Per-network mint gas.** The shared catalog default is `cloneBloxObserved 16,269,478` and `sendWithGasLimit 16,777,216` (2^24, EIP-7825 cap). Overlays:

  | Network | Observed mint gas | Send/max gas overlay |
  |---|---|---|
  | Sepolia (Glamsterdam) | 76,742,295 | 100M |
  | Arbitrum Sepolia | 16,704,615 (L1 posting floats 16.70–17.28M; 2^24 "fails intermittently") | 25M |
  | Robinhood testnet | 16,281,690 | 30M |
  | Base Sepolia, Optimism Sepolia, Arc testnet | no overlay (catalog default applies) | none |

  Arc testnet notes "Native gas is USDC". — [official-deployed-addresses.json](https://github.com/PracticalParticle/Bloxchain-Protocol/blob/main/official-deployed-addresses.json)
- **Mint must be a direct EOA call (M-1).** It fits the cap only as a direct EOA call (about 16.14M used, about 16.67M needed). A Safe, ERC-4337 account, forwarder or multicall in front fails with generic out-of-gas. Some public RPC gateways cap `eth_call` gas below the mint or reject large sends. — [getting-started.md §5](https://github.com/PracticalParticle/Bloxchain-Protocol/blob/main/docs/getting-started.md)
- **Funding a fresh clone.** Do not fund it with Solidity `transfer`/`send`; the 2,300 stipend fails on a cold proxy. — [getting-started.md §2](https://github.com/PracticalParticle/Bloxchain-Protocol/blob/main/docs/getting-started.md)
- **Other documented footguns:**
  - `createMetaTxParams` takes a deadline *duration*, not a timestamp.
  - Changing a grant needs REMOVE + ADD in one batch, or it reverts `ResourceAlreadyExists`.
  - Self-registered selectors must self-reference in `handlerForSelectors`, or it reverts `HandlerForSelectorMismatch`.

  — [getting-started.md §8](https://github.com/PracticalParticle/Bloxchain-Protocol/blob/main/docs/getting-started.md); [five-things](https://github.com/PracticalParticle/Bloxchain-Protocol/blob/main/docs/five-things-the-revert-will-teach-you.md)

### Inferences
- **Sepolia mint cost.** At 76.7M gas, a single Sepolia mint costs about 0.077 test ETH at 1 gwei, and several times that if Sepolia gas spikes. That is hard with rate-limited faucets. Base Sepolia (about 16.3M gas, no overlay, plentiful faucets, L2 fees) is the pragmatic choice. Optimism Sepolia is the backup. Avoid Arbitrum Sepolia (intermittent cap failures) and Arc testnet (USDC gas, less familiar faucet path) unless there is a reason.
- **Docs quality.** Docs are well above average for a small protocol and explicitly built for coding agents, which suits a Claude Code build. Point Claude Code at `llms.txt`, the `five-things` doc and `getting-started.md`. The inconsistencies (signMessage vs EIP-712, Sepolia-only vs 16 networks) show docs churn around the 2.0 release four days ago.
- **Version churn.** Contracts 2.0.0 and SDK 2.0.2 landed on 2026-12-02. Pin exact versions (`@bloxchain/sdk@2.0.2`, `@bloxchain/contracts@2.0.0`) to match the "latest public" qualification rule.

### Gaps
- Current Base Sepolia vs Sepolia gas prices and faucet limits were not measured in this session.
- The Nethermind PDF contents (findings severity) were not read.

---

## 5. Past hackathons with ParticleCS/Bloxchain prizes, and expected competition

### Takeaway
I found no public record of earlier ParticleCS/Bloxchain hackathon prizes or winners. This looks like a first or very early sponsor appearance, so there are no winner patterns to copy, and the field is probably thin.

### Cited Findings
- Web searches for "Bloxchain ParticleCS hackathon prize" and "ETHGlobal Bloxchain OR ParticleCS prize winners" returned nothing about Bloxchain. The only ParticleCS-adjacent hit was a Gitcoin "SandBlox" project page. Results about "Particle Network" refer to an unrelated company. — [Gitcoin SandBlox page](https://checker.gitcoin.co/public/project/show/sandblox); [Particle Network Zero2Hero (unrelated)](https://medium.com/particle-network/particle-network-proudly-supports-bnb-chains-zero2hero-hackathon-ef96d697201)
- The repo README already pitches "Agent with bounded rights: an agent key signs requests in a narrow role; people approve and submit", and warns that signed paths skip the time lock for automated signers. — [README.md](https://github.com/PracticalParticle/Bloxchain-Protocol/blob/main/README.md)

### Inferences
- **Competition level (speculative).** Low to moderate. The SDK has real learning overhead (three locks, two batch types, EIP-712 meta-tx), and qualification adds a FEEDBACK.md plus a Google Form, which filters out drive-by teams. Teams that ship a working allowed/rejected/held demo with explorer links and a clean multi-actor story are likely to place. Three of the slots pay ($1,000 / $500 / $250).
- **Judging focus (inferred from the brief and docs).** Judges (ParticleCS, Jacob Hanouna's workshop "Don't Hand Agents the Master Key") will likely reward:
  - (a) the agent holding a narrow custom role and never Owner or Broadcaster,
  - (b) separation of signer and broadcaster,
  - (c) a held request that a human cancels or approves,
  - (d) honest framing of what the whitelist does not bound,
  - (e) good FEEDBACK.md content. They are clearly hungry for builder feedback: the "five things" page exists because "an outside builder paid a transaction — or a day — to learn something".

### Gaps
- The ETHGlobal "Agentic Markets" prize page and the number of submissions were not checked. Also not found: whether ParticleCS sponsored other 2026 events (e.g., ETHGlobal Buenos Aires or Devconnect 2025 side events).

---

## 6. Fit with a Hedera-centric agent project, and the minimal slice that still qualifies convincingly

### Takeaway
Bloxchain cannot run on Hedera for this prize, because qualification requires an officially supported network with official addresses. The coherent story is a cross-chain one: the Hedera agent is the brain and economic actor on Hedera, and its EVM treasury or payout account on Base Sepolia is a Bloxchain governed Account. The agent can only propose or sign within its role, and a human (or a policy service as broadcaster) settles. The minimal convincing slice is one governed Account with an agent role, one allowed transfer, one rejected transfer, and ideally one held-then-cancelled request.

### Cited Findings
- **Network constraint.** Official networks are Sepolia, Base Sepolia, Optimism Sepolia, Arbitrum Sepolia, Arc testnet, Robinhood testnet, and 10 mainnets. "Custom EVM networks ... No official deployment is provided; you supply the contract addresses." — [Supported networks](https://docs.bloxchain.app/introduction/supported-networks.md)
- **Official stack requirements.** Cancun-level EVM (transient storage, MCOPY), the same library addresses everywhere, and a block or per-tx gas limit of at least about 16.7M ("A network whose block or per-transaction gas limit is below about 16.7M cannot mint even directly"). — [getting-started.md §5–6](https://github.com/PracticalParticle/Bloxchain-Protocol/blob/main/docs/getting-started.md)
- **Agent design rules.** The agent gets a requester-only custom role, never Owner, Broadcaster or Recovery. Its key lives in a secret store, never in prompts or logs. Signed files are bearer instruments with deadlines. — [Agent-assisted requests](https://docs.bloxchain.app/guides/agent-assisted-requests.md)
- **"Team treasury" guide.** A "Team treasury" guide exists and could serve as a design template. — [docs index llms.txt](https://docs.bloxchain.app/llms.txt)

### Inferences
- **One-story architecture:** "Hedera agent with a governed EVM treasury".
  - The agent runs its market or negotiation logic on Hedera (HCS topics, HTS payments, Hedera Agent Kit).
  - When it needs to pay out or spend on EVM, it signs a Bloxchain meta-tx as `TREASURY_AGENT` on a Base Sepolia BasicAccount.
  - A separate "settlement service" holds the Broadcaster key. It submits routine signed spends (whitelisted token, under an off-chain cap) and refuses large ones.
  - Large or sensitive spends go through `executeWithTimeLock` as PENDING. A human approves (owner meta-approve) or cancels from a small CLI or the Platform.
  - Optional glue: post each Bloxchain txId and outcome (COMPLETED/FAILED/CANCELLED) to an HCS topic, giving a Hedera-native audit trail of EVM governance. That ties the two bounties together without needing Bloxchain on Hedera.
- **Minimal qualifying slice (about 4–6 hours):**
  - Base Sepolia BasicAccount minted via `BasicFactory` (official address).
  - Roles: OWNER (human), BROADCASTER (settlement service), RECOVERY (cold address), TREASURY_AGENT (agent key, custom role).
  - One whitelisted mock ERC-20.
  - Allowed: an agent-signed transfer, COMPLETED.
  - Rejected: an agent-signed transfer of a non-whitelisted token (`TargetNotWhitelisted`), plus an agent attempt to edit roles (`NoPermission`).
  - README with addresses and explorer links, FEEDBACK.md, the form, and a 2–4 minute video.
- **Strong slice (+2–3 hours):** add the held-then-cancelled time-locked request and the HCS audit log, plus a tiny reviewer UI or the Platform import of a `.bloxmeta.json`.
- **Why skip "extend Account".** Extending the Account contract (e.g., a custom guarded function with an on-chain amount cap) would be the most impressive guardrail. But it adds Solidity, linking against four external libraries, deploying your own account, and the risk of not using the "official deployment". Skip it for a one-day build.

### Gaps
- Hedera EVM per-transaction gas limits and Cancun opcode support were not verified this session. My recollection is that Hedera caps gas per transaction at about 15M, which would make a BasicFactory-style mint impossible there anyway, but this is unverified. It doesn't matter for qualification, since Hedera is not an official network.

---

## 7. Estimated hours from zero to a governed-Account demo, and the biggest risks

### Takeaway
About 4–6 hours for the minimal allowed + rejected demo on Base Sepolia, and about 7–9 hours including the held/cancel flow, Hedera glue, video and write-up. With roughly 12 hours left and Hedera as the main build, Bloxchain is feasible only if one person owns it full-time from now. Most of the risk is in role/handler wiring and testnet RPC gas limits, not in the concepts.

### Cited Findings
- The docs openly list the traps that cost builders "a transaction — or a day": whitelist ≠ permission, self-reference, REMOVE + ADD, non-revocable grants, protected roles. — [five-things](https://github.com/PracticalParticle/Bloxchain-Protocol/blob/main/docs/five-things-the-revert-will-teach-you.md)
- `flowReadiness` "fails closed" and names every missing schema, whitelist or grant row before you send. — [five-things "Probe the flow"](https://github.com/PracticalParticle/Bloxchain-Protocol/blob/main/docs/five-things-the-revert-will-teach-you.md)
- On raised-gas networks, "the RPC is part of the path": some gateways cap `eth_call` gas or reject large sends. — [getting-started.md §5](https://github.com/PracticalParticle/Bloxchain-Protocol/blob/main/docs/getting-started.md)

### Inferences
- **Hour budget:**

  | Step | Estimate |
  |---|---|
  | Wallets (4 keys), Base Sepolia faucet, RPC, project scaffold with `@bloxchain/sdk@2.0.2` + `viem` + `@bloxchain/contracts@2.0.0` (ESM, Node ≥ 18.20.5) | 0.5 h |
  | Mint script, then verify with `assertOwnedAccount` and the explorer | 0.5–1 h |
  | Deploy 2 mock ERC-20s and fund the account | 0.5 h |
  | Guard batch + role batch (custom AGENT role) with `flowReadiness` debugging; the biggest unknown | 1–2 h |
  | Allowed and rejected scripts, explorer links, possibly forcing a mined failed tx | 0.5–1 h |
  | Optional: `executeWithTimeLock` hold → cancel or meta-approve (no public E2E example) | 1–2 h |
  | Hedera tie-in (HCS audit log or agent trigger) | 0.5–1 h |
  | README (architecture, setup, addresses, tx links), FEEDBACK.md, form, video segment | 1 h |

- **Biggest risks:**
  1. Role/handler wiring errors (`NoPermission`, `HandlerForSelectorMismatch`, `ConflictingMetaTxPermissions`) on custom roles, especially for the timelock path, which has no worked example.
  2. RPC or gas issues on the mint. Use `basicFactorySendGasLimit(network)`, a direct EOA call, and an RPC that accepts about 16.7M gas. Sepolia's 76.7M mint is a real cost risk, which is why Base Sepolia is recommended.
  3. Docs churn from the 2.0 release four days ago. Follow the walkthrough and the SDK source, not older examples that use `signMessage`.
  4. Getting a *mined* rejected tx (vs a simulation throw) for explorer links.
  5. The Platform UI may officially support only Sepolia.
  6. Split focus: every hour here comes out of the main Hedera build.
- **Decision heuristic vs Tachi.** If the team's Hedera agent already has a natural "treasury/payout" concept and one person can spend about 6 focused hours, ParticleCS is a good fit: a thematic match with the "governed agent" story, probably low competition, and docs designed for coding agents. If the team needs every hour on Hedera, or the Tachi integration is a smaller API call, Tachi is likely the cheaper bounty. (I did not research Tachi.)

### Gaps
- No hands-on test was run, so the hour estimates are judgment based on reading the docs and code, not measured.
- Base Sepolia RPC acceptance of a 16,777,216-gas send was not tested; public Base Sepolia RPC limits were not checked.
