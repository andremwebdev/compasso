// Rifà in Chrome i difetti del controllo generale 8 (docs/controllo/parte-08.md) e dice quali ci sono ancora.
// Per le chat delle correzioni: prima di correggere deve dire «C'È», dopo «non si vede più».
//   node scripts/controllo-08-prove.mjs                  tutte le prove (circa un minuto, più la compilazione)
//   node scripts/controllo-08-prove.mjs D08-04 D08-07    solo queste
//   node scripts/controllo-08-prove.mjs --senza-build    usa dist/telefono così com'è
// Tocca i pulsanti come un dito, su uno schermo da iPhone XR. Non cambia niente nel repository e non fa parte di
// `npm test`. Fuori restano D08-14, D08-17, D08-21 e D08-23: si guardano a occhio, o servono Safari.

import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadTool } from "./carica-strumento.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "dist", "telefono");
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const rome = (text) => Date.parse(`${text}+01:00`); // date d'inverno: un'ora avanti rispetto a Greenwich

// ───────────────────────────── il sito finto ─────────────────────────────

const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".woff2": "font/woff2", ".png": "image/png", ".webmanifest": "application/manifest+json" };

/** Serve una cartella che si può cambiare al volo (`site.dir`): è una pubblicazione nuova. */
async function startSite() {
  const site = { dir: dist };
  const server = createServer((request, response) => {
    const name = decodeURIComponent(new URL(request.url, "http://sito").pathname).slice(1) || "index.html";
    const file = path.join(site.dir, name);
    if (!file.startsWith(site.dir) || !existsSync(file)) return void response.writeHead(404).end();
    response.writeHead(200, { "content-type": TYPES[path.extname(file)] ?? "application/octet-stream" }).end(readFileSync(file));
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  site.base = `http://127.0.0.1:${server.address().port}/`;
  site.close = () => { server.closeAllConnections(); server.close(); };
  return site;
}

// ───────────────────────────── il telefono ─────────────────────────────

/** Una scheda con gli aiuti che servono alle prove, sopra test/chrome.ts. */
class Phone {
  constructor(page, base) { this.page = page; this.base = base; }

  static async open(chrome, base, { width = 414, clock = null, script = null } = {}) {
    const phone = new Phone(await chrome.newPage(width, 896), base);
    await phone.send("Emulation.setTimezoneOverride", { timezoneId: "Europe/Rome" });
    // Orologio spostabile: setClock(istante). Solo Date cambia, i timer restano quelli veri.
    if (clock !== null) await phone.before(`(() => { const Real = Date; let shift = ${clock} - Real.now(); globalThis.setClock = (at) => { shift = at - Real.now(); }; globalThis.Date = class extends Real { constructor(...a) { if (a.length) super(...a); else super(Real.now() + shift); } static now() { return Real.now() + shift; } }; })()`);
    if (script) await phone.before(script);
    await phone.page.goto(base);
    await phone.ready();
    return phone;
  }

  send(method, params = {}) { return this.page.chrome.send(method, params, this.page.sessionId); }
  /** Uno script che gira prima di quelli dell'app, a ogni apertura. */
  before(source) { return this.send("Page.enable").then(() => this.send("Page.addScriptToEvaluateOnNewDocument", { source })); }
  run(fn, ...args) { return this.page.evaluate(`(${fn})(...${JSON.stringify(args)})`); }
  async until(fn, ms = 10_000, ...args) {
    for (const start = Date.now(); Date.now() - start < ms; await sleep(25)) if (await this.run(fn, ...args).catch(() => false)) return true;
    return false;
  }
  async ready() {
    await this.until(() => !!document.querySelector("main") && !document.querySelector(".loading") && !document.body.textContent.includes("Apertura dei dati"));
    await sleep(60);
  }
  async reload() { await this.page.reload(); await this.ready(); }
  has(selector, text = "") { return this.run((s, t) => [...document.querySelectorAll(s)].some((e) => e.textContent.includes(t)), selector, text); }
  text() { return this.run(() => document.querySelector("main")?.innerText ?? ""); }

  /** Il punto dove toccare un elemento, dopo averlo portato in mezzo allo schermo (o appena sopra la barra in fondo). */
  async point(selector, text = "", nth = 0, atBottom = false) {
    const at = await this.run((s, t, n, atBottom) => {
      const e = [...document.querySelectorAll(s)].filter((x) => x.textContent.includes(t))[n];
      if (!e) return null;
      e.scrollIntoView({ block: "center" });
      if (atBottom) scrollBy(0, e.getBoundingClientRect().bottom - document.querySelector("nav.tab-bar").getBoundingClientRect().top + 8);
      const r = e.getBoundingClientRect();
      return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    }, selector, text, nth, atBottom);
    if (!at) throw new Error(`non trovo ${selector} «${text}»`);
    return at;
  }
  async touch({ x, y }) { await this.page.bringToFront(); await this.page.touch("start", x, y); await this.page.touch("end", x, y); }
  async tap(selector, text = "", nth = 0) { await this.touch(await this.point(selector, text, nth)); await this.ready(); }
  section(name) { return this.tap("nav.tab-bar button", name); }

  /** Va dritto a una schermata, come fa il pulsante «indietro» del browser. */
  async go(section, screen) {
    await this.run((state) => { history.pushState(state, ""); dispatchEvent(new PopStateEvent("popstate", { state })); scrollTo(0, 0); }, { compasso: true, section, screen });
    await this.ready();
    await sleep(120);
  }
  lesson(code) { return this.go("teoria", { kind: "lesson", code }); }
  exercise(generator, level) {
    return this.go("esercizi", { kind: "practice", key: `prova-${Math.random()}`, plan: { title: generator, items: [{ generator, level }], endless: true, context: "esercizi", lesson: null, check: null } });
  }

  /** Tutto quello che c'è nell'archivio. */
  stored() {
    return this.run(() => new Promise((resolve, reject) => {
      const request = indexedDB.open("compasso");
      request.onerror = () => reject(request.error);
      request.onsuccess = async () => {
        const db = request.result, out = {};
        for (const name of db.objectStoreNames) out[name] = await new Promise((done) => { const all = db.transaction(name).objectStore(name).getAll(); all.onsuccess = () => done(all.result); });
        db.close();
        resolve(out);
      };
    }));
  }
  async put(store, items) {
    await this.run((store, items) => new Promise((resolve) => {
      const request = indexedDB.open("compasso");
      request.onsuccess = () => { const tx = request.result.transaction(store, "readwrite"); for (const item of items) tx.objectStore(store).put(item); tx.oncomplete = () => { request.result.close(); resolve(true); }; };
    }), store, items);
    await this.reload();
  }
  async exam() { return (await this.stored()).meta.find((item) => item.key === "exam")?.value ?? null; }

  /** Mette un file nel campo «Importa» o «Unisci», come se Andrea l'avesse scelto. */
  async backup(which, data) {
    await this.section("Tu");
    await this.run((label, text) => {
      const input = document.querySelector(`input[aria-label="${label}"]`), files = new DataTransfer();
      files.items.add(new File([text], "backup.json", { type: "application/json" }));
      input.files = files.files;
      input.dispatchEvent(new Event("change", { bubbles: true }));
    }, which === "importa" ? "File da importare" : "File da unire", JSON.stringify({ app: "compasso", exportedAt: "2026-12-20T10:00:00.000Z", data }));
    await sleep(300);
    if (which === "importa" && (await this.has("main button", "Sostituisci"))) await this.tap("main button", "Sostituisci");
    await sleep(300);
  }
}

const attempt = (id, extra = {}) => ({
  id, at: "2026-12-20T10:00:00.000Z", skill: "V1.M06.A04", generator: "V1.M06.A04.g1", seed: 1, level: 1, lesson: null, question: null,
  outcome: "correct", error: null, distraction: false, hints: 0, millis: 20_000, context: "esercizi", ...extra,
});
const finished = (code) => ({ code, reached: 999, completed: true, startedAt: "2026-12-01T10:00:00.000Z", updatedAt: "2026-12-01T10:00:00.000Z", completedAt: "2026-12-01T10:00:00.000Z" });
const giveUp = (phone) => phone.tap(".exercise-actions button", "Non lo so");

/** Una pubblicazione nuova: gli stessi file con un'altra versione nel service worker. */
function publishAgain() {
  const dir = mkdtempSync(path.join(tmpdir(), "compasso-nuova-"));
  cpSync(dist, dir, { recursive: true });
  const file = path.join(dir, "sw.js"), text = readFileSync(file, "utf8");
  const version = text.match(/"([0-9a-f]{12})"/)?.[1];
  if (!version) throw new Error("non trovo la versione in sw.js");
  writeFileSync(file, text.replaceAll(version, "b00000000000"));
  return dir;
}

// ───────────────────────────── le prove ─────────────────────────────
// Ognuna riceve un Chrome con il profilo vuoto e restituisce { there, seen }: il difetto c'è? che cosa si è visto?

const TESTS = {
  "D08-01": ["archivio chiuso mentre l'app è aperta", async ({ chrome, base }) => {
    const phone = await Phone.open(chrome, base);
    await phone.exercise("V1.M01.A02.g1", 1);
    // Una richiesta di aggiornare la base di dati chiude il collegamento dell'app; poi si annulla, e i dati restano com'erano.
    await phone.run(() => new Promise((resolve) => { const request = indexedDB.open("compasso", 99); request.onupgradeneeded = () => request.transaction.abort(); request.onerror = () => resolve(true); }));
    await giveUp(phone);
    const answered = await phone.has(".verdict-title"), warned = await phone.has("[role=alert]");
    await phone.reload();
    const saved = (await phone.stored()).attempts.length;
    return { there: !warned && saved === 0, seen: `esito mostrato: ${answered}, avviso: ${warned}, tentativi salvati: ${saved} su 1` };
  }],

  "D08-02": ["memoria piena: scrittura annullata dopo il «sì» della richiesta", async ({ chrome, base }) => {
    // Come con il disco pieno: la richiesta riesce, poi la transazione si annulla.
    const phone = await Phone.open(chrome, base, { script: `(() => { const put = IDBObjectStore.prototype.put; IDBObjectStore.prototype.put = function (...a) { const request = put.apply(this, a); if (globalThis.full) request.addEventListener("success", () => this.transaction.abort()); return request; }; })()` });
    await phone.exercise("V1.M01.A02.g1", 1);
    await phone.run(() => { globalThis.full = true; });
    await giveUp(phone);
    const warned = await phone.has("[role=alert]");
    await phone.reload();
    const saved = (await phone.stored()).attempts.length;
    return { there: !warned && saved === 0, seen: `avviso: ${warned}, tentativi salvati: ${saved} su 1` };
  }],

  "D08-03": ["archivio che non si apre una volta sola", async ({ chrome, base }) => {
    const first = await Phone.open(chrome, base);
    await first.put("attempts", [attempt("uno"), attempt("due")]);
    const phone = await Phone.open(chrome, base, { script: `(() => { const open = IDBFactory.prototype.open; let failed = false; IDBFactory.prototype.open = function (...a) { if (failed) return open.apply(this, a); failed = true; const fake = { error: new DOMException("prova", "UnknownError") }; setTimeout(() => fake.onerror?.({ target: fake }), 5); return fake; }; })()` });
    const warned = (await phone.has("[role=alert]")) || (await phone.text()).includes("Non riesco");
    await phone.section("Tu");
    const count = Number((await phone.text()).match(/nel registro: (\d+)/)?.[1] ?? NaN);
    return { there: !warned && count === 0, seen: `avviso: ${warned}, tentativi mostrati: ${count} su 2` };
  }],

  "D08-04": ["sessione di Oggi a cavallo della mezzanotte", async ({ chrome, base }) => {
    const phone = await Phone.open(chrome, base, { clock: rome("2027-01-12T23:50:00") });
    await phone.put("lessons", [finished("V1.M01.L01")]);
    await phone.tap("main button", "Inizia la sessione");
    for (let i = 0; i < 4 && !(await phone.has(".exercise-actions button", "Non lo so")); i += 1) await phone.tap("main button", "Salta questa fase");
    await phone.run((at) => globalThis.setClock(at), rome("2027-01-13T00:05:00"));
    await giveUp(phone);
    const lost = (await phone.text()).includes("Quanto tempo hai oggi?");
    return { there: lost, seen: lost ? "alle 00:05 la sessione è sparita" : "la sessione continua" };
  }],

  "D08-05": ["backup rovinato", async ({ chrome, base }) => {
    const phone = await Phone.open(chrome, base);
    const mine = [1, 2, 3, 4, 5].map((n) => attempt(`mio-${n}`));
    await phone.put("attempts", mine);
    const seen = [];
    let there = false;
    // Un tentativo senza identificatore: i dati del telefono non devono sparire.
    const { id: _, ...nameless } = attempt("x");
    await phone.backup("importa", { version: 5, attempts: [attempt("suo"), nameless] });
    const left = (await phone.stored()).attempts.length;
    if (left < 2) there = true;
    seen.push(`senza identificatore: restano ${left} tentativi (erano 5, nel file 2)`);
    // Una data illeggibile: riaperta l'app, si deve arrivare a «Tu» (Oggi compare, le altre sezioni restavano bianche).
    await phone.reload();
    await phone.backup("importa", { version: 5, attempts: [attempt("suo", { at: "ieri" })] });
    await phone.reload();
    await phone.touch(await phone.point("nav.tab-bar button", "Tu"));
    await sleep(500);
    const blank = (await phone.text()).trim().length < 20;
    if (blank) there = true;
    seen.push(`data illeggibile: «Tu» ${blank ? "resta bianca" : "si apre"}`);
    return { there, seen: seen.join("; ") };
  }],

  "D08-06": ["lezione finita in una scheda, aperta anche nell'altra", async ({ chrome, base }) => {
    const code = "V1.M06.L04", start = { code, reached: 2, completed: false, startedAt: "2026-12-01T10:00:00.000Z", updatedAt: "2026-12-01T10:00:00.000Z", completedAt: null };
    const old = await Phone.open(chrome, base);
    await old.put("lessons", [start]);
    await old.lesson(code);
    // L'altra scheda finisce la lezione.
    const other = await Phone.open(chrome, base);
    await other.put("lessons", [finished(code)]);
    // Qui si risponde e si continua dal tratto dove si era.
    await old.page.bringToFront();
    await old.run(async () => {
      const box = [...document.querySelectorAll(".box-question")].at(-1), button = (name) => [...box.querySelectorAll("button")].find((e) => e.textContent.trim() === name);
      if (box?.querySelector(".option")) { box.querySelector(".option").click(); await new Promise((done) => setTimeout(done, 50)); button("Conferma")?.click(); } else if (box) button("Non lo so")?.click();
      await new Promise((done) => setTimeout(done, 100));
    });
    await old.tap(".lesson-footer button", "Continua");
    const saved = (await old.stored()).lessons.find((item) => item.code === code);
    return { there: saved?.completed !== true, seen: `salvato: completata ${saved?.completed}, tratto ${saved?.reached}` };
  }],

  "D08-07": ["app lasciata aperta fino al giorno dopo", async ({ chrome, base }) => {
    const phone = await Phone.open(chrome, base, { clock: rome("2027-01-12T22:00:00") });
    await phone.run((at) => globalThis.setClock(at), rome("2027-01-13T08:00:00"));
    await phone.tap("main button", "Inizia la sessione");
    const started = !(await phone.text()).includes("Quanto tempo hai oggi?");
    return { there: !started, seen: `la mattina dopo «Inizia la sessione» ${started ? "funziona" : "non risponde"}` };
  }],

  "D08-08": ["«Lo so già» superato con «Esercizio simile»", async ({ chrome, base }) => {
    const phone = await Phone.open(chrome, base);
    await phone.section("Esercizi");
    await phone.tap("main button", "Lo so già");
    let right = 0, wrong = 0;
    for (let i = 0; i < 60 && right < 4; i += 1) {
      await phone.tap(".option", "", 0);
      await phone.tap(".exercise-actions button", "Conferma");
      if (await phone.has(".verdict-title", "iusta")) right += 1; else wrong += 1;
      if (right < 4) { if (!(await phone.has(".exercise-actions button", "Esercizio simile"))) return { there: false, seen: "«Esercizio simile» non c'è più" }; await phone.tap(".exercise-actions button", "Esercizio simile"); }
    }
    for (let i = 0; i < 5; i += 1) {
      const next = (await phone.has(".exercise-actions button", "Avanti")) ? "Avanti" : "Fine";
      if (!(await phone.has(".exercise-actions button", next))) break;
      await phone.tap(".exercise-actions button", next);
      if (await phone.has(".exercise-actions button", "Non lo so")) await giveUp(phone);
    }
    const check = (await phone.stored()).checks.at(-1);
    return { there: check?.passed === true, seen: `${right} giuste e ${wrong} sbagliate sul primo esercizio, gli altri non dati: superato ${check?.passed}` };
  }],

  "D08-09": ["simulazione consegnata in una scheda e aperta in un'altra", async ({ chrome, base }) => {
    const a = await Phone.open(chrome, base, { clock: rome("2027-01-12T15:00:00") });
    await a.section("Test");
    await a.tap("main button", "Comincia la simulazione");
    await a.until(() => !!document.querySelector(".exam-bar"), 30_000);
    const b = await Phone.open(chrome, base, { clock: rome("2027-01-12T15:00:05") });
    await b.tap(".update-banner button", "Riprendi");
    for (let i = 0; i < 6; i += 1) { await a.tap(".options .option", "", i % 5); await a.tap(".exam-steps button", "Avanti"); }
    await a.tap("button.exam-hand-in", "Consegna");
    await a.tap(".exam-confirm button", "Sì, consegna");
    const given = async () => (await a.stored()).attempts.filter((item) => item.outcome !== "skipped").length;
    const before = await given();
    // La scheda dimenticata torna davanti e il suo tempo finisce.
    await b.page.bringToFront();
    await b.run((at) => globalThis.setClock(at), rome("2027-01-12T16:10:00"));
    await sleep(2500);
    const after = await given();
    return { there: after < before, seen: `risposte nel registro: ${before} dopo la consegna, ${after} dopo che è scaduto il tempo dell'altra scheda` };
  }],

  "D08-10": ["tabelle delle lezioni senza spazi tra le colonne", async ({ chrome, base }) => {
    const phone = await Phone.open(chrome, base);
    const codes = ["V1.M09.L01", "V1.M06.L02", "V1.M14.L01", "V1.M02.L07"];
    await phone.put("lessons", codes.map(finished));
    let tables = 0, tight = 0;
    for (const code of codes) {
      await phone.lesson(code);
      const gaps = await phone.run(() => [...document.querySelectorAll("main .rich table")].map((table) => {
        // Il bordo di ciò che si vede in una cella: senza la copia delle formule per i lettori di schermo.
        const ink = (cell) => {
          const walker = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT), edges = [];
          for (let node = walker.nextNode(); node; node = walker.nextNode()) {
            if (node.parentElement.closest(".katex-mathml") || !node.textContent.replace(/[\u200b\s]/g, "")) continue;
            const range = document.createRange();
            range.selectNodeContents(node);
            for (const r of range.getClientRects()) if (r.width > 0.5) edges.push(r.left, r.right);
          }
          return edges.length ? [Math.min(...edges), Math.max(...edges)] : null;
        };
        let least = Infinity;
        for (const row of table.rows) for (let i = 1; i < row.cells.length; i += 1) { const left = ink(row.cells[i - 1]), right = ink(row.cells[i]); if (left && right) least = Math.min(least, right[0] - left[1]); }
        return least;
      }));
      tables += gaps.length;
      tight += gaps.filter((gap) => gap < 8).length;
    }
    return { there: tight > 0, seen: `${tight} tabelle su ${tables} con due colonne a meno di 8 px` };
  }],

  "D08-11": ["formule lunghe tagliate senza nessun segno", async ({ chrome, base }) => {
    const phone = await Phone.open(chrome, base);
    const codes = ["V1.M04.L03", "V1.M04.L10", "V1.M10.L10", "V1.M11.L10", "V1.M06.L05"];
    await phone.put("lessons", codes.map(finished));
    let long = 0, silent = 0;
    for (const code of codes) {
      await phone.lesson(code);
      const marks = await phone.run(() => [...document.querySelectorAll("main .formula-display, main .rich table")]
        .filter((e) => e.scrollWidth - e.clientWidth > 4)
        .map((e) => /continua/.test(getComputedStyle(e, "::after").content) && getComputedStyle(e, "::after").visibility === "visible"));
      long += marks.length;
      silent += marks.filter((mark) => !mark).length;
    }
    return { there: long === 0 || silent > 0, seen: `${silent} su ${long} formule e tabelle più larghe dello schermo non dicono che continuano` };
  }],

  "D08-12": ["rimandi a teoremi e definizioni che non aprono niente", async ({ chrome, base }) => {
    const phone = await Phone.open(chrome, base);
    const codes = ["V1.M06.L03", "V1.M04.L05", "V1.M10.L09", "V1.M11.L05"];
    await phone.put("lessons", codes.map(finished));
    let all = 0, dead = 0;
    for (const code of codes) {
      if (await phone.has(".sheet")) await phone.tap(".sheet button", "Chiudi");
      await phone.lesson(code);
      // Tra tutti i rimandi, quelli con il codice di un teorema (T) o di una definizione (D).
      const places = await phone.run(() => [...document.querySelectorAll("main [data-ref]")].flatMap((e, i) => (/^V\d\.M\d\d\.[TD]\d\d$/.test(e.dataset.ref) ? [i] : [])));
      for (const place of places) {
        if (await phone.has(".sheet")) await phone.tap(".sheet button", "Chiudi"); // la scheda di quello prima
        await phone.lesson(code);
        await phone.run((i) => document.querySelectorAll("main [data-ref]")[i].click(), place);
        await sleep(200);
        all += 1;
        if (!(await phone.has(".sheet")) && (await phone.has(".lesson-header .eyebrow", code))) dead += 1;
      }
    }
    return { there: dead > 0, seen: `${dead} su ${all} in quattro lezioni` };
  }],

  "D08-13": ["l'avviso «Versione nuova» sposta la pagina", async ({ chrome, base, site }) => {
    const phone = await Phone.open(chrome, base);
    await phone.until(() => navigator.serviceWorker.controller !== null, 20_000);
    await phone.exercise("V1.M01.A02.g1", 1);
    const place = () => phone.run(() => [...document.querySelectorAll(".exercise-actions button")].find((e) => e.textContent === "Conferma").getBoundingClientRect().top);
    await phone.run(() => scrollTo(0, 0));
    const before = await place();
    const dir = publishAgain();
    try {
      site.dir = dir;
      await phone.run(() => document.dispatchEvent(new Event("visibilitychange")));
      const came = await phone.until(() => [...document.querySelectorAll("*")].some((e) => e.children.length === 0 && /Versione nuova/.test(e.textContent)), 20_000);
      const moved = Math.round((await place()) - before);
      return { there: came && Math.abs(moved) > 4, seen: `avviso arrivato: ${came}, «Conferma» spostato di ${moved} px` };
    } finally {
      site.dir = dist;
      rmSync(dir, { recursive: true, force: true });
    }
  }],

  "D08-15": ["riordino: doppio tocco su «Avanti»", async ({ chrome, base }) => {
    const phone = await Phone.open(chrome, base);
    await phone.exercise("V1.M11.A08.g1", 2);
    // Con «Avanti» in fondo allo schermo, dove si trova dopo aver letto la soluzione (a metà schermo non succede).
    let hits = 0;
    const times = 30;
    for (let i = 0; i < times; i += 1) {
      if (await phone.has(".exercise-actions button", "Non lo so")) await giveUp(phone);
      const before = (await phone.stored()).attempts.length, at = await phone.point(".exercise-actions button", "Avanti", 0, true);
      await phone.touch(at);
      await sleep(120);
      await phone.touch(at);
      await phone.ready();
      if ((await phone.stored()).attempts.length > before) hits += 1;
    }
    return { there: hits > 0, seen: `${hits} volte su ${times} registrato un esercizio mai guardato` };
  }],

  "D08-16": ["dati di una versione più nuova", async ({ chrome, base }) => {
    const blank = await chrome.newPage();
    await blank.goto(`${base}manifest.webmanifest`);
    await blank.evaluate(`new Promise((resolve) => { const request = indexedDB.open("compasso", 99); request.onsuccess = () => { request.result.close(); resolve(true); }; })`);
    const phone = await Phone.open(chrome, base);
    const line = (await phone.run(() => document.body.innerText)).split("\n").find((text) => text.includes("versione")) ?? "(nessun messaggio)";
    return { there: line.includes("NaN"), seen: `«${line.slice(0, 90)}…»` };
  }],

  "D08-18": ["segni di Markdown in Padronanza", async ({ chrome, base }) => {
    const phone = await Phone.open(chrome, base);
    await phone.go("tu", { kind: "mastery" });
    const lines = await phone.run(() => [...document.querySelectorAll("main li, main p, main summary, main span")].filter((e) => e.children.length === 0 && /\*\*|`/.test(e.textContent)).map((e) => e.textContent.slice(0, 60)));
    return { there: lines.length > 0, seen: `${lines.length} righe${lines[0] ? `, per esempio «${lines[0]}…»` : ""}` };
  }],

  "D08-19": ["scheda del glossario ed Esc", async ({ chrome, base }) => {
    const phone = await Phone.open(chrome, base);
    await phone.lesson("V1.M06.L04");
    await phone.tap("main [data-ref]", "disequazion");
    const opened = await phone.has(".sheet");
    for (const type of ["keyDown", "keyUp"]) await phone.send("Input.dispatchKeyEvent", { type, key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
    await sleep(200);
    const still = await phone.has(".sheet");
    return { there: opened && still, seen: `aperta: ${opened}, dopo Esc ancora aperta: ${still}` };
  }],

  "D08-20": ["opzioni senza nome per il lettore di schermo", async ({ chrome, base }) => {
    const phone = await Phone.open(chrome, base);
    await phone.exercise("V1.M06.A04.g1", 4);
    const { nodes } = await phone.send("Accessibility.getFullAXTree");
    const options = nodes.filter((node) => node.role?.value === "radio"), nameless = options.filter((node) => !String(node.name?.value ?? "").trim());
    return { there: nameless.length > 0, seen: `${nameless.length} opzioni su ${options.length} senza nome` };
  }],

  "D08-22": ["pagina più larga dello schermo a 375 px", async ({ chrome, base }) => {
    const phone = await Phone.open(chrome, base, { width: 375 });
    await phone.put("lessons", [finished("V1.M04.L05")]);
    await phone.lesson("V1.M04.L05");
    const extra = await phone.run(() => document.documentElement.scrollWidth - 375);
    return { there: extra > 1, seen: `V1.M04.L05 esce di ${extra} px` };
  }],
};

// ───────────────────────────── giro ─────────────────────────────

const args = process.argv.slice(2);
const build = !args.includes("--senza-build");
const wanted = args.filter((arg) => !arg.startsWith("--"));
const unknown = [...wanted.filter((code) => !TESTS[code]), ...args.filter((arg) => arg.startsWith("--") && arg !== "--senza-build")];
if (unknown.length > 0) {
  console.error(`Non conosco: ${unknown.join(", ")}. Ci sono: ${Object.keys(TESTS).join(", ")} e --senza-build.`);
  process.exit(1);
}
if (build) execFileSync(process.execPath, [path.join(root, "scripts", "build.mjs"), "telefono"], { cwd: root, stdio: ["ignore", "ignore", "inherit"] });

const { Chrome, findChrome } = await loadTool("../chrome");
const executable = findChrome();
if (!executable) {
  console.error("Chrome non c'è: installalo o indicalo con CHROME_PATH.");
  process.exit(1);
}
const site = await startSite();
let left = 0;
for (const code of wanted.length > 0 ? wanted : Object.keys(TESTS)) {
  const [title, run] = TESTS[code];
  const chrome = await Chrome.launch(executable);
  try {
    const { there, seen } = await run({ chrome, base: site.base, site });
    if (there) left += 1;
    console.log(`${code}  ${there ? "C'È" : "non si vede più"}  ${title} — ${seen}`);
  } catch (error) {
    console.log(`${code}  PROVA NON RIUSCITA  ${title} — ${error.message}`);
  } finally {
    await chrome.close();
  }
}
site.close();
console.log(`\n${left} difetti ancora presenti.`);
