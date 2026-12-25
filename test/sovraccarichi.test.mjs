// Sovraccarichi, fessura con acqua e k_c contro forme chiuse; G2 con A2 e omissione «può mancare»; file delle versioni prima della 1.2.0.
import assert from "node:assert/strict";
import { ANALITICI, BASE, MONTE, VALLE, cerchioCu } from "./dati/casi-analitici.mjs";
import { valoreAnalitico } from "./dati/file-prova.mjs";
import { progettoBase } from "./supporto/aiuti.mjs";
import { calcolaCondizione, coefficienteCritico, retroanalisi } from "../moduli/verifica.js";
import { combinazioniCarichi, azioniCondizione } from "../moduli/norma.js";
import { validaProgetto } from "../modello/progetto.js";
import { deserializza, serializza } from "../modello/file.js";
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; }, eq = (a, b, m) => { assert.deepEqual(a, b, m); n++; };
const vicino = (a, b, t = 1e-3) => a !== null && Math.abs(a / b - 1) <= t;

// 1. Forme chiuse
for (const c of ANALITICI) for (const [m, v] of valoreAnalitico(c)) ok(vicino(v, c.atteso), `${c.nome}, ${m}: ${v} contro ${c.atteso}`);

// 2. G2 in forma chiusa con φ = 0: a monte sfavorevole, a valle favorevole, i due insieme
const g2 = (q, omissibile = false) => ({ ...q, tipo: "G2", omissibile }), G1 = (q) => ({ ...q, tipo: "G1" });
const prog = (carichi, opera = "scavo_rilevato") => { const p = progettoBase(opera), r = cerchioCu({ ...BASE, carichi });
  Object.assign(p.sezione, r.sezione); p.superficie = r.superficie; p.calcolo.nConci = 200;
  Object.assign(p.sisma, { categoria: "C", inclinazione: 26.6, altezza: 12 }); Object.assign(p.sisma.SLV, { ag: 0.1, SS: 1.5 }); Object.assign(p.sisma.SLD, { ag: 0.04, SS: 1.5, beta: 0.4, motivazioneBeta: "simulata" });
  p.postSisma = { deltaU: null, riduzioneCu: 0.2, motivazione: "simulata" }; return p; };
const r0 = cerchioCu({ ...BASE, carichi: [MONTE, VALLE] });
/** FS in forma chiusa: coefficienti [monte, valle], γ_cu, k_h, k_v. */
const chiuso = ([a, b], { gCu = 1, kh = 0, kv = 0 } = {}) => r0.MR / gCu / ((r0.MW + a * r0.MQ[0] + b * r0.MQ[1]) * (1 + kv) + kh * (r0.SW + a * r0.SQ[0] + b * r0.SQ[1]));
const fs = (p, c) => { const r = calcolaCondizione(p, c); assert.deepEqual(r.errori, []); return r; };
const A2 = { gCu: 1.4 };
ok(vicino(fs(prog([g2(MONTE)]), "statica").fs, chiuso([1.3, 0], A2)), "A2, sfavorevole: 1,3");
ok(vicino(fs(prog([g2(MONTE, true)]), "statica").fs, chiuso([1.3, 0], A2)), "A2, sfavorevole e omissibile: resta 1,3");
ok(vicino(fs(prog([g2(VALLE)]), "statica").fs, chiuso([0, 0.8], A2)), "A2, favorevole: 0,8");
ok(vicino(fs(prog([g2(VALLE, true)]), "statica").fs, chiuso([0, 0], A2)), "A2, favorevole e omissibile: 0");
ok(vicino(fs(prog([g2(MONTE), g2(VALLE)]), "statica").fs, chiuso([1.3, 0.8], A2)), "A2, misto: 1,3 e 0,8");
{ const r = fs(prog([g2(MONTE, true), g2(VALLE, true)]), "statica"); ok(vicino(r.fs, chiuso([1.3, 0], A2)), "A2, misto e omissibile"); eq(r.azione.carichi, [1.3, 0], "coefficienti usati"); }
{ const kh = 0.38 * 0.15, min = (c) => Math.min(...[1, -1].map((s) => chiuso(c, { kh, kv: s * kh / 2 })));
  ok(vicino(fs(prog([g2(MONTE), g2(VALLE)]), "SLV").fs, min([1, 1])), "SLV, combinazione [2.5.5]: coefficiente 1");
  ok(vicino(fs(prog([g2(MONTE, true), g2(VALLE, true)]), "SLV").fs, min([1, 0])), "SLV, omissibili: 1 a monte, 0 a valle"); }

