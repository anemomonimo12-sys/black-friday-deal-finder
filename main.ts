// main.ts — entrypoint for the make.fun bundle step.
// Copies app/ and screenshots/ into the output directory and writes
// dossier.json there using the kit's buildDossier helper.
// Node 22, standard library only.

import { cp, mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-frontend.ts";

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here);
const outDir = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? join(repoRoot, "out"));

async function copyTree(src: string, dest: string): Promise<void> {
  await cp(src, dest, { recursive: true, force: true });
}

async function main(): Promise<void> {
  await mkdir(outDir, { recursive: true });

  // Ship the static site and the screenshots exactly as authored.
  await copyTree(join(repoRoot, "app"), join(outDir, "app"));
  await copyTree(join(repoRoot, "screenshots"), join(outDir, "screenshots"));

  // Dossier: capped text + up to 4 screenshots, per the kit's limits.
  // buildDossier returns the finished dossier.json bytes, so write
  // them out exactly as returned — the scorer requires the file to be
  // byte for byte what its own copy writes.
  const dossierBytes = buildDossier(outDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    app_max_files: 993,
    app_max_bytes: 16777216,
  });

  await writeFile(join(outDir, "dossier.json"), dossierBytes);

  const dossier = JSON.parse(new TextDecoder().decode(dossierBytes)) as {
    text_bytes?: number;
    screenshots?: unknown[];
  };
  const summary = [
    `output: ${outDir}`,
    `dossier: ${join(outDir, "dossier.json")}`,
    `dossier bytes: ${dossierBytes.byteLength}`,
    `text bytes: ${dossier.text_bytes ?? "n/a"}`,
    `screenshots: ${(dossier.screenshots ?? []).length}`,
  ].join("\n");
  console.log(summary);
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
