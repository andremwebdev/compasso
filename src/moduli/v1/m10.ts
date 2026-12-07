// Modulo V1.M10 «Goniometria e trigonometria»: le sue lezioni e i suoi generatori.
// Una lezione o un generatore nuovi di questo modulo si aggiungono QUI: una riga di import e una
// riga nell'elenco (REGOLE.md, «Per aggiungere una lezione» e «Come replicare un generatore»).

import { defineModule } from "../definizione";
import l01 from "../../contenuti/v1/m10/l01.md";
import l02 from "../../contenuti/v1/m10/l02.md";
import l03 from "../../contenuti/v1/m10/l03.md";
import l04 from "../../contenuti/v1/m10/l04.md";
import l05 from "../../contenuti/v1/m10/l05.md";
import l06 from "../../contenuti/v1/m10/l06.md";
import l07 from "../../contenuti/v1/m10/l07.md";
import l08 from "../../contenuti/v1/m10/l08.md";
import l09 from "../../contenuti/v1/m10/l09.md";
import l10 from "../../contenuti/v1/m10/l10.md";
import l11 from "../../contenuti/v1/m10/l11.md";
import l12 from "../../contenuti/v1/m10/l12.md";
import l13 from "../../contenuti/v1/m10/l13.md";
import a01g1 from "../../generatori/v1/m10/a01-g1";
import a02g1 from "../../generatori/v1/m10/a02-g1";
import a03g1 from "../../generatori/v1/m10/a03-g1";
import a04g1 from "../../generatori/v1/m10/a04-g1";
import a05g1 from "../../generatori/v1/m10/a05-g1";
import a06g1 from "../../generatori/v1/m10/a06-g1";
import a07g1 from "../../generatori/v1/m10/a07-g1";
import a08g1 from "../../generatori/v1/m10/a08-g1";
import a09g1 from "../../generatori/v1/m10/a09-g1";
import a10g1 from "../../generatori/v1/m10/a10-g1";
import a11g1 from "../../generatori/v1/m10/a11-g1";
import a12g1 from "../../generatori/v1/m10/a12-g1";
import a13g1 from "../../generatori/v1/m10/a13-g1";
import l01Radiante from "../../contenuti/v1/m10/l01-radiante.svg";
import l12Triangolo from "../../contenuti/v1/m10/l12-triangolo.svg";
import l13Triangolo from "../../contenuti/v1/m10/l13-triangolo.svg";

export default defineModule("V1.M10", {
  lessons: {
    "V1.M10.L01": l01,
    "V1.M10.L02": l02,
    "V1.M10.L03": l03,
    "V1.M10.L04": l04,
    "V1.M10.L05": l05,
    "V1.M10.L06": l06,
    "V1.M10.L07": l07,
    "V1.M10.L08": l08,
    "V1.M10.L09": l09,
    "V1.M10.L10": l10,
    "V1.M10.L11": l11,
    "V1.M10.L12": l12,
    "V1.M10.L13": l13,
  },
  figures: {
    "v1/m10/l01-radiante.svg": l01Radiante,
    "v1/m10/l12-triangolo.svg": l12Triangolo,
    "v1/m10/l13-triangolo.svg": l13Triangolo,
  },
  generators: [a01g1, a02g1, a03g1, a04g1, a05g1, a06g1, a07g1, a08g1, a09g1, a10g1, a11g1, a12g1, a13g1],
});
