// GeoHub-SlopeSite — azione sismica pseudostatica (scheda 1.0, §3).
// Copyright (C) 2026 Fabio Duronio — AGPL-3.0 con i termini aggiuntivi del file NOTICE.
//
// Fonti: NTC 2018, §7.11.3.5.2, eq. [7.11.3] k_h = β_s·a_max/g, [7.11.4] k_v = ±0,5·k_h, [7.11.5] a_max = S_S·S_T·a_g,
// Tab. 7.11.I (β_s dei pendii naturali); §7.11.4 (fronti di scavo e rilevati: β_s = 0,38 allo SLV e 0,47 allo SLD);
// Circolare 7/2019, C7.11.3.5 (β_s dei pendii allo SLD non fissato). Accelerazioni in unità di g.
import { numero } from "./costanti.js";
import { scarpata } from "./geometria.js";

/** β_s di Tab. 7.11.I da categoria di sottosuolo e a_g/g; null oltre 0,4 g (nessun valore nella tabella). */
export function betaPendio(categoria, ag) {
  if (!"ABCDE".includes(categoria) || categoria.length !== 1) throw new Error("Categoria di sottosuolo non valida: " + categoria);
  if (!(ag > 0)) throw new Error("a_g deve essere positiva");
  if (ag > 0.4) return null;
  const i = ag > 0.2 ? 0 : ag > 0.1 ? 1 : 2;
  return (categoria === "A" ? [0.30, 0.27, 0.20] : [0.28, 0.24, 0.20])[i];
}
export const BETA_SCAVO = Object.freeze({ SLV: 0.38, SLD: 0.47 });

/** S_T richiesto (§7.11.3.5.1): inclinazione > 15° e altezza > 30 m. */
export const stRichiesto = (inclinazione, altezza) => inclinazione > 15 && altezza > 30;
const motivato = (t) => typeof t === "string" && t.trim().length > 0;

const it = (v, d = 2) => v.toFixed(d).replace(".", ",");
// Soglie di plausibilità: scelte dell'app, non prescrizioni di norma
export const PLAUSIBILI = Object.freeze({ agErrore: 1, agAvviso: 0.5, amaxErrore: 2, rapportoAmax: 3, gradi: 5, altezza: 0.2 });
const SS_MAX = { A: 1, B: 1.2, C: 1.5, D: 1.8, E: 1.6 }; // NTC 2018, Tab. 3.2.IV
const ST_MAX = 1.4;                                      // NTC 2018, Tab. 3.2.V

/** Unità, scambio SLV–SLD, massimi di tabella e coerenza con il profilo. { errori, avvisi } */
export function controlliSisma(s, sezione) {
  const errori = [], avvisi = [], S = PLAUSIBILI;
  for (const sl of ["SLV", "SLD"]) {
    const d = s?.[sl] ?? {};
    if (d.ag > S.agErrore) errori.push("a_g " + sl + " = " + it(d.ag, 3) + " g: valore non plausibile, probabilmente in m/s² (" + it(d.ag, 3) + " m/s² = " + it(d.ag / 9.81, 3) + " g)");
    else if (d.ag > S.agAvviso) avvisi.push("a_g " + sl + " = " + it(d.ag, 3) + " g: valore molto alto, controllare che l'unità sia g e non m/s²");
    if (d.amaxRSL > S.amaxErrore) errori.push("a_max " + sl + " = " + it(d.amaxRSL, 3) + " g: valore non plausibile, probabilmente in m/s² (" + it(d.amaxRSL / 9.81, 3) + " g)");
    else if (d.amaxRSL > S.rapportoAmax * d.ag) avvisi.push("a_max " + sl + " da risposta sismica locale oltre 3 volte a_g: controllare unità e stato limite");
    if (d.amaxRSL == null && s.categoria && d.SS > SS_MAX[s.categoria] + 1e-9) avvisi.push("S_S " + sl + " = " + it(d.SS) + " oltre il massimo della categoria " + s.categoria + " (" + it(SS_MAX[s.categoria]) + "; NTC 2018, Tab. 3.2.IV)");
  }
  const v = s?.SLV?.ag, d = s?.SLD?.ag;
  if (v > 0 && d > v) errori.push("a_g SLD (" + it(d, 3) + " g) maggiore di a_g SLV (" + it(v, 3) + " g): valori scambiati, oppure uno dei due in m/s²");
  if (s?.ST > ST_MAX) avvisi.push("S_T = " + it(s.ST) + " oltre il massimo della Tab. 3.2.V (1,4)");
  const g = (v > 0 || d > 0) && sezione?.profilo?.length > 1 ? scarpata(sezione.profilo, sezione.verso) : null;
  if (g) {
    if (numero(s.inclinazione) && Math.abs(s.inclinazione - g.inclinazione) > S.gradi) avvisi.push("Inclinazione dichiarata per S_T " + it(s.inclinazione, 1) + "°, media della scarpata nel profilo " + it(g.inclinazione, 1) + "°: controllare (può differire se la sezione rappresenta solo parte del versante)");
    if (numero(s.altezza) && Math.abs(s.altezza - g.altezza) > S.altezza * g.altezza) avvisi.push("Altezza dichiarata per S_T " + it(s.altezza, 1) + " m, dislivello nel profilo " + it(g.altezza, 1) + " m: controllare (può differire se la sezione rappresenta solo parte del versante)");
  }
  return { errori, avvisi };
}

