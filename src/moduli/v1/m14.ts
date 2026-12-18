// Modulo V1.M14 «Statistica»: le sue lezioni e i suoi generatori.
// Una lezione o un generatore nuovi di questo modulo si aggiungono QUI: una riga di import e una
// riga nell'elenco (REGOLE.md, «Per aggiungere una lezione» e «Come replicare un generatore»).

import { defineModule } from "../definizione";
import l01 from "../../contenuti/v1/m14/l01.md";
import l02 from "../../contenuti/v1/m14/l02.md";
import l03 from "../../contenuti/v1/m14/l03.md";
import l04 from "../../contenuti/v1/m14/l04.md";
import l05 from "../../contenuti/v1/m14/l05.md";
import a01g1 from "../../generatori/v1/m14/a01-g1";
import a02g1 from "../../generatori/v1/m14/a02-g1";
import a03g1 from "../../generatori/v1/m14/a03-g1";
import a04g1 from "../../generatori/v1/m14/a04-g1";
import a05g1 from "../../generatori/v1/m14/a05-g1";
import l02Barre from "../../contenuti/v1/m14/l02-barre.svg";
import l02Istogramma from "../../contenuti/v1/m14/l02-istogramma.svg";
import l02Torta from "../../contenuti/v1/m14/l02-torta.svg";

export default defineModule("V1.M14", {
  lessons: {
    "V1.M14.L01": l01,
    "V1.M14.L02": l02,
    "V1.M14.L03": l03,
    "V1.M14.L04": l04,
    "V1.M14.L05": l05,
  },
  generators: [a01g1, a02g1, a03g1, a04g1, a05g1],
  figures: {
    "v1/m14/l02-barre.svg": l02Barre,
    "v1/m14/l02-istogramma.svg": l02Istogramma,
    "v1/m14/l02-torta.svg": l02Torta,
  },
});
