import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { buildSync } from "esbuild";
import { portalAssets } from "./assets";
import { schema } from "./schema";
import { deployScope } from "./deploy-scope";

const revision = execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
const scope = deployScope(process.env, revision);
const assets = Object.fromEntries([...portalAssets()].map(([path, asset]) =>
  [path, { type: asset.type, base64: Buffer.from(asset.body).toString("base64") }]));

// Only the crawler policy is static. Application assets, verifiers and fixtures
// are bundled into the function, outside the publish directory.
const publish = "back-office-output/site";
const functions = "back-office-output/functions/back-office";
mkdirSync(publish, { recursive: true });
mkdirSync(functions, { recursive: true });
if (readdirSync(publish).some(file => file !== "robots.txt")) throw Error("Unexpected public preview file.");
writeFileSync(publish + "/robots.txt", "User-agent: *\nDisallow: /\n");
buildSync({
  stdin: {
    contents: [
      'import { hosted } from "./scripts/back-office/hosted";',
      "export default hosted(" + JSON.stringify(scope) + "," + JSON.stringify(assets) + "," + JSON.stringify(schema()) + ");",
    ].join("\n"),
    resolveDir: process.cwd(),
  },
  outfile: functions + "/handler.mjs",
  platform: "node", format: "esm", target: "node24", bundle: true,
  jsx: "automatic", external: ["@electric-sql/pglite", "@netlify/blobs", "react", "react-dom", "qrcode"],
});
writeFileSync(functions + "/index.mjs",
  'import handle from "./handler.mjs";\nexport default handle;\nexport const config = { path: "/*" };\n');
console.info("Built isolated synthetic back office at", scope.origin, revision);
