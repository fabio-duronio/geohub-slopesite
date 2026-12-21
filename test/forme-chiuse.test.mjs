// Forme chiuse: pendio indefinito, cerchio con φ = 0, cuneo piano, pendio sommerso, k_c.
import assert from "node:assert/strict";
import { pendioIndefinito, kCriticoIndefinito } from "../moduli/pendio-indefinito.js";
import { kCriticoBishop } from "../moduli/circolari.js";
import { fsForze } from "../moduli/spencer.js";
import { forze } from "../moduli/azioni.js";
import { terreno, fs } from "./supporto/aiuti.mjs";
import { TOL, entro } from "./tolleranze.mjs";
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const R = Math.PI / 180, tan = (g) => Math.tan(g * R);

// 1. Pendio indefinito: casi particolari noti
const s = terreno({ c: 0, phi: 30, gamma: 18, gammaSat: 20 });
ok(entro(pendioIndefinito({ beta: 20, z: 3, terreno: s }).fs, tan(30) / tan(20), TOL.esatta), "asciutto, c′ = 0: tanφ′/tanβ");
ok(entro(pendioIndefinito({ beta: 20, z: 3, hw: 3, terreno: s }).fs, (20 - 9.81) / 20 * tan(30) / tan(20), TOL.esatta), "falda al piano campagna: (γ′/γsat)·tanφ′/tanβ");
ok(entro(pendioIndefinito({ beta: 20, z: 3, terreno: s }, { kh: 0.1, kv: 0 }).fs, tan(30) / Math.tan(20 * R + Math.atan(0.1)), TOL.esatta), "k_h, c′ = 0: tanφ′/tan(β + ψ)");
ok(entro(pendioIndefinito({ beta: 20, z: 3, terreno: s }, { kh: 0.1, kv: -0.05 }).fs, tan(30) / Math.tan(20 * R + Math.atan(0.1 / 0.95)), TOL.esatta), "k_h e k_v: ψ = atan[k_h/(1 + k_v)]");
const cu = terreno({ resistenza: "totali", cu: 30, gammaSat: 20, gamma: 20 });
ok(entro(pendioIndefinito({ beta: 15, z: 4, terreno: cu }).fs, 30 / (20 * 4 * Math.sin(15 * R) * Math.cos(15 * R)), TOL.esatta), "c_u/(γ·z·sinβ·cosβ)");
ok(entro(kCriticoIndefinito({ beta: 20, z: 3, terreno: s }), Math.tan(10 * R), TOL.esatta), "k_c = tan(φ′ − β)");
for (const d of [{ beta: 18, z: 5, hw: 2, terreno: terreno({ c: 8, phi: 24, gamma: 18, gammaSat: 20 }) }, { beta: 15, z: 4, terreno: cu }])
  ok(entro(pendioIndefinito(d, { kh: kCriticoIndefinito(d) }).fs, 1, 1e-9), "FS(k_c) = 1");
ok(pendioIndefinito({ beta: 50, z: 1, hw: 1, terreno: terreno({ c: 5, phi: 30, gammaSat: 18, gamma: 18 }) }, { kh: 0.9 }).trazione === 1, "σ′ < 0 segnalata");

// 2. Cerchio con φ = 0: FS = c_u·R²·θ/(W·d), con W·d da poligono + segmento circolare
const prof = [{ x: 0, y: 20 }, { x: 20, y: 20 }, { x: 40, y: 10 }, { x: 60, y: 10 }];
const xc = 32, yc = 28, r = 22, xi = xc - Math.sqrt(r * r - 64), xf = xc + Math.sqrt(r * r - 324);
const poli = [[xi, 20], [20, 20], [40, 10], [xf, 10]];
let A = 0, Sx = 0;
for (let i = 0; i < poli.length; i++) { const [x0, y0] = poli[i], [x1, y1] = poli[(i + 1) % poli.length], k = x0 * y1 - x1 * y0; A += k / 2; Sx += (x0 + x1) * k / 6; }
const corda = Math.hypot(xf - xi, 10), th = 2 * Math.asin(corda / 2 / r), Aseg = r * r / 2 * (th - Math.sin(th));
const dg = 4 * r * Math.sin(th / 2) ** 3 / (3 * (th - Math.sin(th))), xs = xc - dg * 10 / corda; // baricentro sulla perpendicolare alla corda
// il poligono è percorso in senso orario: A e Sx negativi
const M = 18 * (-(Sx - A * xc) * -1 + Aseg * (xc - xs));
const chiusa = 40 * r * r * th / M;
const sez0 = { profilo: prof, strati: [terreno({ resistenza: "totali", cu: 40, gamma: 18, gammaSat: 18 })] }, c0 = { tipo: "cerchio", xc, yc, R: r };
for (const m of ["fellenius", "bishop", "spencer"]) {
  const v = fs(sez0, c0, m, {}, 200).fs;
  ok(entro(v, chiusa, TOL.formaChiusa), `φ = 0, ${m}: ${v} contro ${chiusa}`);
}

