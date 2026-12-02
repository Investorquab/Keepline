import { useState } from "react";
import { createWallet, unlockWallet, savedAddress } from "../lib/wallet";

/** Onboarding: create a non-custodial passkey wallet in the browser, or unlock one. */
export function Onboard({ onReady }: { onReady: () => void }) {
  const [busy, setBusy] = useState<"create" | "unlock" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const hasSaved = !!savedAddress();

  async function doCreate() {
    setBusy("create");
    setError(null);
    try {
      await createWallet("Keepline");
      onReady();
    } catch (e: any) {
      setError(friendly(e));
    } finally {
      setBusy(null);
    }
  }
  async function doUnlock() {
    setBusy("unlock");
    setError(null);
    try {
      await unlockWallet();
      onReady();
    } catch (e: any) {
      setError(friendly(e));
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="wrap">
      <header className="appbar">
        <a className="appbar-brand" href="#">
          <span style={{ fontSize: 20 }}>🔗</span>
          <span>Keep<span style={{ color: "var(--lime-bright)" }}>line</span></span>
        </a>
      </header>

      <div className="onboard">
        <div className="card onboard-card">
          <h1>Your own wallet, on a leash you control.</h1>
          <p>
            Keepline creates a <strong>non-custodial wallet</strong> right here in your browser, secured by your
            device passkey. Nobody — not even us — can touch it. You fund it, set your own rules, and an agent pays
            your recurring bills within limits you can revoke in one tap.
          </p>
          <div className="onboard-steps">
            <span>1 · Create your wallet</span>
            <span>2 · Fund it</span>
            <span>3 · Set payments &amp; leash</span>
          </div>

          {error && <div className="gate no" style={{ marginTop: 4 }}>⚠ {error}</div>}

          <button className="btn btn-primary btn-lg" style={{ width: "100%", marginTop: 16 }} onClick={doCreate} disabled={!!busy}>
            {busy === "create" ? <span className="spinner" /> : "🔐 Create my Keepline wallet"}
          </button>
          <button className="btn btn-outline" style={{ width: "100%", marginTop: 10 }} onClick={doUnlock} disabled={!!busy}>
            {busy === "unlock" ? <span className="spinner" /> : hasSaved ? "Unlock my wallet" : "I already have one — unlock it"}
          </button>
          <p className="onboard-fine">
            Uses a passkey (Face ID / fingerprint / device PIN). No seed phrase to lose. Needs a secure (https)
            page and a passkey-capable device.
            <br />
            <strong>Another device?</strong> If your passkey is synced (iCloud Keychain / Google Password Manager),
            open this page there and tap <em>unlock</em> — it finds the same wallet. A device-only passkey stays on
            the device that made it.
          </p>
        </div>
      </div>
      <Foot />
    </div>
  );
}

function Foot() {
  return (
    <footer className="foot">
      <div>Keepline · non-custodial · Celo mainnet · Track 4 — Altana Agent Wallets</div>
    </footer>
  );
}

function friendly(e: any): string {
  const m = String(e?.message ?? e);
  if (/no keys registered|KeyStore|not registered/i.test(m))
    return "That wallet isn't activated on-chain yet — a wallet registers on its first action (granting your leash). Finish setup (fund + grant) on the device you created it on, then it unlocks anywhere. Or create a fresh one.";
  if (/NotAllowed|aborted|cancel/i.test(m)) return "Passkey prompt was dismissed. Try again and approve it.";
  if (/not supported|unsupported|SecurityError|origin/i.test(m)) return "This browser/device can't create a passkey here. Try a passkey-capable browser on https.";
  return m.slice(0, 180);
}
