// Regressioni dell'audit del 22/12/2026: ogni caso dava un risultato non cautelativo o un esito senza avviso. Dati simulati.
import assert from "node:assert/strict";
import { calcolaCondizione, calcolaIndefinito, coefficienteCritico, retroanalisi } from "../moduli/verifica.js";
import { validaProgetto, nuovoProgetto } from "../modello/progetto.js";
import { normalizza } from "../modello/file.js";
import { CATEGORIE_Q, senzaPsi2 } from "../moduli/carichi.js";
import { forze } from "../moduli/azioni.js";
import { creaConci } from "../moduli/conci.js";
import { tagliaSuperficie } from "../moduli/geometria.js";
import { ESEMPI } from "../app/esempi.js";
import { azioneSismica } from "../moduli/sisma.js";
import { cercaCritica } from "../moduli/ricerca.js";
import { minimo } from "../moduli/verifica.js";
import { yAt, preparaSezione } from "../moduli/geometria.js";
import { terreno, progettoBase, fs } from "./supporto/aiuti.mjs";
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
/** Somma delle forze orizzontali sui conci con k_h = 0,1. */
const forzeH = (p, coeff) => { const z = preparaSezione(p.sezione), g = creaConci(z, tagliaSuperficie(z, { tipo: "cerchio", xc: 31, yc: 20, R: 13.5 }).sup, 50); return forze(z, g, { kh: 0.1, carichi: p.sezione.sovraccarichi.map(() => coeff) }).H.reduce((a, b) => a + b, 0); };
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
prova("critica vicina al limite m_α", () => {
  const p = naturale([terreno({ c: 2, phi: 35, gamma: 19 })], P([[0, 15], [25, 15], [32.5, 10], [67.5, 10]])); p.sezione.sovraccarichi = [{ nome: "", x1: 32.5, x2: 47.5, q: 250, tipo: "G1", psi2: null }];
  ok(avvisa(calcolaCondizione(p, "statica"), /m_α/), "avviso quando la critica è al limite degli scarti");
});
prova("controlli sugli ingressi sismici", () => {
  const con = (slv, sld = {}, altro = {}) => { const p = naturale([terreno({ c: 10, phi: 28, gamma: 19 })]); p.superficie = { tipo: "cerchio", xc: 34, yc: 32, R: 23 };
    Object.assign(p.sisma, { categoria: "C", inclinazione: 26, altezza: 10, ...altro }); Object.assign(p.sisma.SLV, slv); Object.assign(p.sisma.SLD, sld); return p; };
  const v = (...a) => validaProgetto(con(...a)), err = (r, re) => r.errori.some((t) => re.test(t)), avv = (r, re) => r.avvisiSisma.some((t) => re.test(t));
  ok(err(v({ ag: 1.766, SS: 1.4 }), /m\/s²/), "a_g SLV in m/s²: errore");
  ok(err(v({ ag: 0.18, SS: 1.4 }, { ag: 0.69, SS: 1.5 }), /scambiat/), "a_g SLD in m/s² o scambiata con SLV: errore");
  ok(err(v({ ag: 0.07, SS: 1.5 }, { ag: 0.18, SS: 1.4 }), /scambiat/), "SLV e SLD scambiati: errore");
  ok(avv(v({ ag: 0.6, SS: 1 }), /unità/), "a_g SLV oltre 0,5 g: avviso");
  ok(err(v({ ag: 0.18, amaxRSL: 2.6 }), /m\/s²/) && avv(v({ ag: 0.18, amaxRSL: 0.6 }), /a_max/), "a_max da RSL: errore oltre 2 g, avviso oltre 3 volte a_g");
  ok(avv(v({ ag: 0.18, SS: 1.7 }), /Tab\. 3\.2\.IV/) && avv(v({ ag: 0.18, SS: 1.4 }, {}, { ST: 1.6 }), /Tab\. 3\.2\.V/), "S_S e S_T oltre i massimi di tabella: avviso");
  const buono = v({ ag: 0.18, SS: 1.4 }, { ag: 0.07, SS: 1.5 }); ok(!buono.errori.length && !buono.avvisiSisma.length, "dati coerenti: nessun messaggio " + buono.errori + buono.avvisiSisma);
  ok(avvisa(calcolaCondizione(con({ ag: 0.18, SS: 1.7 }), "SLV"), /3\.2\.IV/) && !avvisa(calcolaCondizione(con({ ag: 0.18, SS: 1.7 }), "statica"), /3\.2\.IV/), "avviso sismico solo nelle condizioni sismiche");
});
prova("coerenza di S_T con il profilo", () => {
  const con = (inclinazione, altezza, ST = null, mot = "", verso = 1) => { const p = naturale([terreno({ c: 40, phi: 30, gamma: 19 })], P(verso > 0 ? [[0, 50], [20, 50], [80, 10], [110, 10]] : [[0, 10], [30, 10], [90, 50], [110, 50]]));
    Object.assign(p.sisma, { categoria: "C", inclinazione, altezza, ST, motivazioneST: mot }); Object.assign(p.sisma.SLV, { ag: 0.18, SS: 1.4 }); return p; };
  for (const v of [1, -1]) {
    ok(calcolaCondizione(con(10, 10, null, "", v), "SLV").errori.some((t) => /S_T richiesto.*profilo/.test(t)), "profilo oltre 15° e 30 m, dati dichiarati sotto: S_T richiesto");
    ok(validaProgetto(con(10, 10, 1.2, "", v)).avvisiSisma.filter((t) => /profilo/.test(t)).length === 2, "inclinazione e altezza diverse dal profilo: avvisi");
    ok(!validaProgetto(con(33.7, 40, 1.2, "", v)).avvisiSisma.length, "dati coerenti con il profilo: nessun avviso");
  }
  ok(calcolaCondizione(con(10, 10, 1, "superficie profonda"), "SLV").fs > 0, "S_T = 1 motivato: ammesso");
});
prova("denominatore di Spencer", () => {
  // forma chiusa: cosα + t·sinα + λ·(sinα − t·cosα) = cos(α − φ_m − θ)/(cosφ_m·cosθ), con t = tanφ_m e λ = tanθ
  for (const [a, fm, th] of [[30, 20, 15], [-40, 25, 18], [-60, 15, 0], [10, 30, -8]].map((v) => v.map((x) => x * Math.PI / 180))) {
    const t = Math.tan(fm), L = Math.tan(th);
    ok(Math.abs(Math.cos(a) + t * Math.sin(a) + L * (Math.sin(a) - t * Math.cos(a)) - Math.cos(a - fm - th) / (Math.cos(fm) * Math.cos(th))) < 1e-12, "identità del denominatore");
  }
  const p = naturale([terreno({ c: 5, phi: 28, gamma: 19 })]); p.superficie = { tipo: "poligonale", punti: P([[12, 20], [20, 11], [34, 9], [42, 10]]) };
  const r = calcolaCondizione(p, "statica"), m = r.metodi.spencer, L = m.lambda;
  const D = Math.min(...r.conci.map((c) => { const a = c.alfa * Math.PI / 180, t = c.tanPhi / r.fs; return Math.cos(a) + t * Math.sin(a) + L * (Math.sin(a) - t * Math.cos(a)); }));
  ok(Math.abs(D / m.denominatoreMin - 1) < 1e-6, `denominatore ricalcolabile dalla tabella dei conci: ${D} e ${m.denominatoreMin}`);
});
prova("Spencer, D tra 0,2 e 0,4", () => {
  const p = naturale([terreno({ c: 5, phi: 28, gamma: 19 })]), viste = new Set();
  for (const xu of [42.2, 42.6, 43, 43.5, 44, 45, 47, 51, 59]) { p.superficie = { tipo: "poligonale", punti: P([[12, 20], [22, 12], [41, 8], [xu, 10]]) };
    const r = calcolaCondizione(p, "statica"), D = r.metodi.spencer?.denominatoreMin; if (r.fs === null) continue;
    const classe = D < 0.2 ? "nessun esito" : D < 0.4 ? "avviso" : "libero"; viste.add(classe);
    ok((r.esito === null) === (D < 0.2) && avvisa(r, /sovrastimato/) === (D < 0.4), `uscita a ${xu} m, D ${D}: ${classe}`); }
  ok(viste.has("avviso") && viste.has("libero"), "classi provate: " + [...viste]);
});
prova("k_c e retroanalisi: un salto di FS non è una soluzione", () => {
  // proprietà: se k_c è restituito, con quel k_h FS vale 1; altrimenti il motivo è dichiarato
  const p = naturale([terreno({ c: 0, phi: 34.047, gamma: 17.684, gammaSat: 18.347 })], P([[0, 14.747], [39.494, 14.747], [72.019, 0], [111.513, 0]]));
  p.superficie = { tipo: "poligonale", punti: P([[33.486, 14.747], [37.351, 5.274], [46.547, -2.019], [72.703, -7.983], [85.386, 0.175]]) };
  const r = coefficienteCritico(p);
  const f = r.kc === null ? null : fs(p.sezione, p.superficie, "spencer", { kh: r.kc }).fs;
  ok(r.kc === null ? r.errori.some((t) => /discontinuo/.test(t)) : Math.abs(f - 1) < 1e-4, `k_c ${r.kc}: FS ${f}`);
});
prova("minimo numerico", () => {
  const p = naturale([terreno({ c: 5, phi: 25, gamma: 19 })]); ok(calcolaCondizione(p, "statica").note.some((t) => /non.*garantit/.test(t)), "la ricerca dichiara che il minimo non è garantito");
});
prova("post-sisma di scavi e rilevati: FS ≥ 1,2 equivale a R_d/E_d ≥ 1 con γ_R = 1,2", () => {
  // R_d = R/1,2: stessa verifica con c′, tanφ′ e c_u divisi per 1,2 e FS ≥ 1
  const strati = [terreno({ c: 8, phi: 27, gamma: 19, base: P([[0, 12], [60, 12]]) }), terreno({ id: "2", resistenza: "totali", cu: 35, gamma: 19 })];
  const cerchio = { tipo: "cerchio", xc: 34, yc: 32, R: 23 }, poli = { tipo: "poligonale", punti: P([[12, 20], [22, 12.5], [32, 10.5], [44, 10]]) };
  for (const [sup, metodo] of [[cerchio, "bishop"], [poli, "spencer"]]) for (const deltaU of [0, 9, 25]) {
    const p = progettoBase(); p.sezione.strati = strati; p.sezione.falda = { tipo: "linea", linea: P([[0, 17], [40, 9], [60, 9]]) }; p.superficie = sup;
    p.postSisma = { deltaU, riduzioneCu: 0.15, motivazione: "simulata" };
    const r = calcolaCondizione(p, "postSisma"), a = r.azione, g = 1.2, d = fs(p.sezione, sup, metodo, { ...a, gPhi: g, gC: g, gCu: g }).fs;
    ok(Math.abs(d * g / r.fs - 1) < 1e-6 && r.soglia === 1.2 && r.esito === (d >= 1 ? "soddisfatta" : "non soddisfatta"), `${metodo}, Δu ${deltaU}: FS ${r.fs}, R_d/E_d ${d}, esito ${r.esito}`);
  }
  const p = progettoBase(); p.postSisma = { deltaU: 2, riduzioneCu: null, motivazione: "simulata" }; p.fsMinimo.postSisma = { valore: 1, motivazione: "altro" };
  ok(calcolaCondizione(p, "postSisma").soglia === 1.2, "un valore del progettista nel file non sostituisce γ_R");
});
prova("carichi variabili: ψ₂ di tabella e combinazione sismica", () => {
  // NTC 2018, Tab. 2.5.I, colonna ψ₂, trascritta a parte; §5.1.3.12 per il transito dei mezzi
  const tab = { A: 0.3, B: 0.3, C: 0.6, D: 0.6, E: 0.8, F: 0.6, G: 0.3, H: 0, I: null, K: null, neve_fino_1000: 0, neve_oltre_1000: 0.2, strada: null };
  ok(JSON.stringify(Object.fromEntries(Object.entries(CATEGORIE_Q).map(([k, v]) => [k, v.psi2]))) === JSON.stringify(tab), "ψ₂ per categoria");
  const con = (carichi, ps = { deltaU: 6 }) => { const p = progettoBase(); p.sezione.profilo = P([[0, 15], [25, 15], [32.5, 10], [67.5, 10]]); p.sezione.strati = [terreno({ c: 8, phi: 25, gamma: 19 })]; p.sezione.sovraccarichi = carichi;
    p.superficie = { tipo: "cerchio", xc: 31, yc: 20, R: 10.6 }; p.postSisma = { deltaU: null, riduzioneCu: null, motivazione: "simulata", ...ps }; return p; };
  const Q = (x) => ({ nome: "", x1: 21.5, x2: 25, q: 40, tipo: "Q", categoria: "F", psi2: 0.6, ...x }), f = (c) => calcolaCondizione(con(c), "postSisma");
  const senza = f([]).fs, monte = f([Q()]), g1 = f([Q({ tipo: "G1", q: 24 })]).fs;
  ok(Math.abs(monte.fs / g1 - 1) < 1e-12 && monte.fs < senza, `Q sfavorevole contato come ψ₂·Q: ${monte.fs}, permanente equivalente ${g1}, senza carico ${senza}`);
  const piede = f([Q({ x1: 33, x2: 37 })]); ok(Math.abs(piede.fs / senza - 1) < 1e-4 && piede.azione.carichi[0] === 0, `Q favorevole omesso: ${piede.fs} contro ${senza}`);
  ok(f([Q({ x1: 33, x2: 37, tipo: "G1" })]).fs > senza, "controllo: lo stesso carico, se contato, è favorevole");
  const misto = f([Q(), Q({ x1: 33, x2: 37 })]); ok(Math.abs(misto.fs / monte.fs - 1) < 1e-4 && String(misto.azione.carichi) === "0.6,0", "due carichi: contato il solo sfavorevole");
  ok(monte.note.some((t) => /\[2\.5\.5\]/.test(t)), "combinazione dichiarata nelle note");
  ok(f([Q({ psi2: null })]).errori.some((t) => /ψ₂/.test(t)), "ψ₂ mancante nel post-sisma: errore, mai 1 sottinteso");
  ok(!avvisa(monte, /ψ₂/), "ψ₂ di tabella: nessun avviso");
  ok(avvisa(f([Q({ psi2: 0.5 })]), /ψ₂ = 0,5 inserito a mano.*0,6/), "ψ₂ diverso dalla tabella: avviso");
  ok(avvisa(f([Q({ categoria: null, psi2: 0.6 })]), /ψ₂ = 0,6 inserito a mano/), "ψ₂ senza categoria: avviso");
  for (const psi2 of [0, 0.2, 0.5]) ok(avvisa(f([Q({ categoria: "strada", psi2 })]), /§5\.1\.3\.12.*ponti/), "traffico stradale: avviso sulla regola dei ponti, ψ₂ " + psi2);
  for (const psi2 of [0.2, 0.5]) { const r = f([Q({ categoria: "strada", psi2 })]); ok(r.avvisi.filter((t) => /ψ₂/.test(t)).length === 1 && !r.avvisi.some((t) => /\b(null|undefined|NaN)\b/.test(t)), "strada, un solo avviso e ben formato: " + r.avvisi); ok(avvisa(r, /Tab\. 5\.1\.VI/), "strada: citata anche la Tab. 5.1.VI"); }
  for (const psi2 of [-0.1, 1.01]) ok(f([Q({ psi2 })]).fs === null && /tra 0 e 1/.test(f([Q({ psi2 })]).errori[0]) && /tra 0 e 1/.test(senzaPsi2([Q({ psi2 })], "scavo_rilevato")[0]), "ψ₂ fuori da 0–1: errore, " + psi2);
  ok(monte.note.some((t) => /interpretazione dell'app/.test(t)), "post-sisma: l'interpretazione è dichiarata accanto al risultato e in stampa");
  { // inerzia sulla sola quota ψ₂·Q: stesso FS del permanente equivalente in SLV
    const s = (c) => { const p = con(c); Object.assign(p.sisma, { categoria: "C", inclinazione: 34, altezza: 5 }); Object.assign(p.sisma.SLV, { ag: 0.2, SS: 1.4 }); return p; };
    const a = calcolaCondizione(s([Q()]), "SLV"), b = calcolaCondizione(s([Q({ tipo: "G1", q: 24 })]), "SLV"); ok(Math.abs(a.fs / b.fs - 1) < 1e-12 && a.azione.kh > 0.1, `SLV, inerzia su ψ₂·Q: ${a.fs} contro ${b.fs}`);
    const i = forzeH(s([Q()]), 0.6), t = forzeH(s([]), 0); ok(Math.abs(i - t - 0.1 * 0.6 * 40 * 3.5) < 2e-3 /* i limiti di concio del carico cambiano di poco il peso */, `somma delle forze d'inerzia: ${i - t}, atteso k_h·ψ₂·Q = 8,4 kN/m`); }
  for (const cond of ["SLV", "SLD", "postSisma"]) { const p = con([Q({ categoria: "strada", psi2: null })]); Object.assign(p.sisma, { categoria: "C", inclinazione: 34, altezza: 5 }); Object.assign(p.sisma.SLV, { ag: 0.15, SS: 1.46 }); Object.assign(p.sisma.SLD, { ag: 0.06, SS: 1.5 });
    const r = calcolaCondizione(p, cond); ok(r.fs === null && r.esito === null && r.errori.length === 1 && /ψ₂.*scritti per i ponti/.test(r.errori[0]), "strada senza ψ₂: nessun FS in " + cond); }
  ok(coefficienteCritico(con([Q({ categoria: "strada", psi2: null })])).kc === null, "strada senza ψ₂: nessun k_c");
  ok(!avvisa(calcolaCondizione(con([Q({ psi2: 0.5 })]), "statica"), /ψ₂/), "in statica ψ₂ non serve: nessun avviso");
  // pendii naturali: stessa combinazione
  const nat = (c) => { const n = con(c); n.opera = "naturale"; n.statoPendio = "prima_rottura"; return calcolaCondizione(n, "postSisma"); };
  ok(nat([Q()]).fs === monte.fs && String(nat([Q()]).azione.carichi) === "0.6", "pendii naturali: ψ₂·Q anche nel post-sisma");
  ok(nat([Q({ psi2: null })]).fs === null && avvisa(nat([Q({ psi2: 0.5 })]), /ψ₂/), "pendii naturali: ψ₂ obbligatorio, avviso se a mano");
  ok(String(calcolaCondizione({ ...con([Q()]), opera: "naturale", statoPendio: "prima_rottura" }, "statica").azione.carichi) === "1", "pendii naturali, statica: Q per intero");
  const q = normalizza({ sezione: { sovraccarichi: [{ x1: 0, x2: 1, q: 5, tipo: "Q", psi2: 0.3, categoria: "<b>" }, { tipo: "Q", categoria: "G", psi2: 0.3 }] } }).sezione.sovraccarichi;
  ok(q[0].categoria === null && q[0].psi2 === 0.3 && q[1].categoria === "G", "categoria salvata e riaperta; sconosciuta scartata");
});
prova("carico stradale di 20 kPa: la scelta di ψ₂ cambia l'esito", () => {
  // Regressione: 1,148 e 1,227 sono risultati precedenti dell'app, non valori di riferimento esterni
  const con = (x) => { const p = ESEMPI.scavo.crea(); p.sezione.sovraccarichi = [{ nome: "Strada", x1: 12, x2: 20, q: 20, tipo: "Q", categoria: "strada", psi2: null, ...x }]; p.postSisma = { deltaU: 5, riduzioneCu: null, motivazione: "simulata" }; return calcolaCondizione(p, "postSisma"); };
  const intero = con({ tipo: "G1" }), zero = con({ psi2: 0 }), urbano = con({ psi2: 0.2 });
  ok(Math.abs(intero.fs - 1.148) < 0.001 && intero.esito === "non soddisfatta", `carico per intero: ${intero.fs} ${intero.esito}`);
  ok(Math.abs(zero.fs - 1.227) < 0.001 && zero.esito === "soddisfatta", `ψ₂ = 0: ${zero.fs} ${zero.esito}`);
  ok(urbano.fs > intero.fs && urbano.fs < zero.fs, `ψ₂ = 0,2: ${urbano.fs}`);
  ok(con({}).fs === null, "ψ₂ non scelto: nessun FS");
});
prova("G2 favorevoli: contati per intero e dichiarati", () => {
  const con = (carichi, opera = "scavo_rilevato") => { const p = progettoBase(opera); p.sezione.profilo = P([[0, 15], [25, 15], [32.5, 10], [67.5, 10]]); p.sezione.strati = [terreno({ c: 8, phi: 25, gamma: 19 })]; p.sezione.sovraccarichi = carichi;
    p.superficie = { tipo: "cerchio", xc: 31, yc: 20, R: 10.6 }; p.postSisma = { deltaU: 6, riduzioneCu: null, motivazione: "simulata" };
    Object.assign(p.sisma, { categoria: "C", inclinazione: 34, altezza: 5 }); Object.assign(p.sisma.SLV, { ag: 0.15, SS: 1.46, beta: 0.24, motivazioneBeta: "simulata" }); Object.assign(p.sisma.SLD, { ag: 0.06, SS: 1.5, beta: 0.4, motivazioneBeta: "simulata" }); return p; };
  const piede = (tipo) => [{ nome: "Accumulo", x1: 33, x2: 37, q: 40, tipo, categoria: null, psi2: null }];
  for (const opera of ["scavo_rilevato", "naturale"]) for (const cond of ["SLV", "SLD", "postSisma"]) {
    const g2 = calcolaCondizione(con(piede("G2"), opera), cond), g1 = calcolaCondizione(con(piede("G1"), opera), cond), senza = calcolaCondizione(con([], opera), cond);
    ok(g2.fs === g1.fs && g2.fs > senza.fs * 1.05, `${opera}, ${cond}: G2 per intero anche se favorevole, FS ${g2.fs} contro ${senza.fs} senza`);
    ok(avvisa(g2, /G2.*per intero.*non è cautelativ/) && avvisa(g2, /C2\.5/) && !avvisa(g1, /G2/), `${opera}, ${cond}: avviso solo con G2`);
  }
  ok(!avvisa(calcolaCondizione(con(piede("G2")), "statica"), /non è cautelativ/), "statica A2: G2 favorevole × 0,8, nessun avviso");
  ok(avvisa(coefficienteCritico(con(piede("G2"))), /G2.*per intero/), "k_c: avviso con G2");
});
prova("strato debole sottile e G2 su terreno tenero: avvisi", () => {
  const griglia = { punti: 10, frecce: 5, avvii: 2 }, linea = (y) => P([[0, y], [60, y]]);
  const con = (s, o = {}) => { const p = progettoBase(); p.sezione.strati = [terreno({ id: "1", c: 12, phi: 28, base: linea(12) }), terreno({ id: "2", nome: "Livello argilloso", c: 1, phi: 13, base: linea(12 - s), ...o }), terreno({ id: "3", c: 25, phi: 32 })];
    p.superficie = { tipo: "ricerca", opzioni: griglia }; return p; };
  const S = /Strato debole sottile \(«Livello argilloso»\).*poligonale assegnata/;
  ok(avvisa(calcolaCondizione(con(0.4), "statica"), S) && avvisa(coefficienteCritico(con(0.4)), S), "strato di 0,4 m con ricerca: avviso su FS e k_c");
  ok(!avvisa(calcolaCondizione(con(1.5), "statica"), S), "strato di 1,5 m su un pendio di 10 m: nessun avviso");
  ok(!avvisa(calcolaCondizione(con(0.4, { c: 30, phi: 35 }), "statica"), S), "strato sottile resistente: nessun avviso");
  const ass = con(0.4); ass.superficie = { tipo: "cerchio", xc: 34, yc: 32, R: 23 };
  ok(!avvisa(calcolaCondizione(ass, "statica"), S), "superficie assegnata: nessun avviso");
  const T = /Carico G2 Banca a valle su terreno tenero «Argilla».*attivare «può mancare»/;
  const g2 = (o = {}, cu = 40, sin = false) => { const p = progettoBase(), k = sin ? -1 : 1, m = (a) => { const q = a.map((v) => ({ x: k * v.x, y: v.y })); return sin ? q.reverse() : q; };
    p.sezione.profilo = m(p.sezione.profilo); p.sezione.strati = [terreno({ id: "1", c: 5, phi: 30, base: m(linea(10)) }), terreno({ id: "2", nome: "Argilla", resistenza: "totali", c: null, phi: null, cu })];
    p.sezione.sovraccarichi = [{ nome: "Banca", x1: sin ? -48 : 41, x2: sin ? -41 : 48, q: 20, tipo: "G2", ...o }]; p.superficie = { tipo: "cerchio", xc: k * 34, yc: 32, R: 25 };
    Object.assign(p.sisma, { categoria: "C", inclinazione: 26.6, altezza: 10 }); Object.assign(p.sisma.SLV, { ag: 0.1, SS: 1.5 }); Object.assign(p.sisma.SLD, { ag: 0.04, SS: 1.5 }); p.postSisma = { deltaU: null, riduzioneCu: 0.2, motivazione: "simulata" }; return p; };
  for (const c of ["SLV", "SLD", "postSisma"]) ok(avvisa(calcolaCondizione(g2(), c), T), c + ": avviso G2 su terreno tenero");
  ok(avvisa(calcolaCondizione(g2({}, 40, true), "SLV"), T) && avvisa(coefficienteCritico(g2()), T), "sezione specchiata e k_c: avviso G2 su terreno tenero");
  ok(!avvisa(calcolaCondizione(g2(), "statica"), T), "statica: nessun avviso, G2 favorevole è già × 0,8");
  ok(!avvisa(calcolaCondizione(g2({ omissibile: true }), "SLV"), T), "G2 che può mancare: già calcolato anche senza, nessun avviso");
  ok(!avvisa(calcolaCondizione(g2({ tipo: "G1" }), "SLV"), T) && !avvisa(calcolaCondizione(g2({}, 90), "SLV"), T) && !avvisa(calcolaCondizione(g2({ x1: 5, x2: 15 }), "SLV"), T), "G1, terreno consistente o carico a monte: nessun avviso");
  ok(!avvisa(calcolaCondizione(g2({}, 70), "SLV"), T) && avvisa(calcolaCondizione(g2({}, 70), "postSisma"), T), "post-sisma: conta c_u ridotta (70 × 0,8 = 56 kPa)");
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
