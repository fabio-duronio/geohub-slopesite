// Verifica completa di un progetto: esiti, specchiatura, vincoli, scarti, casi limite, k_c, retroanalisi.
import assert from "node:assert/strict";
import { calcolaCondizione, calcolaQuadro, coefficienteCritico, retroanalisi, calcolaIndefinito } from "../moduli/verifica.js";
import { validaProgetto, nuovoProgetto } from "../modello/progetto.js";
import { progettoBase, terreno, critica, fs } from "./supporto/aiuti.mjs";
import { ACADS_1C } from "./dati/casi-pubblicati.mjs";
import { TOL, entro } from "./tolleranze.mjs";
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const copia = (o) => JSON.parse(JSON.stringify(o));
const sisma = { categoria: "C", ST: null, motivazioneST: "", inclinazione: 12, altezza: 10, SLV: { ag: 0.18, SS: 1.45 }, SLD: { ag: 0.07, SS: 1.5 } };

// 1. Cerchio assegnato, quadro completo
let p = progettoBase(); p.sisma = sisma; p.postSisma = { deltaU: 5, riduzioneCu: 0, motivazione: "ipotesi" };
const prima = JSON.stringify(p), q = calcolaQuadro(p);
ok(JSON.stringify(p) === prima, "il calcolo non modifica il progetto");
ok(q.length === 4 && q.every((r) => r.fs > 0 && !r.errori.length), "quattro condizioni: " + q.map((r) => r.errori));
ok(q[0].esito === (q[0].fs >= 1.1 ? "soddisfatta" : "non soddisfatta") && q[3].soglia === 1.2 && q[3].esito === (q[3].fs >= 1.2 ? "soddisfatta" : "non soddisfatta"), "esiti, post-sisma di scavi con γ_R = 1,2");
ok(q[1].perSegno.length === 2 && Math.min(...q[1].perSegno.map((x) => x.fs)) === q[1].fs, "minimo tra +k_v e −k_v");
ok(["fellenius", "bishop", "spencer"].every((m) => q[0].metodi[m].fs > 0) && q[0].conci.length === 50, "tre metodi e 50 conci");
const T = q[0].conci.reduce((s, c) => s + c.Tresistente, 0);
ok(T > 0 && q[0].conci.every((c) => c.W > 0 && c.h > 0), "tabella dei conci");
// parametri di progetto: FS con A2+M2 = FS caratteristico/1,25 (terreno solo c′–φ′, senza carichi), equilibrio lineare in F
ok(entro(q[0].fs * 1.25, fs(p.sezione, p.superficie, "bishop").fs, 1e-6), "M2 su un solo terreno c′–φ′");

// 2. Specchiatura: stessa sezione verso sinistra
const sp = copia(p), mir = (a) => a.map((v) => ({ x: 60 - v.x, y: v.y })).reverse();
sp.sezione.profilo = mir(sp.sezione.profilo); sp.superficie.xc = 60 - sp.superficie.xc;
const s2 = calcolaCondizione(sp, "SLV");
ok(entro(s2.fs, q[1].fs, 1e-9) && Math.abs(s2.superficie.xIngresso - (60 - q[1].superficie.xIngresso)) < 1e-6 && Math.abs(s2.superficie.xc - sp.superficie.xc) < 1e-9, "verso sinistra");

// 3. Ricerca: critica, successive, conteggi, prove; riproducibile dal cerchio restituito
p = progettoBase(); p.superficie = { tipo: "ricerca", opzioni: {} };
const passi = []; const r = calcolaCondizione(p, "statica", { avanzamento: (v) => passi.push(v) });
ok(r.fs > 0 && r.successive.length === 10 && r.successive.every((e, i, a) => e.fs >= r.fs && (!i || e.fs >= a[i - 1].fs)), "critica e 10 successive");
const cn = r.conteggi;
ok(cn.provate === cn.valide + cn.scartate && cn.scartate === Object.values(cn.perMotivo).reduce((a, b) => a + b, 0) && r.prove.length === cn.valide, "conteggi: " + JSON.stringify(cn));
ok(cn.perMotivo["spessore minimo"] > 0 && passi.at(-1) === 1 && passi.every((v, i) => !i || v >= passi[i - 1]), "scarti per motivo e avanzamento");
const rifatto = calcolaCondizione({ ...p, superficie: { tipo: "cerchio", xc: r.superficie.xc, yc: r.superficie.yc, R: r.superficie.R } }, "statica");
ok(entro(rifatto.fs, r.fs, 1e-6), "la critica si riproduce come cerchio assegnato");
ok(r.spessore >= 1, "spessore minimo rispettato");
ok(calcolaCondizione(sp.superficie && { ...sp, superficie: { tipo: "ricerca", opzioni: {} } }, "statica").fs && entro(calcolaCondizione({ ...sp, superficie: { tipo: "ricerca", opzioni: {} } }, "statica").fs, r.fs, 1e-4), "ricerca specchiata");

