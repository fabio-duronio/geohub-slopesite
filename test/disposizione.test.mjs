// Disposizione 1.1: funzioni pure (errore → scheda e campo, obbligatori mancanti nella riga, tinta di strato).
import assert from "node:assert/strict";
import { SCHEDE, campoErrore, mancanti, tinta, TINTE } from "../app/disposizione.js";
import { validaProgetto } from "../modello/progetto.js";
import { nuovoDocumento, nuovoStrato } from "../modello/file.js";
import { ESEMPI } from "../app/esempi.js";
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const eq = (a, b, m) => { assert.deepEqual(a, b, m); n++; };
const P = (a) => a.map(([x, y]) => ({ x, y }));

eq(SCHEDE.map((s) => s[1]), ["Verifica", "Geometria", "Terreni", "Acqua e carichi", "Sisma e FS minimi", "Ricerca"]);

// Ogni errore di validaProgetto porta a una scheda e a un campo
const guasti = [
  () => nuovoDocumento(),
  (p) => { p.opera = "naturale"; p.statoPendio = null; p.sezione.profilo = P([[0, 1], [0, 1]]); },
  (p) => { p.sezione.profilo = P([[0, 1], [5, 1]]); p.sezione.verso = null; },
  (p) => { const t = p.sezione.strati[0]; t.gamma = null; t.resistenza = null; t.base = null; },
  (p) => { const t = p.sezione.strati[0]; t.gammaSat = 5; t.c = null; t.parametri = null; t.base = P([[0, 1]]); },
  (p) => { const t = p.sezione.strati[0]; t.c = 0; t.phi = 0; t.base = P([[1, 1], [2, 1]]); },
  (p) => { p.sezione.falda = { tipo: "ru", linea: [] }; const t = p.sezione.strati[1]; t.resistenza = "totali"; t.cu = null; t.parametri = null; },
  (p) => { p.sezione.falda = { tipo: "linea", linea: P([[0, 1], [0, 2]]) }; p.sezione.acquaLibera = { quota: null }; },
  (p) => { p.sezione.falda = { tipo: "assente", linea: [] }; p.sezione.acquaLibera = { quota: 3 }; },
  (p) => { p.sezione.sovraccarichi = [{ nome: "", x1: null, x2: null, q: null, tipo: null }]; p.sezione.fessura = { profondita: null }; p.calcolo.nConci = 3; },
  (p) => { p.superficie = { tipo: "cerchio", xc: null, punti: [], opzioni: {} }; },
  (p) => { p.superficie = { tipo: "poligonale", punti: [], opzioni: {} }; },
  (p) => { p.superficie.opzioni = { spessoreMin: 0.01, zonaIngresso: { x1: 900, x2: 901 }, zonaUscita: { x1: 900, x2: 901 } }; },
  (p) => { p.sisma.SLV.ag = 1.7; p.sisma.SLD.ag = 1.8; p.sisma.SLV.amaxRSL = 3; },
];
let visti = 0;
for (const g of guasti) {
  let p = ESEMPI.scavo.crea(); const r = g(p); if (r) p = r;
  for (const e of validaProgetto(p).errori) {
    const c = campoErrore(e, p); visti++;
    ok(c && SCHEDE.some((s) => s[0] === c.scheda) && c.campo, "errore senza destinazione: " + e);
  }
}
ok(visti > 30, "errori provati: " + visti);
// terreni: il campo giusto del terreno giusto, anche con nomi contenuti uno nell'altro
{ const p = ESEMPI.scavo.crea(); p.sezione.strati[0].nome = "Sabbia"; p.sezione.strati[1].nome = "Sabbia: fine";
  eq(campoErrore("Terreno Sabbia: fine: c′ e φ′ da inserire (φ′ in gradi, tra 0 e 90)", { ...p, sezione: { ...p.sezione, strati: [p.sezione.strati[0], { ...p.sezione.strati[1], c: 1, phi: null }] } }), { scheda: "terreni", terreno: 1, campo: "phi" });
  eq(campoErrore("Terreno Sabbia, linea di base: servono almeno 2 punti", p), { scheda: "terreni", terreno: 0, campo: "base" }); }
eq(campoErrore("Zona di ingresso: inserire entrambi i valori o nessuno", { superficie: { opzioni: { zonaIngresso: { x1: 3 } } } }), { scheda: "ricerca", campo: "zonaIngresso-x2" });
eq(campoErrore("testo mai visto", ESEMPI.scavo.crea()), null);

// Obbligatori mancanti nella riga
{ const t = nuovoStrato(1);
  eq(mancanti(t, { ultimo: false, ru: false }), ["resistenza", "gamma", "gammaSat", "parametri", "base"]);
  Object.assign(t, { resistenza: "efficaci", gamma: 18, gammaSat: 19, parametri: "picco" });
  eq(mancanti(t, { ultimo: true, ru: true }), ["c", "phi", "ru"]);
  Object.assign(t, { resistenza: "totali" }); eq(mancanti(t, { ultimo: true, ru: true }), ["cu"]);
  t.cu = 30; t.base = P([[0, 1], [2, 1]]); eq(mancanti(t, { ultimo: false, ru: false }), []); }

// Tinta solo senza natura e senza retino; diversa tra strati vicini
{ const t = nuovoStrato(1);
  ok(tinta(t, 0) && tinta(t, 0) !== tinta(t, 1) && new Set(TINTE).size === TINTE.length && TINTE.length >= 6, "tinte distinte");
  eq(tinta({ ...t, natura: "argilla" }, 0), null); eq(tinta({ ...t, retino_carg: Object.keys((await import("../modello/retini.js")).RETINI)[0] }, 0), null);
  ok(tinta({ ...t, retino_carg: "nessuno" }, 0), "«nessun retino» senza natura: tinta"); }
console.log("ok disposizione:", n, "controlli");
