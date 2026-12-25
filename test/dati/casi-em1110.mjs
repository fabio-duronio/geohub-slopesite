// Esempi risolti di USACE EM 1110-2-1902, «Slope Stability», 31/10/2003 (documento pubblico).
// Dati in unità anglosassoni come nella fonte, convertiti in SI. Le pagine sono quelle stampate.
// Coordinate ricavate dalle figure dove non scritte: indicato caso per caso.
import { terreno } from "../supporto/aiuti.mjs";

const FT = 0.3048, KPA = 0.04788026, KN = 0.1570875; // ft → m; psf → kPa; pcf → kN/m³
const m = (a) => a.map(([x, y]) => ({ x: x * FT, y: y * FT }));
const t = (id, gamma, gammaSat, c, phi, base) => terreno({ id, gamma: gamma * KN, gammaSat: gammaSat * KN, c: c * KPA, phi, base: base ? m(base) : null });
const tu = (id, gamma, cu, base) => terreno({ id, gamma: gamma * KN, gammaSat: gamma * KN, resistenza: "totali", c: null, phi: null, cu: cu * KPA, base: base ? m(base) : null });
const cerchio = (xc, yc, R) => ({ tipo: "cerchio", xc: xc * FT, yc: yc * FT, R: R * FT });
const piatta = (q, x1, x2) => ({ tipo: "linea", linea: m([[x1, q], [x2, q]]) });

// Fine costruzione, fig. F-10 e F-11 (pp. F-20, F-21): tensioni totali c, φ senza pressioni. Il tratto in discesa
// oltre il ciglio (x > 301 ft) è ricavato da larghezza e altezza del concio 1.
const fine = { verso: "sinistra", profilo: m([[-60, 0], [0, 0], [174, 58], [256.5, 91], [301, 91], [317.5, 84.4], [360, 67.4]]),
  strati: [t("1", 135, 135, 1780, 5, [[-60, 0], [360, 0]]), t("2", 127, 127, 1600, 2)] };

// Filtrazione stazionaria, figg. F-15 – F-17 (pp. F-26 – F-28). Profilo: 3:1 fino a quota 73,5, poi 2,5:1. La linea
// piezometrica è ricostruita dalle altezze piezometriche alla base dei conci 1–8 (colonna 17); a valle quota 22,5.
const hp = [[-354.5, 16], [-329.5, 32], [-291, 46], [-251.5, 39], [-222.5, 39], [-187.5, 48], [-151, 53], [-100, 51]];
const yArco = (x) => 248 - Math.sqrt(280 ** 2 - (x + 131) ** 2);
const filtrazione = { verso: "destra", profilo: m([[-420, 80], [-340, 112], [-316.75, 112], [-220.5, 73.5], [0, 0], [60, 0]]),
  strati: [t("1", 130, 130, 0, 34, [[-420, 0], [60, 0]]), t("2", 125, 125, 0, 35)], acquaLibera: { quota: 22.5 * FT },
  falda: { tipo: "linea", linea: m([[-420, 99.5], [-369, 99.5], ...hp.map(([x, h]) => [x, yArco(x) + h]), [-67.5, 22.5], [60, 22.5]]) } };

// Invaso pieno prima dello svaso rapido, stadio 1, figg. G-5 e G-6 (pp. G-10, G-11) e tabella delle figg. G-10, G-12.
const invaso = { verso: "sinistra", profilo: m([[-60, 0], [0, 0], [222, 74], [312, 110], [380, 110]]),
  strati: [t("1", 135, 135, 0, 30)], acquaLibera: { quota: 103 * FT }, falda: piatta(103, -60, 380) };

// Paramento di monte, invaso basso, fig. 4-2 (p. 4-4). Ciglio ±15 ft a quota 50, scarpate 4:1. La trincea del nucleo
// non è modellata: il cerchio non la raggiunge.
const diga = m([[-260, 0], [-215, 0], [-15, 50], [15, 50], [215, 0], [260, 0]]);
const monte = { verso: "sinistra", profilo: diga, acquaLibera: { quota: 20 * FT }, falda: piatta(20, -260, 260),
  strati: [t("1", 115, 120, 100, 25, [[-260, 0], [260, 0]]), t("2", 125, 130, 0, 35, [[-260, -10], [260, -10]]), t("3", 110, 115, 0, 28)] };