// 3. Cuneo su superficie piana: FS e k_c in forma chiusa (Spencer su poligonale)
const H = 10, a = 30, x0 = 10, xt = x0 + H / tan(60), xb = xt - H / tan(a); // parete a 60°, piano a 30° dal piede
const cuneo = (c, phi) => ({ profilo: [{ x: -20, y: H }, { x: x0, y: H }, { x: xt, y: 0 }, { x: 40, y: 0 }], strati: [terreno({ c, phi, gamma: 20, gammaSat: 20 })] });
const piano = { tipo: "poligonale", punti: [{ x: xb, y: H }, { x: xt, y: 0 }] };
const W = 20 * (x0 - xb) * H / 2, L = H / Math.sin(a * R);
const chiusaPiano = (c, phi, kh, kv) => {
  const N = W * ((1 + kv) * Math.cos(a * R) - kh * Math.sin(a * R)), T = W * ((1 + kv) * Math.sin(a * R) + kh * Math.cos(a * R));
  return (c * L + N * tan(phi)) / T;
};
for (const [c, phi] of [[0, 35], [12, 25]]) {
  const v = fs(cuneo(c, phi), piano, "spencer", {}, 200);
  ok(v.fs !== null && entro(v.fs, chiusaPiano(c, phi, 0, 0), TOL.formaChiusa), `cuneo c′=${c} φ′=${phi}: ${v.fs} ${v.motivo ?? ""}`);
}
// Sisma: su un piano unico con c′ = 0 il FS da equilibrio delle forze non dipende da λ e coincide con la forma chiusa.
// Le spinte d'interconcio sono nulle per ogni λ, quindi la coppia delle forze d'inerzia applicate nei baricentri non è
// equilibrabile: Spencer non ha soluzione e deve risultare «non convergente», senza FS (scheda, §4).
for (const [kh, kv] of [[0.1, 0.05], [0.1, -0.05]]) {
  const v = fs(cuneo(0, 35), piano, "spencer", { kh, kv }, 200);
  for (const lam of [0, 0.3]) ok(entro(fsForze(v.g, forze(v.z, v.g, { kh, kv }), lam, 1), chiusaPiano(0, 35, kh, kv), TOL.formaChiusa), `forze, cuneo sismico k_v=${kv} λ=${lam}`);
  ok(v.fs === null && v.motivo.startsWith("non convergente"), "cuneo sismico c′ = 0: non convergente");
}

// 4. Pendio interamente sommerso: stesso FS con pesi alleggeriti e senza acqua
const som = (t) => ({ profilo: prof, strati: [terreno({ gamma: 20, gammaSat: 20, ...t })], falda: { tipo: "linea", linea: [{ x: 0, y: 25 }, { x: 60, y: 25 }] }, acquaLibera: { quota: 25 } });
const all = (t) => ({ profilo: prof, strati: [terreno({ gamma: 20 - 9.81, gammaSat: 20 - 9.81, ...t })] });
for (const t of [{ resistenza: "totali", cu: 25 }, { c: 5, phi: 22 }]) for (const m of ["bishop", "spencer"]) {
  const x = fs(som(t), c0, m, {}, 200).fs, y = fs(all(t), c0, m, {}, 200).fs;
  // Bishop: con c′–φ′ i carichi orizzontali dell'acqua entrano solo nel momento, l'equivalenza resta esatta
  ok(entro(x, y, TOL.formaChiusa), `sommerso ${m} ${JSON.stringify(t)}: ${x} contro ${y}`);
}

// 5. k_c su cerchio: Bishop con k_h = k_c dà FS = 1
const q = fs({ profilo: prof, strati: [terreno({ c: 15, phi: 25, gamma: 19, gammaSat: 19 })] }, c0, "bishop");
const kc = kCriticoBishop(q.z, q.sup, q.g, forze(q.z, q.g, {})).kc;
ok(kc > 0 && entro(fs({ profilo: prof, strati: [terreno({ c: 15, phi: 25, gamma: 19, gammaSat: 19 })] }, c0, "bishop", { kh: kc }).fs, 1, 1e-6), "FS(k_c) = 1 su cerchio: " + kc);
console.log("ok forme chiuse:", n, "controlli");
