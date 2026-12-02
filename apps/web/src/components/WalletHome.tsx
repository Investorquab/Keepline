import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { currentWallet, forgetWallet } from "../lib/wallet";
import { readBalances, type BalanceInfo } from "../lib/chain";
import { eip681 } from "../lib/sponsor";
import { explorerAddr } from "../data/config";
import { shortAddr, usd } from "../lib/format";

/** After onboarding: show the user's wallet, let them fund it, and go to setup. */
export function WalletHome({ onReset }: { onReset: () => void }) {
  const w = currentWallet();
  const address = w?.address ?? "";
  const [bal, setBal] = useState<BalanceInfo | null>(null);
  const [qr, setQr] = useState("");
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(true);

  async function refresh() {
    setLoading(true);
    setBal(await readBalances(address));
    setLoading(false);
  }
  useEffect(() => {
    if (address) {
      QRCode.toDataURL(eip681(address), { margin: 1, width: 220 }).then(setQr).catch(() => setQr(""));
      refresh();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [address]);

  function copy() {
    navigator.clipboard?.writeText(address);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  const funded = bal && bal.balanceUsd > 0;

  return (
    <div className="wrap">
      <header className="appbar">
        <a className="appbar-brand" href="#"><span style={{ fontSize: 20 }}>🔗</span><span>Keep<span style={{ color: "var(--lime-bright)" }}>line</span></span></a>
        <button className="ghost-btn" onClick={() => { forgetWallet(); onReset(); }}>Switch wallet</button>
      </header>

      <div className="gate ok" style={{ marginBottom: 16 }}>✓ Your non-custodial wallet is ready.</div>

      <div className="grid">
        <div className="col">
          <div className="card">
            <div className="card-head"><span className="card-title">👛 Your Keepline wallet</span>
              <span className="badge badge-ok"><span className="dot" /> passkey · Celo</span>
            </div>
            <div className="kv"><span className="k">address</span>
              <span className="v"><a href={explorerAddr(address)} target="_blank" rel="noreferrer">{shortAddr(address, 10, 8)} ↗</a></span>
            </div>
            <div className="kv"><span className="k">USDC (pays bills)</span>
              <span className="v">{loading ? "…" : `$${usd(bal?.balanceUsd ?? 0)}`}</span>
            </div>
            <div className="kv"><span className="k">CELO (gas)</span>
              <span className="v">{loading ? "…" : (bal?.celo ?? 0).toFixed(3)}</span>
            </div>
            <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
              <button className="btn btn-outline" style={{ flex: 1 }} onClick={copy}>{copied ? "✓ copied" : "Copy address"}</button>
              <button className="btn btn-outline" style={{ flex: 1 }} onClick={refresh}>↻ Refresh balance</button>
            </div>
          </div>
        </div>

        <div className="col">
          <div className="card">
            <div className="card-head"><span className="card-title">① Fund your wallet</span></div>
            <p style={{ color: "var(--mint)", fontSize: 13.5, margin: "0 0 12px", lineHeight: 1.5 }}>
              Send <strong>USDC on Celo</strong> — that's what pays your bills (even $1–2 is plenty; top-ups cost
              cents). From MiniPay, Valora, or any wallet. Scan or copy the address. A little CELO for gas is fine
              too, but <strong>USDC is what gets spent</strong>.
            </p>
            {qr && <div style={{ display: "flex", justifyContent: "center", marginBottom: 12 }}><img className="qr-frame" src={qr} width={180} height={180} alt="Fund address QR" /></div>}
            {funded
              ? <div className="gate ok">✓ Funded — ${usd(bal!.balanceUsd)} USDC. You're ready to set up payments.</div>
              : bal && bal.celo > 0
                ? <div className="hint" style={{ marginTop: 0 }}>You have {bal.celo.toFixed(3)} CELO (gas) but no USDC yet — send USDC to pay bills, then refresh.</div>
                : <div className="hint" style={{ marginTop: 0 }}>Waiting for funds… refresh after sending.</div>}
          </div>
        </div>
      </div>

      <div className="card" style={{ marginTop: 18, textAlign: "center" }}>
        <div className="card-title" style={{ justifyContent: "center", marginBottom: 8 }}>② Next: your payments &amp; leash</div>
        <p style={{ color: "var(--mint)", fontSize: 13.5, maxWidth: "60ch", margin: "0 auto 14px" }}>
          Add the recurring payments you want — a family member's airtime, your own AI/API bills, any x402 endpoint —
          each with its own cap and schedule, then grant the leash. Enabled once your wallet is funded.
        </p>
        <button className="btn btn-primary btn-lg" disabled={!funded} title={funded ? undefined : "Fund your wallet first"}>
          Set up payments →
        </button>
      </div>
      <footer className="foot"><div>Keepline · non-custodial · your key never leaves your device</div></footer>
    </div>
  );
}