export const EM = [
  { nome: "Fine costruzione (F-20), Bishop", sezione: fine, sup: cerchio(101, 259, 278), metodo: "bishop", fs: 1.33 },
  { nome: "Filtrazione stazionaria (F-28), Bishop", sezione: filtrazione, sup: cerchio(-131, 248, 280), metodo: "bishop", fs: 2.01 },
  { nome: "Invaso pieno (G-10), Bishop", sezione: invaso, sup: cerchio(169.5, 210, 210), metodo: "bishop", fs: 2.20 },
  { nome: "Invaso pieno (G-20), Spencer", sezione: invaso, sup: cerchio(169.5, 210, 210), metodo: "spencer", fs: 2.23 },
  { nome: "Monte, invaso basso (4-4), Bishop", sezione: monte, sup: cerchio(-102, 163, 173), metodo: "bishop", fs: 2.71 },
];

// Pendio indefinito: E-5 con filtrazione parallela (pp. E-24, E-25; FS letto dall'abaco) e tratto alto del rilevato
// con c′ = 0 (p. F-24; scarpata 2,5:1 ricavata).
export const EM_INDEFINITO = [
  { nome: "E-5, falda parallela (E-25)", beta: 20, z: 12 * FT, hw: (12 * 8 / 11.3) * FT, terreno: t("1", 120, 120, 300, 30), fs: 1.63 },
  { nome: "Tratto alto, c′ = 0 (F-24)", beta: Math.atan(0.4) * 180 / Math.PI, z: 3, hw: 0, terreno: t("1", 130, 130, 0, 34), fs: 1.68 },
];

// Con riserva: confronto solo informativo, senza esito.
const chiuso = (g) => ({ verso: "sinistra", profilo: diga, strati: [t("1", g, g, 1000, 5, [[-260, 0], [260, 0]]), t("2", 125, 130, 0, 35)], fessura: { profondita: 7 * FT, acqua: false } });
// E-1 ed E-2 (figg. E-9, E-10): β = 50°, H = 24 ft, piede a quota −8, acqua libera a quota 0.
const e12 = { verso: "sinistra", profilo: m([[-60, -8], [0, -8], [24 / Math.tan(50 * Math.PI / 180), 16], [90, 16]]), acquaLibera: { quota: 0 }, falda: piatta(0, -60, 90),
  strati: [tu("1", 120, 600, [[-60, 4], [90, 4]]), tu("2", 100, 400, [[-60, -8], [90, -8]]), tu("3", 105, 500)] };
// E-3 (fig. E-11): scarpata 1,5:1 alta 40 ft.
const e3 = { verso: "sinistra", profilo: m([[-60, 0], [0, 0], [60, 40], [130, 40]]),
  strati: [t("1", 115, 115, 800, 8, [[-60, 20], [130, 20]]), t("2", 110, 110, 600, 6, [[-60, 0], [130, 0]]), t("3", 120, 120, 800, 0)] };
export const EM_RISERVA = [
  { nome: "Fessura 7 ft (4-3), Spencer, γ = 120", sezione: chiuso(120), sup: cerchio(-102, 163, 163), metodo: "spencer", fs: 2.44 },
  { nome: "Fessura 7 ft (4-3), Spencer, γ = 115", sezione: chiuso(115), sup: cerchio(-102, 163, 163), metodo: "spencer", fs: 2.44 },
  { nome: "E-1 (E-18), abaco, contro Bishop", sezione: e12, sup: cerchio(8.4, 25.6, 33.6), metodo: "bishop", fs: 1.14 },
  { nome: "E-2 (E-20), abaco, contro Bishop", sezione: e12, sup: cerchio(8.4, 28, 48), metodo: "bishop", fs: 1.24 },
  { nome: "E-3 (E-22), abaco, contro Bishop", sezione: e3, sup: cerchio(26, 58, Math.hypot(26, 58)), metodo: "bishop", fs: 1.0 },
];
