import type { DashboardState } from "../data/types";
import { SEED_STATE } from "../data/seed";
import { agentBase } from "../data/config";

export interface Loaded {
  state: DashboardState;
  source: "agent" | "file" | "seed";
}

/** Load state: prefer the live agent, then a generated state.json, then the seed. */
export async function loadState(): Promise<Loaded> {
  const base = agentBase();
  if (base) {
    try {
      const r = await fetch(`${base}/state`, { signal: AbortSignal.timeout(2500) });
      if (r.ok) return { state: await r.json(), source: "agent" };
    } catch {
      /* agent not running - fall through */
    }
  }
  try {
    const r = await fetch("./state.json", { cache: "no-store" });
    if (r.ok) return { state: await r.json(), source: "file" };
  } catch {
    /* no file */
  }
  return { state: SEED_STATE, source: "seed" };
}

export interface ActionResult {
  ok: boolean;
  out?: string;
  error?: string;
}

/** Trigger a top-up through the running agent (same gated CLI path). */
export async function topup(id: string): Promise<ActionResult> {
  return act(`/topup/${id}`);
}

/** Freeze everyone - revoke the leash through the running agent. */
export async function freeze(): Promise<ActionResult> {
  return act("/freeze");
}

async function act(path: string): Promise<ActionResult> {
  const base = agentBase();
  if (!base)
    return {
      ok: false,
      error:
        "Agent not connected. Start it where your owner key lives:  OWNER_PRIVATE_KEY=0x… KEEPLINE_API_TOKEN=… npm run serve  - then open this dashboard with ?agent=http://localhost:8787&token=…",
    };
  const token = new URLSearchParams(location.search).get("token") ?? "";
  try {
    const r = await fetch(`${base}${path}`, {
      method: "POST",
      headers: token ? { "x-keepline-token": token } : {},
      signal: AbortSignal.timeout(180_000),
    });
    return await r.json();
  } catch (e: any) {
    return { ok: false, error: String(e?.message ?? e) };
  }
}
