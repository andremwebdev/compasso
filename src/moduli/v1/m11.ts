// Modulo V1.M11 «Geometria euclidea»: le sue lezioni e i suoi generatori.
// Una lezione o un generatore nuovi di questo modulo si aggiungono QUI: una riga di import e una
// riga nell'elenco (REGOLE.md, «Per aggiungere una lezione» e «Come replicare un generatore»).

import { defineModule } from "../definizione";
import a01g1 from "../../generatori/v1/m11/a01-g1";
import a02g1 from "../../generatori/v1/m11/a02-g1";
import a03g1 from "../../generatori/v1/m11/a03-g1";
import a04g1 from "../../generatori/v1/m11/a04-g1";
import a05g1 from "../../generatori/v1/m11/a05-g1";
import a06g1 from "../../generatori/v1/m11/a06-g1";
import a07g1 from "../../generatori/v1/m11/a07-g1";
import a08g1 from "../../generatori/v1/m11/a08-g1";
import a09g1 from "../../generatori/v1/m11/a09-g1";
import a10g1 from "../../generatori/v1/m11/a10-g1";
import a11g1 from "../../generatori/v1/m11/a11-g1";
import l01 from "../../contenuti/v1/m11/l01.md";
import l02 from "../../contenuti/v1/m11/l02.md";
import l03 from "../../contenuti/v1/m11/l03.md";
import l04 from "../../contenuti/v1/m11/l04.md";
import l05 from "../../contenuti/v1/m11/l05.md";
import l06 from "../../contenuti/v1/m11/l06.md";
import l07 from "../../contenuti/v1/m11/l07.md";
import l08 from "../../contenuti/v1/m11/l08.md";
import l09 from "../../contenuti/v1/m11/l09.md";
import l10 from "../../contenuti/v1/m11/l10.md";
import l11 from "../../contenuti/v1/m11/l11.md";
import l01Opposti from "../../contenuti/v1/m11/l01-opposti.svg";
import l02Somma from "../../contenuti/v1/m11/l02-somma.svg";
import l02Trasversale from "../../contenuti/v1/m11/l02-trasversale.svg";
import l03Isoscele from "../../contenuti/v1/m11/l03-isoscele.svg";
import l03Segmenti from "../../contenuti/v1/m11/l03-segmenti.svg";
import l04Euclide from "../../contenuti/v1/m11/l04-euclide.svg";
import l04Pitagora from "../../contenuti/v1/m11/l04-pitagora.svg";
import l05Talete from "../../contenuti/v1/m11/l05-talete.svg";
import l06Centro from "../../contenuti/v1/m11/l06-centro.svg";
import l07Parallelogramma from "../../contenuti/v1/m11/l07-parallelogramma.svg";
import l07Triangolo from "../../contenuti/v1/m11/l07-triangolo.svg";
import l08Asse from "../../contenuti/v1/m11/l08-asse.svg";
import l09Cubo from "../../contenuti/v1/m11/l09-cubo.svg";
import l11Cavalieri from "../../contenuti/v1/m11/l11-cavalieri.svg";

export default defineModule("V1.M11", {
  lessons: {
    "V1.M11.L01": l01,
    "V1.M11.L02": l02,
    "V1.M11.L03": l03,
    "V1.M11.L04": l04,
    "V1.M11.L05": l05,
    "V1.M11.L06": l06,
    "V1.M11.L07": l07,
    "V1.M11.L08": l08,
    "V1.M11.L09": l09,
    "V1.M11.L10": l10,
    "V1.M11.L11": l11,
  },
  generators: [a01g1, a02g1, a03g1, a04g1, a05g1, a06g1, a07g1, a08g1, a09g1, a10g1, a11g1],
  figures: {
    "v1/m11/l01-opposti.svg": l01Opposti,
    "v1/m11/l02-somma.svg": l02Somma,
    "v1/m11/l02-trasversale.svg": l02Trasversale,
    "v1/m11/l03-isoscele.svg": l03Isoscele,
    "v1/m11/l03-segmenti.svg": l03Segmenti,
    "v1/m11/l04-euclide.svg": l04Euclide,
    "v1/m11/l04-pitagora.svg": l04Pitagora,
    "v1/m11/l05-talete.svg": l05Talete,
    "v1/m11/l06-centro.svg": l06Centro,
    "v1/m11/l07-parallelogramma.svg": l07Parallelogramma,
    "v1/m11/l07-triangolo.svg": l07Triangolo,
    "v1/m11/l08-asse.svg": l08Asse,
    "v1/m11/l09-cubo.svg": l09Cubo,
    "v1/m11/l11-cavalieri.svg": l11Cavalieri,
  },
});
