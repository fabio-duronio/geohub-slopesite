// Regressioni dell'audit del 22/12/2026: ogni caso dava un risultato non cautelativo o un esito senza avviso. Dati simulati.
import assert from "node:assert/strict";
import { calcolaCondizione, calcolaIndefinito, coefficienteCritico, retroanalisi } from "../moduli/verifica.js";
import { validaProgetto, nuovoProgetto } from "../modello/progetto.js";
import { normalizza } from "../modello/file.js";
import { azioneSismica } from "../moduli/sisma.js";
import { cercaCritica } from "../moduli/ricerca.js";
import { minimo } from "../moduli/verifica.js";
import { yAt, preparaSezione } from "../moduli/geometria.js";
import { terreno, progettoBase } from "./supporto/aiuti.mjs";
let n = 0; const falliti = [];
const ok = (c, m) => { n++; if (!c) falliti.push(m); };
const prova = (nome, f) => { try { f(); } catch (e) { n++; falliti.push(nome + ": eccezione " + e.message); } };
const P = (a) => a.map(([x, y]) => ({ x, y }));
const VERSANTE = P([[0, 20], [20, 20], [40, 10], [60, 10]]);
const naturale = (strati, profilo = VERSANTE) => {
  const p = nuovoProgetto(); p.opera = "naturale"; p.statoPendio = "prima_rottura"; p.sezione.profilo = profilo; p.sezione.strati = strati;
  for (const c of Object.keys(p.fsMinimo)) p.fsMinimo[c] = { valore: 1.2, motivazione: "simulata" };
  return p;
};
const avvisa = (r, re) => (r.avvisi ?? []).some((t) => re.test(t));

