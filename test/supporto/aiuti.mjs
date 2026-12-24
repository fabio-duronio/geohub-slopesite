// Aiuti dei test: calcolo diretto su una superficie assegnata, senza passare dalle regole normative.
import { preparaSezione, tagliaSuperficie } from "../../moduli/geometria.js";
import { creaConci } from "../../moduli/conci.js";
import { forze } from "../../moduli/azioni.js";
import { METODI, minimo } from "../../moduli/verifica.js";
import { cercaCritica } from "../../moduli/ricerca.js";
import { nuovoProgetto } from "../../modello/progetto.js";

export const terreno = (o) => ({ id: "1", nome: "", base: null, gamma: 20, gammaSat: 20, resistenza: "efficaci", parametri: "picco", c: 0, phi: 30, cu: null, ru: null, ...o });
export function fs(sezione, superficie, metodo, azione = {}, n = 50) {
  const z = preparaSezione(sezione), t = tagliaSuperficie(z, superficie);
  if (t.motivo) throw new Error(t.motivo);
  const g = creaConci(z, t.sup, n);
  if (g.motivo) throw new Error(g.motivo);
  return { ...METODI[metodo](t.sup, g, forze(z, g, azione)), g, sup: t.sup, z };
}
export function critica(sezione, azione = {}, opz = {}) {
  const z = preparaSezione(sezione);
  return { z, ...cercaCritica(z, (s, g) => minimo(z, s, g, [azione], "bishop"), opz) };
}
/** FS di un caso con la sua superficie (ricerca con Bishop oppure assegnata), valori caratteristici, k_v = 0. */
export function fsCaso(c) {
  const az = { kh: c.kh ?? 0 };
  return c.superficie.tipo === "ricerca" ? critica(c.sezione, az, c.superficie.opzioni).critica.fs : fs(c.sezione, c.superficie, c.metodo ?? "bishop", az).fs;
}
/** Progetto valido di partenza: pendio 1:2 alto 10 m, un terreno. */
export function progettoBase(opera = "scavo_rilevato") {
  const p = nuovoProgetto();
  p.opera = opera; p.statoPendio = opera === "naturale" ? "prima_rottura" : null;
  p.sezione.profilo = [{ x: 0, y: 20 }, { x: 20, y: 20 }, { x: 40, y: 10 }, { x: 60, y: 10 }];
  p.sezione.strati = [terreno({ c: 10, phi: 25, gamma: 19, gammaSat: 20 })];
  p.superficie = { tipo: "cerchio", xc: 34, yc: 32, R: 23 };
  return p;
}
/** k_h che porta FS a 1 (bisezione), e cerchio critico di Bishop a quel valore nelle coordinate della sezione. */
const bisezione = (f) => { let a = 0, b = 0.8; for (let i = 0; i < 14; i++) { const k = (a + b) / 2; if (f(k) > 1) a = k; else b = k; } return (a + b) / 2; };
export function kCritico(sezione) {
  const bishop = bisezione((k) => critica(sezione, { kh: k }).critica.fs);
  const { z, critica: c } = critica(sezione, { kh: bishop }), sup = { tipo: "cerchio", xc: z.k * c.sup.xc, yc: c.sup.yc, R: c.sup.R };
  return { bishop, spencer: bisezione((k) => fs(sezione, sup, "spencer", { kh: k }).fs), sup };
}
