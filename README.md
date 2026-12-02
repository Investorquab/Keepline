# Keepline

**Keep the people you support topped up — from an agent you can freeze in one tap.**

Keepline keeps your family's phones, your staff's lines and your shop's prepaid meter from ever running dry. You add the people you support — each with a bill type, an amount and a weekly schedule — and the agent tops them up automatically: airtime, data, electricity and cable, paying real bills through [AbaPay](https://agents.abapays.com) over [x402](https://x402.org). It acts only from a **revocable Altana session-key wallet** whose spend cap, contract allowlist and expiry are enforced on-chain — so you can leave it running and still cut it off in one transaction.

Built for **Agents Open for Business** (Celo × Loops House), **Track 4 — Altana Agent Wallets**. Runs on **Celo mainnet**.

**▶ Live: https://keepline-sable.vercel.app** · the app opens at [`/#app`](https://keepline-sable.vercel.app/#app)

![Keepline landing page](docs/screenshots/landing.png)
*The landing page. The app itself (a clean control panel) opens at `#app`:*

![Keepline app](docs/screenshots/app.png)
*The app: the live Altana leash (cap · allowlist · expiry), the people you keep topped up with "Top up now" / "Sponsor", spend analytics, the receipt feed with Celoscan links, and the "Freeze everyone" kill switch. Shown with demo data; real receipts appear after the first mainnet run.*

## Facts
| | |
| --- | --- |
| Network | Celo mainnet (chainId 42220) |
| Rail | AbaPay airtime/data/electricity/cable via x402 — no account, API key or KYC |
| Pay token | USDC (default), USDT or USAT — EIP-3009 "exact" over x402 |
| Wallet | Altana non-custodial smart agent wallet (`@altananetwork/sdk`) |
| Session key | spend cap + contract allowlist + expiry, enforced on-chain; revoke in one tx |
| Identity | ERC-8004 carried on the agent wallet |
| Attribution | ERC-8021 tag `celo_f5886810da35` on every tx Keepline broadcasts |
| Cost | ~7¢–$1 per top-up (₦100 MTN airtime = $0.0743, verified live) |
| Tests | 27 unit + security regression tests pass; 1 opt-in live quote. See [audit.md](audit.md) |
| Price verified | `POST agents.abapays.com/api/pay/x402` → 402, USDC on Celo, 2026-12-02 |

