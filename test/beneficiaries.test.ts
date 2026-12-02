import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  addBeneficiary,
  loadBeneficiaries,
  updateBeneficiary,
  removeBeneficiary,
  dueBeneficiaries,
} from "../src/core/beneficiaries.js";

let dir: string;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "keepline-"));
  process.env.KEEPLINE_BENEFICIARIES = join(dir, "beneficiaries.json");
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

describe("beneficiaries store", () => {
  it("adds, lists, updates, removes; sets a nextRun", async () => {
    const b = addBeneficiary({ id: "mum", label: "Mum's MTN", category: "AIRTIME", service: "mtn", account: "08031234567", naira: 500, schedule: "weekly" });
    expect(b.nextRunIso).toBeTruthy();
    expect(loadBeneficiaries()).toHaveLength(1);
    updateBeneficiary("mum", { paused: true });
    expect(loadBeneficiaries()[0].paused).toBe(true);
    expect(removeBeneficiary("mum")).toBe(true);
    expect(loadBeneficiaries()).toHaveLength(0);
  });

  it("rejects a bad id and a duplicate", async () => {
    
    expect(() => addBeneficiary({ id: "Bad Id", label: "x", category: "AIRTIME", service: "mtn", account: "1", naira: 1, schedule: "weekly" })).toThrow();
    addBeneficiary({ id: "kid", label: "Kid", category: "DATA", service: "mtn-data", account: "1", plan: "p1", schedule: "weekly" });
    expect(() => addBeneficiary({ id: "kid", label: "dup", category: "DATA", service: "mtn-data", account: "2", plan: "p2", schedule: "weekly" })).toThrow();
  });

  it("dueBeneficiaries returns only past-due, unpaused", async () => {
    
    addBeneficiary({ id: "due", label: "Due", category: "AIRTIME", service: "mtn", account: "1", naira: 100, schedule: "weekly" });
    updateBeneficiary("due", { nextRunIso: new Date(Date.now() - 1000).toISOString() });
    addBeneficiary({ id: "later", label: "Later", category: "AIRTIME", service: "mtn", account: "2", naira: 100, schedule: "weekly" });
    expect(dueBeneficiaries().map((b) => b.id)).toEqual(["due"]);
  });
});
