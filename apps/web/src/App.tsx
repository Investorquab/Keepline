import { useEffect, useState } from "react";
import { Wordmark } from "./components/BrandMark";
import { IdentityCard } from "./components/IdentityCard";
import { LeashCard } from "./components/LeashCard";
import { AnalyticsCard } from "./components/AnalyticsCard";
import { BeneficiaryList } from "./components/BeneficiaryList";
import { FeedList } from "./components/FeedList";
import { SponsorModal } from "./components/SponsorModal";
import { sponsorTarget } from "./lib/sponsor";
import { BRAND } from "./data/config";
import { readBlock } from "./lib/chain";
import { loadState, topup, freeze, type Loaded } from "./lib/api";
import { usd } from "./lib/format";

export default function App() {
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [block, setBlock] = useState<bigint | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [freezing, setFreezing] = useState(false);
  const [sponsorId, setSponsorId] = useState<string | null>(sponsorTarget());

  async function refresh() {
    setLoaded(await loadState());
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
  const sponsorBen = sponsorId ? state.beneficiaries.find((b) => b.id === sponsorId) : undefined;
  const focusedSponsor = sponsorTarget() != null && sponsorBen;

  // Shareable focused sponsor page (?sponsor=mum): a clean page anyone can open.
  if (focusedSponsor && sponsorBen) {
    return (
      <div className="wrap">
        <header className="topbar">
          <Wordmark />
          <a className="ghost-btn" href={location.pathname}>
            ← dashboard
          </a>
        </header>
        <SponsorModal beneficiary={sponsorBen} agentWallet={state.agentWallet} onClose={() => {}} focused />
        <footer className="foot">
          <div>Keepline · keeping the people you support topped up · Celo mainnet</div>
        </footer>
      </div>
    );
  }

  return (
    <div className="wrap">
      <header className="topbar">
        <Wordmark />
        <div className="topbar-right">
          <span className="net-pill">
            <span className="dot live" /> Celo mainnet · 42220
            {block != null && <span style={{ color: "var(--mint)", fontWeight: 500 }}>· #{block.toString()}</span>}
          </span>
          <a className="ghost-btn" href={BRAND.repo} target="_blank" rel="noreferrer">
            GitHub ↗
          </a>
        </div>
      </header>

      <section className="hero">
        <div>
          <h1>Keep the people you support topped up — from an agent you can freeze in one tap.</h1>
          <p>
            Keepline tops up your family's phones, your staff's lines and your shop's prepaid meter automatically —
            airtime, data, electricity and cable — paying real bills via <strong>AbaPay (x402 on Celo)</strong>,
            acting only from a <strong>revocable Altana session key</strong> whose spend cap, allowlist and expiry
            are enforced on-chain. Every transaction it broadcasts carries an ERC-8021 attribution tag.
          </p>
          {source !== "agent" && (
            <div className="hint">
              {source === "file"
                ? "Read-only view of the latest exported state. To press Top up / Freeze live, run the agent (npm run serve) and open with ?agent=http://localhost:8787."
                : "Preview with demo data. Run the agent and export real state to replace this."}
            </div>
          )}
          <div className="hero-cta">
            {state.beneficiaries[0] && (
              <button className="btn btn-sponsor btn-lg" onClick={() => setSponsorId(state.beneficiaries[0].id)}>
                💚 Sponsor a line
              </button>
            )}
            <a className="btn btn-outline btn-lg" href={BRAND.repo} target="_blank" rel="noreferrer">
              View the code ↗
            </a>
          </div>
        </div>
        <div className="hero-stats">
          <div className="stat">
            <div className="k">Beneficiaries</div>
            <div className="v">{state.beneficiaries.length}</div>
            <div className="s">people kept up</div>
          </div>
          <div className="stat">
            <div className="k">Leash</div>
            <div className="v" style={{ color: state.leash.status === "revoked" ? "var(--danger)" : "var(--lime-bright)" }}>
              {state.leash.status === "revoked" ? "Frozen" : state.leash.status === "ungranted" ? "—" : "Active"}
            </div>
            <div className="s">${usd(cap)}/{state.leash.period} cap</div>
          </div>
          <div className="stat">
            <div className="k">Remaining this {state.leash.period}</div>
            <div className="v">${usd(remaining)}</div>
            <div className="s">${usd(state.leash.spentUsd)} spent</div>
          </div>
          <div className="stat">
            <div className="k">Top-ups delivered</div>
            <div className="v">{paid.length}</div>
            <div className="s">on-chain receipts</div>
          </div>
        </div>
      </section>

      <div className="grid">
        <div className="col">
          <IdentityCard state={state} />
          <BeneficiaryList beneficiaries={state.beneficiaries} onTopup={onTopup} onSponsor={setSponsorId} busyId={busyId} canAct={canAct} />
        </div>
        <div className="col">
          <LeashCard leash={state.leash} onFreeze={onFreeze} freezing={freezing} />
          {state.analytics && state.analytics.count > 0 && <AnalyticsCard a={state.analytics} />}
        </div>
      </div>

      <div style={{ marginTop: 18 }}>
        <FeedList feed={state.feed} />
      </div>

      <footer className="foot">
        <div className="chips">
          <span className="chip">Celo mainnet only</span>
          <span className="chip">Non-custodial</span>
          <span className="chip">Rules in code decide money</span>
          <span className="chip">A refusal always wins</span>
        </div>
        <div>Built for Agents Open for Business (Celo × Loops House) · Track 4 — Altana Agent Wallets</div>
      </footer>

      {sponsorBen && !focusedSponsor && (
        <SponsorModal beneficiary={sponsorBen} agentWallet={state.agentWallet} onClose={() => setSponsorId(null)} />
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