prova("carico variabile al piede", () => {
  const p = naturale([terreno({ c: 5, phi: 22, gamma: 19 })], P([[0, 15], [25, 15], [32.5, 10], [67.5, 10]]));
  const con = (tipo) => { p.sezione.sovraccarichi = [{ nome: "", x1: 32.5, x2: 47.5, q: 250, tipo, psi2: 0.3 }]; return calcolaCondizione(p, "statica"); };
  const q = con("Q"), g = con("G1");
  ok(q.fs <= g.fs * 1.001 && q.esito === "non soddisfatta", `Q sfavorevole al piede: FS ${q.fs} contro ${g.fs} con lo stesso carico permanente`);
});
prova("zone di ricerca", () => {
  const p = naturale([terreno({ c: 5, phi: 25, gamma: 19 })]);
  const con = (opzioni) => { p.superficie = { tipo: "ricerca", opzioni }; return calcolaCondizione(p, "statica"); };
  for (const o of [{ zonaIngresso: { x1: -20, x2: -10 } }, { zonaUscita: { x1: 80, x2: 100 } }]) { const r = con(o); ok(r.fs === null && r.errori.length === 1 && /fuori dalla sezione/.test(r.errori[0]), "zona fuori sezione rifiutata " + JSON.stringify(o)); }
  ok(avvisa(con({ zonaUscita: { x1: 55, x2: 55 } }), /bordo della zona di uscita/), "zona di larghezza nulla: avviso di bordo");
  ok(avvisa(con({ zonaUscita: { x1: 50, x2: 100 } }), /ristretta/), "zona in parte fuori sezione: avviso");
});
prova("post-sisma", () => {
  const cu = terreno({ resistenza: "totali", cu: 40 }), eff = terreno({ c: 5, phi: 25 });
  const con = (strati, ps) => { const p = naturale(strati); p.postSisma = { deltaU: null, riduzioneCu: null, motivazione: "simulata", ...ps }; p.pendioIndefinito = { beta: 18, z: 3, hw: 1, terreno: strati[0].id }; return p; };
  for (const [s, d] of [[cu, { deltaU: 30 }], [eff, { riduzioneCu: 0.5 }]]) for (const f of [calcolaCondizione, calcolaIndefinito])
    ok(f(con([s], d), "postSisma").esito === null, `${f.name}: dato post-sisma senza effetto (${Object.keys(d)}), nessun esito`);
  const misto = con([{ ...cu, base: P([[0, 5], [60, 5]]) }, { ...eff, id: "2" }], { deltaU: 30 }); misto.superficie = { tipo: "cerchio", xc: 34, yc: 32, R: 23 };
  const r = calcolaCondizione(misto, "postSisma"); ok(r.esito === null || avvisa(r, /post-sisma/i), "terreni attraversati non toccati dal dato post-sisma");
  ok(calcolaCondizione(con([cu], { riduzioneCu: 0.2 }), "postSisma").esito !== null, "dato pertinente: esito presente");
});
prova("contatto tra terreni", () => {
  const p = naturale([terreno({ c: 10, phi: 30, base: P([[0, 11], [60, 11]]) }), terreno({ id: "2", c: 0, phi: 10 })]);
  p.superficie = { tipo: "poligonale", punti: P([[12, 20], [20, 11], [38, 11]]) };
  for (const r of [calcolaCondizione(p, "statica"), retroanalisi(p, { terreno: "1", c: 0 })]) ok(avvisa(r, /contatto/), "poligonale sul contatto: avviso");
  p.superficie.punti = P([[12, 20], [20, 10.9], [38, 10.9]]); ok(!avvisa(calcolaCondizione(p, "statica"), /contatto/), "poligonale sotto il contatto: nessun avviso");
});
prova("poligonale su un vertice del profilo", () => {
  const p = naturale([terreno({ c: 5, phi: 25, gamma: 19 })]);
  const f = (pp) => { p.superficie = { tipo: "poligonale", punti: P(pp) }; return calcolaCondizione(p, "statica"); };
  const a = f([[12, 20], [20, 13], [40, 10], [46, 12]]), b = f([[12, 20], [20, 13], [40, 10]]);
  ok(a.fs > 0 && Math.abs(a.fs / b.fs - 1) < 1e-3, `vertice sul piede ed estremo in aria: ${a.fs} contro ${b.fs}`);
  const c = f([[12, 20], [20, 16], [30, 15], [36, 13.5], [38, 10], [45, 10]]), d = f([[12, 20], [20, 16], [30, 15]]);
  ok(Math.abs(c.fs / d.fs - 1) < 1e-3 && avvisa(c, /volumi distinti/), `vertice che tocca il profilo: ${c.fs} contro ${d.fs}`);
});
prova("cerchio appena dentro uno strato debole", () => {
  const p = naturale([terreno({ c: 5, phi: 25, gamma: 19, base: null }), terreno({ id: "2", resistenza: "totali", cu: 5 })]);
  const yf = 31 - 23, base = yf + 23 - Math.sqrt(23 * 23 - 1); // corda larga 2 m
  p.sezione.strati[0].base = P([[0, base], [60, base]]); p.superficie = { tipo: "cerchio", xc: 33, yc: 31, R: 23 };
  p.calcolo.nConci = 20; const a = calcolaCondizione(p, "statica").fs; p.calcolo.nConci = 200; const b = calcolaCondizione(p, "statica").fs;
  ok(Math.abs(a / b - 1) < 0.03, `strato debole contato anche con pochi conci: ${a} contro ${b}`);
});
prova("cerchio oltre la sezione", () => {
  const p = naturale([terreno({ c: 5, phi: 25 })], P([[0, 19.603], [20, 19.215], [30.026, 10], [55.026, 9.48]])); p.superficie = { tipo: "cerchio", xc: 53.451, yc: 49.899, R: 45.232 };
  ok(avvisa(calcolaCondizione(p, "statica"), /oltre la sezione/), "cerchio che esce dalla sezione: avviso");
});
prova("k_c", () => {
  const p = naturale([terreno({ resistenza: "totali", cu: 40, gamma: 19 })], P([[0, 18], [20, 18], [32, 10], [52, 10]]));
  ok(avvisa(coefficienteCritico(p), /bordo/), "k_c: avviso di superficie al bordo");
  const f = progettoBase("naturale"); f.statoPendio = "attiva"; ok(avvisa(coefficienteCritico(f), /grandi deformazioni/), "k_c: avviso per frana con parametri di picco");
});
prova("pendio indefinito", () => {
  const p = naturale([terreno({ c: 6, phi: 23, gamma: 19 })]); p.pendioIndefinito = { beta: 18, z: 3, hw: null, terreno: "1" };
  let r = calcolaIndefinito(p, "statica"); ok(r.fs === null && r.errori.some((t) => /h_w/.test(t)), "h_w vuoto: errore, non zero");
  p.pendioIndefinito.hw = 0; ok(calcolaIndefinito(p, "statica").esito === "soddisfatta", "h_w = 0 inserito: ammesso");
  p.sezione.falda = { tipo: "linea", linea: P([[0, 20], [20, 20], [40, 10], [60, 10]]) }; ok(avvisa(calcolaIndefinito(p, "statica"), /piezometrica/), "linea piezometrica non usata: avviso");
  p.sezione.falda = { tipo: "ru", linea: [] }; p.sezione.strati[0].ru = 0.4; r = calcolaIndefinito(p, "statica"); ok(r.esito === null && avvisa(r, /r_u/), "r_u non usato: avviso e nessun esito");
  p.sezione.falda = { tipo: "assente", linea: [] }; p.sezione.sovraccarichi = [{ x1: 0, x2: 60, q: 50, tipo: "G1" }]; r = calcolaIndefinito(p, "statica"); ok(r.esito === null && avvisa(r, /ovraccarichi/), "sovraccarichi non considerati: avviso e nessun esito");
});
prova("sisma e norme", () => {
  const s = (o) => ({ categoria: "D", ST: null, motivazioneST: "", inclinazione: 10, altezza: 10, SLV: { ag: 0.4, SS: 0.93, amaxRSL: null, beta: null, motivazioneBeta: "" }, SLD: {}, ...o });
  ok(Math.abs(azioneSismica(s(), "naturale", "SLV").amax - 0.372) < 1e-12, "S_S 0,93 in categoria D ammesso (NTC 2018, Tab. 3.2.IV: minimo 0,90)");
  ok(azioneSismica(s({ categoria: "C" }), "naturale", "SLV").errori.length > 0, "S_S < 1 rifiutato fuori dalla categoria D");
  ok(azioneSismica(s({ inclinazione: 25, altezza: 40, SLV: { ag: 0.2, SS: null, amaxRSL: 0.3 } }), "naturale", "SLV").note.some((t) => /bidimensionale/.test(t)), "a_max da RSL con topografia: nota");
  const r = calcolaCondizione(progettoBase(), "statica"); ok(r.note.some((t) => /1,25/.test(t)), "coefficienti A2+M2 dichiarati");
  const p = progettoBase("naturale"); p.statoPendio = "quiescente"; p.sezione.strati[0].parametri = "residua"; p.superficie = { tipo: "ricerca", opzioni: {} };
  ok(avvisa(calcolaCondizione(p, "statica"), /superfic[^.]*riconosciut/), "frana con ricerca automatica: avviso");
});
prova("ricerca", () => {
  const prof = P([[0, 20], [25, 20], [45, 10], [75, 10]]);
  let p = naturale([terreno({ c: 0, phi: 32, gamma: 19 })], prof); let r = calcolaCondizione(p, "statica");
  for (const e of [r, ...r.successive]) { const s = e.superficie, q = calcolaCondizione({ ...p, superficie: { tipo: "cerchio", xc: s.xc, yc: s.yc, R: s.R, xIngresso: s.xIngresso, xUscita: s.xUscita } }, "statica"); ok(Math.abs(q.fs / e.fs - 1) < 1e-6, `superficie elencata ricalcolata: ${q.fs} contro ${e.fs}`); }
  p.superficie.opzioni = { spessoreMin: 0.001 }; ok(calcolaCondizione(p, "statica").fs === null, "spessore minimo sotto 0,10 m: errore");
  p.superficie.opzioni = { spessoreMin: 0.1 }; ok(avvisa(calcolaCondizione(p, "statica"), /corticale/), "superficie corticale: avviso");
  p = naturale([terreno({ c: 12, phi: 30, gamma: 19, base: P([[0, 14], [75, 5]]) }), terreno({ id: "2", c: 1, phi: 10, gamma: 19, base: P([[0, 13.8], [75, 4.8]]) }), terreno({ id: "3", c: 40, phi: 35, gamma: 19 })], prof);
  r = calcolaCondizione(p, "statica"); ok(r.fs < 1.656 * 1.01, `strato debole sottile inclinato: FS ${r.fs}, riferimento indipendente 1,656`);
});
prova("pareti verticali", () => {
  const profili = { parete: [[0, 20], [22, 20], [22, 16], [34, 10], [60, 10]], gradoni: [[0, 22], [15, 22], [15, 18], [22, 18], [22, 14], [30, 14], [30, 10], [60, 10]], trincea: [[0, 20], [20, 20], [20, 12], [30, 12], [30, 15], [60, 15]] };
  for (const [nome, prof] of Object.entries(profili)) {
    const p = naturale([terreno({ c: 10, phi: 25, gamma: 19 })], P(prof)), r = calcolaCondizione(p, "statica");
    const aria = r.prove.filter(({ superficie: c }) => Array.from({ length: 199 }, (_, i) => c.xIngresso + (c.xUscita - c.xIngresso) * (i + 1) / 200).some((x) => c.yc - Math.sqrt(Math.max(0, c.R ** 2 - (x - c.xc) ** 2)) > yAt(p.sezione.profilo, x) + 1e-6));
    ok(r.fs > 0 && aria.length === 0, `${nome}: ${aria.length} superfici nell'aria su ${r.prove.length}`);
  }
});
prova("Spencer", () => {
  const p = naturale([terreno({ c: 0, phi: 34, gamma: 20, gammaSat: 22 })], P([[0, 20.2], [50.3, 20.2], [71.6, 0], [121.9, 0]]));
  p.superficie = { tipo: "poligonale", punti: P([[43.8, 20.2], [60.9, 2.2], [67.1, 1.3], [69.1, 2.7]]) };
  const r = calcolaCondizione(p, "statica");
  ok(Math.abs(r.fs / 1.815 - 1) < 0.005, `conci compressi con attrito: FS ${r.fs}, risolutore indipendente 1,815`);
  ok(r.esito === null && avvisa(r, /non affidabile/), "denominatore < 0,2: FS senza esito");
  ok(r.conci.every((c) => Math.abs(c.Nefficace) < 1e9), "conci coerenti");
  const q = progettoBase(); ok(calcolaCondizione(q, "statica").esito !== null, "Bishop di riferimento: esito presente");
});
prova("parete su un pendio", () => {
  const p = naturale([terreno({ c: 0, phi: 32, gamma: 19 })], P([[0, 20], [15, 20], [25, 15], [25, 13.5], [45, 4], [70, 4]])), z = preparaSezione(p.sezione);
  const f = (o) => cercaCritica(z, (s, g) => minimo(z, s, g, [{}], "bishop"), o).critica.fs;
  const a = f({}), b = f({ punti: 80, frecce: 30, avvii: 30 }); ok(a < b * 1.015, `minimo accanto alla parete: ${a} contro ${b} con griglia fitta`);
});
prova("soglia post-sisma di scavi e rilevati", () => {
  const p = progettoBase(); p.postSisma = { deltaU: 2, riduzioneCu: null, motivazione: "simulata" };
  const e = (valore) => { p.fsMinimo.postSisma = { valore, motivazione: "simulata" }; return calcolaCondizione(p, "postSisma").esito; };
  ok(e(1.1) === null && e(1.2) !== null, "soglia sotto 1,2: nessun esito");
});
prova("critica vicina al limite m_α", () => {
  const p = naturale([terreno({ c: 2, phi: 35, gamma: 19 })], P([[0, 15], [25, 15], [32.5, 10], [67.5, 10]])); p.sezione.sovraccarichi = [{ nome: "", x1: 32.5, x2: 47.5, q: 250, tipo: "G1", psi2: null }];
  ok(avvisa(calcolaCondizione(p, "statica"), /m_α/), "avviso quando la critica è al limite degli scarti");
});
prova("ingressi", () => {
  ok(normalizza({ superficie: { tipo: "cerchio", metodo: "fellenius" } }).superficie.metodo === "bishop", "Fellenius da file non decide l'esito");
  const f = progettoBase(); f.superficie.metodo = "fellenius"; ok(calcolaCondizione(f, "statica").metodo === "bishop", "Fellenius solo confronto anche nel motore");
  const p = progettoBase(); p.sezione.falda = { tipo: "linea", linea: P([[0, 17], [30, 14], [34, 15], [60, 15]]) }; p.sezione.acquaLibera = { quota: 13 };
  ok(validaProgetto(p).avvisi.some((t) => /cqua libera/.test(t)), "falda più alta dell'acqua libera sul tratto sommerso: avviso");
  ok(Array.isArray(nuovoProgetto().superficie.punti), "documento nuovo con poligonale: elenco dei punti presente");
});
if (falliti.length) { console.error(`audit: ${falliti.length} falliti su ${n}\n- ` + falliti.join("\n- ")); process.exit(1); }
assert.ok(n > 30); console.log("ok audit:", n, "controlli");