// 4. Vincoli
const con = (opzioni) => calcolaCondizione({ ...p, superficie: { tipo: "ricerca", opzioni } }, "statica");
let v = con({ zonaIngresso: { x1: 5, x2: 10 }, zonaUscita: { x1: 45, x2: 55 } });
ok(v.superficie.xIngresso >= 5 - 1e-6 && v.superficie.xIngresso <= 10 + 1e-6 && v.superficie.xUscita >= 45 - 1e-6 && v.fs >= r.fs, "zone");
ok(v.avvisi.some((a) => a.includes("bordo")), "avviso al bordo");
v = con({ quotaMinima: 9.5 }); ok(v.superficie.yc - v.superficie.R >= 9.5 - 1e-6 && v.conteggi.perMotivo.vincoli > 0, "quota minima");
v = con({ passaggio: { x: 30, y: 9 } });
ok(Math.abs(Math.hypot(30 - v.superficie.xc, 9 - v.superficie.yc) - v.superficie.R) < 1e-6 && v.fs >= r.fs - 1e-3, "punto di passaggio obbligato");
v = con({ spessoreMin: 500 }); ok(v.fs === null && v.errori.length && v.conteggi.valide === 0, "nessuna superficie valida: nessun FS");

// 5. Convergenza su conci e griglia; Spencer contro Bishop su cerchi in condizioni statiche
for (const [nome, sez] of [["omogeneo", progettoBase().sezione], ["ACADS 1(c)", ACADS_1C.sezione]]) {
  const a = critica(sez), b = critica(sez, {}, { punti: 48, frecce: 20 }), s = a.critica.sup, c = { tipo: "cerchio", xc: a.z.k * s.xc, yc: s.yc, R: s.R };
  ok(entro(a.critica.fs, b.critica.fs, TOL.griglia), `${nome}, griglia: ${a.critica.fs} e ${b.critica.fs}`);
  for (const m of ["fellenius", "bishop", "spencer"]) ok(entro(fs(sez, c, m, {}, 50).fs, fs(sez, c, m, {}, 200).fs, TOL.conci), `${nome}, conci, ${m}`);
}
for (const c of [{ xc: 34, yc: 32, R: 23 }, { xc: 33, yc: 31, R: 22 }, { xc: 38, yc: 40, R: 31 }]) {
  const u = { tipo: "cerchio", ...c }, z = progettoBase().sezione;
  ok(entro(fs(z, u, "spencer").fs, fs(z, u, "bishop").fs, TOL.spencerBishop), "Spencer e Bishop: " + JSON.stringify(c));
}

