// Una formula al centro o una tabella più larga dello schermo scorre di lato. Quello che si vede può sembrare finito («= 9a²»
// quando segue «− 4b²»), quindi si segna: una barra che dice quanta parte si vede e, finché a destra c'è altro, «continua →»
// (docs/controllo, D08-11). Qui si misura; il segno è disegnato in styles.css.

const WIDE = ".formula-display, table";
/** Fin qui, in pixel, si perde solo un po' di margine: niente segno. */
const NEGLIGIBLE = 4;

/** Aggiorna il segno di un elemento: `data-overflow` vale «more» se a destra c'è ancora qualcosa, «end» se si è arrivati in fondo. */
export function markOverflow(element: HTMLElement): void {
  const hidden = element.scrollWidth - element.clientWidth;
  if (hidden <= NEGLIGIBLE) {
    delete element.dataset.overflow;
    return;
  }
  element.dataset.overflow = element.scrollLeft < hidden - 1 ? "more" : "end";
  element.style.setProperty("--shown", String(element.clientWidth / element.scrollWidth));
  element.style.setProperty("--from", String(Math.min(1, Math.max(0, element.scrollLeft / hidden))));
}

/** Tiene aggiornati i segni dentro un testo: quando si scorre, quando si gira il telefono, quando arrivano i caratteri. */
export function watchOverflow(root: HTMLElement): (() => void) | undefined {
  const wide = [...root.querySelectorAll<HTMLElement>(WIDE)];
  if (wide.length === 0 || typeof ResizeObserver === "undefined") return undefined;
  const observer = new ResizeObserver((entries) => {
    for (const element of new Set(entries.map((entry) => entry.target.closest<HTMLElement>(WIDE)))) if (element) markOverflow(element);
  });
  for (const element of wide) {
    markOverflow(element);
    element.addEventListener("scroll", () => markOverflow(element), { passive: true });
    observer.observe(element);
    // Il contenuto cambia larghezza anche a riquadro fermo, quando arrivano i caratteri delle formule.
    if (element.firstElementChild) observer.observe(element.firstElementChild);
  }
  return () => observer.disconnect();
}
