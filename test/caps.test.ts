import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { checkBeneficiaryCap } from "../src/core/caps.js";
import { analytics } from "../src/core/analytics.js";
import type { Beneficiary } from "../src/core/types.js";

let dir: string;
const ben = (over: Partial<Beneficiary> = {}): Beneficiary => ({
  id: "mum", label: "Mum", category: "AIRTIME", service: "mtn", account: "1", naira: 500, schedule: "weekly", ...over,
});

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "keepline-caps-"));
  process.env.KEEPLINE_RECEIPTS = join(dir, "receipts.json"); // receipts.ts uses cwd file; we write there
  process.env.KEEPLINE_BENEFICIARIES = join(dir, "b.json");
  process.chdir(dir);
});
afterEach(() => {
  process.chdir(tmpdir());
  rmSync(dir, { recursive: true, force: true });
});

function writeReceipts(rows: any[]) {
  writeFileSync(join(dir, "receipts.json"), JSON.stringify(rows));
}

describe("per-beneficiary caps", () => {
  it("allows when no cap is set", () => {
    expect(checkBeneficiaryCap(ben(), 5)).toEqual({ ok: true });
  });
  it("allows within the cap and refuses over it, counting only this beneficiary's recent spend", () => {
    writeReceipts([
      { id: "1", kind: "payment", tsIso: new Date().toISOString(), summary: "x", usd: "2.00", meta: { beneficiary: "mum" } },
      { id: "2", kind: "payment", tsIso: new Date().toISOString(), summary: "x", usd: "9.00", meta: { beneficiary: "shop" } },
    ]);
    const b = ben({ weeklyCapUsd: 3 });
    expect(checkBeneficiaryCap(b, 0.5).ok).toBe(true); // 2 + 0.5 <= 3
    const over = checkBeneficiaryCap(b, 1.5); // 2 + 1.5 > 3
    expect(over.ok).toBe(false);
    expect(over.ok === false && over.reason).toMatch(/own cap/);
  });
  it("ignores spend older than the period", () => {
    writeReceipts([
      { id: "old", kind: "payment", tsIso: new Date(Date.now() - 8 * 864e5).toISOString(), summary: "x", usd: "3.00", meta: { beneficiary: "mum" } },
    ]);
    expect(checkBeneficiaryCap(ben({ weeklyCapUsd: 3 }), 2).ok).toBe(true);
  });
});

describe("analytics", () => {
  it("totals, this-week and per-category from receipts", () => {
    writeFileSync(join(dir, "b.json"), JSON.stringify([ben({ weeklyCapUsd: 3 })]));
    writeReceipts([
      { id: "1", kind: "payment", tsIso: new Date().toISOString(), summary: "Topped up Mum", usd: "0.37", meta: { beneficiary: "mum" } },
      { id: "2", kind: "payment", tsIso: new Date().toISOString(), summary: "Topped up Mum", usd: "0.37", meta: { beneficiary: "mum" } },
      { id: "3", kind: "payment", tsIso: new Date(Date.now() - 10 * 864e5).toISOString(), summary: "old", usd: "1.00", meta: { beneficiary: "mum" } },
      { id: "4", kind: "leash", tsIso: new Date().toISOString(), summary: "granted" },
    ]);
    const a = analytics();
    expect(a.count).toBe(3); // three payments, leash excluded
    expect(a.totalUsd).toBe("1.74");
    expect(a.thisWeekCount).toBe(2);
    expect(a.thisWeekUsd).toBe("0.74");
    expect(a.perCategory[0].category).toBe("AIRTIME");
  });
});
