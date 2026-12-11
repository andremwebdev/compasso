// Pagina di prova per test/app/visualizzazioni-coniche-chrome.test.ts: le lezioni vere che usano
// VIS.coniche-parametri (V1.M12.L06, solo la parabola; poi V1.M12.L08, tutte e quattro le coniche a
// partire dall'iperbole), una dopo l'altra, con il testo e i blocchi «visualizzazione» mostrati dai
// componenti veri (VisualizationBlock, come in LessonView) e lo stile vero. Il tema si sceglie con
// #dark nell'indirizzo. Non entra nell'app.

import { render } from "preact";
import { RichText } from "../../../src/app/componenti/RichText";
import { parseLesson } from "../../../src/contenuti/formato";
import l06 from "../../../src/contenuti/v1/m12/l06.md";
import l08 from "../../../src/contenuti/v1/m12/l08.md";
import { VisualizationBlock } from "../../../src/visualizzazioni";

document.documentElement.setAttribute("data-theme", location.hash === "#dark" ? "dark" : "light");

const blocks = [l06, l08].flatMap((text) => parseLesson(text).lesson?.blocks ?? []);
render(
  <main class="page">
    {blocks.map((block, index) =>
      block.kind === "text" ? (
        <RichText key={index} text={block.body} class="lesson-text" />
      ) : block.kind === "visualization" ? (
        <VisualizationBlock key={index} id={block.id} params={block.params} />
      ) : null,
    )}
  </main>,
  document.getElementById("app") as HTMLElement,
);
