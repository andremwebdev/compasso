import { describe, expect, it } from "vitest";
import { composeExam } from "../../src/app/simulazione/compose";
import { findGenerator, generatorInfos } from "../../src/generatori";
import { blind, blindToText, errorsToText, exerciseToText, exportExam, exportExercise, selectGenerators } from "./esporta";

const generatorOf = (code: string) => findGenerator(code)!;

describe("l'esportazione degli esercizi per il controllo", () => {
  it("alla cieca restano solo codice, testo e opzioni: né giusta, né errori, né passaggi, né indizi", () => {
    for (const info of generatorInfos.filter((item) => item.code.startsWith("V1."))) {
      for (const level of info.levels) {
        const full = exportExercise(generatorOf(info.code), level, 1000);
        const hidden = blind(full);
        expect(Object.keys(hidden).sort()).toEqual(["id", "opzioni", "risposta", "testo"]);
        const text = blindToText(hidden);
        for (const secret of ["Giusta", "Sbagliate", "Passaggi:", "Indizi:", ...full.sbagliate.map((wrong) => wrong.errore), ...full.indizi]) {
          expect(text.includes(secret), `${full.id}: «${secret}»`).toBe(false);
        }
      }
    }
  });

  it("le lettere sono le stesse nella versione alla cieca e in quella completa", () => {
    const full = exportExercise(generatorOf("V1.M06.A04.g1"), 4, 1000);
    expect(full.opzioni).toHaveLength(5);
    // La risposta giusta degli insiemi si mostra con le disuguaglianze e poi con gli intervalli; l'opzione è solo la prima
    // scrittura, con «oppure» a parole come al TOL (docs/controllo, D10-06).
    const right = full.opzioni.find((option) => option.lettera === full.letteraGiusta)!;
    expect(full.giusta).toContain(right.testo.replace(/\$ oppure \$/g, " \\lor ").slice(1, -1));
    for (const wrong of full.sbagliate.filter((item) => item.lettera !== null)) {
      expect(full.opzioni.find((option) => option.lettera === wrong.lettera)?.testo).toBe(wrong.testo);
    }
    expect(exerciseToText(full)).toContain(blindToText(blind(full)));
    expect(errorsToText([full])).toContain("DISEQ.SEGNO_DENOMINATORE");
  });

  it("ai livelli 1-3 le opzioni si vedono solo se chieste; al 5 mai", () => {
    expect(exportExercise(generatorOf("V1.M06.A04.g1"), 3, 1000).opzioni).toEqual([]);
    expect(exportExercise(generatorOf("V1.M06.A04.g1"), 3, 1000, { preferChoice: true }).opzioni.length).toBeGreaterThanOrEqual(4);
    expect(exportExercise(generatorOf("V1.M15.A02.g1"), 5, 1000, { preferChoice: true }).opzioni).toEqual([]);
  });

  it("in un riordino gli elementi partono mescolati e la chiave dà l'ordine giusto", () => {
    const full = exportExercise(generatorOf("V1.M11.A08.g1"), 2, 1000);
    const inOrder = [...full.letteraGiusta!].map((name) => full.opzioni.find((option) => option.lettera === name)!.testo.replace(" (fisso)", ""));
    expect(full.giusta).toBe(inOrder.map((item, index) => `${index + 1}. ${item}`).join(" "));
  });

  it("si sceglie per generatore, abilità, modulo o gruppo di moduli; un codice che non esiste si dice", async () => {
    expect((await selectGenerators(["V1.M06.A04"])).map((generator) => generator.code)).toEqual(["V1.M06.A04.g1"]);
    expect((await selectGenerators(["V1.M06", "V1.M06.A04.g1"])).length).toBe(7);
    expect(new Set((await selectGenerators(["V1.M13-M15"])).map((generator) => generator.code.slice(0, 6)))).toEqual(new Set(["V1.M13", "V1.M14", "V1.M15"]));
    await expect(selectGenerators(["V1.M06.A44"])).rejects.toThrow("Nessun generatore");
  });

  it("la simulazione esportata è quella dell'app: stessi quesiti, cinque opzioni, nessun codice alla cieca", async () => {
    const exam = await exportExam(5);
    expect(exam.map((item) => ({ generator: item.generatore, level: item.livello, seed: item.seme }))).toEqual(composeExam(5, { infos: generatorInfos, find: findGenerator }));
    for (const item of exam) {
      expect(item.opzioni).toHaveLength(5);
      expect(blindToText(blind(item))).not.toContain(item.generatore);
    }
  }, 30_000);
});
