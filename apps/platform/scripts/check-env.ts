import { loadEnvConfig } from "@next/env";
import { execFileSync } from "node:child_process";
import { EnvironmentConfigurationError, parsePublicEnvironment, parseServerEnvironment } from "../src/lib/env/validation";
import { platformBranchSettings } from "./platform-branch";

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
  const branch = platformBranchSettings(process.env);
  const source = branch ? { ...process.env, ...branch } : process.env;
  parsePublicEnvironment(source);
  parseServerEnvironment(source);
  // The branch uses npm run build directly. Retain the protected preview
  // wrapper's source and deployment checks on this path too.
  if (branch && process.env.npm_lifecycle_event === "build") {
    const git = (...args: string[]) => execFileSync("git", args, { encoding: "utf8" }).trim();
    if (git("status", "--porcelain", "--", ".") || git("rev-parse", "--verify", "HEAD") !== process.env.COMMIT_REF ||
        !/^[0-9a-f]{24}$/.test(process.env.DEPLOY_ID ?? "")) {
      throw new EnvironmentConfigurationError(["staging requires a clean matching checkout and Netlify deploy ID"]);
    }
  }
  console.info("Platform public and server environment validation passed.");
} catch (error) {
  console.error(error instanceof EnvironmentConfigurationError ? error.message : "Platform environment validation failed.");
  process.exitCode = 1;
}
