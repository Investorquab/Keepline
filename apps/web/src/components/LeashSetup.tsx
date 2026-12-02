import { useState } from "react";
import { grantLeash, revokeLeash, savedLeash, allowlist, type SavedLeash } from "../lib/leash";
import { explorerAddr, explorerTx } from "../data/config";
import { shortAddr, expiryCountdown, usd } from "../lib/format";

const ALLOW_LABELS: Record<string, string> = {
  "0x5df8aE2B963165b735B18Ca86B1ea448d2AA032C": "AbaPay (bills)",
  "0xcebA9300f2b948710d2653dD7B07f33A8B32118C": "USDC",
  "0x48065fbBE25f71C9282ddf5e1cD6D6A887483D5e": "USDT",
  "0xD2ab3C9A02DBBAB236BfEC45D1d755DF4267F771": "USAT",
};

/** Grant / show / revoke the user's leash. Granting is the wallet's first on-chain action. */
export function LeashSetup() {
  const [leash, setLeash] = useState<SavedLeash | null>(savedLeash());
  const [cap, setCap] = useState("5");
  const [weeks, setWeeks] = useState("4");
  const [busy, setBusy] = useState<"grant" | "revoke" | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function onGrant() {
    setBusy("grant"); setError(null);
    try {
      const l = await grantLeash(cap, "week", Math.max(1, Number(weeks)) * 7);
      setLeash(l);
    } catch (e: any) {
      setError(friendly(e));
    } finally { setBusy(null); }
  }
  async function onRevoke() {
    setBusy("revoke"); setError(null);
    try {
      await revokeLeash();
      setLeash(null);
    } catch (e: any) {
      setError(friendly(e));
    } finally { setBusy(null); }
  }

  if (leash) {
    const exp = expiryCountdown(leash.expirySec);
    return (
      <div className="card">
        <div className="card-head">
          <span className="card-title">🔗 Your leash</span>
          <span className="badge badge-ok"><span className="dot live" /> active · on-chain</span>
        </div>
        <div className="leash-cap"><span className="big">${usd(leash.capUsd)}</span><span className="unit">USDC / {leash.period}</span></div>
        <div className="kv"><span className="k">expires</span><span className="v">{exp.expired ? "expired" : `in ${exp.text}`}</span></div>
        {leash.txHash && <div className="kv"><span className="k">grant tx</span><span className="v"><a href={explorerTx(leash.txHash)} target="_blank" rel="noreferrer">{shortAddr(leash.txHash, 8, 6)} ↗</a></span></div>}
        <div style={{ fontSize: 12, color: "var(--muted)", margin: "12px 0 7px", fontWeight: 600 }}>Allowlist - all the agent may touch</div>
        <div className="allow-list">
          {allowlist().map((a) => (
            <div className="allow-row" key={a}>
              <a className="label mono" href={explorerAddr(a)} target="_blank" rel="noreferrer">{ALLOW_LABELS[a] ?? "contract"} · {shortAddr(a, 6, 4)} ↗</a>
            </div>
          ))}
        </div>
        {error && <div className="gate no" style={{ marginTop: 12 }}>⚠ {error}</div>}
        <div className="revoke-zone">
          <h4>Freeze everyone</h4>
          <p>One passkey-signed transaction ends the agent's authority. A refusal always wins.</p>
          <button className="btn btn-danger btn-lg" style={{ width: "100%" }} onClick={onRevoke} disabled={!!busy}>
            {busy === "revoke" ? <span className="spinner" /> : "🧊 Freeze (revoke the leash)"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="card">
      <div className="card-head"><span className="card-title">② Grant your leash</span></div>
      <p style={{ color: "var(--mint)", fontSize: 13.5, margin: "0 0 14px", lineHeight: 1.5 }}>
        Set the most the agent may spend, and for how long. It's enforced on-chain - the agent can never exceed it,
        and you can freeze it anytime. This first action also activates your wallet on-chain.
      </p>
      <div style={{ display: "flex", gap: 10, marginBottom: 14 }}>
        <div className="field" style={{ flex: 1, marginBottom: 0 }}>
          <label>Cap (USDC)</label>
          <input value={cap} onChange={(e) => setCap(e.target.value)} inputMode="decimal" />
        </div>
        <div className="field" style={{ flex: 1, marginBottom: 0 }}>
          <label>per week, for (weeks)</label>
          <input value={weeks} onChange={(e) => setWeeks(e.target.value)} inputMode="numeric" />
        </div>
      </div>
      {error && <div className="gate no" style={{ marginBottom: 12 }}>⚠ {error}</div>}
      <button className="btn btn-primary btn-lg" style={{ width: "100%" }} onClick={onGrant} disabled={!!busy}>
        {busy === "grant" ? <span className="spinner" /> : "🔗 Grant the leash"}
      </button>
      <p className="onboard-fine" style={{ marginTop: 10 }}>
        Signs with your passkey. The relay fee is paid from your wallet in a token it holds (USDC or CELO).
      </p>
    </div>
  );
}

function friendly(e: any): string {
  const m = String(e?.message ?? e);
  if (/NotAllowed|aborted|cancel/i.test(m)) return "Passkey prompt was dismissed. Try again and approve it.";
  if (/insufficient|fee|balance/i.test(m)) return "The relay couldn't take its fee - make sure the wallet holds a little USDC or CELO, then retry.";
  return m.slice(0, 220);
}
