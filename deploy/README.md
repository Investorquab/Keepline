# Deploying Keepline

Keepline has two halves:

| Part | What it is | Where it runs |
| --- | --- | --- |
| **Dashboard** (`apps/web`) | Static React site — landing page + app. No secrets. | Vercel (or any static host) |
| **Agent** (`scripts/`) | The backend: the scheduler (unattended top-ups), the `serve` API behind the dashboard buttons, and the optional Telegram bot. Holds the owner key. | **Your VPS** (never Vercel) |

The owner key must stay where you control it, so the agent runs on your own server. The dashboard is static and safe to host publicly; its "Top up" / "Freeze" buttons call the agent's `serve` API.

---

## 1. Dashboard → Vercel
The repo has a `vercel.json` that builds `apps/web`. With the GitHub repo connected to Vercel, every push to `main` deploys automatically. If you set it up by hand instead, the only setting that matters is **Build & Output**:
- Install: `npm --prefix apps/web install`
- Build: `npm --prefix apps/web run build`
- Output directory: `apps/web/dist`

No environment variables are needed for the dashboard. It shows a demo preview until it can reach a running agent (open it as `…/#app?agent=https://<your-agent-host>&token=<token>`).

## 2. Agent → your VPS

### First deploy
```bash
# Node 20.6+ required
git clone https://github.com/Investorquab/Keepline.git && cd Keepline
npm install
cp .env.example .env
# edit .env: OWNER_PRIVATE_KEY, TOKEN=USDC, MAX_USD, KEEPLINE_API_TOKEN (random),
#            KEEPLINE_ALLOWED_ORIGIN=https://<your-vercel-url>
```

Set up the wallet and leash once (these are the on-chain steps):
```bash
npm run wallet:create        # prints the agent address — put it in .env (AGENT_WALLET) and config/event.json
# fund that address with ~$5–10 USDC on Celo
npm run register:8004        # ERC-8004 identity
npm run grant:leash -- 10 week 30
npm run beneficiary -- add mum AIRTIME mtn 0803xxxxxxx 500 weekly --cap 3
npm run topup -- mum         # first real top-up (sanity check)
```

### Run it as a service
Keep the scheduler (the autopilot) and the API running. With **pm2**:
```bash
npm i -g pm2
pm2 start npm --name keepline-scheduler -- run run:scheduler -- --loop
pm2 start npm --name keepline-api       -- run serve
pm2 start npm --name keepline-bot       -- run bot      # optional (needs TELEGRAM_* in .env)
pm2 save && pm2 startup
```
Or **systemd** — one unit per command, `WorkingDirectory=/path/to/Keepline`, `EnvironmentFile=/path/to/Keepline/.env`, `ExecStart=/usr/bin/npm run <script>`, `Restart=always`.

### Expose the API over HTTPS (so the hosted dashboard can reach it)
`serve` listens on `127.0.0.1:8787`. Put a TLS reverse proxy in front. With **Caddy**:
```
agent.yourdomain.com {
    reverse_proxy 127.0.0.1:8787
}
```
Then open the dashboard as `https://<your-vercel-url>/#app?agent=https://agent.yourdomain.com&token=<KEEPLINE_API_TOKEN>`.
The agent only accepts money actions with the token, and only answers CORS to `KEEPLINE_ALLOWED_ORIGIN`.

## Day to day
- Add/remove people: `npm run beneficiary -- …`
- Health: `npm run doctor` · spend: `npm run stats`
- Freeze everyone: `npm run revoke:leash` (or the dashboard / Telegram)
- Re-grant after a freeze: `npm run grant:leash -- 10 week 30`
- Keep the agent wallet funded — the scheduler auto-pauses below `KEEPLINE_LOW_BALANCE_USD`.

## Restore / move servers
State is in `wallet.json`, `beneficiaries.json`, `receipts.json` (git-ignored). Copy them to the new server with `.env`, or re-run `wallet:create` + `grant:leash` for a fresh session key. The on-chain leash and identity live on Celo, not on the box.

## If a key leaks
Revoke the session immediately (`npm run revoke:leash`), move funds out of the agent wallet, rotate `OWNER_PRIVATE_KEY`, and re-grant a new leash. Never commit `.env`, `wallet.json`, or any key.
