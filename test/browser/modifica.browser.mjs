// Passo 2 nel browser: tabella dei punti, modifica sulla sezione (trascina, doppio clic, clic destro), Annulla e Ripeti,
// stesso documento e stesso FS da testo, tabella e trascinamento. Dati simulati.
// Uso: node test/browser/modifica.browser.mjs <cartella dell'app> [percorso di Chrome]
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { join, normalize, extname, resolve } from "node:path";
import { chromium } from "playwright-core";

const radice = resolve(process.argv[2] ?? "."), exe = process.argv[3] ?? "/usr/bin/google-chrome";
const TIPI = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" };
const server = createServer((req, res) => {
  const f = join(radice, normalize(decodeURIComponent(new URL(req.url, "http://x").pathname)).replace(/^([/\\])+/, ""));
  if (!f.startsWith(radice)) { res.writeHead(403).end(); return; }
  try { const b = readFileSync(f); res.writeHead(200, { "Content-Type": TIPI[extname(f)] ?? "application/octet-stream" }).end(b); }
  catch { res.writeHead(404).end(); }
});
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const url = `http://127.0.0.1:${server.address().port}/index.html`;
const browser = await chromium.launch({ executablePath: exe });
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const eq = (a, b, m) => { assert.deepEqual(a, b, m); n++; };
const errori = [];
async function apri(width, extra = {}) {
  const page = await browser.newPage({ viewport: { width, height: 800 }, acceptDownloads: true, ...extra });
  page.on("pageerror", (e) => errori.push(e.message));
  page.on("console", (m) => m.type() === "error" && !m.text().startsWith("Failed to load resource") && errori.push(m.text()));
  page.on("dialog", (d) => d.accept());
  await page.goto(url);
  return page;
}
// Legge il file che «Salva» produce, senza aspettare lo scaricamento del browser: dopo molti scaricamenti ravvicinati
// il Chrome del runner non emette più l'evento (lo scaricamento vero è provato in interfaccia.browser.mjs).
const doc = async (page) => {
  await page.evaluate(() => {
    if (!window.__originale) { window.__originale = URL.createObjectURL.bind(URL); URL.createObjectURL = (b) => { if (b.type === "application/json") window.__salvato = b.text(); return window.__originale(b); }; }
    window.__salvato = null;
  });
  await page.click("#salva");
  const testo = await page.evaluate(() => window.__salvato);
  assert.ok(testo, "Salva non ha prodotto il file: " + await page.evaluate(() => document.querySelector("#messaggio").textContent));
  const j = JSON.parse(testo); delete j.salvato; delete j.data; return j; };
const profilo = async (page) => (await doc(page)).sezione.profilo.map((q) => [q.x, q.y]);
/** Punto della sezione (distanza, quota) → pixel della pagina. */
const px = (page, x, y) => page.evaluate(([x, y]) => { const s = document.querySelector("#sezione svg"), m = s.getScreenCTM(), p = new DOMPoint(x, -y).matrixTransform(m); return [p.x, p.y]; }, [x, y]);
async function trascina(page, da, a) {
  const [x0, y0] = await px(page, ...da), [x1, y1] = await px(page, ...a);
  await page.mouse.move(x0, y0); await page.mouse.down(); await page.mouse.move((x0 + x1) / 2, (y0 + y1) / 2); await page.mouse.move(x1, y1); await page.mouse.up();
}
const doppio = async (page, a) => { const [x, y] = await px(page, ...a); await page.mouse.dblclick(x, y); };
const destro = async (page, a) => { const [x, y] = await px(page, ...a); await page.mouse.click(x, y, { button: "right" }); };
const fs = async (page) => { await page.click("#calcola"); await page.waitForSelector("table.quadro", { timeout: 90000 }); return page.$$eval("#riepilogo .fs", (c) => c.map((x) => x.textContent)); };
const base = async (page) => { await page.selectOption("#esempi", "scavo"); await page.click("#tab-geometria"); await page.evaluate(() => scrollTo(0, 0)); };

