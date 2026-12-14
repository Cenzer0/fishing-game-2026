// Dawnlight Angler — hand-in program (Node 22, standard library only).
//
// The game is the static site under game/ (index.html plus ES modules, no build
// step, no network). This program copies game/ and screenshots/ beside it into
// /output (MAKEFUN_OUTPUT_DIR outside the grader) and writes /output/dossier.json
// with the kit's vendored buildDossier, after a pre-flight that names every
// problem it can see locally — the grader keeps a run's output, so a local run
// is where refusals have to be readable.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps: dossier text, screenshot count/size, and the game tree's
// file count, total bytes and path length beside /output's own entry cap.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

interface Preflight {
  problems: string[];
  gameFiles: number;
  gameBytes: number;
  screenshots: { name: string; bytes: number }[];
}

// Walk the entry the way the gate will, collecting every refusal up front
// instead of stopping at the first one buildDossier meets.
function preflight(root: string): Preflight {
  const problems: string[] = [];
  let gameFiles = 0;
  let gameBytes = 0;
  const gameDir = join(root, 'game');
  if (!existsSync(join(gameDir, 'index.html'))) {
    problems.push('game/index.html is missing (the page a browser opens)');
  }
  const walk = (dir: string, rel: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = rel === '' ? entry.name : `${rel}/${entry.name}`;
      gameFiles++;
      if (Buffer.byteLength(path) > (caps.game_path_max_bytes ?? 1000)) {
        problems.push(`game/${path} is a path over ${caps.game_path_max_bytes} bytes`);
      }
      if (entry.isDirectory()) walk(join(dir, entry.name), path);
      else if (entry.isFile()) gameBytes += statSync(join(dir, entry.name)).size;
      else problems.push(`game/${path} is a link or special file (plain files only)`);
    }
  };
  if (existsSync(gameDir)) walk(gameDir, '');
  else problems.push('game/ is missing');
  if (gameFiles > (caps.game_max_files ?? 993)) problems.push(`game/ has ${gameFiles} entries (max ${caps.game_max_files})`);
  if (gameBytes > (caps.game_max_bytes ?? 50331648)) problems.push(`game/ is ${gameBytes} bytes (max ${caps.game_max_bytes})`);

  const shotsDir = join(root, 'screenshots');
  const screenshots = existsSync(shotsDir)
    ? readdirSync(shotsDir)
        .filter((name) => !name.startsWith('.'))
        .sort()
        .map((name) => ({ name, bytes: statSync(join(shotsDir, name)).size }))
    : [];
  if (screenshots.length < 3 || screenshots.length > 4) {
    problems.push(`screenshots/ holds ${screenshots.length} images (needs 3 or 4)`);
  }
  for (const shot of screenshots) {
    if (shot.bytes > 262144) problems.push(`screenshots/${shot.name} is ${shot.bytes} bytes (max 262144)`);
    if (!/\.(png|jpe?g)$/i.test(shot.name)) problems.push(`screenshots/${shot.name} is not a PNG or JPEG`);
  }
  return { problems, gameFiles, gameBytes, screenshots };
}

const check = preflight(here);
if (check.problems.length > 0) {
  console.error(`main.ts: pre-flight found ${check.problems.length} problem(s):`);
  for (const problem of check.problems) console.error(`  ${problem}`);
  process.exit(1);
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

try {
  const dossier = buildDossier(out, caps);
  // The grader runs this program twice and both runs must write the same bytes;
  // rebuild from the written output and refuse to hand in anything unstable.
  const rebuilt = buildDossier(out, caps);
  if (!Buffer.from(rebuilt).equals(Buffer.from(dossier))) {
    console.error('main.ts: dossier is not deterministic across rebuilds; refusing to write it');
    process.exit(1);
  }
  writeFileSync(join(out, 'dossier.json'), dossier);
  const kib = (n: number) => `${(n / 1024).toFixed(1)} KiB`;
  const cover = check.screenshots[0]?.name ?? '(none)';
  console.log('Dawnlight Angler handed in:');
  console.log(`  game/        ${check.gameFiles} entries, ${kib(check.gameBytes)}`);
  console.log(`  screenshots/ ${check.screenshots.map((s) => `${s.name} (${kib(s.bytes)})`).join(', ')}`);
  console.log(`  cover        ${cover} (first by name)`);
  console.log(`  dossier.json ${kib(dossier.byteLength)}, deterministic across rebuilds`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  process.exitCode = 1;
}
