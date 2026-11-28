// Modulo V1.M07 «Sistemi»: le sue lezioni e i suoi generatori.
// Una lezione o un generatore nuovi di questo modulo si aggiungono QUI: una riga di import e una
// riga nell'elenco (REGOLE.md, «Per aggiungere una lezione» e «Come replicare un generatore»).

import { defineModule } from "../definizione";
import l01 from "../../contenuti/v1/m07/l01.md";
import l02 from "../../contenuti/v1/m07/l02.md";
import l03 from "../../contenuti/v1/m07/l03.md";
import l04 from "../../contenuti/v1/m07/l04.md";
import l05 from "../../contenuti/v1/m07/l05.md";
import l06 from "../../contenuti/v1/m07/l06.md";
import a01g1 from "../../generatori/v1/m07/a01-g1";
import a02g1 from "../../generatori/v1/m07/a02-g1";
import a03g1 from "../../generatori/v1/m07/a03-g1";
import a04g1 from "../../generatori/v1/m07/a04-g1";
import a05g1 from "../../generatori/v1/m07/a05-g1";
import a06g1 from "../../generatori/v1/m07/a06-g1";
import l04Piano from "../../contenuti/v1/m07/l04-piano.svg";

export default defineModule("V1.M07", {
  lessons: {
    "V1.M07.L01": l01,
    "V1.M07.L02": l02,
    "V1.M07.L03": l03,
    "V1.M07.L04": l04,
    "V1.M07.L05": l05,
    "V1.M07.L06": l06,
  },
  figures: {
    "v1/m07/l04-piano.svg": l04Piano,
  },
  generators: [a01g1, a02g1, a03g1, a04g1, a05g1, a06g1],
});
