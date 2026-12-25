// Regole di §2 e §3 della scheda: coefficienti, β_s, k_h e k_v, soglie, motivazioni, combinazioni dei sovraccarichi.
import assert from "node:assert/strict";
import { betaPendio, azioneSismica, stRichiesto, BETA_SCAVO } from "../moduli/sisma.js";
import { azioniCondizione, combinazioniCarichi, esito, A2M2, GAMMA_R } from "../moduli/norma.js";
import { progettoBase } from "./supporto/aiuti.mjs";
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const eq = (a, b, m) => { assert.deepEqual(a, b, m); n++; };
const vicino = (a, b) => Math.abs(a - b) < 1e-12;

// Tab. 7.11.I con i limiti inclusi
eq([0.05, 0.1, 0.1001, 0.2, 0.2001, 0.4].map((a) => betaPendio("A", a)), [0.20, 0.20, 0.27, 0.27, 0.30, 0.30]);
for (const c of "BCDE") eq([0.1, 0.2, 0.4].map((a) => betaPendio(c, a)), [0.20, 0.24, 0.28], c);
eq(betaPendio("C", 0.41), null, "oltre 0,4 g nessun valore");
assert.throws(() => betaPendio("S1", 0.1)); n++;
eq({ ...BETA_SCAVO }, { SLV: 0.38, SLD: 0.47 });
eq({ ...A2M2 }, { gPhi: 1.25, gC: 1.25, gCu: 1.4, G1: 1, G2sfav: 1.3, G2fav: 0.8, Qsfav: 1.3, Qfav: 0 });
eq({ ...GAMMA_R }, { statica: 1.1, SLV: 1.2, SLD: 1.2, postSisma: 1.2 });
ok(!stRichiesto(15, 40) && !stRichiesto(20, 30) && stRichiesto(15.1, 30.1), "S_T: inclinazione > 15° e altezza > 30 m");

const sis = (o = {}) => ({ categoria: "C", ST: null, motivazioneST: "", inclinazione: 12, altezza: 10, SLV: { ag: 0.18, SS: 1.45 }, SLD: { ag: 0.07, SS: 1.5 }, ...o });
let a = azioneSismica(sis(), "naturale", "SLV");
ok(!a.errori.length && vicino(a.amax, 0.261) && a.beta === 0.24 && vicino(a.kh, 0.06264) && vicino(a.kv, 0.03132), "k_h = β_s·S_S·S_T·a_g; k_v = 0,5·k_h");
a = azioneSismica(sis(), "scavo_rilevato", "SLD");
ok(a.beta === 0.47 && vicino(a.kh, 0.47 * 0.105), "scavo, SLD");
a = azioneSismica(sis({ SLV: { ag: 0.18, amaxRSL: 0.3 } }), "naturale", "SLV");
ok(a.amax === 0.3 && a.beta === 0.24, "a_max da risposta sismica locale; β_s resta da a_g");
ok(azioneSismica(sis({ SLV: { amaxRSL: 0.3 } }), "naturale", "SLV").errori.length === 1, "senza a_g");
ok(azioneSismica(sis({ inclinazione: 20, altezza: 40 }), "naturale", "SLV").errori[0].startsWith("S_T richiesto"), "S_T richiesto");
ok(azioneSismica(sis({ inclinazione: 20, altezza: 40, ST: 1 }), "naturale", "SLV").errori[0].startsWith("S_T = 1"), "S_T = 1 da motivare");
ok(!azioneSismica(sis({ inclinazione: 20, altezza: 40, ST: 1, motivazioneST: "superficie profonda" }), "naturale", "SLV").errori.length, "S_T = 1 motivato");
for (const k of ["inclinazione", "altezza"]) ok(azioneSismica(sis({ [k]: null }), "naturale", "SLV").kh === null, k + " vuota: non vale zero");
ok(vicino(azioneSismica(sis({ inclinazione: 20, altezza: 40, ST: 1.2 }), "naturale", "SLV").amax, 0.18 * 1.45 * 1.2), "S_T = 1,2");
ok(azioneSismica(sis({ SLV: { ag: 0.45, SS: 1 } }), "naturale", "SLV").kh === null, "a_g > 0,4 g senza β_s");
ok(azioneSismica(sis({ SLV: { ag: 0.45, SS: 1, beta: 0.3, motivazioneBeta: "m" } }), "naturale", "SLV").beta === 0.3, "a_g > 0,4 g con β_s motivato");
const sld = (beta, mot) => azioneSismica(sis({ SLD: { ag: 0.07, SS: 1.5, beta, motivazioneBeta: mot } }), "naturale", "SLD");
ok(sld(null, "").kh === null && sld(0.2, "m").kh === null && sld(0.5, "").kh === null && sld(1.01, "m").kh === null, "β_s SLD: assente, sotto lo SLV, non motivato, oltre 1");
ok(sld(0.24, "m").beta === 0.24 && sld(1, "m").beta === 1, "β_s SLD: estremi ammessi");

