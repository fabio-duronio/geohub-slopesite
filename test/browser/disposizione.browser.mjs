// Disposizione 1.1 nel browser a 1280, 1100, 1099 e 390 px: colonne, parte fissa, schede, barra, terreni in tabella,
// tinte, errori cliccabili. Dati simulati.
// Uso: node test/browser/disposizione.browser.mjs <cartella dell'app> [percorso di Chrome]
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
const errori = [];
async function apri(width, height = 800) {
  const page = await browser.newPage({ viewport: { width, height } });
  page.on("pageerror", (e) => errori.push(e.message));
  page.on("console", (m) => m.type() === "error" && !m.text().startsWith("Failed to load resource") && errori.push(m.text()));
  page.on("dialog", (d) => d.accept());
  await page.goto(url);
  return page;
}
const box = (page, s) => page.locator(s).boundingBox();
const scheda = (page, s) => page.click(`#tab-${s}`);
const inVista = (page, s) => page.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(), b = document.querySelector("#barra").getBoundingClientRect(); return r.top >= b.bottom - 1 && r.bottom <= innerHeight + 1; }, s);
const nel = (i, id) => `[data-terreno="${i}"] [data-campo="${id}"]`;

for (const width of [1280, 1100, 1099, 390]) {
  const page = await apri(width), due = width >= 1100, w = `[${width}] `;
  // prima della scelta del tipo di verifica: solo «Verifica» è attiva
  ok((await page.$$eval('[role="tab"]', (t) => t.map((x) => x.textContent.replace(/\s*!.*$/, "")))).join("|") === "Verifica|Geometria|Terreni|Acqua e carichi|Sisma e FS minimi|Ricerca", w + "sei schede");
  ok(await page.$$eval('[role="tab"]', (t) => t.filter((x) => !x.disabled).length) === 1, w + "senza tipo di verifica le altre schede sono spente");
  // barra
  for (const id of ["nuovo", "apri", "salva", "esempi", "stampa-avvia", "calcola"]) ok(await page.locator("#barra #" + id).isVisible(), w + "in barra: " + id);
  await page.selectOption("#esempi", "scavo");
  // colonne
  const s = await box(page, "#sezione svg"), t = await box(page, "#schede");
  if (due) ok(s.x >= t.x + t.width - 1 && s.y < t.y + 100, w + "sezione a destra delle schede " + JSON.stringify([s, t]));
  else ok(s.y + s.height <= t.y && s.x < t.x + 40, w + "sezione sopra le schede " + JSON.stringify([s, t]));
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), w + "nessuno scorrimento orizzontale");
  ok((await box(page, "#barra")).height <= (due ? 130 : 150), w + "barra compatta " + (await box(page, "#barra")).height);
  ok(await page.locator("text=Esempio con dati simulati").count() === 1, w + "messaggio scritto una volta sola");
  // una scheda alla volta
  for (const [id, sel] of [["verifica", '[data-campo="opera"]'], ["geometria", '[data-campo="profilo"]'], ["terreni", nel(0, "gamma")], ["acqua", '[data-campo="falda-tipo"]'], ["sisma", '[data-campo="SLV-ag"]'], ["ricerca", '[data-campo="sup-tipo"]']]) {
    await scheda(page, id);
    ok(await page.isVisible(sel) && await page.getAttribute("#tab-" + id, "aria-selected") === "true" && await page.$$eval('[role="tabpanel"]', (p) => p.filter((x) => x.offsetParent).length) === 1, w + "scheda " + id);
    ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), w + "scheda " + id + " senza scorrimento orizzontale");
    // nessun campo esce dalla pagina o dalla sua colonna
    ok(await page.evaluate(() => { const c = document.querySelector("#colonna-dati").getBoundingClientRect(); return [...document.querySelectorAll('#colonna-dati input:not([type=file]), #colonna-dati select, #colonna-dati button')].filter((x) => x.offsetParent).every((x) => { const r = x.getBoundingClientRect(); return r.left >= c.left - 1 && r.right <= c.right + 1; }); }), w + "scheda " + id + ": campi dentro la colonna");
  }
  // terreni in tabella: una riga ciascuno, il resto si apre
  await scheda(page, "terreni");
  ok(await page.$$eval("#terreni table.terreni > tbody[data-terreno]", (x) => x.length) === 2, w + "una tbody per terreno");
  for (const k of ["nome", "resistenza", "gamma", "gammaSat", "c", "phi"]) ok(await page.isVisible(nel(0, k)), w + "in riga: " + k);
  for (const k of ["natura", "genesi", "retino", "parametri", "base"]) ok(await page.isHidden(nel(0, k)), w + "chiuso: " + k);
  if (width >= 700) { const y = []; for (const k of ["nome", "gamma", "gammaSat", "c", "phi"]) y.push((await box(page, nel(0, k))).y); ok(Math.max(...y) - Math.min(...y) < 4, w + "stessa riga " + y); }
  await page.click('[data-terreno="0"] button.apri');
  for (const k of ["natura", "genesi", "retino", "parametri", "base"]) ok(await page.isVisible(nel(0, k)), w + "aperto: " + k);
  await page.selectOption(nel(0, "resistenza"), "totali");
  ok(await page.isVisible(nel(0, "cu")) && await page.locator(nel(0, "c")).count() === 0 && await page.isVisible(nel(0, "parametri")), w + "c_u al posto di c′ e φ′, dettagli ancora aperti");
  await page.selectOption(nel(0, "resistenza"), "efficaci");
  await page.fill(nel(0, "c"), "8"); await page.fill(nel(0, "phi"), "27");
  // tinte: solo dove manca la natura
  const riempimenti = () => page.$$eval("#sezione path.strato", (p) => p.map((x) => x.getAttribute("fill")));
  ok((await riempimenti()).every((f) => f === "#fff"), w + "con la natura: fondo bianco e retino");
  await page.fill(nel(0, "natura"), "");
  await page.click('[data-terreno="1"] button.apri'); await page.fill(nel(1, "natura"), "");
  const f = await riempimenti();
  ok(f.every((x) => x !== "#fff") && f[0] !== f[1], w + "senza natura: tinte diverse " + f);
  ok(await page.$$eval("#sezione pattern", (x) => x.length) === 0 && (await page.$$eval("#legenda rect[data-tinta]", (x) => x.length)) === 2, w + "tinte in legenda");
  // obbligatori mancanti segnati nella riga; la tabella principale resta leggibile con i dettagli chiusi
  await page.click('[data-terreno="1"] button.apri');
  await page.fill(nel(1, "gamma"), "");
  ok(await page.locator(nel(1, "gamma")).evaluate((x) => x.classList.contains("manca")) && (await page.textContent('[data-terreno="1"] .manca-nota')).includes("γ"), w + "mancante segnato nella riga");
  ok(await page.isDisabled("#calcola") && await page.locator("#tab-terreni .segno").isVisible(), w + "segno sulla scheda Terreni");
  ok(await page.locator("#tab-acqua .segno").count() === 0, w + "nessun segno sulle schede senza errori");
  // clic sull'errore: scheda, riga e campo
  await scheda(page, "verifica");
  await page.click("#errori button >> text=γsat da inserire");
  ok(await page.getAttribute("#tab-terreni", "aria-selected") === "true" && await page.evaluate(() => document.activeElement.closest("[data-terreno]")?.dataset.terreno === "1" && document.activeElement.dataset.campo === "gamma"), w + "clic sull'errore: campo giusto");
  await page.fill(nel(1, "gamma"), "19,5");
  await page.click('[data-terreno="0"] button.apri'); // chiude
  await scheda(page, "terreni"); if (await page.isVisible(nel(0, "parametri"))) await page.click('[data-terreno="0"] button.apri');
  await page.click('[data-terreno="0"] button.apri'); await page.selectOption(nel(0, "parametri"), ""); await page.click('[data-terreno="0"] button.apri');
  ok((await page.textContent('[data-terreno="0"] .manca-nota')).includes("picco"), w + "mancante nei dettagli chiusi: scritto nella riga");
  await scheda(page, "ricerca");
  await page.click("#errori button >> text=picco, post-picco");
  ok(await page.evaluate(() => document.activeElement.dataset.campo === "parametri") && await page.isVisible(nel(0, "parametri")), w + "clic sull'errore: apre i dettagli");
  await page.selectOption(nel(0, "parametri"), "picco");
  ok(await page.isEnabled("#calcola") && await page.locator('[role="tab"] .segno').count() === 0, w + "errori corretti: nessun segno");
  // testo non numerico in una scheda non visibile: segno e clic
  await scheda(page, "sisma"); await page.fill('[data-campo="SLV-ag"]', "abc"); await scheda(page, "geometria");
  ok(await page.locator("#tab-sisma .segno").isVisible(), w + "segno per il campo non numerico");
  await page.click("#errori button >> text=campi evidenziati");
  ok(await page.evaluate(() => document.activeElement.dataset.campo === "SLV-ag") && await page.isVisible('[data-campo="SLV-ag"]'), w + "clic: campo non numerico");
  await page.fill('[data-campo="SLV-ag"]', "0,18");
  // calcolo: FS ed esito per condizione nella colonna della sezione
  ok((await page.textContent("#riepilogo")).includes("da calcolare"), w + "riepilogo prima del calcolo");
  await page.click("#calcola"); await page.waitForSelector("table.quadro", { timeout: 90000 });
  for (const c of ["statica", "SLV", "SLD", "postSisma"]) {
    const [a, b] = [await page.textContent(`#riepilogo tr[data-cond="${c}"] .fs`), await page.textContent(`#quadro tbody tr:first-child td[data-cond="${c}"]`)];
    ok(a === b, w + "riepilogo = quadro per " + c + ": " + a + " / " + b);
  }
  ok((await page.textContent('#riepilogo tr[data-cond="statica"]')).includes("verifica"), w + "esito nel riepilogo");
  await page.click('#riepilogo tr[data-cond="SLV"] button');
  ok(await page.inputValue('[data-campo="vista-cond"]') === "SLV", w + "clic sul riepilogo: condizione mostrata in sezione");
  // risultati di dettaglio sotto, a tutta larghezza
  const q = await box(page, "#s-quadro"), m = await box(page, "main"), l = await box(page, "#lavoro");
  ok(q.y >= l.y + l.height - 1 && q.width >= m.width - 40, w + "quadro sotto, a tutta larghezza " + JSON.stringify([q, l, m]));
  // parte fissa allo scorrimento
  await scheda(page, "sisma"); await page.evaluate(() => scrollTo(0, 400)); await page.waitForTimeout(100);
  ok(Math.abs((await box(page, "#barra")).y) < 1, w + "barra fissa");
  if (due) ok(await inVista(page, "#sezione svg") && await inVista(page, "#riepilogo"), w + "sezione e riepilogo restano in vista");
  await page.evaluate(() => scrollTo(0, 0));
  await page.click("#nuovo");
  ok(await page.getAttribute("#tab-verifica", "aria-selected") === "true" && await page.isVisible('[data-campo="opera"]'), w + "Nuovo torna alla scheda Verifica");
  await page.close();
}
ok(!errori.length, "errori del browser: " + errori.join(" | "));
await browser.close(); server.close();
console.log("ok disposizione nel browser:", n, "controlli");
