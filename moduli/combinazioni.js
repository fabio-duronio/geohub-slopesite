// GeoHub-SlopeSite — FS minimo tra le combinazioni dei sovraccarichi sui cerchi (Bishop), senza provarle tutte.
// Copyright (C) 2026 Fabio Duronio — AGPL-3.0 con i termini aggiuntivi del file NOTICE.
//
// Per un FS di prova F l'equazione di Bishop è G(F) = ΣR_i(F) − F·M = 0, e ogni termine dipende solo dai carichi sul concio i.
// A parità di F il coefficiente che rende minimo G si sceglie quindi per ogni carico separatamente (per gruppo, se due carichi
// stanno sullo stesso concio). Si ripete con il nuovo FS finché la scelta non cambia: allora G(F) ≥ 0 per tutte le
// combinazioni e nessuna ha FS minore. Stesso risultato della prova completa (test/combinazioni.test.mjs); dove le
// condizioni non valgono si torna a provarle tutte. Per k_c vale lo stesso con F = 1 e k_h incognito.
import { M_ALFA_MIN } from "./costanti.js";

const chiave = (kv, c) => kv + "|" + c.join(";"), memoria = new WeakMap();

/** Riconosce un elenco di azioni che è il prodotto segni di k_v × alternative di ogni carico; altrimenti null. */
function struttura(azioni) {
  if (memoria.has(azioni)) return memoria.get(azioni);
  const a0 = azioni[0], n = a0?.carichi?.length ?? 0;
  let s = null;
  if (n && azioni.every((a) => a.carichi?.length === n && ["kh", "gPhi", "gC", "gCu", "deltaU", "riduzioneCu"].every((k) => a[k] === a0[k]))) {
    const kv = [...new Set(azioni.map((a) => a.kv ?? 0))], alt = a0.carichi.map((_, j) => [...new Set(azioni.map((a) => a.carichi[j]))]);
    const indice = new Map(azioni.map((a, i) => [chiave(a.kv ?? 0, a.carichi), i]));
    if (indice.size === azioni.length && azioni.length === kv.length * alt.reduce((x, v) => x * v.length, 1)) s = { kv, alt, indice };
  }
  memoria.set(azioni, s);
  return s;
}

/** Gruppi di carichi che agiscono sulla superficie, uniti se hanno un concio in comune: [{ carichi, conci, scelte }]. */
function gruppi(g, alt) {
  let out = [];
  g.conci.forEach((c, i) => {
    const qui = []; c.carico.forEach((v, j) => { if (v !== 0) qui.push(j); });
    if (!qui.length) return;
    const uniti = out.filter((x) => qui.some((j) => x.carichi.includes(j)));
    out = out.filter((x) => !uniti.includes(x));
    out.push({ carichi: [...new Set([...uniti.flatMap((x) => x.carichi), ...qui])], conci: [...uniti.flatMap((x) => x.conci), i] });
  });
  for (const x of out) x.scelte = x.carichi.reduce((s, j) => s.flatMap((v) => alt[j].map((a) => [...v, a])), [[]]);
  return out;
}

/** Contributo dei conci di un gruppo: { G = R − F·M, M }. f è una qualsiasi delle azioni: servono solo cl, t e ul. */
function contributo(sup, g, f, x, scelta, F, kh, kv) {
  let G = 0, MM = 0;
  for (const i of x.conci) {
    const c = g.conci[i];
    let q = 0; x.carichi.forEach((j, h) => { q += c.carico[j] * scelta[h]; });
    const V = (c.W + q) * (1 + kv) + c.Vw, M = V * (sup.xc - c.xm) + kh * (c.W * (sup.yc - c.yG) + q * (sup.yc - c.top)) + c.Hw * (sup.yc - c.top);
    const N = (V - f.ul[i] * c.cos - f.cl[i] * c.sin / F) / (c.cos + c.sin * f.t[i] / F);
    G += (f.cl[i] + (N > 0 ? N * f.t[i] : 0)) * Math.hypot(sup.xc - c.xm, sup.yc - c.yb) - F * M; MM += M;
  }
  return { G, M: MM };
}