// Combinazioni e azioni
const Q = { x1: 0, x2: 1, q: 10, tipo: "Q", psi2: 0.3 }, G2 = { ...Q, tipo: "G2" }, G1 = { ...Q, tipo: "G1" };
eq(combinazioniCarichi([G1, G2, Q], "scavo_rilevato", "statica"), [[1, 1.3, 1.3], [1, 1.3, 0], [1, 0.8, 1.3], [1, 0.8, 0]]);
eq(combinazioniCarichi([G1, G2, Q], "scavo_rilevato", "SLV"), [[1, 1, 0.3], [1, 1, 0]]);
eq(combinazioniCarichi([G1, G2, Q], "naturale", "statica"), [[1, 1, 1], [1, 1, 0]]);
eq(combinazioniCarichi([{ ...G2, omissibile: true }, Q], "scavo_rilevato", "SLV"), [[1, 0.3], [1, 0], [0, 0.3], [0, 0]], "G2 che può mancare");
eq(combinazioniCarichi([], "naturale", "statica"), [[]]);
assert.throws(() => combinazioniCarichi(Array(7).fill(Q), "naturale", "statica"), /Troppi/); n++;

let p = progettoBase(); p.sisma = sis();
let c = azioniCondizione(p, "statica");
ok(c.azioni.length === 1 && c.azioni[0].gPhi === 1.25 && c.azioni[0].gCu === 1.4 && c.soglia === 1.1, "scavo, statica: A2+M2+R2");
c = azioniCondizione(p, "SLV");
ok(c.azioni.length === 2 && c.azioni[0].gPhi === undefined && c.azioni[0].kv === -c.azioni[1].kv && c.soglia === 1.2, "scavo, SLV: due segni di k_v, coefficienti unitari");
p.sezione.sovraccarichi = [{ ...Q, psi2: null }];
ok(azioniCondizione(p, "SLV").errori.some((e) => e.includes("ψ₂")), "ψ₂ obbligatorio in sismica");
p.sezione.sovraccarichi = []; p.sezione.acquaLibera = { quota: 12 };
ok(azioniCondizione(p, "SLV").errori.some((e) => e.startsWith("Acqua libera")), "acqua libera: sismica bloccata");
p = progettoBase("naturale");
c = azioniCondizione(p, "statica");
ok(c.soglia === null && c.azioni[0].gPhi === undefined && esito(1.5, c.soglia) === null, "naturale: senza FS minimo nessun esito");
p.fsMinimo.statica = { valore: 1.3, motivazione: "" };
ok(azioniCondizione(p, "statica").soglia === null, "FS minimo non motivato");
p.fsMinimo.statica.motivazione = "conoscenze di dettaglio";
c = azioniCondizione(p, "statica");
ok(c.soglia === 1.3 && esito(1.3, 1.3) === "soddisfatta" && esito(1.29, 1.3) === "non soddisfatta", "FS minimo motivato");
p.postSisma = { deltaU: 10, riduzioneCu: null, motivazione: "" };
ok(azioniCondizione(p, "postSisma").errori.length === 1, "post-sisma: motivazione obbligatoria");
p.postSisma.motivazione = "prove cicliche";
c = azioniCondizione(p, "postSisma");
ok(!c.errori.length && c.azioni[0].deltaU === 10 && !c.azioni[0].kh && c.soglia === null, "post-sisma: condizione statica con Δu");
const ps = azioniCondizione({ ...progettoBase(), postSisma: p.postSisma }, "postSisma");
ok(ps.soglia === 1.2 && /γ_R \(NTC 2018, §7\.11\.1 e §7\.11\.4\)/.test(ps.motivoSoglia), "post-sisma di scavi e rilevati: γ_R = 1,2 (NTC 2018, §7.11.4)");
ok(ps.azioni.every((a) => [a.gPhi, a.gC, a.gCu].every((g) => g === undefined || g === 1) && !a.kh && !a.kv), "post-sisma di scavi e rilevati: parametri geotecnici con coefficienti unitari, k_h = 0");
ok(azioniCondizione({ ...progettoBase("naturale"), postSisma: p.postSisma }, "postSisma").soglia === null, "post-sisma di pendii naturali: margine del progettista (§7.11.3.5.2)");
console.log("ok norme:", n, "controlli");
