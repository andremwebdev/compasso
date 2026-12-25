// Un IndexedDB finto che si può guastare a comando, per le prove sui salvataggi: il collegamento chiuso
// dal telefono, il disco pieno, l'archivio che non si apre, quello che non risponde.

import { IDBFactory } from "fake-indexeddb";

export interface FaultyArchive {
  /** Da passare all'app al posto di `window.indexedDB`. */
  readonly factory: IDBFactory;
  /** Chiude i collegamenti aperti, come fa iOS con le app rimaste a lungo in secondo piano. */
  closeConnections(): void;
  /** Con il disco pieno ogni scrittura risponde sì, e subito dopo la sua transazione viene annullata. */
  setFull(full: boolean): void;
  /** Quante delle prossime aperture falliscono con un errore. */
  failOpenings(count: number): void;
  /** Quante volte l'app ha provato ad aprire l'archivio. */
  readonly openings: () => number;
}

export function faultyArchive(real: IDBFactory = new IDBFactory()): FaultyArchive {
  const connections = new Set<IDBDatabase>();
  let full = false;
  let failing = 0;
  let openings = 0;

  const watch = (db: IDBDatabase): void => {
    connections.add(db);
    const transaction = db.transaction.bind(db);
    db.transaction = ((stores: string | string[], mode?: IDBTransactionMode) => {
      const tx = transaction(stores, mode);
      if (full && mode === "readwrite") {
        const objectStore = tx.objectStore.bind(tx);
        tx.objectStore = ((name: string) => {
          const store = objectStore(name);
          const put = store.put.bind(store);
          store.put = ((value: unknown) => {
            const request = put(value);
            request.addEventListener("success", () => {
              Object.defineProperty(tx, "error", { value: new DOMException("spazio finito", "QuotaExceededError") });
              try {
                tx.abort();
              } catch {
                // Già annullata da un'altra riga della stessa transazione.
              }
            });
            return request;
          }) as typeof store.put;
          return store;
        }) as typeof tx.objectStore;
      }
      return tx;
    }) as typeof db.transaction;
  };

  const factory = {
    open: (name: string, version?: number) => {
      openings += 1;
      if (failing > 0) {
        failing -= 1;
        throw new DOMException("Errore di passaggio.", "UnknownError");
      }
      const request = real.open(name, version);
      request.addEventListener("success", () => watch(request.result));
      return request;
    },
    deleteDatabase: (name: string) => real.deleteDatabase(name),
    cmp: (a: unknown, b: unknown) => real.cmp(a, b),
    databases: () => real.databases(),
  } as unknown as IDBFactory;

  return {
    factory,
    closeConnections: () => {
      for (const db of connections) db.close();
      connections.clear();
    },
    setFull: (value) => void (full = value),
    failOpenings: (count) => void (failing = count),
    openings: () => openings,
  };
}
