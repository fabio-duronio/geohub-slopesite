// Effetto dell'omissione dei carichi G2 favorevoli in SLV, SLD e post-sisma. Rilevati e pendii simulati su terreno tenero
// in c_u, con un accumulo G2 al piede. Il calcolo «senza» toglie il carico dal progetto: il FS da confrontare è il minore
// tra i due. Per i pendii naturali FS minimo 1,2 simulato. Fuori da npm test. Uso: node g2-omesso.mjs
import { calcolaCondizione } from "../../../moduli/verifica.js";
import { progettoBase, terreno } from "../../supporto/aiuti.mjs";
let seme = 5; const R = () => (seme = seme * 48271 % 2147483647) / 2147483647, u = (a, b) => a + (b - a) * R(), P = (a) => a.map(([x, y]) => ({ x, y })), it = (v, d = 3) => v.toFixed(d).replace(".", ",");
const N = 60, tot = {};
for (let i = 0; i < N; i++) {
  const p = progettoBase(i % 2 ? "naturale" : "scavo_rilevato"), H = u(4, 9), m = u(1.5, 2.5), xt = 2 * H, xp = xt + H * m, L = xp + 2.5 * H;
  p.sezione.profilo = P([[0, 20 + H], [xt, 20 + H], [xp, 20], [L, 20]]);
  p.sezione.strati = [terreno({ id: "1", c: u(2, 8), phi: u(26, 34), gamma: 19, base: P([[0, 20], [L, 20]]) }), terreno({ id: "2", resistenza: "totali", c: null, phi: null, cu: u(20, 60), gamma: 18, gammaSat: 18 })];
  const x1 = xp + u(0, 1.5);
  p.sezione.sovraccarichi = [{ nome: "accumulo al piede", x1, x2: x1 + u(4, 10), q: u(10, 40), tipo: "G2" }];
  p.superficie = { tipo: "ricerca", opzioni: { punti: 24, frecce: 12, avvii: 10 } };
  Object.assign(p.sisma, { categoria: "C", inclinazione: Math.atan(1 / m) * 180 / Math.PI, altezza: H });
  Object.assign(p.sisma.SLV, { ag: u(0.06, 0.25), SS: 1.4 }); Object.assign(p.sisma.SLD, { ag: p.sisma.SLV.ag * 0.4, SS: 1.5, beta: 0.5, motivazioneBeta: "simulata" });
  p.postSisma = { deltaU: u(2, 10), riduzioneCu: u(0.1, 0.3), motivazione: "simulata" };
  const s = structuredClone(p); s.sezione.sovraccarichi = [];
  for (const c of ["SLV", "SLD", "postSisma"]) {
    for (const q of [p, s]) if (q.opera === "naturale") q.fsMinimo[c] = { valore: 1.2, motivazione: "simulata" };
    const a = calcolaCondizione(p, c), b = calcolaCondizione(s, c), t = (tot[p.opera + " " + c] ??= { calcolati: 0, "FS più basso": 0, "calo massimo %": 0, "esito cambiato": 0 });
    if (a.fs === null || b.fs === null) continue;
    const fs = Math.min(a.fs, b.fs); t.calcolati++;
    if (a.fs - fs > 1e-3) { t["FS più basso"]++; t["calo massimo %"] = Math.max(t["calo massimo %"], +((1 - fs / a.fs) * 100).toFixed(1)); }
    if (a.esito === "soddisfatta" && fs < a.soglia) { t["esito cambiato"]++; const g = p.sezione.sovraccarichi[0]; console.log("caso", i, p.opera, c, "| H", it(H, 1), "| c_u", it(p.sezione.strati[1].cu, 0), "| G2", it(g.q, 0), "kPa, largo", it(g.x2 - g.x1, 1), "m | FS", it(a.fs), "→", it(fs)); }
  }
}
console.table(tot);
