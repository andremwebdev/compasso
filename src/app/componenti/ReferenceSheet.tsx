// I rimandi [[…]] di tutta l'app: un tocco apre la definizione, il teorema, il termine o il simbolo in un foglio che
// sale dal basso, sopra la schermata; un rimando a una lezione apre la lezione. C'è un ascoltatore solo, in
// App: così un rimando funziona dovunque compaia (lezioni, flashcard, dimostrazioni, soluzioni, il foglio stesso).

import { useEffect, useRef } from "preact/hooks";
import { isLessonCode, moduleOf } from "../../codici";
import { WithModules } from "../caricamento";
import { findReference, findSymbol, referenceExists, referenceLesson, theoremEntries } from "../lezione/glossary";
import { isWritten } from "../programma";
import { closeSheet, open, screen, sheet } from "../state";
import { RichText } from "./RichText";

const KIND_LABELS = { termine: "Glossario", definizione: "Definizione", teorema: "Teorema", simbolo: "Simbolo" } as const;

/** Apre quello che indica un rimando: la lezione, oppure il foglio con il suo testo. */
export function openReference(target: string): void {
  if (isLessonCode(target)) {
    if (isWritten(target)) open({ kind: "lesson", code: target }, "teoria");
    return;
  }
  if (referenceExists(target) && sheet.value.at(-1) !== target) sheet.value = [...sheet.value, target];
}

/** Il tocco su un rimando, dovunque sia. Dentro un pulsante (un'opzione da scegliere) vale il pulsante. */
export function onReferenceClick(event: MouseEvent): void {
  const reference = (event.target as Element | null)?.closest?.("[data-ref]");
  if (!reference || reference.parentElement?.closest("button")) return;
  openReference(reference.getAttribute("data-ref") ?? "");
}

/** Il foglio aperto, se ce n'è uno. Un rimando dentro il foglio si aggiunge sopra: si può tornare a quello di prima. */
export function ReferenceSheet() {
  const target = sheet.value.at(-1);
  const box = useRef<HTMLDivElement>(null);
  const opener = useRef<Element | null>(null);
  const isOpen = target !== undefined;

  // Il fuoco va al foglio e, quando si chiude, torna al rimando toccato. Esc lo chiude.
  useEffect(() => {
    if (!isOpen) return;
    opener.current = document.activeElement;
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === "Escape") closeSheet();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      const previous = opener.current;
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus({ preventScroll: true });
    };
  }, [isOpen]);
  useEffect(() => {
    if (!box.current) return;
    box.current.scrollTop = 0;
    box.current.focus({ preventScroll: true });
  }, [target]);

  if (target === undefined) return null;
  const lesson = referenceLesson(target);
  const symbol = findSymbol(target);
  const proof = theoremEntries.find((theorem) => theorem.id === target && theorem.proved)?.id;
  const previous = sheet.value.at(-2);
  return (
    <div
      class="sheet-backdrop"
      onClick={(event) => {
        if (event.target === event.currentTarget) closeSheet();
        else onReferenceClick(event);
      }}
    >
      <div class="sheet" ref={box} role="dialog" aria-modal="true" aria-label={findReference(target)?.name ?? "Definizione"} tabIndex={-1}>
        {/* Il testo di un simbolo c'è sempre; gli altri sono nella lezione, che va caricata. */}
        <WithModules modules={lesson && !symbol ? [moduleOf(lesson)] : []}>{() => <ReferenceText target={target} />}</WithModules>
        <div class="exercise-actions">
          {previous !== undefined && (
            <button type="button" class="button" onClick={() => (sheet.value = sheet.value.slice(0, -1))}>
              Torna a «{findReference(previous)?.name ?? previous}»
            </button>
          )}
          {proof && !(screen.value.kind === "proof-text" && screen.value.theorem === proof) && (
            <button type="button" class="button" onClick={() => open({ kind: "proof-text", theorem: proof }, "teoria")}>
              Leggi la dimostrazione
            </button>
          )}
          {lesson && isWritten(lesson) && !(screen.value.kind === "lesson" && screen.value.code === lesson) && (
            <button type="button" class="button" onClick={() => open({ kind: "lesson", code: lesson }, "teoria")}>
              Apri la lezione
            </button>
          )}
          <button type="button" class="button" onClick={closeSheet}>
            Chiudi
          </button>
        </div>
      </div>
    </div>
  );
}

function ReferenceText({ target }: { target: string }) {
  const item = findReference(target);
  if (!item) return <p>Questa definizione non esiste ancora.</p>;
  const symbol = findSymbol(target);
  // Di un teorema o di una definizione si dice il codice, di un termine o di un simbolo la lezione che lo spiega.
  const place = item.kind === "teorema" || item.kind === "definizione" ? target : (referenceLesson(target) ?? `si studia nel Volume ${symbol?.lesson.slice(1)}`);
  return (
    <>
      <p class="eyebrow">
        {KIND_LABELS[item.kind]} · {place}
      </p>
      <h2>{item.name}</h2>
      {symbol && <RichText text={`$${symbol.latex}$`} class="symbol-big" />}
      <RichText text={item.body} />
    </>
  );
}
