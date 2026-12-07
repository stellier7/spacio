import { copyFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const marker = "spacio-opennext-bin";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const cliDir = path.join(root, "node_modules/@opennextjs/cloudflare/dist/cli");
const cli = path.join(cliDir, "index.js");
const original = path.join(cliDir, "index.original.js");
const wrapper = path.join(root, "scripts/opennext-cloudflare-bin.mjs");

if (!existsSync(cli)) {
  console.log("OpenNext CLI is not installed; skipping the deploy wrapper.");
  process.exit(0);
}

if (!existsSync(original)) {
  const current = readFileSync(cli, "utf8");
  if (current.includes(marker)) {
    console.error("OpenNext CLI wrapper is installed, but the original CLI backup is missing.");
    process.exit(1);
  }
  copyFileSync(cli, original);
}

const specifier = path.relative(cliDir, wrapper).split(path.sep).join("/");
const stub = `#!/usr/bin/env node
// ${marker}: build .open-next before deploy when Workers Builds skips the build command.
import ${JSON.stringify(specifier.startsWith(".") ? specifier : `./${specifier}`)};
`;

writeFileSync(cli, stub);
console.log("OpenNext deploy will build .open-next when it is missing.");
