// Due fonti pubblicate per fessura di trazione e k_c.
// Wright e Roecker (1984), rapporto di ricerca sugli esempi di stabilità dei pendii,
// FHWA/TX-85/52+353-2, es. B: fig. 3.1 (p. 10), tab. 3.1 (p. 13). Unità anglosassoni. Spencer, fessura asciutta.
// Loukidis, Bandini e Salgado (2003), Géotechnique 53(5), 463–479, es. 1: fig. 6 (p. 472), tab. 2 (p. 472).
import { terreno } from "../supporto/aiuti.mjs";

const FT = 0.3048, KPA = 0.04788026, KN = 0.1570875;
const m = (a) => a.map(([x, y]) => ({ x: x * FT, y: y * FT }));
// Rilevato alto 25 ft, scarpate 3:1, ciglio 75 ft, roccia alla quota del piede: tensioni totali c, φ.
const rilevato = (fess) => ({ verso: "sinistra", profilo: m([[-30, 0], [0, 0], [75, 25], [150, 25], [225, 0], [255, 0]]),
  strati: [terreno({ gamma: 125 * KN, gammaSat: 125 * KN, c: 1000 * KPA, phi: 10 })], fessura: fess ? { profondita: fess * FT, acqua: false } : null });
export const WR = [[0, 68, 68, 3.96], [3, 68, 68, 3.87], [6, 68, 68, 3.87], [9, 69.5, 69.5, 4.01], [12, 73, 73, 4.35]]
  .map(([d, yc, R, fs]) => ({ nome: `Fessura ${d} ft, Spencer`, sezione: rilevato(d), sup: { tipo: "cerchio", xc: 37.5 * FT, yc: yc * FT, R: R * FT }, fs }));

// Pendio 3:1 alto 25 m, c′ 25 kPa, φ′ 30°, γ 20 kN/m³; dominio come nella mesh della fig. 6(b) (piede a circa 22,5 m).
export const pendioLoukidis = (ru) => ({ verso: "sinistra", profilo: [{ x: 0, y: 22.5 }, { x: 30, y: 22.5 }, { x: 105, y: 47.5 }, { x: 150, y: 47.5 }],
  strati: [terreno({ c: 25, phi: 30, gamma: 20, gammaSat: 20, ru })], falda: ru > 0 ? { tipo: "ru" } : null });
export const KC = [{ ru: 0, bishop: 0.426, spencer: 0.431 }, { ru: 0.5, bishop: 0.127, spencer: 0.131 }];
