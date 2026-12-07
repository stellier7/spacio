import { spawnSync } from "node:child_process";
import path from "node:path";

// When Workers Builds runs `npm run build` before deploy, finish the OpenNext
// adapter here. `npx wrangler deploy` with an empty build command is handled
// by scripts/opennext-cloudflare-bin.mjs. Local builds stay on Next.js.
// Skip when that wrapper already started the OpenNext build, or this hook
// would start a second one in the middle of the first.
if (process.env.WORKERS_CI !== "1" || process.env.SPACIO_OPENNEXT_BUILD === "1") {
  process.exit(0);
}

const bin = path.join(process.cwd(), "node_modules", ".bin", "opennextjs-cloudflare");
const result = spawnSync(bin, ["build", "--skipNextBuild"], { stdio: "inherit" });

if (result.error) {
  console.error(result.error);
  process.exit(1);
}

process.exit(result.status ?? 1);
