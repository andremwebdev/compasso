// Il caricamento dei moduli visto dall'interfaccia. Le schermate che mostrano il testo di una lezione o
// generano esercizi chiedono prima i moduli che servono (useModules o <WithModules>): finché non sono
// arrivati compare «Caricamento…». Tutto il resto (navigazione, Oggi, elenchi) usa l'indice leggero.

import { signal } from "@preact/signals";
import type { ComponentChildren } from "preact";
import { useEffect, useState } from "preact/hooks";
import { moduleOf, type GeneratorCode, type LessonCode, type ModuleCode } from "../codici";
import { areModulesLoaded, ensureModules, onModuleLoaded } from "../moduli/caricamento";
import { contentIndex } from "../moduli/indice";

/** Cresce di uno a ogni modulo caricato: chi lo legge si ridisegna quando arriva un modulo. */
export const modulesVersion = signal(0);
onModuleLoaded(() => {
  modulesVersion.value += 1;
});

/** I moduli che hanno almeno una lezione scritta (servono a flashcard, dimostrazioni, glossario). */
export const modulesWithLessons: readonly ModuleCode[] = contentIndex.filter((module) => module.lessons.length > 0).map((module) => module.code);

/** I moduli dei codici indicati (lezioni, generatori, definizioni, teoremi, flashcard). */
export const modulesOf = (codes: Iterable<string>): ModuleCode[] => [...new Set([...codes].map((code) => moduleOf(code as LessonCode | GeneratorCode)))];

export interface ModulesState {
  readonly ready: boolean;
  readonly failed: boolean;
  /** Vero dopo un secondo tentativo andato male: manca la rete. */
  readonly offline: boolean;
  readonly retry: () => void;
}

/** Vero se il sito risponde: la pagina dell'app si riesce a scaricare. */
async function siteAnswers(): Promise<boolean> {
  try {
    return (await fetch("./index.html", { cache: "no-store" })).ok;
  } catch {
    return false;
  }
}

/** Riapre l'app da capo (nei test si sostituisce). */
export const page = { reload: (): void => window.location.reload() };

/** Chiede i moduli indicati e dice se sono pronti. */
export function useModules(codes: readonly ModuleCode[]): ModulesState {
  void modulesVersion.value;
  const key = [...new Set(codes)].sort().join(",");
  const ready = areModulesLoaded(codes);
  const [failed, setFailed] = useState(false);
  // Quante volte si è toccato «Riprova» per questi moduli (per altri si ricomincia da zero).
  const [retries, setRetries] = useState({ key, count: 0 });
  const attempt = retries.key === key ? retries.count : 0;
  useEffect(() => {
    if (ready) return;
    let alive = true;
    setFailed(false);
    ensureModules(codes).catch(async () => {
      // Il motore di Safari ricorda che un file non si è caricato e non lo chiede più: da lì in poi «Riprova» fallisce anche
      // con la rete (docs/controllo, D08-14). Se il sito risponde l'unico rimedio è riaprire l'app; lezione, serie, sessione
      // e prova sono salvate.
      if (attempt > 0 && (await siteAnswers())) {
        if (alive) page.reload();
        return;
      }
      if (alive) setFailed(true);
    });
    return () => {
      alive = false;
    };
    // key riassume codes: lo stesso elenco in un array nuovo non deve ricaricare.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, attempt, ready]);
  return { ready, failed, offline: failed && attempt > 0, retry: () => setRetries({ key, count: attempt + 1 }) };
}

/** Mostra il contenuto solo quando i moduli sono caricati; intanto «Caricamento…». */
export function WithModules({ modules, children }: { readonly modules: readonly ModuleCode[]; readonly children: () => ComponentChildren }) {
  const state = useModules(modules);
  if (state.ready) return <>{children()}</>;
  if (state.failed) {
    return (
      <div class="notice">
        <p>{state.offline ? "Non riesco ancora a caricare questa parte dell'app: sembra che manchi la rete. Quando torna, tocca «Riprova»." : "Non riesco a caricare questa parte dell'app."}</p>
        <button type="button" class="button" onClick={state.retry}>
          Riprova
        </button>
      </div>
    );
  }
  return (
    <p class="muted loading" role="status">
      Caricamento…
    </p>
  );
}
