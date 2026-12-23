// GeoHub-SlopeSite — modifica del modello per punti: linee modificabili, spostamento con vincoli e passo, aggiunta ed
// eliminazione, tratti in cui una base esce dal terreno, cronologia di Annulla e Ripeti. Solo funzioni pure: nessun calcolo.
// Copyright (C) 2026 Fabio Duronio — AGPL-3.0 con i termini aggiuntivi del file NOTICE.
import { yAt, incontri } from "../moduli/geometria.js";
import { numero } from "../moduli/costanti.js";

/** Linee modificabili: profilo, basi (tutti i terreni tranne l'ultimo), linea piezometrica. */
export function linee(p) {
  const s = p.sezione, out = [{ id: "profilo", nome: "Profilo del terreno", profilo: true, obj: s, k: "profilo" }];
  s.strati.forEach((t, i) => { if (i < s.strati.length - 1) out.push({ id: "base:" + t.id, nome: `Base strato ${i + 1}${t.nome ? " – " + t.nome : ""}`, profilo: false, obj: t, k: "base" }); });
  if (s.falda.tipo === "linea") out.push({ id: "falda", nome: "Linea piezometrica", profilo: false, obj: s.falda, k: "linea" });
  return out.map((l) => ({ ...l, punti: l.obj[l.k] ?? [] }));
}

const pulito = (v) => Math.round(v * 1000) / 1000 || 0;
/** Arrotonda al passo scelto; senza passo (0) al millimetro. */
export const arrotonda = (v, passo) => pulito(passo > 0 ? Math.round(v / passo) * passo : v);
const uguali = (a, b) => Math.abs(a.x - b.x) < 1e-6 && Math.abs(a.y - b.y) < 1e-6;
const DISTACCO = 0.01; // m: distanza minima tra due ascisse dove i tratti verticali non sono ammessi

/**
 * Sposta il punto i. Un punto non supera i vicini; agli estremi si muove solo la quota; i tratti verticali sono ammessi
 * solo nel profilo. Restituisce la stessa spezzata se non cambia nulla.
 */
export function sposta(punti, i, x, y, { profilo, passo }) {
  const q = punti[i], prima = punti[i - 1], dopo = punti[i + 1];
  let nx = q.x;
  if (prima && dopo) {
    const d = profilo ? 0 : passo > 0 ? passo : DISTACCO;
    // un punto già più vicino di così al vicino non viene spinto via
    const min = Math.min(q.x, pulito(prima.x + d)), max = Math.max(q.x, pulito(dopo.x - d));
    nx = Math.min(max, Math.max(min, arrotonda(x, passo)));
  }
  const nuovo = { x: nx, y: arrotonda(y, passo) };
  if (uguali(nuovo, q) || (prima && uguali(nuovo, prima)) || (dopo && uguali(nuovo, dopo))) return punti;
  return punti.map((v, k) => (k === i ? nuovo : v));
}

const inserisci = (punti, i, q) => ({ punti: [...punti.slice(0, i), q, ...punti.slice(i)], i });

/** Nuovo punto sul tratto k, all'ascissa (o, se verticale, alla quota) indicata. null se cadrebbe su un punto esistente. */
export function aggiungiSu(punti, k, x, y, { passo, esatto }) {
  const a = punti[k], b = punti[k + 1];
  let q;
  if (esatto) { // agganciato a un'altra linea: il punto va sul bersaglio
    if (x < a.x - 1e-9 || x > b.x + 1e-9) return null;
    q = { x: pulito(x), y: pulito(y) };
  } else if (Math.abs(b.x - a.x) < 1e-9) q = { x: a.x, y: Math.min(Math.max(a.y, b.y), Math.max(Math.min(a.y, b.y), arrotonda(y, passo))) };
  else {
    const nx = arrotonda(x, passo);
    if (nx <= a.x + 1e-9 || nx >= b.x - 1e-9) return null;
    q = { x: nx, y: arrotonda(a.y + (b.y - a.y) * (nx - a.x) / (b.x - a.x), passo) };
  }
  return uguali(q, a) || uguali(q, b) ? null : inserisci(punti, k + 1, q);
}

/** Aggancio: { x, y } del punto o, in mancanza, della linea più vicina (in pixel) tra le altre linee; null se lontano. */
export function aggancia([px, py], linee, attiva, aSchermo, raggio) {
  let meglio = null, d = raggio;
  const altre = linee.filter((l) => l.id !== attiva && l.punti.every((q) => numero(q.x) && numero(q.y)));
  for (const l of altre) for (const q of l.punti) { const [x, y] = aSchermo(q), r = Math.hypot(x - px, y - py); if (r <= d) { d = r; meglio = { x: q.x, y: q.y }; } }
  if (meglio) return meglio;
  d = raggio;
  for (const l of altre) for (let k = 0; k + 1 < l.punti.length; k++) {
    const a = l.punti[k], b = l.punti[k + 1], [ax, ay] = aSchermo(a), [bx, by] = aSchermo(b), L2 = (bx - ax) ** 2 + (by - ay) ** 2;
    const t = L2 ? Math.min(1, Math.max(0, ((px - ax) * (bx - ax) + (py - ay) * (by - ay)) / L2)) : 0, r = Math.hypot(ax + t * (bx - ax) - px, ay + t * (by - ay) - py);
    if (r <= d) { d = r; meglio = { x: pulito(a.x + t * (b.x - a.x)), y: pulito(a.y + t * (b.y - a.y)) }; }
  }
  return meglio;
}