// 6. Casi limite
const conSez = (o, sup) => { const x = progettoBase(); Object.assign(x.sezione, o); if (sup) x.superficie = sup; return calcolaCondizione(x, "statica"); };
const orizz = (y) => ({ tipo: "linea", linea: [{ x: 0, y }, { x: 60, y }] });
const asciutto = conSez({}).fs;
ok(conSez({ falda: orizz(-50) }).fs === asciutto, "falda molto profonda: nessuna suzione");
const pc = conSez({ falda: { tipo: "linea", linea: progettoBase().sezione.profilo } }); ok(pc.fs > 0 && pc.fs < asciutto, "falda al piano campagna");
ok(conSez({ falda: orizz(60) }).avvisi.some((a) => a.includes("artesiane")) , "pressioni artesiane segnalate");
ok(conSez({ falda: orizz(60) }).avvisi.some((a) => a.includes("C4")), "N′ < 0: attrito nullo e avviso");
const sottile = conSez({ strati: [terreno({ id: "1", c: 10, phi: 25, gamma: 19, base: [{ x: 0, y: 12 }, { x: 60, y: 9.5 }] }), terreno({ id: "2", c: 0, phi: 12, gamma: 19, base: [{ x: 0, y: 11.99 }, { x: 60, y: 9.49 }] }), terreno({ id: "3", c: 10, phi: 25, gamma: 19 })] });
ok(sottile.fs > 0 && sottile.fs <= asciutto, "strato di 1 cm");
ok(conSez({ fessura: { profondita: 2, acqua: true } }).fs < conSez({ fessura: { profondita: 2, acqua: false } }).fs, "fessura piena d'acqua");
ok(conSez({ fessura: { profondita: 200, acqua: false } }).fs === null, "fessura più profonda della superficie");
ok(conSez({}, { tipo: "cerchio", xc: 34, yc: 80, R: 10 }).errori[0].startsWith("Superficie assegnata"), "cerchio che non tocca la sezione");
const piano = conSez({ strati: [terreno({ c: 0, phi: 30 })] }, { tipo: "poligonale", punti: [{ x: 10, y: 20 }, { x: 15, y: 9 }, { x: 45, y: 9 }, { x: 48, y: 10 }] });
ok(piano.fs > 0 || piano.errori[0].startsWith("Spencer: non convergente"), "poligonale spigolosa: FS oppure motivo");
// cerchio che delimita due volumi: calcolato quello di area maggiore, con avviso; un solo volume: nessun avviso
const doppio = { profilo: [{ x: 0, y: 20 }, { x: 20, y: 20 }, { x: 25, y: 10 }, { x: 60, y: 10 }] }, cd = { tipo: "cerchio", xc: 40, yc: 40, R: 30.5 };
const due = conSez(doppio, cd);
ok(due.superficie.xUscita < 25 && due.avvisi.some((a) => a.includes("2 volumi distinti")), "due volumi: " + JSON.stringify(due.superficie));
ok(!conSez({}).avvisi.some((a) => a.includes("volumi distinti")), "un volume: nessun avviso");
{ const d = progettoBase("naturale"); Object.assign(d.sezione, doppio); d.superficie = cd;
  ok(retroanalisi(d, { terreno: "1", c: 1 }).avvisi?.length === 1, "retroanalisi: avviso dei due volumi"); }
// sovraccarichi: Q sul piede è favorevole e non si conta; sulla cresta è sfavorevole
const qPiede = [{ x1: 42, x2: 48, q: 30, tipo: "Q", psi2: 0.3 }], qCresta = [{ x1: 14, x2: 18, q: 30, tipo: "Q", psi2: 0.3 }];
ok(conSez({ sovraccarichi: qPiede }).fs === asciutto, "Q favorevole non contato");
ok(conSez({ sovraccarichi: qCresta }).fs < asciutto, "Q sfavorevole contato");
ok(conSez({ sovraccarichi: [...qPiede, ...qCresta] }).fs === conSez({ sovraccarichi: qCresta }).fs, "quote favorevoli e sfavorevoli separate");
// inerzia del sovraccarico
const conQ = progettoBase(); conQ.sisma = sisma; conQ.sezione.sovraccarichi = [{ x1: 14, x2: 18, q: 30, tipo: "G1" }];
ok(calcolaCondizione(conQ, "SLV").conci.some((c) => c.H > (c.W + 1) * 0.38 * 0.261), "inerzia anche sui sovraccarichi");
// acqua libera
const valle = conSez({ falda: { tipo: "linea", linea: [{ x: 0, y: 14 }, { x: 60, y: 13 }] }, acquaLibera: { quota: 13 } }); ok(valle.fs > 0, "acqua libera a valle");

// 7. Frana: parametri a grandi deformazioni; terreni saturi
const fr = progettoBase("naturale"); fr.statoPendio = "attiva"; fr.fsMinimo.statica = { valore: 1.2, motivazione: "m" };
let x = calcolaCondizione(fr, "statica"); ok(x.fs > 0 && x.esito === null && x.motivoBlocco, "frana attiva con parametri di picco: nessun esito");
fr.sezione.strati[0].parametri = "residua"; x = calcolaCondizione(fr, "statica"); ok(x.esito !== null && !x.motivoBlocco, "frana attiva con parametri residui");
const sat = progettoBase(); sat.sisma = sisma; sat.sezione.falda = orizz(12);
ok(calcolaCondizione(sat, "SLV").avvisi.some((a) => a.includes("post-sisma")), "terreni saturi e a_max > 0,15 g");

