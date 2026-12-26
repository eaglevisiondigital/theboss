import { spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { reviewBuildSource } from "./portal-review";

// Limit the environment change to npm and its children. npm run build still
// checks the commit, clean checkout, server origin and pinned staging target.
mkdirSync(".netlify", { recursive: true });
writeFileSync(".netlify/review-stage", "identity");
const env = reviewBuildSource(process.env);
writeFileSync(".netlify/review-stage", "validation");
const result = spawnSync("npm", ["run", "build"], { env, stdio: "inherit" });
if (result.error) throw result.error;
if (result.status === 0) writeFileSync(".netlify/review-stage", "packaging");
process.exitCode = result.status ?? 1;