for (const width of [1280, 1100, 390]) {
  const page = await apri(width), w = `[${width}] `;
  ok(await page.isDisabled("#annulla") && await page.isDisabled("#ripeti"), w + "all'apertura niente da annullare");
  eq(await page.$$eval("[id]", (x) => x.map((e) => e.id).filter((id, i, a) => a.indexOf(id) !== i)), [], w + "nessun identificativo doppio nella pagina");
  await base(page);
  ok(!(await page.isChecked("#modifica")), w + "modifica spenta all'apertura");
  eq(await page.$$eval("#sezione circle.punto", (x) => x.length), 0, w + "nessuna maniglia da spenta");
  const primo = await doc(page);
  // tabella
  eq(await page.$$eval("#punti tbody tr", (x) => x.length), 4, w + "tabella del profilo");
  await page.fill('#punti [data-campo="pt-y-1"]', "20,5"); await page.press('#punti [data-campo="pt-y-1"]', "Tab");
  eq((await profilo(page))[1], [20, 20.5], w + "modifica da tabella");
  ok((await page.inputValue('[data-campo="profilo"]')).includes("20; 20,5"), w + "testo allineato alla tabella");
  await page.click("#piu-punto"); eq((await profilo(page)).length, 5, w + "+ punto");
  await page.click('#punti tbody tr:nth-child(2) button'); eq((await profilo(page)).length, 4, w + "× elimina");
  await page.fill('#punti [data-campo="pt-x-1"]', "venti");
  ok(await page.isDisabled("#calcola") && await page.isEnabled("#annulla"), w + "testo non valido in tabella: calcolo bloccato");
  await page.click("#annulla");
  ok(await page.isEnabled("#calcola") && await page.inputValue('#punti [data-campo="pt-x-1"]') !== "venti", w + "Annulla toglie il testo non valido");
  while (await page.isEnabled("#annulla")) await page.click("#annulla");
  eq(await doc(page), primo, w + "annullato tutto: documento iniziale");
  // Annulla e Ripeti dopo ogni tipo di modifica
  const azioni = [
    ["campo di testo", async () => { await page.click("#tab-terreni"); await page.fill('[data-terreno="0"] [data-campo="c"]', "9"); await page.press('[data-terreno="0"] [data-campo="c"]', "Tab"); }],
    ["menu", async () => { await page.click("#tab-acqua"); await page.selectOption('[data-campo="falda-tipo"]', "assente"); }],
    ["spunta", async () => { await page.click("#tab-acqua"); await page.check('[data-campo="fessura"]'); }],
    ["aggiungi terreno", async () => { await page.click("#tab-terreni"); await page.click("#agg-terreno"); }],
    ["elimina terreno", async () => { await page.click("#tab-terreni"); await page.click('[data-terreno="1"] button.apri'); await page.click('[data-terreno="1"] [aria-label="Elimina il terreno"]'); }],
    ["sovraccarico", async () => { await page.click("#tab-acqua"); await page.click("#agg-carico"); }],
    ["avvio rapido", async () => { await page.click("#tab-geometria"); await page.click("#rapido summary"); await page.fill("#r-H", "6"); await page.fill("#r-incl", "30"); await page.click("#r-genera"); }],
    ["testo del profilo", async () => { await page.click("#tab-geometria"); await page.fill('[data-campo="profilo"]', "0; 20\n20; 20\n32; 12\n52; 11"); await page.press('[data-campo="profilo"]', "Tab"); }],
    ["tabella", async () => { await page.click("#tab-geometria"); await page.fill('#punti [data-campo="pt-y-0"]', "21"); await page.press('#punti [data-campo="pt-y-0"]', "Tab"); }],
    ["trascinamento", async () => { await page.click("#tab-geometria"); await page.evaluate(() => scrollTo(0, 0)); await page.check("#modifica"); await trascina(page, [20, 20], [22, 20]); }],
  ];
  for (const [nome, azione] of azioni) {
    await base(page); const prima = await doc(page);
    await azione(); const dopo = await doc(page);
    assert.notDeepEqual(dopo, prima, w + nome + ": il documento non è cambiato");
    await page.click("#annulla"); eq(await doc(page), prima, w + nome + ": Annulla");
    await page.click("#ripeti"); eq(await doc(page), dopo, w + nome + ": Ripeti");
  }
  // tastiera: fuori dai campi di testo annulla il modello, dentro resta quello del browser
  await base(page); const prima = await doc(page);
  await page.click("#piu-punto");
  await page.locator("#tab-geometria").focus(); await page.keyboard.press("Control+z"); eq(await doc(page), prima, w + "Ctrl+Z");
  await page.locator("#tab-geometria").focus(); await page.keyboard.press("Control+y"); eq((await profilo(page)).length, 5, w + "Ctrl+Y");
  await page.click('[data-campo="profilo"]'); await page.keyboard.press("Control+z"); eq((await profilo(page)).length, 5, w + "nel testo Ctrl+Z è del browser");
  await page.click("#nuovo"); ok(await page.isDisabled("#annulla"), w + "Nuovo: la cronologia riparte");
  // modifica sulla sezione
  await base(page); const fsBase = await fs(page); await page.evaluate(() => scrollTo(0, 0));
  await page.check("#modifica");
  eq(await page.$$eval("#sezione circle.punto", (x) => x.length), 4, w + "maniglie sulla linea attiva");
  eq(await page.inputValue("#passo"), "0.1", w + "passo 0,1");
  const vb = () => page.getAttribute("#sezione svg", "viewBox");
  const ferma = await vb(), [x0, y0] = await px(page, 20, 20), [x1, y1] = await px(page, 23.04, 23.02);
  const posto = () => page.locator("#sezione svg").boundingBox(), fermo = await posto();
  await page.mouse.move(x0, y0); await page.mouse.down(); await page.mouse.move(x1, y1, { steps: 4 });
  eq(await posto(), fermo, w + "il disegno non si sposta sotto il puntatore");
  eq(await vb(), ferma, w + "scala ferma durante il trascinamento");
  ok((await page.textContent("#sezione .etichetta")).includes("x = 23") , w + "etichetta con x e quota " + await page.textContent("#sezione .etichetta"));
  ok(await page.isHidden("#s-quadro"), w + "risultati cancellati appena si sposta");
  const [ora, testo] = [await page.inputValue('#punti [data-campo="pt-x-1"]'), await page.inputValue('[data-campo="profilo"]')];
  ok((await page.textContent("#sezione .etichetta")).includes("x = " + ora + " ") && testo.split("\n")[1].startsWith(ora + ";"), w + "tabella e testo seguono il trascinamento");
  await page.mouse.up();
  assert.notEqual(await vb(), ferma); n++;
  let d = (await profilo(page))[1];
  ok(Math.abs(d[0] - 23) < 0.35 && Math.abs(d[1] - 23) < 0.35 && Math.abs(d[0] * 10 - Math.round(d[0] * 10)) < 1e-9, w + "punto spostato, a passo " + d);
  await page.click("#annulla");
  await page.selectOption("#passo", "1"); await trascina(page, [20, 20], [23.3, 20]); eq((await profilo(page))[1], [23, 20], w + "passo 1");
  await page.click("#annulla"); await page.selectOption("#passo", "0.1");
  await trascina(page, [0, 20], [6, 22]); eq((await profilo(page))[0][0], 0, w + "estremo: solo la quota"); await page.click("#annulla");
  // clic senza spostamento: niente cambia
  const [cx, cy] = await px(page, 20, 20); await page.mouse.click(cx, cy);
  ok(await page.isDisabled("#annulla") || (await profilo(page))[1][0] === 20, w + "clic senza spostamento");
  await doppio(page, [26, 16]); eq((await profilo(page)).length, 5, w + "doppio clic aggiunge"); const nuovo = (await profilo(page))[2]; ok(Math.abs(nuovo[0] - 26) <= 0.2 && Math.abs(nuovo[1] - (20 - (nuovo[0] - 20) * 8 / 12)) <= 0.051, w + "punto sulla linea, al passo (1 px ≈ 0,1 m) " + nuovo);
  await destro(page, [26, 16]); eq((await profilo(page)).length, 4, w + "clic destro elimina");
  await destro(page, [0, 20]); eq((await profilo(page)).length, 4, w + "clic destro su un estremo: resta");
  ok((await page.textContent("#messaggio")).includes("tabella"), w + "estremo: spiegato");
  // linea attiva: clic sulla linea di base
  await doppio(page, [10, 14.8]);
  ok((await page.inputValue("#linea")).startsWith("base:") && (await doc(page)).sezione.strati[0].base.length === 3, w + "doppio clic sulla base: diventa attiva");
  ok((await page.textContent("#avvisi")).includes("La base dello strato 1 esce dal terreno da x = "), w + "nota sull'affioramento");
  await destro(page, [10, 14.8]); eq((await doc(page)).sezione.strati[0].base.length, 2, w + "base: non sotto 2 punti dopo");
  await destro(page, [0, 15]); eq((await doc(page)).sezione.strati[0].base.length, 2, w + "non si scende sotto 2 punti");
  await page.click("#adatta");
  // stesso modello da testo, tabella e trascinamento: stesso documento e stesso FS
  await base(page); await page.fill('[data-campo="profilo"]', "0; 20\n22; 20\n32; 12\n52; 12"); await page.press('[data-campo="profilo"]', "Tab");
  const daTesto = await doc(page), fsTesto = await fs(page);
  assert.notDeepEqual(fsTesto, fsBase); n++;
  await base(page); await page.fill('#punti [data-campo="pt-x-1"]', "22"); await page.press('#punti [data-campo="pt-x-1"]', "Tab");
  eq(await doc(page), daTesto, w + "tabella = testo"); eq(await fs(page), fsTesto, w + "stesso FS da tabella");
  await base(page); await page.check("#modifica"); await trascina(page, [20, 20], [22, 20]);
  eq(await doc(page), daTesto, w + "trascinamento = testo"); eq(await fs(page), fsTesto, w + "stesso FS da trascinamento");
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), w + "nessuno scorrimento orizzontale");
  ok((await page.locator("#barra").boundingBox()).height <= (width >= 1100 ? 130 : 160), w + "barra compatta");
  await page.close();
}
// telefono: puntatore grossolano, niente modifica sulla sezione
{ const page = await apri(390, { hasTouch: true, isMobile: true }); await base(page);
  ok(await page.isHidden("#modifica") && await page.isVisible("#punti"), "telefono: niente modifica sulla sezione, la tabella resta"); await page.close(); }
ok(!errori.length, "errori del browser: " + errori.join(" | "));
await browser.close(); server.close();
console.log("ok modifica nel browser:", n, "controlli");
