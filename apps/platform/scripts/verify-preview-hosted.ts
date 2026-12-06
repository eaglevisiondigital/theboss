import { spawnSync } from "node:child_process";
import { hostedProofs, hostedStaging, runHostedProofs } from "./preview/hosted-staging";

try {
  const [command = "plan", surface, ...extra] = process.argv.slice(2);
  if (command === "plan" && surface === undefined) {
    console.log(JSON.stringify(hostedStaging, null, 2));
  } else if ((command === "check" || command === "run") &&
    (surface === "platform" || surface === "bossplus") && extra.length === 0) {
    const proofs = hostedProofs(surface, process.env);
    if (command === "check") {
      console.log(`PASS ${surface} staging inputs for ${proofs.length} hosted proofs. No requests made.`);
    } else {
      runHostedProofs(proofs, ({ script, env }) => spawnSync(process.execPath, ["--import", "tsx", script], {
        env: { NODE_ENV: "production", ...env },
        stdio: "inherit",
      }).status === 0);
    }
  } else {
    throw new Error("Use preview:staging -- plan, check <platform|bossplus>, or run <platform|bossplus>");
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : "Hosted staging command failed");
  process.exitCode = 1;
}
