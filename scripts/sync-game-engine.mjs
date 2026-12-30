// Copies the game rules into the backend repository, as CommonJS.
// node scripts/sync-game-engine.mjs [backend folder]
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const backend = resolve(process.argv[2] || join(root, "../jagerthejagershopV3.0_BE"));
const source = readFileSync(join(root, "src/utils/game/engine.js"), "utf8").replaceAll("\r\n", "\n");
const names = [...source.matchAll(/^export const (\w+)/gm)].map((match) => match[1]);
const header = "// GENERATED from src/utils/game/engine.js in the web repository by scripts/sync-game-engine.mjs. Do not edit.\n\n";
mkdirSync(join(backend, "src/game"), { recursive: true });
writeFileSync(
  join(backend, "src/game/engine.js"),
  `${header}${source.replace(/^export const /gm, "const ")}\nmodule.exports = { ${names.join(", ")} };\n`
);
console.log(`wrote ${names.length} exports`);
