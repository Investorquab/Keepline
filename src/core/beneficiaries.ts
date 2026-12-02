import { readFileSync, writeFileSync, existsSync } from "node:fs";
import type { Beneficiary, Schedule } from "./types.js";

/**
 * The beneficiary store - the people (and meters) the owner keeps topped up.
 * Local state in beneficiaries.json (git-ignored). CRUD only; paying and
 * scheduling read from here.
 */
/** Resolved at call time so tests (and env overrides) take effect without re-importing. */
function file(): string {
  return process.env.KEEPLINE_BENEFICIARIES ?? "beneficiaries.json";
}

export function loadBeneficiaries(): Beneficiary[] {
  const FILE = file();
  if (!existsSync(FILE)) return [];
  try {
    return JSON.parse(readFileSync(FILE, "utf8")) as Beneficiary[];
  } catch {
    return [];
  }
}

function save(all: Beneficiary[]): void {
  writeFileSync(file(), JSON.stringify(all, null, 2));
}

export function getBeneficiary(id: string): Beneficiary | undefined {
  return loadBeneficiaries().find((b) => b.id === id);
}

export function addBeneficiary(b: Beneficiary): Beneficiary {
  if (!/^[a-z0-9-]+$/.test(b.id)) throw new Error(`id must be a slug [a-z0-9-]: "${b.id}"`);
  const all = loadBeneficiaries();
  if (all.some((x) => x.id === b.id)) throw new Error(`beneficiary "${b.id}" already exists`);
  if (!b.nextRunIso) b.nextRunIso = nextRun(b.schedule, new Date()).toISOString();
  all.push(b);
  save(all);
  return b;
}

export function updateBeneficiary(id: string, patch: Partial<Beneficiary>): Beneficiary {
  const all = loadBeneficiaries();
  const i = all.findIndex((b) => b.id === id);
  if (i < 0) throw new Error(`unknown beneficiary "${id}"`);
  all[i] = { ...all[i], ...patch, id: all[i].id };
  save(all);
  return all[i];
}

export function removeBeneficiary(id: string): boolean {
  const all = loadBeneficiaries();
  const next = all.filter((b) => b.id !== id);
  if (next.length === all.length) return false;
  save(next);
  return true;
}

const PERIOD_MS: Record<Schedule, number> = {
  daily: 24 * 60 * 60 * 1000,
  weekly: 7 * 24 * 60 * 60 * 1000,
  monthly: 30 * 24 * 60 * 60 * 1000,
};

/** The next run time for a schedule, from a base instant. */
export function nextRun(schedule: Schedule, from: Date): Date {
  return new Date(from.getTime() + PERIOD_MS[schedule]);
}

/** Beneficiaries whose next run is due at `now` (and not paused). */
export function dueBeneficiaries(now: Date = new Date()): Beneficiary[] {
  return loadBeneficiaries().filter(
    (b) => !b.paused && b.nextRunIso !== undefined && new Date(b.nextRunIso).getTime() <= now.getTime(),
  );
}
