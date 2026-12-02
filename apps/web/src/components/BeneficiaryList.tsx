import type { BeneficiaryView } from "../data/types";

const ICON: Record<string, string> = {
  AIRTIME: "📞",
  DATA: "📶",
  ELECTRICITY: "⚡",
  CABLE: "📺",
  EDUCATION: "🎓",
};

function nextLabel(iso?: string): string {
  if (!iso) return "—";
  const secs = (new Date(iso).getTime() - Date.now()) / 1000;
  if (secs <= 0) return "due now";
  const days = Math.floor(secs / 86400);
  if (days >= 1) return `in ${days}d`;
  return `in ${Math.max(1, Math.floor(secs / 3600))}h`;
}

/** The people you keep topped up — the heart of Keepline. Each has a "Top up now". */
export function BeneficiaryList({
  beneficiaries,
  onTopup,
  onSponsor,
  busyId,
  canAct,
}: {
  beneficiaries: BeneficiaryView[];
  onTopup: (id: string) => void;
  onSponsor: (id: string) => void;
  busyId: string | null;
  canAct: boolean;
}) {
  return (
    <div className="card">
      <div className="card-head">
        <span className="card-title">👪 People you keep topped up</span>
        <span className="badge badge-cached">{beneficiaries.length}</span>
      </div>
      {beneficiaries.length === 0 ? (
        <div style={{ color: "var(--muted)", fontSize: 14, padding: "8px 2px" }}>
          No beneficiaries yet — add one: <span className="mono">npm run beneficiary -- add mum AIRTIME mtn 0803… 500 weekly</span>
        </div>
      ) : (
        <div className="feed">
          {beneficiaries.map((b) => (
            <div className="feed-item" key={b.id} style={{ opacity: b.paused ? 0.55 : 1 }}>
              <div className={`avatar ${b.category}`}>{ICON[b.category] ?? "•"}</div>
              <div className="feed-body">
                <div className="feed-top">
                  <span className="feed-title">{b.label}</span>
                  {b.paused ? <span className="badge badge-cached">paused</span> : <span className="badge badge-ok">{b.schedule}</span>}
                </div>
                <div className="feed-detail">
                  {b.category} · {b.service} · {b.account} · {b.amountLabel}
                </div>
                <div className="feed-meta">
                  <span className="tag-chip">next: {nextLabel(b.nextRunIso)}</span>
                  {b.weeklyCapUsd != null && <span className="tag-chip">cap ${b.weeklyCapUsd}/{b.schedule.replace("ly", "")}</span>}
                  <div className="row-actions">
                    <button
                      className="btn btn-sponsor"
                      style={{ padding: "5px 12px", fontSize: 13 }}
                      onClick={() => onSponsor(b.id)}
                      title="Share a link so others can fund this person's top-ups"
                    >
                      💚 Sponsor
                    </button>
                    <button
                      className="btn btn-primary"
                      style={{ padding: "5px 12px", fontSize: 13 }}
                      onClick={() => onTopup(b.id)}
                      disabled={!canAct || busyId === b.id || b.paused}
                      title={canAct ? undefined : "Connect the agent to top up live"}
                    >
                      {busyId === b.id ? <span className="spinner" /> : "Top up now"}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
