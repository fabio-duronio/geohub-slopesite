// Sovraccarichi, fessura con acqua e k_c: casi con soluzione in forma chiusa, ripetibili in un foglio di calcolo.
// Il valore atteso è calcolato qui dalla geometria, senza conci e senza usare i moduli dell'app.
//
// Cerchio con φ = 0: FS = c_u·R²·θ / (γ·I_M + Σ Q·(x_c − x_Q) + P·(y_c − y_P)).
// Tra arco e profilo, con u = x − x_c e tratto di profilo y − y_c = a + b·u:
//   area        A   = [a·u + b·u²/2 + ½(u·√(R²−u²) + R²·asin(u/R))]
//   momento     I_M = ∫(x_c − x)dA = [−a·u²/2 − b·u³/3 + (R²−u²)^1,5/3]
//   inerzia     I_S = ∫(y_c − y)dA = ½·[R²·u − u³/3 − a²·u − a·b·u² − b²·u³/3]
// k_c = (c_u·R²·θ − momento motore) / (γ·I_S + Σ Q·(y_c − y_Q)).
import { terreno } from "../supporto/aiuti.mjs";
const RAD = Math.PI / 180, GW = 9.81, P = (a) => a.map(([x, y]) => ({ x, y }));
const it = (v, d = 2) => v.toFixed(d).replace(".", ",");

/** Grandezze del cerchio (xc, yc, R) sotto un profilo a tratti, da xa a xf. */
function massa(prof, [xc, yc, R], xa, xf) {
  let A = 0, IM = 0, IS = 0;
  for (let i = 0; i < prof.length - 1; i++) {
    const [x0, y0] = prof[i], [x1, y1] = prof[i + 1], l = Math.max(x0, xa) - xc, h = Math.min(x1, xf) - xc;
    if (h <= l) continue;
    const b = (y1 - y0) / (x1 - x0), a = y0 - yc - b * (x0 - xc), r = (u) => Math.sqrt(Math.max(0, R * R - u * u));
    const fA = (u) => a * u + b * u * u / 2 + (u * r(u) + R * R * Math.asin(Math.max(-1, Math.min(1, u / R)))) / 2;
    const fM = (u) => -a * u * u / 2 - b * u ** 3 / 3 + r(u) ** 3 / 3;
    const fS = (u) => (R * R * u - u ** 3 / 3 - a * a * u - a * b * u * u - b * b * u ** 3 / 3) / 2;
    A += fA(h) - fA(l); IM += fM(h) - fM(l); IS += fS(h) - fS(l);
  }
  return { A, IM, IS, teta: Math.asin((xf - xc) / R) - Math.asin((xa - xc) / R) };
}

/** Cerchio in c_u su pendio con ciglio e piede orizzontali: d = { ys, xs, yp, xp, cerchio, cu, gamma, carichi, zc, acqua }. */
export function cerchioCu(d) {
  const prof = [[0, d.ys], [d.xs, d.ys], [d.xp, d.yp], [d.xp + 40, d.yp]], [xc, yc, R] = d.cerchio, zc = d.zc ?? 0;
  const xa = xc - Math.sqrt(R * R - (yc - d.ys + zc) ** 2), xf = xc + Math.sqrt(R * R - (yc - d.yp) ** 2), m = massa(prof, d.cerchio, xa, xf);
  const carichi = d.carichi ?? [], quota = (x) => (x <= d.xs ? d.ys : d.yp); // carichi solo sui tratti orizzontali
  const MQ = carichi.map((q) => q.q * (q.x2 - q.x1) * (xc - (q.x1 + q.x2) / 2)), SQ = carichi.map((q) => q.q * (q.x2 - q.x1) * (yc - quota(q.x1)));
  const Pw = d.acqua ? GW * zc * zc / 2 : 0, MP = Pw * (yc - (d.ys - zc + zc / 3)), MR = d.cu * R * R * m.teta, MW = d.gamma * m.IM;
  const sezione = { profilo: P(prof), strati: [terreno({ resistenza: "totali", c: null, phi: null, cu: d.cu, gamma: d.gamma, gammaSat: d.gamma })], sovraccarichi: carichi.map((q) => ({ nome: "", ...q })), fessura: zc ? { profondita: zc, acqua: !!d.acqua } : null };
  return { sezione, superficie: { tipo: "cerchio", xc, yc, R }, ...m, xa, xf, MR, MW, MQ, SQ, Pw, MP, SW: d.gamma * m.IS };
}
const fsCu = (r) => r.MR / (r.MW + r.MQ.reduce((a, b) => a + b, 0) + r.MP);
const kcCu = (r) => (r.MR - r.MW - r.MQ.reduce((a, b) => a + b, 0)) / (r.SW + r.SQ.reduce((a, b) => a + b, 0));

