import { useState } from "react";
import type { DashboardState } from "../data/types";
import { explorerAddr } from "../data/config";
import { shortAddr, expiryCountdown, usd } from "../lib/format";

/** The live Altana leash: cap, allowlist, expiry — with the "Freeze everyone" kill switch. */
export function LeashCard({
  leash,
  onFreeze,
  freezing,
}: {
  leash: DashboardState["leash"];
  onFreeze: () => void;
  freezing: boolean;
}) {
  const [confirm, setConfirm] = useState(false);
  const cap = Number(leash.capUsd);
  const spent = Number(leash.spentUsd);
  const remaining = Math.max(0, cap - spent);
  const pct = cap > 0 ? Math.min(100, (spent / cap) * 100) : 0;
  const hot = pct > 70;
  const exp = expiryCountdown(leash.expiry);
  const revoked = leash.status === "revoked";
  const ungranted = leash.status === "ungranted";

  return (
    <div className="card">
      <div className="card-head">
        <span className="card-title">🔗 The leash (Altana session key)</span>
        {revoked ? (
          <span className="badge badge-revoked">● frozen</span>
        ) : ungranted ? (
          <span className="badge badge-cached">not granted yet</span>
        ) : (
          <span className="badge badge-ok">
            <span className="dot live" /> active · enforced on-chain
          </span>
        )}
      </div>

      <div className="leash-cap">
        <span className="big">${usd(cap)}</span>
        <span className="unit">USDC / {leash.period}</span>
      </div>
      <div className={`meter ${hot ? "hot" : ""}`}>
        <span style={{ width: `${pct}%` }} />
      </div>
      <div className="leash-sub">
        <span>${usd(spent)} spent</span>
        <span>${usd(remaining)} remaining</span>
      </div>

      <div className="kv" style={{ marginTop: 12 }}>
        <span className="k">expires</span>
        <span className="v">{exp.expired ? "expired" : `in ${exp.text}`}</span>
      </div>
      <div className="kv">
        <span className="k">spend token</span>
        <span className="v">USDC (6 dp)</span>
      </div>

      <div style={{ fontSize: 12, color: "var(--muted)", margin: "14px 0 7px", fontWeight: 600 }}>
        Contract allowlist — the only addresses the agent may touch
      </div>
      <div className="allow-list">
        {leash.allowlist.map((a) => (
          <div className="allow-row" key={a.address}>
            <a className="label mono" href={explorerAddr(a.address)} target="_blank" rel="noreferrer">
              {a.label} · {shortAddr(a.address, 6, 4)} ↗
            </a>
            <span className="kind">{a.kind}</span>
          </div>
        ))}
      </div>

      {revoked ? (
        <div className="revoked-banner">⛔ EVERYONE FROZEN — the agent can no longer top up anyone.</div>
      ) : (
        <div className="revoke-zone">
          <h4>Freeze everyone</h4>
          <p>
            One transaction from the owner key ends the agent's authority everywhere — no beneficiary can be
            topped up again until you re-grant. A refusal always wins.
          </p>
          {!confirm ? (
            <button
              className="btn btn-danger btn-lg"
              style={{ width: "100%" }}
              onClick={() => setConfirm(true)}
              disabled={ungranted}
              title={ungranted ? "Grant a leash first" : undefined}
            >
              🧊 Freeze everyone
            </button>
          ) : (
            <div className="modal-actions">
              <button className="btn btn-outline" onClick={() => setConfirm(false)} disabled={freezing}>
                Cancel
              </button>
              <button className="btn btn-danger" onClick={onFreeze} disabled={freezing}>
                {freezing ? <span className="spinner" /> : "Confirm freeze"}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
