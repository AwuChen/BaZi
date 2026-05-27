/**
 * Copy prompt .md files into dist/ (tsc does not emit non-TS assets).
 */
import { cpSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

function copyDir(src, dest) {
  mkdirSync(dest, { recursive: true });
  cpSync(src, dest, { recursive: true });
}

copyDir(
  join(root, "src/manifestation/prompts"),
  join(root, "dist/manifestation/prompts"),
);
copyDir(join(root, "src/report/prompts"), join(root, "dist/report/prompts"));
mkdirSync(join(root, "dist/manifestation/prompt-coach"), { recursive: true });
cpSync(
  join(root, "src/manifestation/prompt-coach/coach-system.md"),
  join(root, "dist/manifestation/prompt-coach/coach-system.md"),
);

console.log("Copied prompt assets to dist/");
