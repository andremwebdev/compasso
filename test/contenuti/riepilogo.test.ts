// Il riepilogo del controllo generale è completo: ogni difetto dei file `docs/controllo/parte-NN.md`
// compare una volta sola in `RIEPILOGO.md`, con una gravità, una causa che esiste e uno stato.
import { readdirSync, readFileSync } from "node:fs";
import { expect, it } from "vitest";

const FOLDER = "docs/controllo";
const CODE = /D\d\d-\d\d/g;

/** Divisi tra due righe apposta: un punto solo del difetto è più grave degli altri. */
const SPLIT = new Set(["D07-09"]);

/** I difetti scritti in un file di parte: titoli «### D01-01» e righe di tabella «| D01-17 |». */
function definedIn(text: string): string[] {
  return [...text.matchAll(/^(?:### |\| )(D\d\d-\d\d)\b/gm)].map((match) => match[1] ?? "");
}

const summary = readFileSync(`${FOLDER}/RIEPILOGO.md`, "utf8");

/** Le righe delle tabelle dei difetti: codici, causa e stato. */
const rows = [...summary.matchAll(/^\| (\**(?:D\d\d-\d\d|DA-\d\d)[^|]*) \| (.*) \| ([^|]*) \| ([^|]*) \|$/gm)].map(
  ([, codes = "", , cause = "", state = ""]) => ({ codes, cause: cause.trim(), state: state.trim() }),
);

it("ogni difetto delle dieci parti è nel riepilogo, una volta sola", () => {
  const defined = readdirSync(FOLDER)
    .filter((name) => /^parte-\d\d\.md$/.test(name))
    .flatMap((name) => definedIn(readFileSync(`${FOLDER}/${name}`, "utf8")));
  expect(new Set(defined).size).toBe(239);

  const listed = rows.flatMap((row) => row.codes.match(CODE) ?? []);
  const times = new Map<string, number>();
  for (const code of listed) times.set(code, (times.get(code) ?? 0) + 1);

  expect([...new Set(defined)].filter((code) => !times.has(code)), "mancano").toEqual([]);
  expect([...times.keys()].filter((code) => !defined.includes(code)), "non esistono").toEqual([]);
  expect([...times].filter(([code, count]) => count !== (SPLIT.has(code) ? 2 : 1)), "ripetuti").toEqual([]);
});

it("ogni riga ha uno stato e una causa della tabella", () => {
  const causes = new Set([...summary.matchAll(/^\| \*\*(K\d+)\*\*/gm)].map((match) => match[1]));
  for (const row of rows) {
    expect(row.state, row.codes).toMatch(/^(aperto|corretto|aspetta Andrea|non riprodotto)/);
    if (row.cause !== "—") {
      for (const cause of row.cause.split(", ")) expect(causes.has(cause), `${row.codes}: ${cause}`).toBe(true);
    }
  }
});
