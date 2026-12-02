import { useEffect, useState } from "react";
import type { DashboardState } from "../data/types";
import { explorerAddr } from "../data/config";
import { readRegistered, readBalances, type BalanceInfo } from "../lib/chain";
import { shortAddr, usd } from "../lib/format";

/** Agent identity: the Altana wallet + its ERC-8004 registration + live balance/runway. */
export function IdentityCard({ state }: { state: DashboardState }) {
  const [registered, setRegistered] = useState<boolean | null>(null);
  const [bal, setBal] = useState<BalanceInfo | null>(null);
  const wallet = state.agentWallet;
  const avgTopup = Number(state.runway?.avgTopupUsd ?? 0.5) || 0.5;

  useEffect(() => {
    let alive = true;
    readRegistered(wallet).then((r) => alive && setRegistered(r));
    readBalances(wallet).then((r) => alive && setBal(r));
    return () => {
      alive = false;
    };
  }, [wallet]);

  const hasWallet = /^0x[a-fA-F0-9]{40}$/.test(wallet);

  return (
    <div className="card">
      <div className="card-head">
        <span className="card-title">🪪 Agent identity</span>
        {!hasWallet ? (
          <span className="badge badge-cached">no wallet yet</span>
        ) : registered === null ? (
          <span className="badge badge-cached">checking…</span>
        ) : registered ? (
          <span className="badge badge-ok">
            <span className="dot" /> ERC-8004 live
          </span>
        ) : (
          <span className="badge badge-cached">not registered</span>
        )}
      </div>

      <div className="id-hero">
        <span className="id-badge-num">🔗</span>
        <div>
          <div style={{ fontWeight: 800, fontSize: 15, color: "var(--cream)" }}>Altana smart wallet</div>
          <div className="id-sub">Non-custodial · a real person holds the owner key</div>
        </div>
      </div>

      <div className="kv">
        <span className="k">agent wallet</span>
        <span className="v">
          {hasWallet ? (
            <a href={explorerAddr(wallet)} target="_blank" rel="noreferrer">
              {shortAddr(wallet, 8, 6)} ↗
            </a>
          ) : (
            "run: npm run wallet:create"
          )}
        </span>
      </div>
      {bal && (
        <div className="kv">
          <span className="k">balance · runway</span>
          <span className="v">
            ${usd(bal.balanceUsd)} · ~{Math.floor(bal.balanceUsd / avgTopup)} top-ups
          </span>
        </div>
      )}
      {state.erc8004.agentId != null && (
        <div className="kv">
          <span className="k">ERC-8004 agentId</span>
          <span className="v">#{state.erc8004.agentId}</span>
        </div>
      )}
      <div className="kv">
        <span className="k">attribution</span>
        <span className="v">🏷 {state.attributionTag}</span>
      </div>
      <div className="kv">
        <span className="k">rail</span>
        <span className="v">AbaPay · x402 · Celo mainnet</span>
      </div>
    </div>
  );
}
