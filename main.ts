// Seedbound — the kit entrypoint. One job: hand the game in.
// Copies game/ and screenshots/ from this repository into the output
// directory and writes the dossier buildDossier derives from them.
// Runs on Node 22, standard library only, no network.

import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync, chmodSync, readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function ensurePublic(path) {
  const st = statSync(path);
  chmodSync(path, st.isDirectory() ? 0o755 : 0o644);
  if (st.isDirectory()) {
    for (const entry of readdirSync(path)) ensurePublic(join(path, entry));
  }
}

function main() {
  mkdirSync(outDir, { recursive: true });
  for (const name of ['game', 'screenshots']) {
    const src = join(repoRoot, name);
    const dest = join(outDir, name);
    if (!existsSync(src)) throw new Error(`missing ${name}/ in the repository`);
    if (existsSync(dest)) rmSync(dest, { recursive: true, force: true });
    cpSync(src, dest, { recursive: true });
  }
  const dossier = buildDossier(outDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
  });
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  // Never chmod outDir itself: the grader owns /output (mode 0777, root-owned)
  // and chmod on it fails EPERM as user 65534, exiting 1. Only chmod the
  // entries inside it — files 0644, dirs 0755 — so the grader can read them
  // regardless of umask (dossier.json would otherwise inherit it).
  for (const entry of readdirSync(outDir)) ensurePublic(join(outDir, entry));
}

main();
