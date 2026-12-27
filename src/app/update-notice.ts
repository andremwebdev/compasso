// Quando mostrare «Versione nuova disponibile». L'avviso sta in cima e sposta in basso tutta la pagina: se arriva mentre
// Andrea sta per toccare un'opzione, il dito ne sceglie un'altra, anche nella simulazione (docs/controllo, D08-13). Quindi
// compare solo insieme a una pagina nuova, e solo nelle pagine iniziali delle sezioni.

import { effect, signal } from "@preact/signals";
import { currentSection, screen, todaySession, updateReady } from "./state";

/** Vero se l'avviso si vede adesso. */
export const updateNotice = signal(false);

/** Legge i segnali senza seguirli: che la versione nuova sia pronta, da solo, non deve ridisegnare la pagina. */
const look = (): void => {
  updateNotice.value = updateReady.peek() && screen.peek().kind === "home";
};

/** Da qui in poi si decide a ogni cambio di pagina (in Oggi anche di fase), e quando l'app va in secondo piano. */
export function connectUpdateNotice(): void {
  effect(() => {
    void currentSection.value;
    void screen.value;
    void todaySession.value?.phase;
    look();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") look();
  });
}
