// Gobble Dash — the hand-in program for turkey-run-game-01 (Node 22,
// standard library only). It gathers the entry — the game/ folder of plain
// static files and the screenshots/ the maker took of it — into /output
// (or MAKEFUN_OUTPUT_DIR outside the grader) and writes /output/dossier.json,
// the summary the judge reads, with the vendored make.fun library.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The program only reads files that sit beside it in this repository and
// only writes inside the output directory, so both grader runs produce the
// same bytes.
import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const REPO_ROOT = fileURLToPath(new URL('.', import.meta.url));
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function fail(message) {
  throw new Error(`gobble-dash hand-in: ${message}`);
}

function requireDir(path, label) {
  if (!existsSync(path) || !statSync(path).isDirectory()) fail(`missing ${label} directory: ${path}`);
}

function copyTree(source, target) {
  cpSync(source, target, { recursive: true, dereference: false });
}

function countShots(dir) {
  return readdirSync(dir).filter((name) => !name.startsWith('.'));
}

function checkShotSizes(dir) {
  // The gate refuses a screenshot over 256 KiB and an index.html over 1 MiB;
  // fail here, loudly, instead of handing in an entry the scorer refuses.
  for (const name of countShots(dir)) {
    const bytes = statSync(join(dir, name)).size;
    if (bytes > 262144) fail(`screenshot ${name} is ${bytes} bytes, over the 256 KiB cap`);
  }
}

function main() {
  const gameDir = join(REPO_ROOT, 'game');
  const shotsDir = join(REPO_ROOT, 'screenshots');
  requireDir(gameDir, 'game');
  requireDir(shotsDir, 'screenshots');

  const indexHtml = join(gameDir, 'index.html');
  if (!existsSync(indexHtml) || !statSync(indexHtml).isFile()) {
    fail('game/index.html is missing: the game must open from game/index.html');
  }
  if (statSync(indexHtml).size > 1048576) fail('game/index.html is over the 1 MiB cap');
  const shotCount = countShots(shotsDir).length;
  if (shotCount < 3 || shotCount > 4) {
    fail(`screenshots/ must hold 3 or 4 images, found ${shotCount}`);
  }
  checkShotSizes(shotsDir);

  mkdirSync(OUTPUT_DIR, { recursive: true });
  copyTree(gameDir, join(OUTPUT_DIR, 'game'));
  mkdirSync(join(OUTPUT_DIR, 'screenshots'), { recursive: true });
  copyTree(shotsDir, join(OUTPUT_DIR, 'screenshots'));

  // The scorer's own caps (reference/gate.json): only text_max_bytes shapes
  // the dossier's bytes; the others refuse an entry the scorer would refuse
  // (more than 4 screenshots or one over 256 KiB; more than 993 files in
  // game/ or 48 MiB of game files in all; a path under game/ over 1000 bytes).
  const dossier = buildDossier(OUTPUT_DIR, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  });
  writeFileSync(join(OUTPUT_DIR, 'dossier.json'), dossier);
  console.log(`gobble-dash hand-in: wrote ${OUTPUT_DIR} (game + ${shotCount} screenshots + dossier.json)`);
}

main();
