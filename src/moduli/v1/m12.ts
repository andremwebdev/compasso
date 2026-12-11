// Modulo V1.M12 «Geometria analitica»: le sue lezioni e i suoi generatori.
// Una lezione o un generatore nuovi di questo modulo si aggiungono QUI: una riga di import e una
// riga nell'elenco (REGOLE.md, «Per aggiungere una lezione» e «Come replicare un generatore»).

import { defineModule } from "../definizione";
import a01g1 from "../../generatori/v1/m12/a01-g1";
import a02g1 from "../../generatori/v1/m12/a02-g1";
import a03g1 from "../../generatori/v1/m12/a03-g1";
import a04g1 from "../../generatori/v1/m12/a04-g1";
import a05g1 from "../../generatori/v1/m12/a05-g1";
import a06g1 from "../../generatori/v1/m12/a06-g1";
import a07g1 from "../../generatori/v1/m12/a07-g1";
import a08g1 from "../../generatori/v1/m12/a08-g1";
import a09g1 from "../../generatori/v1/m12/a09-g1";
import a10g1 from "../../generatori/v1/m12/a10-g1";
import a11g1 from "../../generatori/v1/m12/a11-g1";
import l01 from "../../contenuti/v1/m12/l01.md";
import l02 from "../../contenuti/v1/m12/l02.md";
import l03 from "../../contenuti/v1/m12/l03.md";
import l04 from "../../contenuti/v1/m12/l04.md";
import l05 from "../../contenuti/v1/m12/l05.md";
import l06 from "../../contenuti/v1/m12/l06.md";
import l07 from "../../contenuti/v1/m12/l07.md";
import l08 from "../../contenuti/v1/m12/l08.md";
import l09 from "../../contenuti/v1/m12/l09.md";
import l10 from "../../contenuti/v1/m12/l10.md";
import l01Distanza from "../../contenuti/v1/m12/l01-distanza.svg";
import l05Posizioni from "../../contenuti/v1/m12/l05-posizioni.svg";
import l07Ellisse from "../../contenuti/v1/m12/l07-ellisse.svg";
import l10Assi from "../../contenuti/v1/m12/l10-assi.svg";

export default defineModule("V1.M12", {
  lessons: {
    "V1.M12.L01": l01,
    "V1.M12.L02": l02,
    "V1.M12.L03": l03,
    "V1.M12.L04": l04,
    "V1.M12.L05": l05,
    "V1.M12.L06": l06,
    "V1.M12.L07": l07,
    "V1.M12.L08": l08,
    "V1.M12.L09": l09,
    "V1.M12.L10": l10,
  },
  generators: [a01g1, a02g1, a03g1, a04g1, a05g1, a06g1, a07g1, a08g1, a09g1, a10g1, a11g1],
  figures: {
    "v1/m12/l01-distanza.svg": l01Distanza,
    "v1/m12/l05-posizioni.svg": l05Posizioni,
    "v1/m12/l07-ellisse.svg": l07Ellisse,
    "v1/m12/l10-assi.svg": l10Assi,
  },
});
