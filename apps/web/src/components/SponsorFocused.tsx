import { useEffect, useState } from "react";
import { SponsorModal } from "./SponsorModal";
import { sponsorTarget } from "../lib/sponsor";
import { loadState, type Loaded } from "../lib/api";

/** The shareable sponsor page (?sponsor=<id>): a clean page anyone can open. */
export function SponsorFocused() {
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  useEffect(() => {
    loadState().then(setLoaded);
  }, []);

  const state = loaded?.state;
  const id = sponsorTarget();
  const ben = state?.beneficiaries.find((b) => b.id === id);

  return (
    <div className="wrap">
      <header className="appbar">
        <a className="appbar-brand" href="#">
          <span style={{ fontSize: 20 }}>🔗</span>
          <span>Keep<span style={{ color: "var(--lime-bright)" }}>line</span></span>
        </a>
        <a className="ghost-btn" href={location.pathname + "#app"}>Open the app →</a>
      </header>
      {!state ? (
        <div style={{ padding: 40, color: "var(--muted)" }}>Loading…</div>
      ) : ben ? (
        <SponsorModal beneficiary={ben} agentWallet={state.agentWallet} onClose={() => {}} focused />
      ) : (
        <div className="card" style={{ maxWidth: 440, margin: "20px auto" }}>That beneficiary wasn't found.</div>
      )}
      <footer className="foot">
        <div>Keepline · keeping the people you support topped up · Celo mainnet</div>
      </footer>
    </div>
  );
}
