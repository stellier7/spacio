import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Workers Builds often runs `npx wrangler deploy` with no build command.
// Wrangler then calls `opennextjs-cloudflare deploy`, which refuses to run
// until `.open-next` exists. Build first when that output is missing.
const here = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(here, "..");
const realCli = path.join(
  projectRoot,
  "node_modules/@opennextjs/cloudflare/dist/cli/index.original.js",
);
const compiledConfig = path.join(projectRoot, ".open-next/.build/open-next.config.edge.mjs");
const needsPriorBuild = new Set(["deploy", "preview", "upload"]);

const args = process.argv.slice(2);
const command = args.find((arg) => !arg.startsWith("-"));
const helpOrVersion = args.some((arg) => arg === "-h" || arg === "--help" || arg === "-v" || arg === "--version");

function run(cliArgs, extraEnv = {}) {
  const result = spawnSync(process.execPath, [realCli, ...cliArgs], {
    cwd: process.cwd(),
    env: { ...process.env, ...extraEnv },
    stdio: "inherit",
  });
  if (result.error) {
    console.error(result.error);
    process.exit(1);
  }
  if (result.status !== 0) process.exit(result.status ?? 1);
}

if (!existsSync(realCli)) {
  console.error("The original OpenNext CLI is missing. Run npm install again.");
  process.exit(1);
}

if (!helpOrVersion && command && needsPriorBuild.has(command) && !existsSync(compiledConfig)) {
  console.log("OpenNext output is missing. Building before", command + ".");
  run(["build"], { SPACIO_OPENNEXT_BUILD: "1" });
}

run(args);
