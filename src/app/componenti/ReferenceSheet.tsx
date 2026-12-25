// I rimandi [[…]] di tutta l'app: un tocco apre la definizione, il teorema o il termine in un foglio che
// sale dal basso, sopra la schermata; un rimando a una lezione apre la lezione. C'è un ascoltatore solo, in
// App: così un rimando funziona dovunque compaia (lezioni, flashcard, dimostrazioni, soluzioni, il foglio stesso).

import { useEffect, useRef } from "preact/hooks";
import { isLessonCode, moduleOf } from "../../codici";
import { WithModules } from "../caricamento";
import { findReference, referenceLesson, type ReferenceItem } from "../lezione/glossary";
import { isWritten } from "../programma";
import { closeSheet, open, screen, sheet } from "../state";
import { RichText } from "./RichText";

const KIND_LABELS = { termine: "Glossario", definizione: "Definizione", teorema: "Teorema" } as const;

/** Apre quello che indica un rimando: la lezione, oppure il foglio con il suo testo. */
export function openReference(target: string): void {
  if (isLessonCode(target)) {
    if (isWritten(target)) open({ kind: "lesson", code: target }, "teoria");
    return;
  }
  if (referenceLesson(target) && sheet.value.at(-1) !== target) sheet.value = [...sheet.value, target];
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

  const lesson = target === undefined ? undefined : referenceLesson(target);
  if (target === undefined || !lesson) return null;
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
        <WithModules modules={[moduleOf(lesson)]}>{() => <ReferenceText item={findReference(target)} />}</WithModules>
        <div class="exercise-actions">
          {previous !== undefined && (
            <button type="button" class="button" onClick={() => (sheet.value = sheet.value.slice(0, -1))}>
              Torna a «{findReference(previous)?.name ?? previous}»
            </button>
          )}
          {isWritten(lesson) && !(screen.value.kind === "lesson" && screen.value.code === lesson) && (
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

function ReferenceText({ item }: { item: ReferenceItem | undefined }) {
  if (!item) return <p>Questa definizione non esiste ancora.</p>;
  return (
    <>
      <p class="eyebrow">
        {KIND_LABELS[item.kind]} · {item.kind === "termine" ? item.lesson : item.target}
      </p>
      <h2>{item.name}</h2>
      <RichText text={item.body} />
    </>
  );
}
