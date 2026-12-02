# How AI was used to build Keepline

Keepline was built by one developer working with **Claude Code** in a cloud session. This file says plainly who did what, so judges and users can weigh the work.

## The split

**The developer decided:**
- the product, its value proposition and the locked feature list (beneficiaries + scheduled autopilot + the Altana leash + "Freeze everyone");
- the name (**Keepline**) and the wallet strategy (a fresh Altana smart wallet as the agent; the existing EOA kept as the owner/admin key);
- the working rules (testing, repository standards, privacy, no keys in the session);
- every account, the funding of the agent wallet, and every push and deploy.

**Claude Code did, under those rules:**
- **Research / feasibility.** Verified before building: the Altana SDK surface (`fetchWithX402`, `signX402Payment`, `createWallet`/`grantSession`/`revokeSession`, ERC-8004, ERC-8021), that AbaPay's x402 endpoint is live on Celo mainnet (a real 402 price was read back read-only), and that USDC is the correct pay token for an EIP-3009 smart-account session. Evidence in `private/evidence/spikes.md`.
- **Core engine.** The Altana leash, AbaPay bill builder + read-only quote, beneficiaries store + scheduler, the money gate, ERC-8021 tagging and receipts - reusing the author's BillLeash code where it applied. Covered by unit tests.
- **Agent CLI.** create-wallet, grant-leash, topup-now, revoke-leash, beneficiary, run-scheduler, register-8004, serve.
- **Dashboard.** A static React dashboard driven by real state, with the leash, beneficiaries, receipt feed and the "Freeze everyone" kill switch.
- **Breaking it.** An internal attack audit of the money path: two findings fixed with regression tests (`audit.md`).

## How the AI's work was checked
- Nothing counted as done without evidence (tests, a real 402 response, a rendered dashboard screenshot); the audit keeps its findings.
- Every commit passed typecheck, the test suite and the production build first.
- Claims in this repo (prices, the x402 scheme, the SDK surface) were checked against the live system and the SDK's own type declarations, not assumed.
- The developer approved the plan and each decision (name, wallet, scope).

## What AI did not do
- Held no keys of value. The owner private key was never requested, pasted into the session, or written to disk - the live signing steps run on the developer's own machine.
- Never saw production secrets.
- Did not create the GitHub repository credentials, deploy, or make the first real on-chain payment without the developer.
