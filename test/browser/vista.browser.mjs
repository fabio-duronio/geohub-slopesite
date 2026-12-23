// Passo 3 nel browser: zoom, spostamento, scala verticale, coordinate, aggancio, linea nuova, spostamento di linea.
// Uso: node test/browser/vista.browser.mjs <cartella dell'app> [percorso di Chrome]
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
const doc = async (page) => { const [d] = await Promise.all([page.waitForEvent("download"), page.click("#salva")]); const j = JSON.parse(readFileSync(await d.path(), "utf8")); delete j.salvato; delete j.data; return j; };
const sez = async (page) => (await doc(page)).sezione;
const k = (page) => page.evaluate(() => Number(document.querySelector("#sezione svg").dataset.scala || 1));
const px = async (page, x, y) => page.evaluate(([x, y]) => { const s = document.querySelector("#sezione svg"), m = s.getScreenCTM(), p = new DOMPoint(x, -y * Number(s.dataset.scala || 1)).matrixTransform(m); return [p.x, p.y]; }, [x, y]);
const vb = async (page) => (await page.getAttribute("#sezione svg", "viewBox")).split(" ").map(Number);
const trascina = async (page, a, b) => { await page.mouse.move(...a); await page.mouse.down(); await page.mouse.move((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); await page.mouse.move(...b); await page.mouse.up(); };
const base = async (page) => { await page.selectOption("#esempi", "scavo"); await page.click("#tab-geometria"); await page.evaluate(() => scrollTo(0, 0)); };

for (const width of [1280, 1100, 390]) {
  const page = await apri(width), w = `[${width}] `;
  await base(page); const primo = await doc(page), piena = await vb(page);
  // rotella: ingrandisce attorno al cursore, a modifica spenta
  let p = await px(page, 20, 20); await page.mouse.move(...p); await page.mouse.wheel(0, -600);
  await page.waitForFunction((w) => Number(document.querySelector("#sezione svg").getAttribute("viewBox").split(" ")[2]) < w, piena[2]);
  ok((await vb(page))[2] < piena[2] / 2, w + "rotella ingrandisce");
  const q = await px(page, 20, 20); ok(Math.hypot(q[0] - p[0], q[1] - p[1]) < 3, w + "il punto sotto il cursore resta fermo");
  ok(await page.evaluate(() => scrollY) === 0, w + "la pagina non scorre");
  // coordinate
  await page.mouse.move(q[0] + 1, q[1]); await page.mouse.move(...q);
  ok(/x = (20|19,9\d|20,0\d) m · quota (20|19,9\d|20,0\d) m/.test(await page.textContent("#coordinate")), w + "coordinate " + await page.textContent("#coordinate"));
  // spostamento dello sfondo
  const v1 = await vb(page), vuoto = await px(page, 20, 21);
  await trascina(page, vuoto, [vuoto[0] + 30, vuoto[1]]);
  ok((await vb(page))[0] < v1[0] - 0.01, w + "trascinando lo sfondo la vista si sposta");
  eq(await doc(page), primo, w + "la vista non cambia il documento");
  ok(await page.isDisabled("#annulla"), w + "la vista non entra in Annulla");
  await page.click("#adatta"); eq(await vb(page), piena, w + "Adatta: tutta la sezione");
  await page.click("#zoom-piu"); ok((await vb(page))[2] < piena[2], w + "pulsante +");
  await page.click("#zoom-meno"); eq(await vb(page), piena, w + "pulsante −");
  for (let i = 0; i < 20; i++) await page.click("#zoom-piu");
  ok(Math.abs(piena[2] / (await vb(page))[2] - 20) < 1e-6, w + "massimo ×20");
  await page.click("#adatta");
  // scala verticale
  await page.selectOption("#scala-v", "5");
  eq(await k(page), 5, w + "scala ×5");
  ok((await page.textContent("#sezione svg")).includes("scala verticale ×5"), w + "dichiarata sul disegno");
  ok((await page.textContent("#nota-scala")).startsWith("Quote amplificate ×5"), w + "la didascalia non dice più «stessa scala»");
  const [a, b, c] = [await px(page, 0, 20), await px(page, 10, 20), await px(page, 10, 10)];
  ok(Math.abs((c[1] - b[1]) / (b[0] - a[0]) - 5) < 0.05, w + "quote amplificate 5 volte");
  await page.check("#modifica");
  await trascina(page, await px(page, 20, 20), await px(page, 23, 21));
  let d = (await sez(page)).profilo[1];
  ok(Math.abs(d.x - 23) < 0.35 && Math.abs(d.y - 21) < 0.15, w + "punto trascinato a scala ×5 " + JSON.stringify(d));
  await page.click("#annulla"); await page.selectOption("#scala-v", "1");
  eq(await vb(page), piena, w + "ritorno a ×1");
  // modifica con vista ingrandita: più precisa, e la vista resta
  p = await px(page, 20, 20); await page.mouse.move(...p); await page.mouse.wheel(0, -900);
  await page.waitForFunction((w) => Number(document.querySelector("#sezione svg").getAttribute("viewBox").split(" ")[2]) < w / 2, piena[2]);
  const ingr = await vb(page);
  await trascina(page, await px(page, 20, 20), await px(page, 20.5, 20.3));
  eq((await sez(page)).profilo[1], { x: 20.5, y: 20.3 }, w + "0,5 m esatti a vista ingrandita");
  eq(await vb(page), ingr, w + "la vista resta dopo la modifica");
  await page.click("#annulla"); await page.click("#adatta");
  // aggancio
  ok(await page.isChecked("#aggancio"), w + "aggancio acceso all'apertura");
  const basi0 = (await sez(page)).strati[0].base; await page.selectOption("#passo", "1");
  const bersaglio = (await px(page, 26, 16));
  await trascina(page, await px(page, basi0[0].x, basi0[0].y), await px(page, 0, 19.7));
  eq((await sez(page)).strati[0].base[0], { x: 0, y: 20 }, w + "aggancio a un punto del profilo");
  await page.click("#annulla"); await page.uncheck("#aggancio"); await page.selectOption("#passo", "0.1");
  await trascina(page, await px(page, basi0[0].x, basi0[0].y), await px(page, 0, 19.7));
  ok(Math.abs((await sez(page)).strati[0].base[0].y - 19.7) < 0.15, w + "aggancio spento");
  await page.click("#annulla"); await page.check("#aggancio");
  // sposta tutta la linea
  await page.selectOption("#linea", "profilo"); ok(await page.isDisabled("#tutta"), w + "il profilo non si trasla");
  await page.selectOption("#linea", "falda"); await page.check("#tutta");
  const f0 = (await sez(page)).falda.linea, m = (f0[0].x + f0[1].x) / 2, qm = (f0[0].y + f0[1].y) / 2;
  await trascina(page, await px(page, m, qm), await px(page, m + 4, qm - 1));
  const f1 = (await sez(page)).falda.linea;
  eq(f1.map((v) => v.x), f0.map((v) => v.x), w + "ascisse invariate");
  const dy = f1.map((v, i) => Math.round((v.y - f0[i].y) * 1000) / 1000);
  ok(dy.every((v) => v === dy[0]) && Math.abs(dy[0] + 1) < 0.15, w + "quote traslate insieme " + dy);
  await page.click("#annulla"); eq((await sez(page)).falda.linea, f0, w + "un solo passo di Annulla");
  await page.uncheck("#tutta");
  // linea nuova
  await page.click("#tab-terreni"); await page.click("#agg-terreno"); await page.click("#tab-geometria"); await page.evaluate(() => scrollTo(0, 0));
  const vuota = await page.$$eval("#linea option", (o) => o.map((x) => x.value).filter((v) => v.startsWith("base:")).at(-1));
  await page.selectOption("#linea", vuota);
  ok(await page.isVisible("#disegna") && await page.isHidden("#fine"), w + "Disegna per la linea vuota");
  const prima = await doc(page);
  await page.click("#disegna");
  const clic = async (x, y) => page.mouse.click(...await px(page, x, y));
  await clic(0, 12); await clic(25, 11); await clic(10, 11); await clic(52, 10);
  eq(await doc(page), prima, w + "la bozza non è nel documento");
  await page.click("#fine");
  const nuove = (await sez(page)).strati.map((t) => t.base).filter(Boolean).find((b) => b.length === 3);
  ok(nuove && nuove[0].x === 0 && Math.abs(nuove[1].x - 25) < 0.15, w + "linea creata, x decrescente scartata " + JSON.stringify(nuove));
  await page.click("#annulla"); eq(await doc(page), prima, w + "Annulla toglie la linea intera");
  await page.selectOption("#linea", vuota); await page.click("#disegna"); await clic(0, 12); await page.keyboard.press("Escape");
  eq(await doc(page), prima, w + "un punto solo: nessuna linea");
  await page.click("#nuovo"); await base(page);
  ok(!(await page.isChecked("#modifica")) && await page.inputValue("#scala-v") === "1", w + "Nuovo/Esempi: vista e scala ripartono");
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), w + "nessuno scorrimento orizzontale");
  await page.close();
}
{ const page = await apri(390, { hasTouch: true, isMobile: true }); await base(page);
  const piena = await vb(page); await page.tap("#zoom-piu"); ok((await vb(page))[2] < piena[2] && await page.isHidden("#modifica"), "telefono: zoom con i pulsanti"); await page.close(); }
ok(!errori.length, "errori del browser: " + errori.join(" | "));
await browser.close(); server.close();
console.log("ok vista nel browser:", n, "controlli");
