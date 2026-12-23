// Esporta gli esercizi come li vede Andrea (docs/CONTROLLO.md). Uso, dalla cartella del repository:
//   npm run esporta -- V1.M06.A04 --livelli 3,4 --semi 1000-1002
//   npm run esporta -- V1.M01-M05 --quanti 1,2,3,3,3 --dal 1001 --cieco --file /tmp/cieco.md
//   npm run esporta -- --simulazione 7 --cieco
// La logica è in test/strumenti/esporta.ts; qui si leggono le opzioni e si compila al volo con esbuild.

import { build } from "esbuild";
import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const HELP = `Uso: npm run esporta -- <codici> [opzioni]

Codici: V1.M06.A04.g1, V1.M06.A04, V1.M06, V1, oppure V1.M01-M05 (anche più di uno).

  --livelli 3,4      solo questi livelli (se manca: tutti quelli del generatore)
  --semi 1000-1002   i semi, uguali per ogni livello: un intervallo o un elenco (se manca: 1000)
  --quanti 1,2,3,3,3 quanti esercizi ai livelli 1, 2, 3, 4 e 5 (al posto di --semi)
  --dal 1001         con --quanti, il primo seme (se manca: 1000)
  --simulazione 7    i 25 quesiti della simulazione con questo seme (anche 7,8,9), senza codici
  --cieco            solo il testo e le opzioni mescolate, con le stesse lettere della versione completa
  --opzioni          mostra le opzioni anche ai livelli 1-3, quando le sbagliate bastano
  --json             JSON al posto del testo
  --file percorso    scrive in un file invece che sullo schermo`;

/** «1000-1002,1010» → [1000, 1001, 1002, 1010] */
function numbers(text, name) {
  const list = text.split(",").flatMap((part) => {
    const range = /^(\d+)(?:-(\d+))?$/.exec(part.trim());
    if (!range) throw new Error(`${name}: «${text}» non è un elenco di numeri.`);
    const from = Number(range[1]);
    const to = Number(range[2] ?? range[1]);
    return Array.from({ length: to - from + 1 }, (_, k) => from + k);
  });
  if (list.length === 0) throw new Error(`${name}: elenco vuoto.`);
  return list;
}

const VALUES = ["livelli", "semi", "quanti", "dal", "simulazione", "file"];
const FLAGS = ["cieco", "opzioni", "json", "aiuto"];

function readArguments(args) {
  const codes = [];
  const options = {};
  for (let k = 0; k < args.length; k++) {
    if (!args[k].startsWith("--")) {
      codes.push(...args[k].split(",").filter((code) => code !== ""));
      continue;
    }
    const [name, inline] = args[k].slice(2).split("=");
    if (FLAGS.includes(name)) options[name] = true;
    else if (VALUES.includes(name)) {
      const value = inline ?? args[++k];
      if (value === undefined) throw new Error(`--${name}: manca il valore.`);
      options[name] = value;
    } else throw new Error(`Opzione sconosciuta: --${name}.\n\n${HELP}`);
  }
  return { codes, options };
}

/** Compila test/strumenti/esporta.ts e lo carica. */
async function loadTool() {
  const result = await build({
    entryPoints: [path.join(root, "test/strumenti/esporta.ts")],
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
  const file = path.join(dir, `esporta-${process.pid}.mjs`);
  await writeFile(file, result.outputFiles[0].text);
  try {
    return await import(pathToFileURL(file).href);
  } finally {
    await rm(file, { force: true });
  }
}

async function main() {
  const { codes, options } = readArguments(process.argv.slice(2));
  if (options.aiuto || (codes.length === 0 && options.simulazione === undefined)) {
    console.log(HELP);
    return;
  }
  const tool = await loadTool();
  const exercises = [];
  if (options.simulazione !== undefined) {
    for (const seed of numbers(options.simulazione, "--simulazione")) exercises.push(...(await tool.exportExam(seed)));
  }
  if (codes.length > 0) {
    const levels = options.livelli === undefined ? null : numbers(options.livelli, "--livelli");
    const counts = options.quanti === undefined ? null : options.quanti.split(",").map(Number);
    const first = Number(options.dal ?? 1000);
    const seeds = numbers(options.semi ?? "1000", "--semi");
    for (const generator of await tool.selectGenerators(codes)) {
      for (const level of generator.levels) {
        if (levels && !levels.includes(level)) continue;
        const chosen = counts ? Array.from({ length: counts[level - 1] ?? 0 }, (_, k) => first + k) : seeds;
        for (const seed of chosen) exercises.push(tool.exportExercise(generator, level, seed, { preferChoice: options.opzioni === true }));
      }
    }
  }
  const shown = options.cieco ? exercises.map(tool.blind) : exercises;
  const text = options.json
    ? JSON.stringify(shown, null, 2)
    : [...shown.map(options.cieco ? tool.blindToText : tool.exerciseToText), ...(options.cieco ? [] : [tool.errorsToText(exercises)])].join("\n\n");
  if (options.file === undefined) {
    process.stdout.write(`${text}\n`);
    return;
  }
  await writeFile(options.file, `${text}\n`);
  console.log(`${exercises.length} esercizi in ${options.file}`);
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
