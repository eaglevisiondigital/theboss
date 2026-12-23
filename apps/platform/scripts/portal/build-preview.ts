import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { buildSync } from "esbuild";
import { portalAssets } from "./assets";
import { deployScope } from "./deploy-scope";

const revision = execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
const scope = deployScope(process.env, revision);
const assets = Object.fromEntries([...portalAssets()].map(([path, asset]) =>
  [path, {type: asset.type, base64: Buffer.from(asset.body).toString("base64")}]));
// Precompile JSX with the same runtime used locally. Source files, account
// verifiers and asset data stay inside the function, outside the publish folder.
const out = "portal-output";
mkdirSync(out + "/site", {recursive:true});
mkdirSync(out + "/functions/portal", {recursive:true});
writeFileSync(out + "/site/robots.txt", "User-agent: *\nDisallow: /\n");
buildSync({
  stdin: {
    contents: [
      'import { hosted } from "./scripts/portal/hosted";',
      "export default hosted(" + JSON.stringify(scope) + "," + JSON.stringify(assets) + ");",
    ].join("\n"),
    resolveDir: process.cwd(),
  },
  outfile: out + "/functions/portal/handler.mjs",
  platform: "node", format: "esm", target: "node22", bundle: true,
  jsx: "automatic", external: ["@netlify/blobs", "react", "react-dom"],
});
writeFileSync(out + "/functions/portal/index.mjs",
  'import handle from "./handler.mjs";\nexport default handle;\nexport const config = { path: "/*" };\n');
console.info("Built isolated synthetic PR portal at", scope.origin, revision);
