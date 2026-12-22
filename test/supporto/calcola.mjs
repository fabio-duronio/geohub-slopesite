// Scrive in JSON i casi del ricalcolo indipendente e i risultati del motore (50 conci).
import { fs, terreno } from "./aiuti.mjs";
import { kCriticoBishop } from "../../moduli/circolari.js";
import { forze } from "../../moduli/azioni.js";
const P = (a) => a.map(([x, y]) => ({ x, y }));
const profili = [P([[0, 20], [20, 20], [40, 10], [60, 10]]), P([[0, 24], [15, 22], [22, 18], [27, 18], [38, 11], [60, 9]]), P([[0, 20], [22, 20], [22, 17], [34, 10], [60, 10]])];
const st = (c, phi, g, gs, base, o = {}) => ({ ...terreno({ c, phi, gamma: g, gammaSat: gs, base: base ? P(base) : null }), ...o });
const omog = [st(12, 24, 18.5, 20)];
const tre = [st(2, 32, 18, 20, [[0, 17], [30, 14], [60, 8]], { id: "1", ru: 0.1 }), st(0, 0, 18, 19, [[0, 13], [60, 6]], { id: "2", resistenza: "totali", cu: 45, ru: 0 }), st(15, 26, 20, 21, null, { id: "3", ru: 0.3 })];
const falda = { tipo: "linea", linea: P([[0, 17], [25, 14], [40, 10], [60, 9.5]]) };
const valle = { tipo: "linea", linea: P([[0, 17], [30, 14], [34, 13], [60, 13]]) };
const carichi = [{ x1: 5, x2: 18, q: 20, tipo: "G1" }, { x1: 45, x2: 50, q: 10, tipo: "G1" }];
const carichiQ = [{ x1: 5, x2: 18, q: 50, tipo: "Q", psi2: 0.6 }, { x1: 45, x2: 50, q: 30, tipo: "Q", psi2: 0.3 }];
const c1 = { tipo: "cerchio", xc: 33, yc: 31, R: 23 }, c2 = { tipo: "cerchio", xc: 36, yc: 34, R: 24.5 };
const pol = { tipo: "poligonale", punti: P([[8, 24], [12, 17], [20, 11], [32, 8], [42, 8.5], [48, 14]]) };
const casi = [
  ["omogeneo", { profilo: profili[0], strati: omog }, c1, {}],
  ["omogeneo, falda", { profilo: profili[0], strati: omog, falda }, c1, {}],
  ["omogeneo, falda, k_h e +k_v", { profilo: profili[0], strati: omog, falda }, c1, { kh: 0.1, kv: 0.05 }],
  ["omogeneo, falda, k_h e −k_v", { profilo: profili[0], strati: omog, falda }, c1, { kh: 0.1, kv: -0.05 }],
  ["tre strati, sovraccarichi, k_h", { profilo: profili[1], strati: tre, falda, sovraccarichi: carichi }, c2, { kh: 0.08, kv: -0.04 }],
  ["tre strati, r_u", { profilo: profili[1], strati: tre, falda: { tipo: "ru" } }, c2, {}],
  ["tre strati, A2+M2", { profilo: profili[1], strati: tre, falda, sovraccarichi: carichi }, c2, { gPhi: 1.25, gC: 1.25, gCu: 1.4, carichi: [1.3, 0.8] }],
  ["post-sisma", { profilo: profili[1], strati: tre, falda }, c2, { deltaU: 12, riduzioneCu: 0.3 }],
  ["parete verticale", { profilo: profili[2], strati: omog }, c1, {}],
  ["fessura con acqua", { profilo: profili[0], strati: omog, falda, fessura: { profondita: 2, acqua: true } }, c1, {}],
  ["acqua libera a valle", { profilo: profili[0], strati: omog, falda: valle, acquaLibera: { quota: 13 } }, c1, {}],
  ["poligonale", { profilo: profili[0], strati: omog, falda }, pol, {}],
  ["carichi ψ₂·Q, k_h e −k_v", { profilo: profili[1], strati: tre, falda, sovraccarichi: carichiQ }, c2, { kh: 0.08, kv: -0.04, carichi: [0.6, 0.3] }],
  ["poligonale, ψ₂·Q, k_h e +k_v", { profilo: profili[1], strati: tre, falda, sovraccarichi: carichiQ }, pol, { kh: 0.07, kv: 0.035, carichi: [0.6, 0] }],
  ["poligonale, ψ₂·Q, post-sisma", { profilo: profili[1], strati: tre, falda, sovraccarichi: carichiQ }, pol, { deltaU: 8, riduzioneCu: 0.2, carichi: [0.6, 0] }],
  ["poligonale, tre strati, k_h", { profilo: profili[1], strati: tre, falda, sovraccarichi: carichi }, pol, { kh: 0.07, kv: 0.035 }],
];
const out = casi.map(([nome, sezione, superficie, azione]) => {
  const fsDi = {};
  for (const m of superficie.tipo === "cerchio" ? ["fellenius", "bishop", "spencer"] : ["spencer"]) { const r = fs(sezione, superficie, m, azione); fsDi[m] = r.fs; if (m === "spencer") fsDi.lambda = r.lambda ?? r.motivo; }
  let kc = null;
  if (superficie.tipo === "cerchio" && !sezione.acquaLibera && !azione.gPhi && !azione.deltaU) { const r = fs(sezione, superficie, "bishop"); kc = kCriticoBishop(r.z, r.sup, r.g, forze(r.z, r.g, {})).kc; }
  return { nome, sezione, superficie, azione, fs: fsDi, kc };
});
console.log(JSON.stringify(out));
