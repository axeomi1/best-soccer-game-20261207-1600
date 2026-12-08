// Tidepool Strikers — the hand-in program (Node 22, standard library only).
//
// The game itself is the static site under game/ (open game/index.html in a
// desktop browser and play). This program delivers it the way the bounty
// asks: it writes game/ and screenshots/ into the output directory byte for
// byte, then asks the vendored make.fun library to build dossier.json from
// what landed there, and prints a plain-language refusal if the dossier
// cannot be built.
//
// Files are written with writeFileSync from buffers read off the disk —
// never with a copy helper — and every file we create is then set to mode
// 0644 and every directory we create to 0755, so a read-only checkout can
// never carry its permissions into the grader's output. The output
// directory itself is never chmodded, renamed or removed: on the grader it
// is a root-owned mount point, and touching its mode is an EPERM that
// would sink the whole hand-in.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { chmodSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The caps the scorer grades against (see the kit's RULES.txt): only
// text_max_bytes shapes the dossier bytes; the rest refuse an entry the
// scorer would refuse anyway.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

/**
 * Set a mode without ever failing the hand-in over it. The directories and
 * files this program creates are its own, so chmod should succeed — but a
 * mode the filesystem refuses (a mount point, an overlay, a root-owned
 * parent) is the grader's environment, not a defect in the entry, and must
 * never turn into a non-zero exit.
 */
function tryChmod(path: string, mode: number): void {
  try {
    chmodSync(path, mode);
  } catch {
    // Deliberately ignored: see the note above.
  }
}

/** Write one source tree into the output, byte for byte, with fixed modes. */
function deliverTree(sourceRoot: string, targetRoot: string): { files: number; bytes: number } {
  let files = 0;
  let bytes = 0;
  const walk = (src: string, dst: string): void => {
    mkdirSync(dst, { recursive: true });
    tryChmod(dst, 0o755);
    for (const entry of readdirSync(src, { withFileTypes: true })) {
      const from = join(src, entry.name);
      const to = join(dst, entry.name);
      if (entry.isDirectory()) {
        walk(from, to);
      } else if (entry.isFile()) {
        const data = readFileSync(from);
        writeFileSync(to, data);
        tryChmod(to, 0o644);
        files += 1;
        bytes += data.length;
      }
    }
  };
  walk(sourceRoot, targetRoot);
  return { files, bytes };
}

function main(): void {
  // Outside the grader the output directory may not exist yet, so create
  // it; on the grader it is already there as a mount point. Either way its
  // own mode is left exactly as found — see the header note.
  if (!existsSync(outDir)) {
    mkdirSync(outDir, { recursive: true });
  }

  const game = deliverTree(join(here, 'game'), join(outDir, 'game'));
  let shots = { files: 0, bytes: 0 };
  const shotsSource = join(here, 'screenshots');
  if (existsSync(shotsSource) && statSync(shotsSource).isDirectory()) {
    shots = deliverTree(shotsSource, join(outDir, 'screenshots'));
  }

  try {
    const dossier = buildDossier(outDir, caps);
    writeFileSync(join(outDir, 'dossier.json'), dossier);
    tryChmod(join(outDir, 'dossier.json'), 0o644);
    console.log(
      `handed in: game ${game.files} files / ${game.bytes} bytes, ` +
        `screenshots ${shots.files} files / ${shots.bytes} bytes, dossier ${dossier.length} bytes`,
    );
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`main.ts: no dossier.json written: ${err.message}`);
      console.error(`(the tree delivered under ${relative(process.cwd(), outDir) || outDir} is otherwise complete)`);
      process.exitCode = 1;
      return;
    }
    throw err;
  }
}

main();