// 3. Con coefficiente 0 il carico sparisce per intero: peso verticale e inerzia k_h, k_v. Stesso FS e stesse forze
// sui conci del progetto con quel carico nullo (stessa suddivisione in conci)
for (const opera of ["scavo_rilevato", "naturale"]) {
  const con = (o) => prog([G1(MONTE), g2(VALLE, o)], opera), senza = prog([G1(MONTE), G1({ ...VALLE, q: 0 })], opera), spento = con(false);
  for (const c of ["statica", "SLV", "SLD", "postSisma"]) {
    const a = fs(con(true), c), b = fs(senza, c);
    ok(Math.abs(a.fs / b.fs - 1) < 1e-9 && a.fs < fs(spento, c).fs, `${opera}, ${c}: FS senza il carico`);
    ok(a.conci.every((k, i) => Math.abs(k.V - b.conci[i].V) < 1e-9 && Math.abs(k.H - b.conci[i].H) < 1e-9), `${opera}, ${c}: V e H dei conci senza il carico`);
  }
  const p = spento, coef = azioniCondizione(con(true), "SLV").azioni.map((a) => a.carichi[1]);
  eq([...new Set(coef)], [1, 0], "SLV: coefficienti 1 e 0");
  ok(vicino(coefficienteCritico(con(true)).kc, coefficienteCritico(senza).kc, 1e-9) && coefficienteCritico(con(true)).kc < coefficienteCritico(p).kc, opera + ": k_c senza il carico");
}
eq(combinazioniCarichi([g2(VALLE, true)], "scavo_rilevato", "statica"), [[1.3], [0.8], [0]]);
eq(combinazioniCarichi([g2(VALLE, true)], "naturale", "statica"), [[1], [0]]);
eq(combinazioniCarichi([{ ...VALLE, tipo: "G1", omissibile: true }], "naturale", "SLV"), [[1]], "la spunta vale solo per i G2");

// 4. Avvisi, note e numero massimo di carichi
{ const si = fs(prog([g2({ ...VALLE, nome: "Banca" }, true)]), "SLV"), no = fs(prog([g2({ ...VALLE, nome: "Banca" })]), "SLV");
  ok(si.note.some((t) => /possono mancare \(Banca\).*§2\.5\.3.*C2\.5/.test(t)) && !si.avvisi.some((t) => /per intero/.test(t)), "omissibile: nota, nessun avviso");
  ok(no.avvisi.some((t) => /Banca.*\[2\.5\.5\].*può mancare.*§2\.5\.3/.test(t)), "non omissibile: avviso con il riferimento"); }
const troppi = (o) => validaProgetto(prog(Array.from({ length: 7 }, () => g2(MONTE, o)), "naturale")).errori.some((t) => t.startsWith("Troppi"));
ok(troppi(true) && !troppi(false), "pendio naturale: al massimo 6 G2 omissibili");
{ const p = (o) => { const x = progettoBase("naturale"); x.sezione.sovraccarichi = [{ nome: "", x1: 37, x2: 44, q: 40, tipo: "G2", omissibile: o }]; const r = retroanalisi(x, { terreno: "1", c: 2 }); ok(r.avvisi.some((t) => /^Retroanalisi: i carichi G2.*sempre presenti/.test(t)), "retroanalisi: scelta dichiarata"); return r.phi; };
  ok(p(true) !== null && p(true) === p(false), "retroanalisi: G2 sempre presente"); }

// 5. File salvati prima della 1.2.0: senza il campo la spunta è spenta e FS non cambia; il formato resta 1
{ const p = prog([g2(MONTE), g2(VALLE)]), d = JSON.parse(serializza(p)); for (const q of d.sezione.sovraccarichi) delete q.omissibile;
  const v = deserializza(JSON.stringify(d)); eq(v.sezione.sovraccarichi.map((q) => q.omissibile), [false, false]); eq(v.versione, 1);
  ok(fs(v, "statica").fs === fs(p, "statica").fs && fs(v, "SLV").fs === fs(p, "SLV").fs, "file precedente: stesso FS");
  p.sezione.sovraccarichi[1].omissibile = true; eq(deserializza(serializza(p)).sezione.sovraccarichi.map((q) => q.omissibile), [false, true], "spunta salvata e riaperta");
  d.sezione.sovraccarichi[0].omissibile = "sì"; eq(deserializza(JSON.stringify(d)).sezione.sovraccarichi[0].omissibile, false, "valore non booleano: spenta"); }
console.log("ok sovraccarichi, fessura con acqua e k_c:", n, "controlli");
