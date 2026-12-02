# Keepline — internal security audit

**Scope:** the Keepline repository. **Commit audited:** `3d6d1fb`, fixes at `dbf8805`. **Date:** 2026-12-02.
**Auditor:** internal (the build session). This is an *internally audited* report — no independent third party has reviewed it.
**Live targets:** none. Nothing is deployed yet, so no live attacks were performed. The live x402 payment leg (signing from the leashed session against AbaPay on mainnet) is an owner-run spike and had not been executed at audit time.

## Method
Attacker → fixer → attacker. Read the money and trust code first, mapped promises to attacks, proved each issue, fixed the root cause with a regression test, re-attacked. Multi-model review was skipped on budget; depth went to the money path instead.

## Threat model (summary)
- **Assets:** the agent's stablecoin balance (USDC/USDT/USAT on Celo), the session key on disk, the beneficiary list (phone/meter/smartcard numbers), the owner key.
- **Promises:** "rules in code decide money; a refusal always wins"; "cap / allowlist / expiry enforced on-chain"; "a hard MAX_USD guard"; "freeze everyone kills authority in one tx"; "the owner key never touches disk"; "secrets never committed".
- **Trust boundaries:** agent ↔ AbaPay (x402 402 response, payTo, price); dashboard ↔ agent API (serve.ts); agent ↔ local state files; owner ↔ session key.
- **Attackers:** a local webpage or process the operator's machine runs while the agent serves; a judge reading the public repo; a malicious or compromised AbaPay response.

## Findings
| ID | Severity | What was wrong | How shown | Fix | Commit | Re-verified |
| --- | --- | --- | --- | --- | --- | --- |
| F-1 | Medium | The agent API (`serve.ts`) bound all interfaces with CORS `*` and no auth → any local page/process could POST `/freeze` (DoS the agent) or `/topup/:id` (spend, bounded by the cap) | Code review + unit test of the access rule | Bind `127.0.0.1`; money actions require a shared `KEEPLINE_API_TOKEN` (refused until set); CORS reflected only to localhost origins | `dbf8805` | `test/security.test.ts` F-1 (4 assertions) |
| F-2 | Low | The in-code money gate recomputed the leash expiry as `now + ttl` each call, so `canPay` never refused on expiry — the "expiry" defence-in-depth was a no-op (the on-chain session still enforced it) | Unit test: an expired persisted leash was accepted before the fix | Persist the real session expiry/cap/period at grant (`leash-store`); `currentLeash` reads it | `dbf8805` | `test/security.test.ts` F-2 (2 assertions) |
| F-3 | Info (residual) | The hard `MAX_USD` guard and the gate use the *quoted* price; the amount AbaPay charges at settlement could differ (TOCTOU) | Reasoning | Accepted: the Altana session's on-chain spend cap, and `fetchWithX402`'s `checkSpendCap` (on by default), both bind the *signed* amount — an over-cap pay is refused at signing, not settled | — | covered by on-chain cap |

**Variant analysis.** F-2's root cause (a path/value resolved at module import instead of at call time) was found to also affect `leash-store`'s state-file path; fixed in the same commit. The sibling in `beneficiaries` had already been fixed in M1.

## Checks that passed
- **No command injection** in `serve.ts`: `execFile` (no shell) and the beneficiary id is constrained to `[a-z0-9-]`.
- **No plan-price spoof:** data/cable/education prices come from AbaPay's own variations list, never from the caller.
- **payTo is checked against the allowlist** before paying, and the Altana session's on-chain `calls` allowlist binds the recipient regardless of what the gate saw.
- **Leak sweep (working tree + full git history, all branches):** no private keys, mnemonics or `.env` secrets committed; only `OWNER_PRIVATE_KEY=0x…` placeholders in usage strings. `.gitignore` covers `private/`, every `.env*` (except `.env.example`), `wallet.json`, `beneficiaries.json`, `receipts.json`, `session.json`.
- **Owner key never on disk:** read from `OWNER_PRIVATE_KEY` in the environment only. `wallet.json` holds the *session* key (scoped by the on-chain leash, revocable in one tx) and is git-ignored.

## Not tested / residual risk
- The live signed x402 payment from the leashed session against AbaPay on mainnet (owner-run spike, pending funds) — the on-chain leash is enforced by Altana's account contract, not by this code.
- Third-party code: `@altananetwork/sdk`, `abapay-sdk`, AbaPay's service.
- No independent third-party audit.

## Re-run the audit's tests
```bash
npm test            # all unit + security regression tests
```
