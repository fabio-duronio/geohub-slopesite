// GeoHub-SlopeSite — tabelle dei risultati, usate a video e in stampa.
// Copyright (C) 2026 Fabio Duronio — AGPL-3.0 con i termini aggiuntivi del file NOTICE.
// Regola: avvisi, errori e «nessun esito» restituiti dal motore si mostrano sempre.
import { raggruppaAvvisi } from "./avvisi.js";
import { el, tabella, num, numFS, cifre } from "./dom.js";
import { CONDIZIONI } from "../moduli/norma.js";
import { MOTIVI } from "../moduli/ricerca.js";

export const METODI_NOMI = Object.freeze({ fellenius: "Fellenius (solo confronto)", bishop: "Bishop semplificato", spencer: "Spencer", indefinito: "pendio indefinito" });
const MOTIVI_NOMI = { m_alfa: "m_α < 0,2" };
export const ORDINE = Object.keys(CONDIZIONI);

export function esitoTesto(r) {
  if (r.fs === null || r.fs === undefined) return "non calcolata";
  if (r.esito) return "verifica " + r.esito;
  return "nessun esito";
}
export const motivoEsito = (r) => (r.fs === null || r.fs === undefined ? (r.errori ?? []).join(" · ") : r.esito ? "" : r.motivoBlocco || r.motivoSoglia || "");

export function descriviSuperficie(s) {
  if (!s) return "—";
  const estremi = `ingresso x = ${num(s.xIngresso)} m, uscita x = ${num(s.xUscita)} m`;
  return s.tipo === "cerchio" ? `cerchio: centro (${num(s.xc)}; ${num(s.yc)}), R = ${num(s.R)} m; ${estremi}`
    : `poligonale di ${s.punti.length} punti; ${estremi}`;
}

/** Avvisi, errori e note di un risultato. */
export function messaggi(r, conNote = true) {
  const lista = (cls, voci) => (voci?.length ? el("ul", { class: cls }, ...voci.map((t) => el("li", {}, t))) : null);
  return [lista("errori", r.errori), lista("avvisi", r.avvisi), conNote ? lista("note", r.note) : null].filter(Boolean);
}

/** Quadro unico delle condizioni affiancate. */
export function quadro(q) {
  const gruppi = raggruppaAvvisi(q);
  const riga = (t, f, cls) => el("tr", cls ? { class: cls } : {}, el("th", {}, t), ...q.map((r) => el("td", { "data-cond": r.condizione }, ...[f(r)].flat())));
  const segno = (r, i) => (r.sisma ? (r.perSegno ? (r.perSegno[i].fs === null ? "non calcolato" : numFS(r.perSegno[i].fs)) : "—") : "—");
  const tab = el("table", { class: "quadro" },
    el("thead", {}, el("tr", {}, el("th", {}, ""), ...q.map((r) => el("th", {}, r.nome)))),
    el("tbody", {},
      riga("FS", (r) => el("strong", { class: "fs" }, numFS(r.fs))),
      riga("FS con +k_v", (r) => segno(r, 0)),
      riga("FS con −k_v", (r) => segno(r, 1)),
      riga("FS richiesto", (r) => (r.soglia === null ? "non definito" : cifre(r.soglia, 2))),
      riga("Esito", (r) => [el("span", { class: "esito " + (r.esito === "soddisfatta" ? "si" : r.esito ? "no" : "nd") }, esitoTesto(r)),
        el("span", { class: "motivo" }, motivoEsito(r))], "r-esito"),
      riga("Riferimento", (r) => (r.esito || r.soglia !== null ? r.motivoSoglia ?? "—" : "—")),
      riga("Metodo", (r) => (r.metodo ? METODI_NOMI[r.metodo] : "—")),
      riga("k_h / k_v", (r) => (r.sisma?.kh != null ? `${num(r.sisma.kh, 4)} / ±${num(r.sisma.kv, 4)}` : "—")),
      riga("a_max (g) / β_s", (r) => (r.sisma?.amax != null ? `${num(r.sisma.amax, 3)} / ${cifre(r.sisma.beta, 2)}` : "—")),
      riga("Errori e avvisi", (r) => {
        const m = messaggi({ errori: r.errori }, false), n = gruppi.rimandi[r.condizione];
        if (n.length) m.push(el("span", { class: "rimando" }, (n.length === 1 ? "avviso " : "avvisi ") + n.join(", ")));
        return m.length ? m : "nessuno";
      })));
  if (!gruppi.elenco.length) return tab;
  return el("div", { class: "quadro-avvisi" }, tab,
    el("ol", { class: "avvisi elenco-avvisi" }, ...gruppi.elenco.map((v) => el("li", { value: v.n }, el("span", { class: "condizioni" }, v.condizioni.join(", ") + ": "), v.testo))));
}
export const NOTA_SEGNI = "I due FS per segno di k_v si riferiscono alla stessa superficie (con la ricerca, la critica della condizione). k_v positivo è verso il basso.";

