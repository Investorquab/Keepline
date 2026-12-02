import { useEffect, useState } from "react";
import QRCode from "qrcode";
import type { BeneficiaryView } from "../data/types";
import { eip681, sponsorLink } from "../lib/sponsor";
import { readIncomingUsd } from "../lib/chain";
import { explorerAddr } from "../data/config";
import { shortAddr, usd } from "../lib/format";

const PRESETS = ["1", "2", "5"];

/** Sponsor a beneficiary: send USDC to the agent wallet on Celo. QR + copy + share. */
export function SponsorModal({
  beneficiary,
  agentWallet,
  onClose,
  focused = false,
}: {
  beneficiary: BeneficiaryView;
  agentWallet: string;
  onClose: () => void;
  focused?: boolean;
}) {
  const [amount, setAmount] = useState("2");
  const [qr, setQr] = useState<string>("");
  const [raised, setRaised] = useState<number | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const hasWallet = /^0x[a-fA-F0-9]{40}$/.test(agentWallet);
  const uri = hasWallet ? eip681(agentWallet, amount) : "";

  useEffect(() => {
    if (uri) QRCode.toDataURL(uri, { margin: 1, width: 240 }).then(setQr).catch(() => setQr(""));
  }, [uri]);
  useEffect(() => {
    if (hasWallet) readIncomingUsd(agentWallet).then(setRaised);
  }, [agentWallet, hasWallet]);

  function copy(text: string, what: string) {
    navigator.clipboard?.writeText(text);
    setCopied(what);
    setTimeout(() => setCopied(null), 1500);
  }

  const body = (
    <div className="card" style={{ maxWidth: 440, width: "100%" }}>
      <div className="card-head">
        <span className="card-title">💚 Sponsor {beneficiary.label}</span>
        {!focused && (
          <button className="ghost-btn" onClick={onClose}>
            close
          </button>
        )}
      </div>
      <p style={{ color: "var(--mint)", fontSize: 13.5, lineHeight: 1.5, margin: "4px 0 14px" }}>
        Send USDC on Celo to the Keepline agent and it goes toward keeping{" "}
        <strong>{beneficiary.label}</strong> ({beneficiary.category.toLowerCase()}) topped up.
      </p>

      {!hasWallet ? (
        <div className="hint">The agent wallet isn't set up yet — ask the owner to run it first.</div>
      ) : (
        <>
          <div style={{ display: "flex", gap: 7, marginBottom: 12 }}>
            {PRESETS.map((p) => (
              <button
                key={p}
                className={`btn ${amount === p ? "btn-primary" : "btn-outline"}`}
                style={{ flex: 1, padding: "7px 0" }}
                onClick={() => setAmount(p)}
              >
                ${p}
              </button>
            ))}
          </div>
          {qr && (
            <div style={{ display: "flex", justifyContent: "center", marginBottom: 12 }}>
              <img src={qr} alt="Scan to sponsor" width={200} height={200} style={{ borderRadius: 12, background: "#fff", padding: 8 }} />
            </div>
          )}
          <a className="btn btn-primary btn-lg" style={{ width: "100%", marginBottom: 8 }} href={uri}>
            Open in wallet — send ${amount} USDC
          </a>
          <div className="kv">
            <span className="k">agent wallet</span>
            <span className="v">
              <a href={explorerAddr(agentWallet)} target="_blank" rel="noreferrer">
                {shortAddr(agentWallet, 8, 6)} ↗
              </a>
            </span>
          </div>
          <div style={{ display: "flex", gap: 7, marginTop: 10 }}>
            <button className="btn btn-outline" style={{ flex: 1 }} onClick={() => copy(agentWallet, "address")}>
              {copied === "address" ? "✓ copied" : "Copy address"}
            </button>
            <button className="btn btn-outline" style={{ flex: 1 }} onClick={() => copy(sponsorLink(beneficiary.id), "link")}>
              {copied === "link" ? "✓ copied" : "Copy share link"}
            </button>
          </div>
          {raised != null && raised > 0 && (
            <div className="leash-sub" style={{ marginTop: 12 }}>
              <span>raised recently</span>
              <span>${usd(raised)} USDC</span>
            </div>
          )}
        </>
      )}
    </div>
  );

  if (focused) return <div style={{ display: "flex", justifyContent: "center", marginTop: 20 }}>{body}</div>;
  return (
    <div className="overlay" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()}>{body}</div>
    </div>
  );
}
