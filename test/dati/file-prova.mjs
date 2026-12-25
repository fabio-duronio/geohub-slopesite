// File di progetto dei casi della validazione (docs/casi-prova): stessi dati dei test, riaperti e calcolati come fa l'app.
import { nuovoDocumento, nuovoStrato, serializza } from "../../modello/file.js";
import { fsForze } from "../../moduli/spencer.js";
import { forze } from "../../moduli/azioni.js";
import { calcolaCondizione, calcolaIndefinito, coefficienteCritico } from "../../moduli/verifica.js";
import { fs, terreno } from "../supporto/aiuti.mjs";
import { ANALITICI } from "./casi-analitici.mjs";
import { ACADS, conEsito, fileCaso, nomeCaso } from "./casi-acads.mjs";
import { EM, EM_INDEFINITO } from "./casi-em1110.mjs";
import { FK } from "./casi-pubblicati.mjs";
import { WR, KC, pendioLoukidis } from "./casi-sisma-fessura.mjs";

function progetto(nome, sezione, superficie, nConci = 50) {
  const p = nuovoDocumento();
  p.nome = nome; p.opera = "naturale"; p.statoPendio = "prima_rottura"; p.calcolo.nConci = nConci;
  p.sezione = { ...p.sezione, ...sezione, falda: sezione.falda ?? p.sezione.falda, strati: sezione.strati.map((t) => ({ ...nuovoStrato(t.id), ...t })) };
  p.superficie = { ...p.superficie, ...superficie };
  return p;
}
/** Valori dell'app per un caso in forma chiusa, 200 conci: [[metodo, valore]]. */
export function valoreAnalitico(c) {
  if (c.tipo === "kc") return [["bishop", coefficienteCritico(progetto(c.nome, c.sezione, c.superficie, 200)).kc]];
  if (c.tipo === "forze") { const r = fs(c.sezione, c.superficie, "spencer", {}, 200); return [["equilibrio delle forze", fsForze(r.g, forze(r.z, r.g, {}), 0, 1)]]; }
  return c.metodi.map((m) => [m, fs(c.sezione, c.superficie, m, {}, 200).fs]);
}
const RAD = Math.PI / 180, slug = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const INDEFINITI = [
  { id: "indefinito-asciutto", nome: "Pendio indefinito asciutto, c′ = 0", beta: 22, z: 3, hw: 0, terreno: terreno({ c: 0, phi: 32, gamma: 18, gammaSat: 20 }), dati: "φ′ 32°, β 22°, z 3 m", atteso: Math.tan(32 * RAD) / Math.tan(22 * RAD) },
  { id: "indefinito-falda", nome: "Pendio indefinito, falda al piano campagna", beta: 14, z: 3, hw: 3, terreno: terreno({ c: 0, phi: 32, gamma: 18, gammaSat: 20 }), dati: "φ′ 32°, β 14°, γsat 20, z = h_w = 3 m", atteso: (20 - 9.81) / 20 * Math.tan(32 * RAD) / Math.tan(14 * RAD) },
  { id: "indefinito-cu", nome: "Pendio indefinito, c_u", beta: 20, z: 5, hw: 0, terreno: terreno({ resistenza: "totali", c: null, phi: null, cu: 35, gamma: 19, gammaSat: 19 }), dati: "c_u 35 kPa, γ 19, β 20°, z 5 m", atteso: 35 / (19 * 5 * Math.sin(20 * RAD) * Math.cos(20 * RAD)) },
];
const indefinito = (nome, c) => { const s = { profilo: [{ x: 0, y: 20 }, { x: 20, y: 20 }, { x: 40, y: 10 }, { x: 60, y: 10 }], strati: [{ ...c.terreno, id: "1" }] };
  const p = progetto(nome, s, { tipo: "ricerca" }); p.pendioIndefinito = { beta: c.beta, z: c.z, hw: c.hw ?? 0, terreno: "1" }; return p; };

