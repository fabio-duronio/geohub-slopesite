// GeoHub-SlopeSite — disposizione dell'interfaccia: schede, campo a cui porta un errore, obbligatori mancanti
// nella riga del terreno, tinta degli strati senza natura. Solo funzioni pure: nessun calcolo.
// Copyright (C) 2026 Fabio Duronio — AGPL-3.0 con i termini aggiuntivi del file NOTICE.
import { retinoStrato } from "../modello/retini.js";
import { numero } from "../moduli/costanti.js";

export const SCHEDE = Object.freeze([["verifica", "Verifica"], ["geometria", "Geometria"], ["terreni", "Terreni"],
  ["acqua", "Acqua e carichi"], ["sisma", "Sisma e FS minimi"], ["ricerca", "Ricerca"]]);

/** Campi del terreno che stanno nella parte apribile della riga. */
export const DETTAGLI = Object.freeze(["natura", "genesi", "retino", "parametri", "ru", "base"]);
export const NOMI_CAMPI = Object.freeze({ resistenza: "tipo di resistenza", gamma: "γ", gammaSat: "γsat", c: "c′", phi: "φ′", cu: "c_u", ru: "r_u",
  parametri: "picco, post-picco o residui", base: "linea di base" });

/** Obbligatori non ancora inseriti di un terreno. opz = { ultimo, ru: falda con coefficiente r_u }. */
export function mancanti(t, { ultimo, ru }) {
  const m = [], se = (vuoto, k) => vuoto && m.push(k), vuoto = (k) => t[k] === null || t[k] === undefined || t[k] === "";
  se(!t.resistenza, "resistenza"); se(vuoto("gamma"), "gamma"); se(vuoto("gammaSat"), "gammaSat");
  if (t.resistenza === "efficaci") { se(vuoto("c"), "c"); se(vuoto("phi"), "phi"); }
  if (t.resistenza === "totali") se(vuoto("cu"), "cu");
  if (ru && t.resistenza !== "totali") se(vuoto("ru"), "ru");
  se(!t.parametri, "parametri");
  if (!ultimo) se(!t.base || t.base.length < 2, "base");
  return m;
}

export const TINTE = Object.freeze(["#efe3c4", "#d5e2ee", "#dce8cf", "#efdad4", "#e3dcee", "#d2e9e5", "#e9e6d6", "#dedede"]);
/** Tinta di fondo dello strato i quando manca la natura e non c'è un retino scelto; altrimenti null. */
export const tinta = (t, i) => (String(t.natura ?? "").trim() || retinoStrato(t).retino ? null : TINTE[i % TINTE.length]);

/** Terreno nominato da un errore: l'etichetta è quella di validaProgetto (nome, altrimenti identificativo). */
function terrenoErrore(testo, strati) {
  let trovato = null;
  strati.forEach((t, i) => {
    const n = "Terreno " + (t.nome || t.id || i + 1);
    for (const coda of [": ", ", linea di base: "]) if (testo.startsWith(n + coda) && (!trovato || n.length > trovato.lungo))
      trovato = { i, t, lungo: n.length, resto: testo.slice(n.length + coda.length), base: coda !== ": " };
  });
  return trovato;
}

function campoTerreno({ t, resto, base }) {
  if (base || resto.includes("linea di base")) return "base";
  if (resto.startsWith("identificativo")) return "nome";
  if (resto.startsWith("γ e γsat")) return numero(t.gamma) && t.gamma > 0 ? "gammaSat" : "gamma";
  if (resto.startsWith("γsat")) return "gammaSat";
  if (resto.startsWith("c′ e φ′")) return numero(t.c) && t.c >= 0 ? "phi" : "c";
  if (resto.startsWith("resistenza nulla")) return "c";
  if (resto.startsWith("indicare se i parametri")) return "parametri";
  if (resto.startsWith("r_u")) return "ru";
  if (resto.startsWith("c_u")) return "cu";
  return "resistenza";
}

const meta = (o, chiave, a, b) => (o?.[chiave]?.[a] === null || o?.[chiave]?.[a] === undefined ? a : b);

/** Destinazione di un errore dei Controlli: { scheda, campo, terreno?, carico? }, oppure null se non riconosciuto. */
export function campoErrore(testo, p) {
  const s = p.sezione ?? {}, a = (scheda, campo) => ({ scheda, campo }), inizia = (x) => testo.startsWith(x);
  if (inizia("Terreno ")) { const t = terrenoErrore(testo, s.strati ?? []); return t ? { scheda: "terreni", terreno: t.i, campo: campoTerreno(t) } : null; }
  if (inizia("Sovraccarico ")) {
    const i = (s.sovraccarichi ?? []).findIndex((q, k) => inizia("Sovraccarico " + (q.nome || k + 1) + ": "));
    if (i < 0) return null;
    return { scheda: "acqua", carico: i, campo: testo.endsWith("estremi da inserire") ? (numero(s.sovraccarichi[i].x1) ? "x2" : "x1") : testo.includes("kPa") ? "q" : "tipo" };
  }
  if (inizia("Scegliere il tipo di verifica") || inizia("Tipo di opera")) return a("verifica", "opera");
  if (inizia("Indicare lo stato del pendio")) return a("verifica", "stato");
  if (inizia("Profilo") || inizia("Acqua libera a valle: i tratti sommersi")) return a("geometria", "profilo");
  if (inizia("Estremi del profilo")) return a("geometria", "verso");
  if (inizia("Inserire almeno un terreno")) return a("terreni", "agg-terreno");
  if (inizia("Falda:") || inizia("Acqua libera a valle: serve")) return a("acqua", "falda-tipo");
  if (inizia("Linea piezometrica") || inizia("La linea piezometrica")) return a("acqua", "falda");
  if (inizia("Acqua libera a valle")) return a("acqua", "quota-acqua");
  if (inizia("Fessura")) return a("acqua", "fessura-z");
  if (inizia("Troppi sovraccarichi")) return { scheda: "acqua", carico: 0, campo: "tipo" };
  if (inizia("Numero di conci")) return a("ricerca", "conci");
  if (inizia("Superficie assegnata")) return a("ricerca", "xc");
  if (inizia("Superficie poligonale")) return a("ricerca", "poligonale");
  if (inizia("Superficie:")) return a("ricerca", "sup-tipo");
  if (inizia("Spessore minimo")) return a("ricerca", "spessoreMin");
  const o = p.superficie?.opzioni;
  if (inizia("Zona di ingresso")) return a("ricerca", testo.includes("fuori") ? "zonaIngresso-x1" : "zonaIngresso-" + meta(o, "zonaIngresso", "x1", "x2"));
  if (inizia("Zona di uscita")) return a("ricerca", testo.includes("fuori") ? "zonaUscita-x1" : "zonaUscita-" + meta(o, "zonaUscita", "x1", "x2"));
  if (inizia("Punto di passaggio")) return a("ricerca", "passaggio-" + meta(o, "passaggio", "x", "y"));
  let m = testo.match(/^a_g SLD \(/); if (m) return a("sisma", "SLD-ag");
  m = testo.match(/^a_(g|max) (SLV|SLD)/); if (m) return a("sisma", m[2] + (m[1] === "g" ? "-ag" : "-amax"));
  return null;
}
