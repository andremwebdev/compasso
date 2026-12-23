// Setaccio automatico dei generatori (docs/CONTROLLO.md). Uso, dalla cartella del repository:
//   npm run setaccio                          tutto il Volume 1, 300 semi per livello (circa 10 minuti)
//   npm run setaccio -- V1.M06 V1.M15.A03     solo questi, con gli stessi codici di `npm run esporta`
//   npm run setaccio -- --semi 1000 --dal 5000 --prove 200
// Stampa sospetti da guardare a mano, non difetti. La logica è in test/strumenti/setaccio.ts.

import { loadTool } from "./carica-strumento.mjs";

const args = process.argv.slice(2);
const option = (name, fallback) => {
  const at = args.indexOf(`--${name}`);
  if (at < 0) return fallback;
  const value = Number(args[at + 1]);
  if (!Number.isInteger(value) || value < 0) throw new Error(`--${name}: serve un numero intero.`);
  args.splice(at, 2);
  return value;
};

try {
  const seeds = option("semi", 300);
  const firstSeed = option("dal", 1000);
  const exams = option("prove", args.length === 0 ? 200 : 0);
  const unknown = args.find((arg) => arg.startsWith("--"));
  if (unknown) throw new Error(`Opzione sconosciuta: ${unknown} (ci sono --semi, --dal, --prove).`);
  const tool = await loadTool("setaccio");
  const found = await tool.sieve({ codes: args.length > 0 ? args : ["V1"], seeds, firstSeed, progress: (code) => process.stderr.write(`${code}\r`) });
  const checks = [...new Set(found.map((item) => item.check))].sort();
  console.log(`# Setaccio: ${seeds} semi per livello dal ${firstSeed}, ${found.length} sospetti`);
  for (const check of checks) {
    console.log(`\n## ${check}`);
    for (const item of found.filter((other) => other.check === check)) console.log(`- ${item.where}: ${item.text}`);
  }
  if (exams > 0) console.log(`\n## Simulazioni\n${(await tool.examReport(exams, 100_000)).map((line) => `- ${line}`).join("\n")}`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
