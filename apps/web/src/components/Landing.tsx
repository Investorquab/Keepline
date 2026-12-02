import { Wordmark } from "./BrandMark";
import { BRAND } from "../data/config";

function openApp() {
  location.hash = "app";
}

const FEATURES = [
  { icon: "👪", title: "Beneficiaries", body: "Add the people you support — a phone, a meter, a smartcard — each with a bill type, an amount and a weekly schedule." },
  { icon: "🔁", title: "Scheduled autopilot", body: "The agent tops everyone up on their schedule, unattended. No weekly chore, no forgotten lines." },
  { icon: "🔗", title: "The Altana leash", body: "The agent pays only from a session key capped, allow-listed and time-boxed on-chain. It can't spend outside its leash." },
  { icon: "🧊", title: "Freeze everyone", body: "One transaction from your owner key revokes the agent's authority everywhere. A refusal always wins." },
  { icon: "💚", title: "Sponsor a line", body: "Share a link so family and friends can chip in USDC toward someone's top-ups, with a scannable QR." },
  { icon: "📊", title: "Receipts & runway", body: "Every top-up is a real Celo transaction with a Celoscan link, and the agent auto-pauses before it runs dry." },
];

const STEPS = [
  { n: "1", title: "Add the people you support", body: "Mum's airtime, the kids' data, staff lines, the shop's prepaid meter — each with a weekly amount." },
  { n: "2", title: "Grant the leash", body: "One command gives the agent a session key with a spend cap, an allowlist and an expiry, enforced on-chain." },
  { n: "3", title: "It keeps them topped up", body: "The agent pays real bills via AbaPay (x402 on Celo). You watch the receipts — and freeze everyone in one tap." },
];

export function Landing() {
  return (
    <div className="landing">
      <header className="lp-nav">
        <Wordmark />
        <div className="lp-nav-right">
          <a className="ghost-btn" href={BRAND.repo} target="_blank" rel="noreferrer">GitHub ↗</a>
          <button className="btn btn-primary" onClick={openApp}>Open the app →</button>
        </div>
      </header>

      <section className="lp-hero">
        <div className="lp-hero-copy">
          <span className="lp-eyebrow">Celo × Loops House · Altana Agent Wallets</span>
          <h1>Keep the people you support topped up — from an agent you can freeze in one tap.</h1>
          <p>
            Keepline keeps your family's phones, your staff's lines and your shop's prepaid meter from running dry —
            airtime, data, electricity and cable — paying real bills automatically. The agent acts only from a
            revocable Altana session key, so you can leave it running and still cut it off in one transaction.
          </p>
          <div className="lp-cta">
            <button className="btn btn-primary btn-lg" onClick={openApp}>Open the app →</button>
            <a className="btn btn-outline btn-lg" href={BRAND.repo} target="_blank" rel="noreferrer">View the code</a>
          </div>
          <div className="lp-trust">
            <span>● Celo mainnet</span>
            <span>● Non-custodial</span>
            <span>● Rules in code decide money</span>
          </div>
        </div>

        {/* A clean in-product preview, built in CSS (no marketing screenshot). */}
        <div className="lp-preview" aria-hidden>
          <div className="lp-prev-head">
            <span>🔗 The leash</span>
            <span className="badge badge-ok"><span className="dot" /> active</span>
          </div>
          <div className="lp-prev-cap">$10.00<span> USDC / week</span></div>
          <div className="meter"><span style={{ width: "23%" }} /></div>
          <div className="leash-sub"><span>$2.29 spent</span><span>$7.71 left</span></div>
          <div className="lp-prev-row"><span>📞 Mum's MTN line</span><span className="lp-pill">weekly</span></div>
          <div className="lp-prev-row"><span>⚡ Shop prepaid meter</span><span className="lp-pill">weekly</span></div>
          <div className="lp-prev-row"><span>📶 Kemi's data</span><span className="lp-pill">weekly</span></div>
          <div className="lp-prev-freeze">🧊 Freeze everyone</div>
        </div>
      </section>

      <section className="lp-section">
        <h2>The weekly top-up chore — handled, safely</h2>
        <p className="lp-lead">
          Across Nigeria and much of the world, people top up <em>other</em> people every week. Today that's a manual
          task you forget until a line goes dead — or you hand a script your private key and hope. Keepline does it
          unattended, under a leash you control.
        </p>
        <div className="lp-steps">
          {STEPS.map((s) => (
            <div className="lp-step" key={s.n}>
              <div className="lp-step-n">{s.n}</div>
              <h3>{s.title}</h3>
              <p>{s.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="lp-section">
        <h2>Everything it does</h2>
        <div className="lp-features">
          {FEATURES.map((f) => (
            <div className="lp-feature" key={f.title}>
              <div className="lp-feature-ic">{f.icon}</div>
              <h3>{f.title}</h3>
              <p>{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="lp-band">
        <h2>Leave it running. Cut it off any time.</h2>
        <p>Real top-ups on Celo mainnet, under a cap you set and can revoke in one transaction.</p>
        <button className="btn btn-primary btn-lg" onClick={openApp}>Open the app →</button>
      </section>

      <footer className="foot">
        <div className="chips">
          <span className="chip">Celo mainnet only</span>
          <span className="chip">Non-custodial</span>
          <span className="chip">A refusal always wins</span>
        </div>
        <div>Built for Agents Open for Business (Celo × Loops House) · Track 4 — Altana Agent Wallets</div>
      </footer>
    </div>
  );
}