/** Sposta tutta la linea in verticale di dy (arrotondato al passo). Restituisce la stessa spezzata se non cambia nulla. */
export function trasla(punti, dy, passo) {
  const d = arrotonda(dy, passo);
  return d ? punti.map((q) => ({ x: q.x, y: pulito(q.y + d) })) : punti;
}

/** Linea nuova: aggiunge in coda un punto con ascissa crescente; null altrimenti. */
export function inCoda(punti, x, y, { passo = 0, esatto = false }) {
  const p = esatto ? 0 : passo, q = { x: arrotonda(x, p), y: arrotonda(y, p) };
  return punti.length && q.x <= punti.at(-1).x ? null : [...punti, q];
}

/** «+ punto»: a metà del segmento più lungo. */
export function aggiungiMeta(punti) {
  let k = -1, lungo = 0;
  for (let i = 0; i + 1 < punti.length; i++) { const l = Math.hypot(punti[i + 1].x - punti[i].x, punti[i + 1].y - punti[i].y); if (l > lungo + 1e-9) { k = i; lungo = l; } }
  return k < 0 ? null : inserisci(punti, k + 1, { x: pulito((punti[k].x + punti[k + 1].x) / 2), y: pulito((punti[k].y + punti[k + 1].y) / 2) });
}

export const elimina = (punti, i) => (punti.length <= 2 ? null : punti.filter((_, k) => k !== i));

/** Cosa c'è sotto il puntatore, in pixel: { punto: i }, { segmento: k } oppure null. */
export function vicino(punti, [px, py], aSchermo, raggioPunto, raggioLinea) {
  const s = punti.map(aSchermo);
  let meglio = null, d = raggioPunto;
  s.forEach(([x, y], i) => { const l = Math.hypot(x - px, y - py); if (l <= d) { d = l; meglio = { punto: i }; } });
  if (meglio) return meglio;
  d = raggioLinea;
  for (let k = 0; k + 1 < s.length; k++) {
    const [ax, ay] = s[k], [bx, by] = s[k + 1], L2 = (bx - ax) ** 2 + (by - ay) ** 2;
    const t = L2 ? Math.min(1, Math.max(0, ((px - ax) * (bx - ax) + (py - ay) * (by - ay)) / L2)) : 0;
    const l = Math.hypot(ax + t * (bx - ax) - px, ay + t * (by - ay) - py);
    if (l <= d) { d = l; meglio = { segmento: k }; }
  }
  return meglio;
}

const completa = (pp) => Array.isArray(pp) && pp.length >= 2 && pp.every((q, i) => numero(q.x) && numero(q.y) && (!i || q.x >= pp[i - 1].x));

/** Tratti in cui la base di uno strato sta sopra il terreno: [{ strato, da, a }] (tolleranza 1 cm). */
export function affioramenti(p) {
  const { profilo, strati } = p.sezione, out = [];
  if (!completa(profilo)) return out;
  strati.slice(0, -1).forEach((t, i) => {
    const b = t.base;
    if (!completa(b)) return;
    const da = Math.max(profilo[0].x, b[0].x), a = Math.min(profilo.at(-1).x, b.at(-1).x);
    const xs = [...new Set([da, a, ...profilo.map((q) => q.x), ...b.map((q) => q.x), ...incontri(b, profilo)])].filter((x) => x >= da && x <= a).sort((u, v) => u - v);
    let aperto = null;
    for (let k = 0; k + 1 < xs.length; k++) {
      const m = (xs[k] + xs[k + 1]) / 2;
      if (xs[k + 1] - xs[k] > 1e-6 && yAt(b, m) > yAt(profilo, m) + 0.01) {
        if (aperto && xs[k] - aperto.a < 1e-6) aperto.a = xs[k + 1];
        else out.push((aperto = { strato: i + 1, da: xs[k], a: xs[k + 1] }));
      }
    }
  });
  return out.map((v) => ({ strato: v.strato, da: pulito(v.da), a: pulito(v.a) }));
}

const virgola = (v) => String(Math.round(v * 100) / 100).replace(".", ",");
export const notaAffioramenti = (p) => affioramenti(p).map((v) => `La base dello strato ${v.strato} esce dal terreno da x = ${virgola(v.da)} a x = ${virgola(v.a)}`);

// come JSON.stringify, ma un campo non numerico (NaN) resta diverso da un campo vuoto
const impronta = (d) => JSON.stringify(d, (_, v) => (typeof v === "number" && !Number.isFinite(v) ? "non numerico " + v : v));

/** Stati del documento, uno per azione conclusa. «sospeso»: c'è una modifica non ancora registrabile (testo non valido). */
export class Cronologia {
  constructor(doc, passi = 100) { this.passi = passi; this.stati = [structuredClone(doc)]; this.i = 0; }
  #diverso(doc) { return impronta(doc) !== impronta(this.stati[this.i]); }
  registra(doc) {
    if (!this.#diverso(doc)) return;
    this.stati = [...this.stati.slice(0, this.i + 1), structuredClone(doc)].slice(-(this.passi + 1));
    this.i = this.stati.length - 1;
  }
  puoAnnullare(doc, sospeso = false) { return sospeso || this.i > 0 || this.#diverso(doc); }
  puoRipetere(doc, sospeso = false) { return !sospeso && this.i < this.stati.length - 1 && !this.#diverso(doc); }
  annulla(doc, sospeso = false) {
    if (!this.puoAnnullare(doc, sospeso)) return null;
    if (!sospeso && !this.#diverso(doc)) this.i--;
    return structuredClone(this.stati[this.i]);
  }
  ripeti(doc, sospeso = false) { return this.puoRipetere(doc, sospeso) ? structuredClone(this.stati[++this.i]) : null; }
}