// 8. k_c e retroanalisi
const kp = progettoBase("naturale"); let k = coefficienteCritico(kp);
ok(k.kc > 0 && entro(fs(kp.sezione, kp.superficie, "bishop", { kh: k.kc }).fs, 1, 1e-6), "k_c, cerchio: " + k.kc);
kp.superficie = { tipo: "ricerca", opzioni: {} }; const km = coefficienteCritico(kp);
ok(km.kc <= k.kc && km.kc > 0, "k_c minimo da ricerca");
const pol = { tipo: "poligonale", punti: [{ x: 12, y: 20 }, { x: 16, y: 14 }, { x: 28, y: 9 }, { x: 40, y: 8 }, { x: 46, y: 10 }] };
kp.superficie = pol; k = coefficienteCritico(kp);
ok(k.metodo === "spencer" && entro(fs(kp.sezione, pol, "spencer", { kh: k.kc }).fs, 1, 1e-5), "k_c, poligonale: " + k.kc + k.errori);
const debole = progettoBase("naturale"); debole.sezione.strati[0].c = 0; debole.sezione.strati[0].phi = 10;
ok(coefficienteCritico(debole).kc === null, "FS statico < 1: k_c non definito");
for (const sup of [kp.superficie, progettoBase().superficie]) {
  const b = progettoBase("naturale"); b.superficie = sup; b.sezione.falda = orizz(14);
  const t = retroanalisi(b, { terreno: "1", c: 2 }), z = copia(b.sezione); Object.assign(z.strati[0], { c: 2, phi: t.phi });
  ok(t.phi > 0 && entro(fs(z, sup, t.metodo).fs, 1, 1e-6), "retroanalisi, " + t.metodo + ": " + t.phi + t.errori);
}
ok(retroanalisi(progettoBase("naturale"), { terreno: "1", c: 500 }).errori[0].startsWith("FS > 1"), "retroanalisi senza soluzione");
ok(retroanalisi(progettoBase("naturale"), { terreno: "1", c: null }).errori.includes("c′ non inserita"), "c′ vuota: non vale zero");

// 9. Pendio indefinito da progetto
const pi = progettoBase("scavo_rilevato"); pi.sisma = sisma; pi.pendioIndefinito = { beta: 18, z: 3, hw: 1, terreno: "1" };
const s = calcolaIndefinito(pi, "statica"), e = calcolaIndefinito(pi, "SLV");
ok(s.fs > 0 && s.esito && e.fs > 0 && e.sisma.kh > 0 && s.kc > 0, "pendio indefinito con le regole normative");

// 10. Convalida: il progetto vuoto non propone valori e non si calcola
const vuoto = nuovoProgetto(); ok(validaProgetto(vuoto).errori.length >= 3 && calcolaCondizione(vuoto, "statica").fs === null, "progetto vuoto");
const guasta = (f) => { const g = progettoBase(); f(g); return validaProgetto(g).errori; };
for (const [nome, f] of Object.entries({
  "x decrescenti": (g) => { g.sezione.profilo[2].x = 5; }, "coordinate non numeriche": (g) => { g.sezione.profilo[1].y = NaN; },
  "γsat < γ": (g) => { g.sezione.strati[0].gammaSat = 18; }, "φ′ mancante": (g) => { g.sezione.strati[0].phi = null; },
  "conci fuori campo": (g) => { g.calcolo.nConci = 10; }, "base mancante": (g) => { g.sezione.strati.push({ ...g.sezione.strati[0], id: "2" }); },
  "r_u mancante": (g) => { g.sezione.falda = { tipo: "ru" }; }, "falda corta": (g) => { g.sezione.falda = { tipo: "linea", linea: [{ x: 10, y: 5 }, { x: 20, y: 5 }] }; },
  "acqua senza falda": (g) => { g.sezione.acquaLibera = { quota: 12 }; }, "tipo di carico": (g) => { g.sezione.sovraccarichi = [{ x1: 1, x2: 2, q: 5 }]; },
})) ok(guasta(f).length > 0, "convalida: " + nome);
console.log("ok verifica:", n, "controlli");