export const BASE = { ys: 22, xs: 18, yp: 10, xp: 42, cerchio: [34, 30, 23], cu: 42, gamma: 18.5 };
export const MONTE = { x1: 13, x2: 17, q: 40, tipo: "G1" }, VALLE = { x1: 42.5, x2: 45, q: 60, tipo: "G1" };
const RIPIDO = { ys: 18, xs: 20, yp: 10, xp: 28, cerchio: [27, 21, 12.5], cu: 45, gamma: 19 };
const DOLCE = { ys: 25, xs: 20, yp: 10, xp: 65, cerchio: [48, 50, 45], cu: 70, gamma: 20 };
const datiCu = (d) => `pendio da (${d.xs}; ${d.ys}) a (${d.xp}; ${d.yp}); cerchio centro (${d.cerchio[0]}; ${d.cerchio[1]}), R ${it(d.cerchio[2], 1)} m; c_u ${d.cu} kPa, γ ${it(d.gamma, 1)}`;
const caso = (id, nome, d, extra, tipo = "fs") => { const r = cerchioCu(d); return { id, nome, tipo, metodi: tipo === "kc" ? ["bishop"] : ["fellenius", "bishop", "spencer"], sezione: r.sezione, superficie: r.superficie, atteso: tipo === "kc" ? kcCu(r) : fsCu(r), dati: datiCu(d) + (extra ? "; " + extra : ""), r, d }; };

/** Cuneo su un piano inclinato di a gradi, dal piede (xt; 0) di una parete inclinata di w gradi, alto H. */
function cuneo({ H, a, w, c, phi, gamma, q = 0, x1 = 0, x2 = 0, zc = 0 }) {
  const xt = 20 + (w === 90 ? 0 : H / Math.tan(w * RAD)), xb = xt - H / Math.tan(a * RAD), xz = xb + zc / Math.tan(a * RAD);
  const hc = (20 - xb) * Math.tan(a * RAD), W = gamma * (hc * (20 - xb) / 2 + hc * (xt - 20) / 2 - (xz - xb) * zc / 2); // hc: altezza del cuneo sotto il ciglio
  const V = W + q * (x2 - x1), Pw = GW * zc * zc / 2, L = (H - zc) / Math.sin(a * RAD), s = Math.sin(a * RAD), k = Math.cos(a * RAD);
  return { sezione: { profilo: P([[-20, H], [20, H], [xt, 0], [60, 0]]), strati: [terreno({ c, phi, gamma, gammaSat: gamma })], sovraccarichi: q ? [{ nome: "", x1, x2, q, tipo: "G1" }] : [], fessura: zc ? { profondita: zc, acqua: true } : null },
    superficie: { tipo: "poligonale", punti: P([[xb, H], [xt, 0]]) }, V, L, Pw, xb,
    atteso: (c * L + (V * k - Pw * s) * Math.tan(phi * RAD)) / (V * s + Pw * k) };
}
const cq = { H: 12, a: 32, w: 65, c: 9, phi: 27, gamma: 19, q: 50, x1: 12, x2: 18 }, cf = { H: 8, a: 50, w: 90, c: 14, phi: 30, gamma: 19, zc: 2 };

export const ANALITICI = [
  caso("cu-omogeneo", "Cerchio con φ = 0, nessun carico", BASE, ""),
  caso("cu-carico-monte", "Sovraccarico a monte (sfavorevole)", { ...BASE, carichi: [MONTE] }, "40 kPa tra x = 13 e 17 m"),
  caso("cu-carico-valle", "Sovraccarico a valle (favorevole)", { ...BASE, carichi: [VALLE] }, "60 kPa tra x = 42,5 e 45 m"),
  caso("cu-carichi-misti", "Sovraccarichi a monte e a valle", { ...BASE, carichi: [MONTE, VALLE] }, "40 kPa tra 13 e 17 m, 60 kPa tra 42,5 e 45 m"),
  caso("cu-fessura-asciutta", "Fessura asciutta", { ...BASE, zc: 2.5 }, "fessura 2,5 m, asciutta"),
  caso("cu-fessura-acqua", "Fessura piena d'acqua", { ...BASE, zc: 2.5, acqua: true }, "fessura 2,5 m, piena d'acqua (γw 9,81)"),
  { id: "cuneo-carico", nome: "Cuneo piano con sovraccarico", tipo: "fs", metodi: ["spencer"], ...cuneo(cq), d: cq, dati: "H 12 m, parete 65°, piano 32°, c′ 9 kPa, φ′ 27°, γ 19; 50 kPa tra x = 12 e 18 m" },
  { id: "cuneo-fessura-acqua", nome: "Cuneo piano con fessura piena d'acqua", tipo: "forze", metodi: ["equilibrio delle forze"], ...cuneo(cf), d: cf, dati: "H 8 m, parete verticale, piano 50°, c′ 14 kPa, φ′ 30°, γ 19; fessura 2 m piena d'acqua, u = 0 sul piano" },
  caso("kc-medio", "k_c, pendio 1:2 alto 12 m, con carico a monte", { ...BASE, carichi: [MONTE] }, "40 kPa tra x = 13 e 17 m", "kc"),
  caso("kc-ripido", "k_c, pendio 1:1 alto 8 m", RIPIDO, "", "kc"),
  caso("kc-dolce", "k_c, pendio 1:3 alto 15 m", DOLCE, "", "kc"),
];
