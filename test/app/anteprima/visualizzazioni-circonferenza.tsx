// Pagina di prova per test/app/visualizzazioni-circonferenza-chrome.test.ts: le lezioni vere che usano
// VIS.circonferenza-goniometrica (V1.M10.L02, senza la tangente; poi V1.M10.L03, con la tangente), una
// dopo l'altra, con il testo e i blocchi «visualizzazione» mostrati dai componenti veri
// (VisualizationBlock, come in LessonView) e lo stile vero. Il tema si sceglie con #dark nell'indirizzo.
// Non entra nell'app.

import { render } from "preact";
import { RichText } from "../../../src/app/componenti/RichText";
import { parseLesson } from "../../../src/contenuti/formato";
import l02 from "../../../src/contenuti/v1/m10/l02.md";
import l03 from "../../../src/contenuti/v1/m10/l03.md";
import { VisualizationBlock } from "../../../src/visualizzazioni";

document.documentElement.setAttribute("data-theme", location.hash === "#dark" ? "dark" : "light");

const blocks = [l02, l03].flatMap((text) => parseLesson(text).lesson?.blocks ?? []);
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
