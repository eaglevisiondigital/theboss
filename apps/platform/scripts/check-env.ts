import { existsSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { validateBuildEnvironment } from "./portal-review";
import { loadEnvConfig } from "@next/env";
import { EnvironmentConfigurationError, parseServerEnvironment } from "../src/lib/env/validation";

// Match Next.js's lifecycle mode before its own CLI has set NODE_ENV. Build/start
// must validate production files, never an unrelated development configuration.
const developmentCommand = process.env.npm_lifecycle_event === "dev";
if (!process.env.NODE_ENV) {
  Object.assign(process.env, { NODE_ENV: developmentCommand ? "development" : "production" });
}
// Next's loader uses command phase for development/production files and gives
// an explicit NODE_ENV=test precedence. Match its behavior even if NODE_ENV was
// supplied independently of the command. Validate that runtime mode separately.
loadEnvConfig(process.cwd(), developmentCommand);
try {
  const { review, source, runtimeBinding } = validateBuildEnvironment(process.env);
  parseServerEnvironment(source);
  if (review && process.env.npm_lifecycle_event === "build") {
    const reportStage = source.REVIEW_ID === "73" && existsSync(".netlify/review-stage");
    if (reportStage) writeFileSync(".netlify/review-stage", "checkout");
    const git = (...args: string[]) => execFileSync("git", args, { encoding: "utf8" }).trim();
    if (git("status", "--porcelain", "--", ".") || git("rev-parse", "--verify", "HEAD") !== source.COMMIT_REF) {
      throw new EnvironmentConfigurationError(["the portal requires a clean matching checkout"]);
    }
    if (reportStage) writeFileSync(".netlify/review-stage", "compilation");
  }
  console.info(runtimeBinding
    ? "Protected review target validated. The application requires a Supabase binding at request time."
    : "Platform public and server environment validation passed.");
} catch (error) {
  console.error(error instanceof EnvironmentConfigurationError ? error.message : "Platform environment validation failed.");
  process.exitCode = 1;
}