/** Pendio indefinito: una riga per condizione. */
export function tabellaIndefinito(rr) {
  return tabella("indefinito", ["Condizione", "FS", "FS richiesto", "Esito", "k_h / k_v", "σ / τ / u (kPa)", "Errori e avvisi"], rr.map((r) =>
    [CONDIZIONI[r.condizione], numFS(r.fs), r.soglia == null ? "non definito" : cifre(r.soglia, 2), esitoTesto(r) + (r.fs !== null && motivoEsito(r) ? ": " + motivoEsito(r) : ""),
      r.azione?.kh ? `${num(r.azione.kh, 4)} / ${num(r.azione.kv, 4)}` : "—", r.fs === null ? "—" : `${num(r.sigma, 1)} / ${num(r.tau, 1)} / ${num(r.u, 1)}`,
      [...(r.errori ?? []), ...(r.avvisi ?? [])].join(" · ")]));
}
export const kcIndefinito = (rr) => { const r = rr.find((x) => x.fs !== null); return !r ? null : r.kc === null ? "k_c non definito: FS statico minore di 1 con valori caratteristici." : `k_c = ${num(r.kc, 4)} (FS = 1, k_v = 0, valori caratteristici, senza Δu né riduzione di c_u).`; };
export const testoKc = (k) => `k_c = ${num(k.kc, 4)} (FS = 1, k_v = 0, valori caratteristici; carichi variabili con ψ₂). ${descriviSuperficie(k.superficie)}`;

export function tabellaMetodi(r) {
  return tabella("metodi", ["Metodo", "FS", "λ", "D minimo", "Note"], Object.entries(r.metodi ?? {}).map(([m, v]) =>
    [METODI_NOMI[m] + (m === r.metodo ? " – di riferimento" : ""), v.fs === null ? "nessun FS" : numFS(v.fs), v.lambda === null ? "—" : num(v.lambda, 3), v.denominatoreMin == null ? "—" : num(v.denominatoreMin, 2), v.motivo ?? ""]));
}

export function tabellaScartate(c) {
  if (!c) return null;
  return el("div", { class: "scartate" },
    el("p", {}, `Superfici provate: ${c.provate}; valide: ${c.valide}; scartate: ${c.scartate}.`),
    tabella("conteggi", ["Motivo dello scarto", "Numero"], MOTIVI.map((m) => [MOTIVI_NOMI[m] ?? m, String(c.perMotivo[m])])));
}

const INTESTAZIONI = ["n", "x (m)", "b (m)", "h (m)", "α (°)", "l (m)", "terreno", "W (kN/m)", "V (kN/m)", "H (kN/m)", "u (kPa)", "N′ (kN/m)", "c·l (kN/m)", "tan φ", "T res (kN/m)", "E monte", "E valle"];
export function tabellaConci(conci, nomeTerreno, scelto) {
  const t = tabella("conci", INTESTAZIONI, conci.map((c) => [String(c.n), num(c.x), num(c.b), num(c.h), num(c.alfa, 1), num(c.l), nomeTerreno(c.terreno),
    num(c.W, 1), num(c.V, 1), num(c.H, 1), num(c.u, 1), num(c.Nefficace, 1), num(c.cl, 1), num(c.tanPhi, 3), num(c.Tresistente, 1), num(c.Emonte, 1), num(c.Evalle, 1)]));
  [...t.tBodies[0].rows].forEach((tr, i) => { tr.dataset.concio = i; if (i === scelto) tr.className = "scelto"; });
  return t;
}

export const PARAMETRI_SENS = Object.freeze({ c: "c′ e c_u (%)", phi: "φ′ (°)", falda: "quota della falda (m)", ru: "r_u" });
export function tabellaSensibilita(s) {
  return tabella("sensibilita", ["Parametro variato", "Variazione", "FS", "Errori e avvisi"], s.punti.map((v) =>
    [PARAMETRI_SENS[v.parametro], (v.valore > 0 ? "+" : "") + num(v.valore, v.parametro === "ru" ? 2 : 1), v.fs === null ? "nessun FS" : numFS(v.fs), [...v.errori, ...v.avvisi].join(" · ")]));
}
