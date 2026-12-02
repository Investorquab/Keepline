import { useEffect, useState } from "react";
import { IdentityCard } from "./components/IdentityCard";
import { LeashCard } from "./components/LeashCard";
import { AnalyticsCard } from "./components/AnalyticsCard";
import { BeneficiaryList } from "./components/BeneficiaryList";
import { FeedList } from "./components/FeedList";
import { SponsorModal } from "./components/SponsorModal";
import { readBlock, readBalances, type BalanceInfo } from "./lib/chain";
import { loadState, topup, freeze, type Loaded } from "./lib/api";
import { usd } from "./lib/format";

/** The app: a clean, functional control panel. No marketing - just the tool. */
export default function Dashboard() {
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [block, setBlock] = useState<bigint | null>(null);
  const [bal, setBal] = useState<BalanceInfo | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [freezing, setFreezing] = useState(false);
  const [sponsorId, setSponsorId] = useState<string | null>(null);

  async function refresh() {
    const l = await loadState();
    setLoaded(l);
    readBalances(l.state.agentWallet).then(setBal);
  }
  useEffect(() => {
    refresh();
    let alive = true;
    readBlock().then((b) => alive && setBlock(b));
    const iv = setInterval(() => readBlock().then((b) => alive && setBlock(b)), 30_000);
    return () => {
      alive = false;
      clearInterval(iv);
    };
  }, []);

  function flash(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 6000);
  }

  const state = loaded?.state;
  const source = loaded?.source;
  const canAct = source === "agent";

  async function onTopup(id: string) {
    setBusyId(id);
    const r = await topup(id);
    setBusyId(null);
    flash(r.ok ? `✓ ${(r.out ?? "").trim().split("\n").pop()}` : `✗ ${r.error ?? "top-up failed"}`);
    if (r.ok) refresh();
  }
  async function onFreeze() {
    setFreezing(true);
    const r = await freeze();
    setFreezing(false);
    flash(r.ok ? "🧊 Frozen. The agent can no longer top up anyone." : `✗ ${r.error ?? "freeze failed"}`);
    if (r.ok) refresh();
  }

  if (!state) return <div className="wrap" style={{ padding: 40, color: "var(--muted)" }}>Loading…</div>;

  const cap = Number(state.leash.capUsd);
  const remaining = Math.max(0, cap - Number(state.leash.spentUsd));
  const paid = state.feed.filter((e) => e.kind === "payment" && e.status === "confirmed");
  const avg = Number(state.runway?.avgTopupUsd ?? 0.5) || 0.5;
  const topupsLeft = bal ? Math.floor(bal.balanceUsd / avg) : null;
  const sponsorBen = sponsorId ? state.beneficiaries.find((b) => b.id === sponsorId) : undefined;
  const frozen = state.leash.status === "revoked";

  return (
    <div className="wrap app">
      <header className="appbar">
        <a className="appbar-brand" href="#" title="Keepline home">
          <span style={{ fontSize: 20 }}>🔗</span>
          <span>Keep<span style={{ color: "var(--lime-bright)" }}>line</span></span>
        </a>
        <div className="appbar-right">
          <span className="net-pill">
            <span className="dot live" /> Celo · 42220
            {block != null && <span style={{ color: "var(--mint)", fontWeight: 500 }}>#{block.toString()}</span>}
          </span>
          {bal && (
            <span className="net-pill" title="Agent wallet balance · runway">
              ${usd(bal.balanceUsd)}{topupsLeft != null && <span style={{ color: "var(--mint)" }}>· ~{topupsLeft} left</span>}
            </span>
          )}
          <button
            className="btn btn-danger"
            style={{ padding: "8px 14px", fontSize: 13 }}
            onClick={onFreeze}
            disabled={freezing || frozen || state.leash.status === "ungranted"}
          >
            {freezing ? <span className="spinner" /> : frozen ? "Frozen" : "🧊 Freeze everyone"}
          </button>
        </div>
      </header>

      {source !== "agent" && (
        <div className="hint" style={{ marginTop: 0, marginBottom: 16 }}>
          {source === "file"
            ? "Read-only view. To press Top up / Freeze live, run the agent (npm run serve) and open this app with ?agent=http://localhost:8787&token=…"
            : "Preview with demo data - run the agent and export real state to replace it."}
        </div>
      )}

      <div className="app-stats">
        <div className="stat"><div className="k">Beneficiaries</div><div className="v">{state.beneficiaries.length}</div><div className="s">people kept up</div></div>
        <div className="stat"><div className="k">Leash</div><div className="v" style={{ color: frozen ? "var(--danger)" : "var(--lime-bright)" }}>{frozen ? "Frozen" : state.leash.status === "ungranted" ? "-" : "Active"}</div><div className="s">${usd(cap)}/{state.leash.period}</div></div>
        <div className="stat"><div className="k">Remaining</div><div className="v">${usd(remaining)}</div><div className="s">this {state.leash.period}</div></div>
        <div className="stat"><div className="k">Delivered</div><div className="v">{paid.length || state.analytics?.count || 0}</div><div className="s">top-ups</div></div>
      </div>

      <div className="grid">
        <div className="col">
          <BeneficiaryList beneficiaries={state.beneficiaries} onTopup={onTopup} onSponsor={setSponsorId} busyId={busyId} canAct={canAct} />
          {state.analytics && state.analytics.count > 0 && <AnalyticsCard a={state.analytics} />}
        </div>
        <div className="col">
          <LeashCard leash={state.leash} onFreeze={onFreeze} freezing={freezing} />
          <IdentityCard state={state} />
        </div>
      </div>

      <div style={{ marginTop: 18 }}>
        <FeedList feed={state.feed} />
      </div>

      {sponsorBen && (
        <SponsorModal beneficiary={sponsorBen} agentWallet={state.agentWallet} onClose={() => setSponsorId(null)} />
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
