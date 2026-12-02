import type { FeedItem } from "../data/types";
import { ATTRIBUTION_TAG, explorerTx } from "../data/config";
import { shortHash, timeAgo } from "../lib/format";

const ICON: Record<FeedItem["kind"], string> = {
  register: "🪪",
  leash: "🔗",
  convert: "💱",
  payment: "🧾",
};

function StatusBadge({ s }: { s: FeedItem["status"] }) {
  if (s === "confirmed") return <span className="badge badge-ok">confirmed</span>;
  if (s === "failed") return <span className="badge badge-refused">failed</span>;
  return <span className="badge badge-demo">demo</span>;
}

/** The top-up feed: real receipts with Celoscan links, newest first. */
export function FeedList({ feed }: { feed: FeedItem[] }) {
  return (
    <div className="card">
      <div className="card-head">
        <span className="card-title">🧾 Top-up feed & receipts</span>
        <span className="badge badge-cached">{feed.length} events</span>
      </div>
      <div className="feed">
        {feed.length === 0 && (
          <div style={{ color: "var(--muted)", fontSize: 14, padding: "8px 2px" }}>No top-ups yet.</div>
        )}
        {feed.map((e) => {
          const failed = e.status === "failed";
          return (
            <div className={`feed-item ${failed ? "refused" : ""}`} key={e.id}>
              <div className={`feed-ic ${failed ? "refused" : ""}`}>{failed ? "⚠" : ICON[e.kind]}</div>
              <div className="feed-body">
                <div className="feed-top">
                  <span className="feed-title">{e.title}</span>
                  <StatusBadge s={e.status} />
                </div>
                {e.detail && <div className="feed-detail">{e.detail}</div>}
                <div className="feed-meta">
                  {e.usd && <span className="feed-amt">${e.usd}</span>}
                  {e.tagged && (
                    <span className="tag-chip" title="ERC-8021 attribution tag in calldata">
                      🏷 {ATTRIBUTION_TAG}
                    </span>
                  )}
                  {e.txHash ? (
                    <a href={e.explorer ?? explorerTx(e.txHash)} target="_blank" rel="noreferrer">
                      {shortHash(e.txHash)} ↗
                    </a>
                  ) : e.status === "demo" ? (
                    <span style={{ color: "var(--muted)" }}>no on-chain receipt (demo)</span>
                  ) : null}
                  <span style={{ marginLeft: "auto", color: "var(--muted)" }}>{timeAgo(e.tsIso)}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
