// @vitest-environment jsdom
// Due avvisi dell'app. «Versione nuova disponibile» compare solo insieme a una pagina nuova, mai sotto il dito (docs/controllo,
// D08-13); «Riprova» funziona anche quando il motore di Safari non richiede più un file che non si è caricato (D08-14).

import { h, render } from "preact";
import { act } from "preact/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const loading = vi.hoisted(() => ({ fails: true, calls: 0, ready: false }));
vi.mock("../../src/moduli/caricamento", async (original) => ({
  ...(await original<typeof import("../../src/moduli/caricamento")>()),
  areModulesLoaded: () => loading.ready,
  ensureModules: async () => {
    loading.calls += 1;
    if (loading.fails) throw new Error("rete assente");
  },
}));

import { page, WithModules } from "../../src/app/caricamento";
import { currentSection, screen, todaySession, updateReady } from "../../src/app/state";
import { connectUpdateNotice, updateNotice } from "../../src/app/update-notice";

connectUpdateNotice();

let container: HTMLElement;
beforeEach(() => {
  container = document.createElement("div");
  document.body.append(container);
  Object.assign(loading, { fails: true, calls: 0, ready: false });
  currentSection.value = "oggi";
  screen.value = { kind: "home" };
  updateReady.value = false;
  todaySession.value = null;
});
afterEach(() => {
  act(() => render(null, container));
  container.remove();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const settle = (): Promise<void> => act(async () => {
  for (let i = 0; i < 6; i += 1) await Promise.resolve();
});
const retry = async (): Promise<void> => {
  act(() => [...container.querySelectorAll("button")].find((button) => button.textContent?.trim() === "Riprova")?.click());
  await settle();
};

describe("«Versione nuova disponibile»", () => {
  it("arrivata mentre si guarda una pagina, aspetta la pagina dopo", () => {
    updateReady.value = true;
    expect(updateNotice.value).toBe(false);
    currentSection.value = "tu";
    expect(updateNotice.value).toBe(true);
  });

  it("mai dentro un esercizio, una lezione o una simulazione; tornando alla pagina iniziale sì", () => {
    updateReady.value = true;
    for (const inside of [{ kind: "exam" }, { kind: "lesson", code: "V1.M01.L01" }] as const) {
      screen.value = inside;
      expect(updateNotice.value).toBe(false);
    }
    screen.value = { kind: "home" };
    expect(updateNotice.value).toBe(true);
  });

  it("in Oggi anche al cambio di fase, e quando l'app va in secondo piano", () => {
    updateReady.value = true;
    todaySession.value = { date: "2027-01-20", minutes: 20, track: "V1", lesson: null, phase: 1, doneInPhase: 0, startedAt: "2027-01-20T18:00:00.000Z" };
    expect(updateNotice.value).toBe(true);
    currentSection.value = "oggi";
    updateNotice.value = false;
    document.dispatchEvent(new Event("visibilitychange"));
    expect(updateNotice.value).toBe(false);
    vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
    document.dispatchEvent(new Event("visibilitychange"));
    expect(updateNotice.value).toBe(true);
  });
});

describe("«Riprova»", () => {
  const mount = async (): Promise<void> => {
    act(() => render(h(WithModules, { modules: ["V1.M06"], children: () => h("p", null, "Contenuto") }), container));
    await settle();
  };

  it("senza rete lo dice e non riapre niente; quando la rete torna ma il file resta rifiutato, riapre l'app", async () => {
    const reload = vi.spyOn(page, "reload").mockImplementation(() => undefined);
    const answers = vi.fn<() => Promise<{ ok: boolean }>>().mockRejectedValue(new Error("rete assente"));
    vi.stubGlobal("fetch", answers);
    await mount();
    expect(container.textContent).toContain("Non riesco a caricare questa parte dell'app.");
    expect(answers).not.toHaveBeenCalled();
    await retry();
    expect(container.textContent).toContain("sembra che manchi la rete");
    expect(reload).not.toHaveBeenCalled();
    answers.mockResolvedValue({ ok: true });
    await retry();
    expect(loading.calls).toBe(3);
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it("se il secondo tentativo riesce, non si riapre niente", async () => {
    const reload = vi.spyOn(page, "reload").mockImplementation(() => undefined);
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: true })));
    await mount();
    loading.fails = false;
    await retry();
    expect(loading.calls).toBe(2);
    expect(reload).not.toHaveBeenCalled();
  });
});
