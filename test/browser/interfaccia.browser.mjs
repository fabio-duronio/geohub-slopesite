// Interfaccia nel browser, dal dato inserito alla stampa: inserimento a mano, controlli, calcolo nel Web Worker,
// sezione, importazioni, elaborazioni, salva e apri, CSV, stampa A4. Dati simulati.
// Uso: node test/browser/interfaccia.browser.mjs <cartella dell'app> [percorso di Chrome]
import assert from "node:assert/strict";
import { readFileSync, mkdtempSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { join, normalize, extname, resolve } from "node:path";
import { tmpdir } from "node:os";
import { chromium } from "playwright-core";
import { ESEMPI } from "../../app/esempi.js";

const radice = resolve(process.argv[2] ?? "."), exe = process.argv[3] ?? "/usr/bin/google-chrome";
const TIPI = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" };
const server = createServer((req, res) => {
  const f = join(radice, normalize(decodeURIComponent(new URL(req.url, "http://x").pathname)).replace(/^([/\\])+/, ""));
  if (!f.startsWith(radice)) { res.writeHead(403).end(); return; }
  try { const b = readFileSync(f); res.writeHead(200, { "Content-Type": TIPI[extname(f)] ?? "application/octet-stream" }).end(b); }
  catch { res.writeHead(404).end(); }
});
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const browser = await chromium.launch({ executablePath: exe });
const page = await browser.newPage({ viewport: { width: 1300, height: 900 }, acceptDownloads: true });
const errori = []; page.on("pageerror", (e) => errori.push(e.message));
page.on("response", (r) => r.status() >= 400 && !r.url().endsWith("/favicon.ico") && errori.push(`${r.status()} ${r.url()}`));
page.on("console", (m) => m.type() === "error" && !m.text().startsWith("Failed to load resource") && errori.push(m.text()));
page.on("dialog", (d) => d.accept());
// 1.1: i campi stanno in schede e nelle righe apribili; prima di agire si mostra quello che si sta per toccare
const scopri = (s) => page.evaluate((s) => {
  const x = document.querySelector(s); if (!x) return;
  const scheda = x.closest('#colonna-dati [id^="s-"], #colonna-dati [role="tabpanel"]')?.closest('[role="tabpanel"]');
  if (scheda?.hidden) document.querySelector(`[aria-controls="${scheda.id}"]`).click();
  const d = x.closest("tr.dettagli");
  if (d?.hidden) d.closest("tbody").querySelector("button.apri").click();
}, s);
for (const nome of ["fill", "selectOption", "check", "uncheck", "click", "press"]) {
  const azione = page[nome].bind(page);
  page[nome] = async (s, ...resto) => { if (!s.includes(">>")) await scopri(s); return azione(s, ...resto); };
}
await page.addInitScript(() => { window.print = () => window.dispatchEvent(new Event("beforeprint")); });
await page.goto(`http://127.0.0.1:${server.address().port}/index.html`);
const cartella = mkdtempSync(join(tmpdir(), "slopesite-"));
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const testo = (s) => page.textContent(s);
const campo = (id, v) => page.fill(`[data-campo="${id}"]`, v);
const nel = (i, id) => `[data-terreno="${i}"] [data-campo="${id}"]`;
const calcola = async () => { await page.click("#calcola"); await page.waitForSelector("table.quadro", { timeout: 90000 }); };
// «Errori e avvisi»: errori nella cella, avvisi numerati nell'elenco sotto la tabella (la cella vi rimanda)
const cella = (c, riga) => page.evaluate(([c, riga]) => {
  const td = [...document.querySelectorAll("#quadro tbody tr")].find((tr) => tr.cells[0].textContent === riga).querySelector(`td[data-cond="${c}"]`);
  const r = td.querySelector(".rimando"), numeri = r ? r.textContent.match(/\d+/g) : [];
  return td.textContent + numeri.map((n) => " " + document.querySelector(`#quadro .elenco-avvisi li[value="${n}"]`).textContent).join("");
}, [c, riga]);
const scarica = async (s) => { const [d] = await Promise.all([page.waitForEvent("download"), page.click(s)]); const f = join(cartella, d.suggestedFilename()); await d.saveAs(f); return f; };

// 1. Il tipo di verifica è la prima scelta
ok(await page.isHidden("#dati") && await page.isDisabled("#stampa-avvia"), "senza tipo di verifica non si inserisce nulla");
await page.selectOption('[data-campo="opera"]', "scavo_rilevato");
ok(await page.getAttribute("#dati", "hidden") === null && await page.isDisabled("#calcola"), "dati visibili, calcolo bloccato dagli errori");
ok((await testo("#errori")).includes("Profilo: servono almeno 2 punti"), "errori del motore visibili");
ok(await page.$$eval("#dati input", (i) => i.filter((x) => !["r-H"].includes(x.id) && x.type === "text" && !["passo-c", "passo-phi", "passo-falda", "conci"].includes(x.dataset.campo)).every((x) => x.value === "")), "nessun valore proposto");

// 2. Avvio rapido e terreni inseriti a mano
await page.click("#rapido summary");
await page.fill("#r-H", "8"); await page.fill("#r-incl", "33,69"); await page.fill("#r-basi", "3"); await page.fill("#r-fm", "6"); await page.fill("#r-fv", "1");
await page.click("#r-genera");
ok((await page.inputValue('[data-campo="profilo"]')).split("\n").length === 4 && await page.$$eval("[data-terreno]", (x) => x.length) === 2, "sezione generata con due terreni");
for (const [i, v] of [[0, { natura: "limo sabbioso", gamma: "18,5", gammaSat: "19,5", c: "8", phi: "27" }], [1, { natura: "ghiaia sabbiosa", gamma: "19,5", gammaSat: "21", c: "2", phi: "36" }]]) {
  await page.selectOption(nel(i, "resistenza"), "efficaci"); await page.selectOption(nel(i, "parametri"), "picco");
  for (const [k, x] of Object.entries(v)) await page.fill(nel(i, k), x);
}
ok(!(await page.isDisabled("#calcola")), "dati completi: " + await testo("#errori"));
ok((await testo("#legenda")).includes("sabbia e limo") && await page.$$eval("#sezione pattern", (x) => x.length) >= 2, "retini CARG in sezione e legenda");
await page.fill(nel(0, "phi"), "abc");
ok(await page.isDisabled("#calcola") && (await testo("#errori")).includes("campi evidenziati"), "testo non numerico: calcolo bloccato");
await page.fill(nel(0, "phi"), "27");
await page.fill('[data-campo="zonaIngresso-x1"]', "3");
ok((await testo("#errori")).includes("Zona di ingresso: inserire entrambi"), "vincolo a metà: calcolo bloccato");
await page.fill('[data-campo="zonaIngresso-x1"]', "");

// 3. Sovraccarico, sisma, calcolo nel Web Worker
await page.click("#agg-carico");
await page.selectOption('.carichi [data-campo="tipo"]', "Q");
for (const [k, v] of [["x1", "8"], ["x2", "14"], ["q", "20"], ["psi2", "0,3"]]) await page.fill(`.carichi [data-campo="${k}"]`, v);
await page.selectOption('[data-campo="categoria"]', "C");
for (const [k, v] of [["inclinazione", "34"], ["altezza", "8"], ["SLV-ag", "0,18"], ["SLV-SS", "1,45"], ["SLD-ag", "0,07"], ["SLD-SS", "1,5"]]) await campo(k, v);
await calcola();
const fs = {}; for (const c of ["statica", "SLV", "SLD"]) fs[c] = Number((await cella(c, "FS")).replace(",", "."));
ok(fs.statica > 0 && fs.SLV > 0 && fs.SLD > fs.SLV, "quadro: " + JSON.stringify(fs));
ok((await cella("statica", "Esito")).startsWith("verifica ") && (await cella("SLV", "FS richiesto")) === "1,20", "esito e soglia");
ok(Math.min(...await Promise.all(["FS con +k_v", "FS con −k_v"].map(async (r) => Number((await cella("SLV", r)).replace(",", "."))))) === fs.SLV, "i due segni di k_v");
ok((await cella("postSisma", "Esito")).includes("non calcolata") && (await cella("postSisma", "Errori e avvisi")).includes("inserire Δu"), "post-sisma: errori mostrati");
ok((await testo("#nota-segni")).includes("stessa superficie"), "nota sui segni");
ok(await page.$$eval("#sezione path.critica", (x) => x.length) === 1 && await page.$$eval("#sezione path.successiva", (x) => x.length) === 10, "critica e 10 successive");

// 4. Conci, forze, superfici provate, superficie scelta, scarti
await page.click("#conci summary");
ok(await page.$$eval("table.conci tbody tr", (x) => x.length) === 50, "50 conci");
await page.click("table.conci tbody tr:nth-child(20)");
ok((await testo("#forze")).includes("Concio 20") && await page.$$eval("#sezione path.forza", (x) => x.length) >= 3, "forze del concio scelto");
await page.check('[data-campo="vista-prove"]');
const tutte = await page.$$eval("#sezione path.prova", (x) => x.length);
await campo("filtro", String(Math.ceil(fs.statica * 100) / 100 + 0.02).replace(".", ",")); await page.press('[data-campo="filtro"]', "Tab");
ok(await page.$$eval("#sezione path.prova", (x) => x.length) < tutte, "filtro per FS");
await page.click("button[data-vedi='2']");
await page.waitForSelector("#torna-critica", { timeout: 30000 });
ok((await testo("#dettaglio")).includes("Superficie scelta"), "superficie successiva: conci e forze");
await page.click("#torna-critica");
ok((await testo("#dettaglio")).includes("Superfici provate:") && (await testo("#dettaglio")).includes("spessore minimo"), "scartate per motivo");
const csv = readFileSync(await scarica("#csv-conci"), "utf8");
ok(csv.startsWith("\uFEFF") && csv.trim().split("\r\n").length === 52 && csv.includes(";"), "CSV dei conci");
ok((await testo("#kc")).includes("k_c = "), "coefficiente critico");

// 5. Sensibilità e pendio indefinito
await page.click("#sens-calcola");
await page.waitForSelector("table.sensibilita", { timeout: 120000 });
const sens = await page.$$eval("table.sensibilita tbody tr", (r) => r.map((x) => [x.cells[0].textContent, x.cells[1].textContent, Number(x.cells[2].textContent.replace(",", "."))]));
ok(sens.length === 15 && sens.filter((x) => x[0].startsWith("φ")).every((x, i, a) => !i || x[2] > a[i - 1][2]), "sensibilità: FS cresce con φ′");
const falda = sens.filter((x) => x[0].includes("falda")); ok(falda.length === 5 && falda[0][2] >= falda[4][2], "falda più alta: FS non maggiore");
await page.selectOption('[data-campo="pi-terreno"]', "1");
for (const [k, v] of [["pi-beta", "25"], ["pi-z", "2"], ["pi-hw", "0,5"]]) await campo(k, v);
await page.click("#indef-calcola"); await page.waitForSelector("table.indefinito");
ok(await page.$$eval("table.indefinito tbody tr", (x) => x.length) === 4, "pendio indefinito per le quattro condizioni");

await campo("pi-z", "3");
ok(await page.locator("table.indefinito").count() === 0, "dato cambiato: risultato del pendio indefinito tolto");
await page.click("#indef-calcola"); await page.waitForSelector("table.indefinito");

// 6. Stampa A4
await page.fill("#allegato", "7");
await page.click("#stampa-avvia");
const st = await testo("#stampa");
for (const t of ["Ingressi", "Ipotesi di calcolo", "Quadro delle condizioni", "Risultati – Statica", "Limiti", "allegato n. 7", "Analisi di sensibilità", "Pendio indefinito", "Sovraccarichi", "non sostituisce"]) ok(st.includes(t), "stampa: " + t);
ok(!st.includes("[object") && !st.includes("undefined") && !st.includes("NaN"), "stampa senza residui");
await page.emulateMedia({ media: "print" });
ok(await page.isVisible("#stampa") && await page.isHidden("main"), "in stampa si vede solo il rapporto");
const pdf = await page.pdf({ preferCSSPageSize: true }); ok(pdf.length > 50000, "PDF generato");
await page.emulateMedia({ media: "screen" });

// 7. Salva (solo ingressi), modifica che cancella i risultati, riapri e ricalcola
const file = await scarica("#salva"), salvato = JSON.parse(readFileSync(file, "utf8"));
ok(salvato.formato === "slopesite" && !("quadro" in salvato) && !JSON.stringify(salvato).includes('"fs":'), "nel file solo ingressi");
await page.fill(nel(0, "c"), "9");
ok(await page.isHidden("#s-quadro") && await page.isDisabled("#stampa-avvia"), "modifica: risultati cancellati");
await page.click("#nuovo");
ok(await page.isHidden("#dati"), "nuovo documento");
await page.setInputFiles("#file", file);
await page.waitForSelector("table.quadro", { timeout: 90000 });
ok(Number((await cella("statica", "FS")).replace(",", ".")) === fs.statica && await page.inputValue(nel(0, "c")) === "8", "riaperto e ricalcolato");
const rotto = join(cartella, "altro.json"); writeFileSync(rotto, '{"a":1}');
await page.setInputFiles("#file", rotto);
await page.waitForSelector("#messaggio:not([hidden])");
ok((await testo("#messaggio")).includes("Non è un file di SlopeSite"), "file estraneo rifiutato");

// 8. Importazione: incolla con anteprima, DXF
await page.click("#importa summary");
await page.fill("#imp-testo", "distanza;quota\n0;30\n10;abc");
ok(await page.isDisabled("#imp-conferma") && (await testo("#imp-anteprima")).includes("Riga 3"), "riga sporca segnalata");
const prima = await page.inputValue('[data-campo="profilo"]');
await page.fill("#imp-testo", "distanza\tquota\n0\t20\n10,5\t20\n25\t12\n40\t12");
ok(await page.$$eval("#imp-anteprima table tbody tr", (x) => x.length) === 4 && await page.inputValue('[data-campo="profilo"]') === prima, "anteprima senza modifiche");
await page.click("#imp-conferma");
ok((await page.inputValue('[data-campo="profilo"]')).includes("10,5; 20"), "profilo importato");
const dxf = join(cartella, "profilo.dxf");
writeFileSync(dxf, ["0", "SECTION", "2", "ENTITIES", "0", "LWPOLYLINE", "8", "PROFILO", "90", "3", "70", "0", "10", "0", "20", "22", "10", "15", "20", "22", "10", "40", "20", "10",
  "0", "LINE", "8", "FALDA", "10", "0", "20", "15", "11", "20", "21", "14", "0", "LINE", "8", "FALDA", "10", "20", "20", "14", "11", "40", "21", "9", "0", "ENDSEC", "0", "EOF"].join("\r\n"));
await page.setInputFiles("#imp-file", dxf);
await page.waitForSelector("#imp-dxf select");
ok(await page.$$eval("#imp-dxf option", (x) => x.length) === 2, "DXF: polilinea e linee concatenate");
await page.selectOption("#imp-dxf select", "1"); await page.selectOption("#imp-dest", "falda"); await page.click("#imp-conferma");
ok((await page.inputValue('[data-campo="falda"]')).split("\n").length === 3, "falda dal DXF");

// 9. Esempi: pendio naturale senza motivazione, frana su poligonale, retroanalisi, acqua libera
await page.selectOption("#esempi", "naturale");
await campo("fsm-statica", "");
await calcola();
ok((await cella("statica", "Esito")).includes("nessun esito") && (await cella("statica", "Esito")).includes("non motivato"), "senza motivazione: nessun esito");
await page.selectOption("#esempi", "frana");
await calcola();
ok((await cella("statica", "Metodo")) === "Spencer" && (await testo("#kc")).includes("k_c"), "poligonale con Spencer");
ok(await page.isHidden('[data-campo="vista-prove"]'), "superficie assegnata: nessuna superficie provata");
await page.selectOption('[data-campo="retro-terreno"]', "1"); await campo("retro-c", "2");
await page.click("#retro-calcola"); await page.waitForSelector("#retro-esito");
ok((await testo("#retro-esito")).startsWith("φ′ = "), "retroanalisi: " + await testo("#retro-esito"));
await page.selectOption('[data-campo="stato"]', "attiva"); await page.selectOption(nel(0, "parametri"), "picco");
await calcola();
ok((await cella("statica", "Esito")).includes("grandi deformazioni"), "frana con parametri di picco: nessun esito");
await page.check('[data-campo="acqua"]'); await campo("quota-acqua", "42");
await calcola();
ok((await cella("SLV", "Errori e avvisi")).includes("Acqua libera") && (await cella("SLV", "Esito")).includes("non calcolata"), "acqua libera: sismica bloccata");

// 10. Interruzione del calcolo
await page.selectOption("#esempi", "scavo");
await page.click("#calcola"); await page.click("#interrompi");
ok((await testo("#messaggio")).includes("interrotto") && await page.isHidden("#s-quadro"), "calcolo interrotto");
await calcola(); ok(true, "dopo l'interruzione si ricalcola");

// 11. Regressioni dell'audit: un testo non valido resta visibile e blocca il calcolo anche quando il modulo si ridisegna
await page.selectOption("#esempi", "scavo");
await campo("SLV-amax", "0,35x"); await page.check('[data-campo="fessura"]'); await page.uncheck('[data-campo="fessura"]');
ok((await page.inputValue('[data-campo="SLV-amax"]')) === "0,35x" && await page.isDisabled("#calcola"), "numero non valido: resta e blocca dopo il ridisegno");
await campo("SLV-amax", "0,35"); ok(await page.isEnabled("#calcola"), "numero corretto: calcolo sbloccato");
const buono = await page.inputValue('[data-campo="profilo"]');
await campo("profilo", buono + "\n70; dieci"); await page.click("#agg-carico");
ok((await page.inputValue('[data-campo="profilo"]')).includes("dieci") && await page.isDisabled("#calcola"), "riga errata del profilo: resta e blocca");
await campo("profilo", buono);
await scopri('[data-campo="opera"]');
ok(await page.evaluate(() => { const s = document.querySelector('[data-campo="opera"]'); s.focus(); s.dispatchEvent(new Event("change")); return document.activeElement.dataset.campo; }) === "opera", "fuoco conservato dopo il ridisegno");
await page.click("#nuovo"); await page.selectOption('[data-campo="opera"]', "scavo_rilevato"); await page.selectOption('[data-campo="sup-tipo"]', "poligonale");
await page.selectOption("#esempi", "scavo"); await page.fill(nel(0, "gamma"), "18,755");
await calcola(); await page.evaluate(() => window.print());
ok((await testo("#stampa")).includes("18,755") && (await testo("#stampa")).includes("elaborazione del") && (await testo("#stampa")).includes("CC BY 4.0"), "stampa: ingressi non arrotondati, data, fonte dei retini");
// 12. Ingressi sismici: equivalente in m/s², unità errata, valori scambiati
await page.selectOption("#esempi", "scavo");
ok((await testo('[data-equivale="SLV-ag"]')).includes("= 1,766 m/s²"), "equivalente in m/s²");
await campo("SLV-ag", "1,766"); ok((await testo("#errori")).includes("m/s²") && await page.isDisabled("#calcola"), "a_g in m/s²: calcolo bloccato");
await campo("SLV-ag", "0,05"); ok((await testo("#errori")).includes("scambiati"), "SLV e SLD scambiati: errore");
await campo("SLV-ag", "0,18"); await campo("altezza", "20"); ok((await testo("#avvisi")).includes("dislivello nel profilo"), "altezza non coerente col profilo: avviso");
// 13. Post-sisma di fronti di scavo e rilevati: γ_R = 1,2 dalla norma, nessuna soglia da inserire
await page.selectOption("#esempi", "scavo");
ok(await page.locator('[data-campo="fs-postSisma"]').count() === 0 && (await testo("#margini")).includes("§7.11.4"), "scavi: soglia post-sisma non modificabile");
await campo("deltaU", "3"); await campo("ps-mot", "simulata"); await calcola();
ok((await cella("postSisma", "FS richiesto")) === "1,20" && (await cella("postSisma", "Riferimento")).includes("§7.11.4") && (await cella("postSisma", "Esito")).startsWith("verifica "), "scavi: post-sisma con γ_R = 1,2");
// 14. ψ₂ dalla categoria di carico
await page.selectOption("#esempi", "scavo"); await page.selectOption('[data-campo="categoria-q"]', "F");
ok(await page.inputValue('.carichi [data-campo="psi2"]') === "0,6" && !(await testo("#avvisi")).includes("ψ₂"), "categoria F: ψ₂ = 0,6 compilato");
await page.fill('.carichi [data-campo="psi2"]', "0,5"); ok((await testo("#avvisi")).includes("ψ₂ = 0,5 inserito a mano"), "ψ₂ a mano: avviso");
// 15. Carico stradale: ψ₂ vuoto finché non scelto; valore e avviso in stampa
await page.selectOption("#esempi", "scavo"); await page.selectOption('[data-campo="categoria-q"]', "strada");
ok(await page.inputValue('.carichi [data-campo="psi2"]') === "" && (await testo("#avvisi")).includes("ψ₂ da scegliere"), "strada: ψ₂ vuoto, segnalato nei Controlli");
await page.fill('.carichi [data-campo="x1"]', "12"); await page.fill('.carichi [data-campo="x2"]', "20"); await campo("deltaU", "5"); await campo("ps-mot", "simulata");
await calcola(); ok((await cella("SLV", "FS")) === "—" && (await cella("postSisma", "FS")) === "—" && (await cella("statica", "FS")) !== "—", "strada senza ψ₂: ferme le verifiche che lo usano");
for (const [v, fs, es] of [["0", "1,22", "verifica soddisfatta"], ["0,2", "1,2", "verifica"]]) {
  await page.fill('.carichi [data-campo="psi2"]', v); await calcola();
  ok((await cella("postSisma", "FS")).startsWith(fs) && (await cella("postSisma", "Esito")).startsWith(es) && (await cella("postSisma", "Errori e avvisi")).includes("§5.1.3.12"), "strada, ψ₂ = " + v + ": FS, esito e avviso a video");
  await page.evaluate(() => window.print());
  const riga = await page.locator("#stampa table.carichi-st tbody tr").first().locator("td").allTextContents();
  ok(riga.at(-2) === v && riga.at(-3).includes("§5.1.3.12") && (await testo("#stampa")).includes("scritti per i ponti"), "stampa: ψ₂ = " + v + ", fonte e avviso dei ponti " + riga);
}
// Avvisi raggruppati: nessun testo ripetuto, a video e in stampa
for (const dove of ["#quadro", "#stampa"]) {
  await page.evaluate(() => window.print());
  const v = await page.$$eval(dove + " .elenco-avvisi li", (l) => l.map((x) => x.textContent.slice(x.querySelector(".condizioni").textContent.length)));
  ok(v.length > 0 && new Set(v).size === v.length && (await page.$$(dove + " table.quadro ul.avvisi")).length === 0, dove + ": ogni avviso una sola volta");
}
// stampa: numeri dei carichi interi anche con nomi lunghi; ψ₂ mancante con avviso dei ponti
await page.fill('.carichi [data-campo="nome"]', "Rilevato stradale provinciale con corsia di emergenza e banchina laterale"); await page.fill('.carichi [data-campo="q"]', "10,25"); await page.fill('.carichi [data-campo="psi2"]', "0,35"); await calcola(); await page.evaluate(() => window.print());
await page.emulateMedia({ media: "print" }); await page.setViewportSize({ width: 690, height: 1000 });
ok(await page.evaluate(() => [...document.querySelectorAll("#stampa table.carichi-st tbody td")].filter((_, i) => ![0, 5].includes(i % 7)).every((c) => { const r = document.createRange(); r.selectNodeContents(c); return new Set([...r.getClientRects()].map((x) => Math.round(x.top))).size === 1; })), "stampa: numeri dei carichi su una riga");
await page.emulateMedia({ media: "screen" }); await page.setViewportSize({ width: 1300, height: 900 });
ok(!/\b(null|undefined|NaN)\b/.test(await testo("#stampa")), "stampa: nessun valore mancante nei testi");
await page.fill('.carichi [data-campo="psi2"]', ""); await calcola(); await page.evaluate(() => window.print());
ok((await testo("#stampa")).includes("per i ponti"), "stampa senza ψ₂: regola dei ponti richiamata");
// 16. G2 per intero: dichiarato a video e in stampa
await page.selectOption("#esempi", "scavo"); await page.selectOption('.carichi [data-campo="tipo"]', "G2"); await calcola(); await page.evaluate(() => window.print());
ok((await cella("SLV", "Errori e avvisi")).includes("non è cautelativo") && (await testo("#stampa")).includes("non è cautelativo"), "G2: avviso a video e in stampa");
ok((await testo("#nota-carichi")).includes("suddividerlo"), "carichi a cavallo: nota negli ingressi");
await page.check('[data-campo="g2-omissibile-0"]'); await calcola(); await page.evaluate(() => window.print());
{ const st = await testo("#stampa"), riga = await page.evaluate(() => document.querySelector("#stampa table.carichi-st tbody tr").lastElementChild.textContent);
  ok(riga === "sì" && st.includes("possono mancare (Piazzale)") && !st.includes("contati per intero anche se favorevoli: nella"), "G2 che può mancare: indicato in stampa, senza avviso"); }
// 17. Strato debole sottile con la ricerca e G2 su terreno tenero: avvisi a video e in stampa
{
  const p = ESEMPI.scavo.crea(), l = (y) => [{ x: 0, y }, { x: 52, y }], t = p.sezione.strati[0];
  p.sezione.strati = [{ ...t, id: "1", c: 10, phi: 28, base: l(12) }, { ...t, id: "2", nome: "Livello argilloso", c: 1, phi: 13, base: l(11.6) }, { ...t, id: "3", nome: "Argilla", resistenza: "totali", c: null, phi: null, cu: 45, base: null }];
  p.sezione.sovraccarichi = [{ nome: "Banca", x1: 33, x2: 40, q: 20, tipo: "G2", categoria: null, psi2: null }]; p.superficie = { tipo: "ricerca", opzioni: {}, punti: [] };
  const f = join(tmpdir(), "avvisi.slopesite.json"); writeFileSync(f, JSON.stringify(p));
  await page.setInputFiles("#file", f); await calcola(); await page.evaluate(() => window.print());
  const st = await testo("#stampa"), slv = await cella("SLV", "Errori e avvisi");
  ok(slv.includes("Strato debole sottile") && slv.includes("poligonale assegnata"), "strato debole sottile: avviso a video");
  ok(slv.includes("Carico G2 Banca a valle su terreno tenero") && slv.includes("attivare «può mancare»"), "G2 su terreno tenero: avviso a video");
  ok(st.includes("Strato debole sottile") && st.includes("Carico G2 Banca a valle su terreno tenero"), "i due avvisi in stampa");
}
ok(!errori.length, "errori del browser: " + errori.join(" | "));
await browser.close(); server.close();
console.log("ok interfaccia nel browser:", n, "controlli");