/** Ogni caso: { file, nome, dati, dove, atteso, tol, esito fisso o null, testo, valore(p) }. */
export const FILE_PROVA = [
  ...ANALITICI.filter((c) => c.tipo !== "forze").map((c) => ({ file: c.id, gruppo: "Forma chiusa", nome: c.nome, dati: c.dati, atteso: c.atteso, tol: 0.001, metodo: c.metodi.at(-1), kc: c.tipo === "kc", p: progetto(c.nome, c.sezione, c.superficie, 200) })),
  ...INDEFINITI.map((c) => ({ file: c.id, gruppo: "Forma chiusa", nome: c.nome, dati: c.dati, atteso: c.atteso, tol: 1e-6, metodo: "indefinito", p: indefinito(c.nome, c) })),
  ...EM.map((c) => ({ file: "em-" + slug(c.nome.split("(")[0]) + (/\(([A-Z]-\d+)\)/.exec(c.nome) ? "-" + /\(([A-Z]-\d+)\)/.exec(c.nome)[1].toLowerCase() : ""), gruppo: "EM 1110-2-1902", nome: c.nome, dati: "", atteso: c.fs, tol: 0.02, metodo: c.metodo, p: progetto("EM 1110-2-1902 – " + c.nome, c.sezione, { ...c.sup, metodo: c.metodo }) })),
  ...EM_INDEFINITO.map((c) => ({ file: "em-" + slug(c.nome.split("(")[0]), gruppo: "EM 1110-2-1902", nome: c.nome, dati: "", atteso: c.fs, tol: 0.02, metodo: "indefinito", p: indefinito("EM 1110-2-1902 – " + c.nome, c) })),
  ...WR.map((c) => ({ file: "wright-roecker-" + slug(c.nome.split(",")[0]), gruppo: "Wright e Roecker (1984)", nome: "Esempio B, " + c.nome.split(",")[0].toLowerCase(), dati: "H 25 ft, 3:1, c 1000 psf, φ 10°, γ 125 pcf", atteso: c.fs, tol: 0.02, metodo: "spencer", p: progetto("Wright e Roecker, es. B – " + c.nome, c.sezione, { ...c.sup, metodo: "spencer" }) })),
  ...KC.map((c) => ({ file: "loukidis-kc-ru-" + String(c.ru).replace(".", ""), gruppo: "Loukidis et al. (2003)", nome: "Esempio 1, k_c, r_u " + String(c.ru).replace(".", ","), dati: "H 25 m, 3:1, c′ 25 kPa, φ′ 30°, γ 20; critica cercata", atteso: c.bishop, tol: 0.02, metodo: "bishop", kc: true, p: progetto("Loukidis et al., es. 1 – k_c, r_u " + String(c.ru).replace(".", ","), pendioLoukidis(c.ru), { tipo: "ricerca" }) })),
  ...FK.map((c) => ({ file: "fredlund-krahn-" + c.caso, gruppo: "Fredlund e Krahn (1977)", nome: "Caso " + c.caso + (c.incerto ? ", strato debole (spessore 1 ft)" : ""), dati: "H 40 ft, 2:1, c′ 600 psf, φ′ 20°, γ 120 pcf" + (c.incerto ? "; strato debole c′ 0, φ′ 10°" : ""), atteso: c.spencer, tol: 0.01, metodo: "spencer",
    informativo: c.incerto ? "spessore dello strato debole non quotato nell'articolo" : null, p: progetto("Fredlund e Krahn (1977), caso " + c.caso, c.incerto ? c.sezioni[1] : c.sezione, { ...c.sup, metodo: "spencer" }) })),
].map((c) => ({ ...c, file: c.file + ".slopesite.json", testo: serializza(c.p) + "\n" }))
  .concat(ACADS.map((c) => ({ file: nomeCaso(c), gruppo: "ACADS", testo: fileCaso(c), acads: c, conEsito: conEsito(c) })));

/** Valore letto riaprendo il progetto: { v, errori }. */
export function valoreFile(c, p) {
  if (c.kc) { const r = coefficienteCritico(p); return { v: r.kc, errori: r.errori }; }
  if (c.metodo === "indefinito") { const r = calcolaIndefinito(p, "statica"); return { v: r.fs, errori: r.errori }; }
  const r = calcolaCondizione(p, "statica"); return { v: r.metodi?.[c.metodo]?.fs ?? null, errori: r.errori };
}