/** Azione sismica di uno stato limite. s = progetto.sisma. Restituisce { kh, kv, amax, beta, errori, note }. */
export function azioneSismica(s, opera, sl, geometria = null) {
  const errori = [], note = [], d = s?.[sl] ?? {};
  const fine = (x = {}) => ({ kh: null, kv: null, amax: null, beta: null, errori, note, ...x });
  if (!(d.ag > 0)) { errori.push("a_g " + sl + " non inserita"); return fine(); }
  // S_T serve se lo dicono i dati dichiarati oppure il profilo disegnato
  const daProfilo = geometria ? stRichiesto(geometria.inclinazione, geometria.altezza) : false;
  const serve = stRichiesto(s.inclinazione, s.altezza) || daProfilo;
  const perche = stRichiesto(s.inclinazione, s.altezza) ? "inclinazione > 15° e altezza > 30 m" : "il profilo ha inclinazione media " + it(geometria?.inclinazione ?? 0, 1) + "° e dislivello " + it(geometria?.altezza ?? 0, 1) + " m (oltre 15° e 30 m)";
  let amax;
  if (d.amaxRSL != null) {
    if (!(d.amaxRSL > 0)) { errori.push("a_max da risposta sismica locale non valida"); return fine(); }
    amax = d.amaxRSL; note.push("a_max " + sl + " da analisi di risposta sismica locale");
    if (serve) note.push("Inclinazione > 15° e altezza > 30 m: a_max deve venire da un'analisi bidimensionale o comprendere l'amplificazione topografica (NTC 2018, §7.11.3.5.1)");
  } else {
    const ssMin = s.categoria === "D" ? 0.9 : 1; // NTC 2018, Tab. 3.2.IV
    if (!(d.SS >= ssMin)) errori.push("S_S " + sl + " non inserito o minore di " + String(ssMin).replace(".", ",") + " (NTC 2018, Tab. 3.2.IV)");
    if (!numero(s.inclinazione) || !numero(s.altezza) || s.inclinazione < 0 || s.altezza < 0) errori.push("Inclinazione e altezza del pendio non inserite: servono per S_T");
    if (serve && !(s.ST >= 1)) errori.push("S_T richiesto: " + perche + " (NTC 2018, §7.11.3.5.1)");
    if (serve && s.ST === 1 && !motivato(s.motivazioneST)) errori.push("S_T = 1, ma " + perche + ": ammesso per superfici profonde, motivare");
    if (s.ST != null && !(s.ST >= 1)) errori.push("S_T minore di 1");
    if (errori.length) return fine();
    amax = d.SS * (s.ST ?? 1) * d.ag;
  }
  let beta;
  if (opera === "scavo_rilevato") { beta = BETA_SCAVO[sl]; note.push("β_s = " + String(beta).replace(".", ",") + " (NTC 2018, §7.11.4)"); }
  else {
    if (!s.categoria) { errori.push("Categoria di sottosuolo non scelta: serve per la Tab. 7.11.I"); return fine({ amax }); }
    const agV = s.SLV?.ag, tab = agV > 0 ? betaPendio(s.categoria, agV) : null;
    const slv = tab ?? s.SLV?.beta;
    if (sl === "SLV") {
      if (tab !== null) { beta = tab; note.push("β_s da NTC 2018, Tab. 7.11.I"); }
      else if (!(d.beta > 0 && d.beta <= 1) || !motivato(d.motivazioneBeta)) { errori.push("a_g > 0,4 g: la Tab. 7.11.I non dà valori; inserire β_s (0–1) con motivazione"); return fine({ amax }); }
      else { beta = d.beta; note.push("β_s inserito dall'utente: " + d.motivazioneBeta); }
    } else {
      if (!(slv > 0)) { errori.push("β_s allo SLD: serve prima il valore allo SLV (a_g SLV)"); return fine({ amax }); }
      if (!(d.beta >= slv && d.beta <= 1) || !motivato(d.motivazioneBeta)) {
        errori.push("β_s allo SLD non fissato dalla norma (Circolare 7/2019, C7.11.3.5): inserire un valore tra " + String(slv).replace(".", ",") + " (SLV) e 1, con motivazione");
        return fine({ amax });
      }
      beta = d.beta; note.push("β_s inserito dall'utente: " + d.motivazioneBeta);
    }
  }
  const kh = beta * amax;
  return fine({ kh, kv: 0.5 * kh, amax, beta });
}