## Contents
- [Why](#why) · [What it does](#what-it-does) · [How it works](#how-it-works) · [Commands](#commands) · [Architecture](#architecture) · [Security](#security-and-privacy) · [Run it](#run-it-locally) · [Limitations](#limitations) · [Credits](#credits-and-licence)

## Why
In Nigeria and much of the world, people constantly top up *other* people: a parent's airtime, a child's data bundle, staff lines, the shop's prepaid electricity meter. Today that is a manual weekly chore — easy to forget until a line goes dead — or you hand a script your private key and hope. Keepline does it unattended **and** safely: the people you support each have a schedule, and the agent paying them holds only a leash you can revoke the moment you want to. AbaPay already pays these bills on Celo today; Keepline adds the beneficiaries, the schedule, and the on-chain leash that makes an always-on auto-payer safe.

## What it does
| | |
| --- | --- |
| **Beneficiaries** | Add the people you keep topped up — type, account (phone/meter/smartcard), amount or plan, and a weekly schedule. The heart of the product. |
| **Scheduled autopilot** | A recurring runner pays every beneficiary whose turn is due. Not threshold-based — carriers don't expose remaining balance. |
| **Pay via AbaPay (x402)** | The agent prices the bill, runs the money gate, and pays from the leashed session key. Returns a Celo tx + AbaPay status. |
| **The leash** | One command grants a session scoped to a USDC spend cap, an allowlist (AbaPay's payTo + the stablecoins) and an expiry — enforced on-chain. |
| **Freeze everyone** | One `revokeSession` transaction ends the agent's authority everywhere. |
| **Telegram control + alerts** | Control the agent from your phone — `/status`, `/topup`, `/freeze` — and get a receipt pushed after every top-up. Owner-chat only. |
| **Sponsor a line** | A shareable link + QR per beneficiary so family and friends can chip in USDC toward someone's top-ups. |
| **Balance + runway** | The agent reads its own stablecoin balance, shows how many top-ups remain, and auto-pauses before it runs dry. |
| **Per-beneficiary caps + analytics** | Each person can have their own spend cap on top of the global leash; a "Delivered" view totals spend per person and category. |
| **Dashboard** | Live leash, beneficiaries, a receipt feed with Celoscan links, "Top up now", "Sponsor" and "Freeze everyone". |

## How it works
```mermaid
sequenceDiagram
    actor Owner
    participant Agent as Keepline agent
    participant Leash as Altana session (on-chain)
    participant AbaPay as AbaPay x402
    Owner->>Leash: grant session (cap · allowlist · expiry) + approve USDC checker
    Note over Agent: a beneficiary's weekly turn is due
    Agent->>AbaPay: POST bill → 402 price (USDC on Celo)
    Agent->>Agent: money gate — cap · allowlist · expiry (a refusal wins)
    Agent->>Leash: sign x402 payment with the session key
    Leash-->>AbaPay: EIP-3009 authorization (spend cap enforced on-chain)
    AbaPay-->>Agent: Celo tx hash + status → airtime lands in seconds
    Owner->>Leash: Freeze everyone → revokeSession (one tx)
    Note over Agent: agent can no longer pay anyone
```
**Why it is safe.** The owner holds the admin key and never gives it to the agent. The agent holds only a session key bound on-chain to a spend cap, an allowlist and an expiry — it physically cannot pay outside them, and a `revokeSession` kills all authority in one transaction. Money decisions are made by rules in code (the money gate), never by a model, and a refusal always wins. The owner key is read from the environment and never touches disk.

## Commands
```bash
npm run wallet:create                 # create the Altana smart wallet (the XP-earning address)
npm run register:8004                 # ERC-8004 identity on the wallet
npm run grant:leash -- 10 week 30     # $10/week cap, 30-day expiry; approves the USDC x402 checker
npm run beneficiary -- add mum AIRTIME mtn 0803xxxxxxx 500 weekly --label "Mum's MTN" --cap 3
npm run beneficiary -- list
npm run topup -- mum                  # price → money gate → pay AbaPay from the leash
npm run run:scheduler                 # pay everyone whose turn is due (add --loop to keep running)
npm run revoke:leash                  # Freeze everyone (one tx)
npm run quote -- AIRTIME mtn 0803xxxxxxx 100   # read-only price, no key, no funds
npm run doctor                        # wallet, balances, runway, leash
npm run stats                         # total delivered, per person, per category
npm run sponsor-link -- mum <dashboardUrl>     # shareable sponsor link + agent wallet
npm run serve                         # the agent API behind the dashboard (needs KEEPLINE_API_TOKEN)
npm run bot                           # Telegram control + alerts (needs TELEGRAM_* in .env)
```

### Sponsor a line
Anyone can help keep a beneficiary topped up by sending USDC on Celo to the agent wallet. The dashboard's **Sponsor** button (and `?sponsor=<id>` link) shows a QR and an EIP-681 payment request:

![Sponsor a beneficiary](docs/screenshots/sponsor.png)

## Architecture
```mermaid
flowchart LR
    subgraph agent[Keepline agent — where the owner key lives]
      CLI[CLI / scheduler] --> gate[money gate]
      gate --> altana[Altana leash]
      gate --> abapay[AbaPay x402]
      CLI --> store[(beneficiaries · receipts · session)]
    end
    altana -->|session key| celo[(Celo mainnet)]
    abapay -->|x402 settle| celo
    serve[serve.ts API] --> CLI
    web[dashboard] -->|state.json / live| serve
    web -->|read-only| celo
```
- **`src/core`** — `config`, `altana` (leash: create/grant/pay/revoke/verify), `abapay` (bill + quote), `beneficiaries` (store + schedule), `decision` + `caps` (money gate + per-beneficiary caps), `balance` (runway), `analytics`, `notify`/`telegram` (alerts + bot), `leash-params`, `leash-store`, `state`, `tag` (ERC-8021), `receipts`, `api-guard`.
- **`scripts`** — the owner/agent commands above (wallet, leash, top-up, scheduler, bot, serve, stats, doctor, sponsor-link).
- **`apps/web`** — the static React dashboard (reads real state or the live agent).

## Security and privacy
- **Non-custodial.** The owner key is read from `OWNER_PRIVATE_KEY` in the environment and never written to disk. `wallet.json` holds only the *session* key — scoped by the on-chain leash and revocable in one tx — and is git-ignored.
- **On-chain limits.** The spend cap, allowlist and expiry are enforced by the Altana account contract, not just by our code. `fetchWithX402` also checks the session's spend cap before signing.
- **Rules decide money.** The money gate refuses over-cap, non-allowlisted or expired payments before anything is signed; a refusal always wins.
- **The agent API** (`serve.ts`) binds `127.0.0.1`, requires a shared token for money actions, and restricts CORS to localhost (see audit F-1).
- **Internally audited.** Two findings fixed with regression tests — see [audit.md](audit.md). No independent third-party audit.
- Beneficiary numbers and receipts are local state (git-ignored); nothing private is committed.

## Run it locally
Requirements: Node ≥ 20.6.
```bash
npm install
```
Try the read-only price (no key, no funds):
```bash
npm run quote -- AIRTIME mtn 08031234567 100
```
Run the tests:
```bash
npm test
```
To run the paying agent, set `OWNER_PRIVATE_KEY` in `.env` (see `.env.example`) and fund the Altana wallet with a few dollars of USDC on Celo, then use the [commands](#commands) above. The owner key stays on your machine.

## Deploy
Keepline is a **static dashboard** + a **backend agent**, hosted separately:
- **Dashboard** → Vercel (or any static host). The repo's `vercel.json` builds `apps/web`; a connected Vercel project deploys on every push. No secrets.
- **Agent** → your own VPS (never Vercel — it holds the owner key). It runs the scheduler (the unattended autopilot), the `serve` API behind the dashboard buttons, and the optional Telegram bot.

Full operator guide — services, HTTPS reverse proxy, restore, key-leak response: **[deploy/README.md](deploy/README.md)**.

## Limitations
- The live signed x402 payment from the leashed session is an owner-run step (needs funds); the read-only price path and all logic are verified here.
- AbaPay settles x402 payments via its facilitator, so those settlement transactions are broadcast by the facilitator, not by us — the ERC-8021 tag can only be appended to transactions Keepline broadcasts itself (wallet create, session grant/revoke, ERC-8004 register).
- AbaPay offers the EIP-3009 "exact" scheme, which from a smart-account session is reliable with Circle USDC; USDC is the default pay token.
- Coverage is AbaPay's (Nigerian airtime/data/electricity/cable); no FX conversion, no threshold top-ups, Celo-only.

## Credits and licence
- Reuses the Altana leash, ERC-8021 tagger, ERC-8004 module, money gate and dashboard shell from the author's [BillLeash](https://github.com/Investorquab/BillLeash).
- [`@altananetwork/sdk`](https://www.npmjs.com/package/@altananetwork/sdk) (session-key wallets), [`abapay-sdk`](https://www.npmjs.com/package/abapay-sdk) (MIT), [`@celo/attribution-tags`](https://www.npmjs.com/package/@celo/attribution-tags), [viem](https://viem.sh), [React](https://react.dev) + [Vite](https://vite.dev).
- AI usage: see [AI_USAGE.md](AI_USAGE.md). Licence: [MIT](LICENSE).
