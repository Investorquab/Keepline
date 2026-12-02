import type { Analytics } from "../data/types";
import { usd } from "../lib/format";

const CAT_ICON: Record<string, string> = {
  AIRTIME: "📞",
  DATA: "📶",
  ELECTRICITY: "⚡",
  CABLE: "📺",
  EDUCATION: "🎓",
  other: "•",
};

/** Spend analytics: total delivered, this week, and the split per category. */
export function AnalyticsCard({ a }: { a: Analytics }) {
  const max = Math.max(1, ...a.perCategory.map((c) => Number(c.usd)));
  return (
    <div className="card">
      <div className="card-head">
        <span className="card-title">📊 Delivered</span>
        <span className="badge badge-cached">{a.count} top-ups</span>
      </div>
      <div className="hero-stats" style={{ gridTemplateColumns: "1fr 1fr", marginBottom: 8 }}>
        <div className="stat">
          <div className="k">Total delivered</div>
          <div className="v">${usd(a.totalUsd)}</div>
          <div className="s">{a.count} top-ups</div>
        </div>
        <div className="stat">
          <div className="k">This week</div>
          <div className="v">${usd(a.thisWeekUsd)}</div>
          <div className="s">{a.thisWeekCount} top-ups</div>
        </div>
      </div>
      {a.perCategory.length > 0 && (
        <div style={{ marginTop: 6 }}>
          {a.perCategory.map((c) => (
            <div key={c.category} style={{ margin: "7px 0" }}>
              <div className="leash-sub" style={{ marginBottom: 3 }}>
                <span>{CAT_ICON[c.category] ?? "•"} {c.category}</span>
                <span>${usd(c.usd)} · {c.count}</span>
              </div>
              <div className="meter">
                <span style={{ width: `${(Number(c.usd) / max) * 100}%` }} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
