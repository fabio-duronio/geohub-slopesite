// Minimo tra le combinazioni dei sovraccarichi: il metodo rapido deve dare lo stesso FS della prova completa, su cerchi e
// carichi simulati (da 1 a 6, anche sovrapposti, a valle, omissibili), in statica, SLV, SLD e per k_c.
import assert from "node:assert/strict";
import { preparaSezione, tagliaSuperficie } from "../moduli/geometria.js";
import { creaConci } from "../moduli/conci.js";
import { forze } from "../moduli/azioni.js";
import { bishop, kCriticoBishop } from "../moduli/circolari.js";
import { minimoBishop, minimoKc } from "../moduli/combinazioni.js";
import { azioniCondizione } from "../moduli/norma.js";
import { progettoBase, terreno } from "./supporto/aiuti.mjs";
let seme = 11; const R = () => (seme = seme * 48271 % 2147483647) / 2147483647, u = (a, b) => a + (b - a) * R();
const conta = { valide: 0, nulle: 0, "m_α": 0, complete: 0, "k_c": 0, ripide: 0, "N′ < 0": 0 };
const completa = (azioni, calcola) => { let m = null, st = null;
  for (const a of azioni) { const { r } = calcola(a); if (r.motivo === "momento motore non positivo") { st = r; continue; } if (r.fs === null) return r; if (!m || r.fs < m.fs) m = r; }
  return m ?? st; };
for (let i = 0; i < 700; i++) {
  const p = progettoBase(), n = i % 7 ? 1 + Math.floor(u(0, 4)) : 5 + i / 7 % 2;
  p.sezione.strati = [terreno({ id: "1", c: u(0, 15), phi: u(18, 38), gamma: 19, gammaSat: 20, base: [{ x: 0, y: 14 }, { x: 60, y: 9 }] }),
    i % 2 ? terreno({ id: "2", c: u(0, 20), phi: u(15, 35) }) : terreno({ id: "2", resistenza: "totali", c: null, phi: null, cu: u(20, 70) })];
  if (i % 3) p.sezione.falda = { tipo: "linea", linea: [{ x: 0, y: u(12, 19) }, { x: 40, y: 9.5 }, { x: 60, y: 9 }] };
  p.sezione.sovraccarichi = Array.from({ length: n }, () => { const x1 = u(2, 52); return { nome: "", x1, x2: x1 + u(1, 12), q: u(5, i % 5 ? 120 : 900), tipo: R() < 0.7 ? "G2" : "Q", psi2: 0.6, omissibile: R() < 0.6 }; });
  Object.assign(p.sisma, { categoria: "C", inclinazione: 26, altezza: 10 }); Object.assign(p.sisma.SLV, { ag: u(0.05, 0.35), SS: 1.4 }); Object.assign(p.sisma.SLD, { ag: 0.04, SS: 1.5 });
  const xc = u(28, 40), yc = u(20.1, 40), z = preparaSezione(p.sezione), t = tagliaSuperficie(z, { tipo: "cerchio", xc, yc, R: u(0.5, 1.1) * Math.hypot(xc - 20, yc - 10) + 4 });
  if (t.motivo) continue;
  const g = creaConci(z, t.sup, 50); if (g.motivo) continue;
  for (const cond of ["statica", "SLV", "SLD"]) {
    const { azioni, errori } = azioniCondizione(p, cond); assert.deepEqual(errori, []);
    const calcola = (a) => { const f = forze(z, g, a); return { f, r: bishop(t.sup, g, f) }; }, a = completa(azioni, calcola), b = minimoBishop(t.sup, g, azioni, calcola);
    if (b === undefined) { conta.complete++; continue; }
    assert.ok(a.fs === null ? b.fs === null && a.motivo === b.motivo : b.fs !== null && Math.abs(b.fs / a.fs - 1) < 1e-7, `caso ${i} ${cond}: ${b.fs} ${b.motivo} contro ${a.fs} ${a.motivo}`);
    if (a.fs === null) conta[a.motivo === "m_alfa" ? "m_α" : "nulle"]++; else { conta.valide++; if (a.trazione) conta["N′ < 0"]++; }
    if (g.conci.some((c) => c.cos < 0.2)) conta.ripide++;
    if (b.fs !== null) assert.ok(Math.abs(calcola(azioni[b.azione]).r.fs - b.fs) < 1e-12, "azione restituita coerente con FS");
  }
  const comb = azioniCondizione(p, "SLV").azioni.filter((a) => a.kv > 0).map((a) => a.carichi), kc = (c) => { const f = forze(z, g, { carichi: c }); return { ...kCriticoBishop(z, t.sup, g, f, c), f }; };
  const tutti = comb.map(kc), v = minimoKc(t.sup, g, { azioni: comb.map((c) => ({ kv: 0, carichi: c })) }, kc);
  if (v && tutti.every((x) => x.kc !== null)) { conta["k_c"]++; assert.ok(Math.abs(v.kc - Math.min(...tutti.map((x) => x.kc))) < 1e-9, `k_c, caso ${i}`); }
}
assert.ok(conta.valide > 500 && conta["k_c"] > 200 && conta["N′ < 0"] > 20 && conta.ripide > 10, "campione troppo povero: " + JSON.stringify(conta));
console.log("ok combinazioni: metodo rapido uguale alla prova completa", JSON.stringify(conta));
