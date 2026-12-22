// Modulo V1.M15 «Verso il TOL: esercizi composti»: le sue lezioni e i suoi generatori.
// Una lezione o un generatore nuovi di questo modulo si aggiungono QUI: una riga di import e una
// riga nell'elenco (REGOLE.md, «Per aggiungere una lezione» e «Come replicare un generatore»).

import { defineModule } from "../definizione";
import l01 from "../../contenuti/v1/m15/l01.md";
import l02 from "../../contenuti/v1/m15/l02.md";
import a02g1 from "../../generatori/v1/m15/a02-g1";

export default defineModule("V1.M15", {
  lessons: {
    "V1.M15.L01": l01,
    "V1.M15.L02": l02,
  },
  generators: [a02g1],
});
