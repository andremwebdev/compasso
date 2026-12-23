// Compila al volo uno strumento del controllo scritto in TypeScript (test/strumenti/) e lo carica.
// Lo usano scripts/esporta-esercizi.mjs e scripts/setaccio.mjs.

import { build } from "esbuild";
import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/** `name` senza estensione: "esporta" carica test/strumenti/esporta.ts. */
export async function loadTool(name) {
  const result = await build({
    entryPoints: [path.join(root, "test/strumenti", `${name}.ts`)],
    tsconfig: path.join(root, "tsconfig.json"),
    bundle: true,
    platform: "node",
    format: "esm",
    target: "node20",
    write: false,
    logLevel: "warning",
    packages: "external",
    loader: { ".md": "text", ".svg": "text" },
    define: { __TARGET__: '"pc"', __CONTENT_INDEX__: "[]" },
  });
  // Dentro node_modules, così le librerie lasciate fuori si trovano.
  const dir = path.join(root, "node_modules", ".cache", "compasso");
  await mkdir(dir, { recursive: true });
  const file = path.join(dir, `${name}-${process.pid}.mjs`);
  await writeFile(file, result.outputFiles[0].text);
  try {
    return await import(pathToFileURL(file).href);
  } finally {
    await rm(file, { force: true });
  }
}