/** Per ogni gruppo la scelta che rende minima la funzione; cambia solo se il guadagno supera l'arrotondamento. */
function migliori(gg, coeff, valore) {
  const nuovi = [...coeff];
  for (const x of gg) {
    const ora = x.carichi.map((j) => coeff[j]), v0 = valore(x, ora);
    let m = v0 - 1e-10 * Math.abs(v0), scelta = null;
    for (const s of x.scelte) { const v = valore(x, s); if (v < m) { m = v; scelta = s; } }
    if (scelta) x.carichi.forEach((j, h) => { nuovi[j] = scelta[h]; });
  }
  return nuovi;
}
const uguali = (a, b) => a.every((v, i) => v === b[i]);

/** FS minimo di Bishop: { ...risultato, azione } come la prova completa; undefined se va fatta la prova completa. */
export function minimoBishop(sup, g, azioni, calcola) {
  const s = struttura(azioni);
  if (!s) return undefined;
  const gg = gruppi(g, s.alt), kh = azioni[0].kh ?? 0;
  let m = null, stabile = null;
  for (const kv of s.kv) {
    const prova = (c) => { const i = s.indice.get(chiave(kv, c)), { r, f } = calcola(azioni[i]); return { r, f, i }; };
    let coeff = s.alt.map((a) => a[0]), x = prova(coeff);
    if (x.r.motivo === "momento motore non positivo") { // si parte dalla combinazione con il momento motore maggiore
      coeff = migliori(gg, coeff, (y, v) => -contributo(sup, g, x.f, y, v, 1, kh, kv).M);
      const y = prova(coeff);
      if (y.r.motivo === "momento motore non positivo") { stabile ??= { ...x.r, azione: x.i }; continue; }
      x = y;
    }
    for (let k = 0; ; k++) {
      if (x.r.motivo === "m_alfa") return { ...x.r, azione: x.i }; // una combinazione non valida scarta la superficie
      if (x.r.fs === null || k > 30) return undefined;
      const F = x.r.fs, nuovi = migliori(gg, coeff, (y, v) => contributo(sup, g, x.f, y, v, F, kh, kv).G);
      if (uguali(nuovi, coeff)) break;
      coeff = nuovi; x = prova(coeff);
    }
    // Dove la base scende m_α = cosα + sinα·tanφ/F cala al crescere di F: se cosα < 0,2 si controlla anche il FS massimo
    if (g.conci.some((c, i) => x.f.t[i] > 0 && c.cos < M_ALFA_MIN)) {
      let cM = coeff, y = x;
      for (let k = 0; ; k++) {
        const F = y.r.fs, nuovi = migliori(gg, cM, (w, v) => -contributo(sup, g, x.f, w, v, F, kh, kv).G);
        if (uguali(nuovi, cM)) break;
        cM = nuovi; y = prova(cM);
        if (y.r.motivo === "m_alfa") return { ...y.r, azione: y.i };
        if (y.r.fs === null || k > 30) return undefined;
      }
    }
    if (!m || x.r.fs < m.fs) m = { ...x.r, azione: x.i };
  }
  return m ?? stabile;
}

/** k_c minimo tra le combinazioni; undefined se va fatta la prova completa. calcola(coeff) → { kc, trazione, f }. */
export function minimoKc(sup, g, comb, calcola) {
  const s = struttura(comb.azioni);
  if (!s || g.conci.some((c) => c.top >= sup.yc && c.carico.some((v) => v !== 0))) return undefined;
  const gg = gruppi(g, s.alt);
  let coeff = s.alt.map((a) => a[0]), x = calcola(coeff);
  for (let k = 0; ; k++) {
    if (x.kc === null) return x.motivo === "m_alfa" ? x : undefined;
    if (k > 30) return undefined;
    const nuovi = migliori(gg, coeff, (y, v) => contributo(sup, g, x.f, y, v, 1, x.kc, 0).G);
    if (uguali(nuovi, coeff)) return x;
    coeff = nuovi; x = calcola(coeff);
  }
}
