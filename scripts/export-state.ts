import "../src/core/env.js";
import { mkdirSync, writeFileSync } from "node:fs";
import { buildState } from "../src/core/state.js";

/** Write the dashboard's state.json from the real beneficiary store + receipts. */
const out = "apps/web/public/state.json";
mkdirSync("apps/web/public", { recursive: true });
writeFileSync(out, JSON.stringify(buildState(), null, 2));
console.log("wrote", out);
