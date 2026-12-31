// Copies the rules of the mini games into the backend repository, as CommonJS.
// node scripts/sync-game-engine.mjs [backend folder]
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const backend = resolve(process.argv[2] || join(root, "../jagerthejagershopV3.0_BE"));
mkdirSync(join(backend, "src/game"), { recursive: true });

for (const [from, to] of [["src/utils/game/engine.js", "engine.js"], ["src/utils/night/engine.js", "night.js"], ["src/utils/lion/engine.js", "lion.js"]]) {
  const source = readFileSync(join(root, from), "utf8").replaceAll("\r\n", "\n");
  const names = [...source.matchAll(/^export const (\w+)/gm)].map((match) => match[1]);
  const header = `// GENERATED from ${from} in the web repository by scripts/sync-game-engine.mjs. Do not edit.\n\n`;
  writeFileSync(join(backend, "src/game", to), `${header}${source.replace(/^export const /gm, "const ")}\nmodule.exports = { ${names.join(", ")} };\n`);
  console.log(`${to}: ${names.length} exports`);
}
copyFileSync(join(root, "src/utils/night/expected-shifts.json"), join(backend, "src/game/expected-shifts.json"));
copyFileSync(join(root, "src/utils/lion/expected-climbs.json"), join(backend, "src/game/expected-climbs.json"));
