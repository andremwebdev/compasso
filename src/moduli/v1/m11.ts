// Modulo V1.M11 «Geometria euclidea»: le sue lezioni e i suoi generatori.
// Una lezione o un generatore nuovi di questo modulo si aggiungono QUI: una riga di import e una
// riga nell'elenco (REGOLE.md, «Per aggiungere una lezione» e «Come replicare un generatore»).

import { defineModule } from "../definizione";
import l01 from "../../contenuti/v1/m11/l01.md";
import l01Opposti from "../../contenuti/v1/m11/l01-opposti.svg";

export default defineModule("V1.M11", {
  lessons: {
    "V1.M11.L01": l01,
  },
  generators: [],
  figures: {
    "v1/m11/l01-opposti.svg": l01Opposti,
  },
});
