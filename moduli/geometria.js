// GeoHub-SlopeSite — geometria della sezione 2D: profilo, strati come linee di base, falda, specchiatura.
// Copyright (C) 2026 Fabio Duronio — AGPL-3.0 con i termini aggiuntivi del file NOTICE.
//
// Convenzione interna: il pendio scende verso x crescenti (monte a sinistra). Se la sezione scende verso sinistra
// viene specchiata (x → −x) prima del calcolo e i risultati si riportano nelle coordinate dell'utente.
import { EPS } from "./costanti.js";

/** Ordinata di una spezzata con x non decrescenti; lato −1 = limite da sinistra, +1 = da destra (gradini verticali).
 *  Fuori dall'intervallo: null. */
export function yAt(p, x, lato = 1) {
  const n = p.length;
  if (x < p[0].x - EPS || x > p[n - 1].x + EPS) return null;
  if (lato > 0) {
    for (let i = n - 2; i >= 0; i--) if (p[i].x <= x + EPS && p[i + 1].x > p[i].x + EPS)
      return p[i].y + (p[i + 1].y - p[i].y) * Math.min(1, Math.max(0, (x - p[i].x) / (p[i + 1].x - p[i].x)));
  } else {
    for (let i = 0; i < n - 1; i++) if (p[i + 1].x >= x - EPS && p[i + 1].x > p[i].x + EPS)
      return p[i].y + (p[i + 1].y - p[i].y) * Math.min(1, Math.max(0, (x - p[i].x) / (p[i + 1].x - p[i].x)));
  }
  return p[n - 1].y;
}

/** Ascisse d'incontro di due spezzate (tratti non verticali). */
export function incontri(a, b) {
  const out = [];
  for (let i = 0; i < a.length - 1; i++) for (let j = 0; j < b.length - 1; j++) {
    const xl = Math.max(a[i].x, b[j].x), xr = Math.min(a[i + 1].x, b[j + 1].x);
    if (xr - xl <= EPS) continue;
    const f = (p, k, x) => p[k].y + (p[k + 1].y - p[k].y) * (x - p[k].x) / (p[k + 1].x - p[k].x);
    const d1 = f(a, i, xl) - f(b, j, xl), d2 = f(a, i, xr) - f(b, j, xr);
    if (d1 * d2 < 0) out.push(xl + (xr - xl) * d1 / (d1 - d2));
  }
  return out;
}

/** Verso di discesa: "destra", "sinistra" o null se gli estremi hanno la stessa quota (va scelto). */
export function versoAutomatico(profilo) {
  const d = profilo[0].y - profilo[profilo.length - 1].y;
  return Math.abs(d) < 1e-6 ? null : d > 0 ? "destra" : "sinistra";
}

/** Scarpata principale del profilo, dal ciglio al piede: dislivello e inclinazione media tra il 5 % e il 95 % del
 *  dislivello (esclude i tratti quasi piani in testa e al piede). Null se il profilo non scende. */
export function scarpata(profilo, verso) {
  const v = ["destra", "sinistra"].includes(verso) ? verso : versoAutomatico(profilo);
  if (!v) return null;
  const p = v === "sinistra" ? specchia(profilo) : profilo;
  let c = 0; p.forEach((q, i) => { if (q.y >= p[c].y) c = i; });
  let b = c; for (let i = c; i < p.length; i++) if (p[i].y < p[b].y) b = i;
  const H = p[c].y - p[b].y;
  if (!(H > EPS)) return null;
  const xa = (y) => { for (let i = c + 1; i <= b; i++) if (p[i].y <= y) return p[i - 1].x + (p[i].x - p[i - 1].x) * (p[i - 1].y - y) / (p[i - 1].y - p[i].y); return p[b].x; };
  return { altezza: H, inclinazione: Math.atan2(0.9 * H, Math.max(0, xa(p[c].y - 0.95 * H) - xa(p[c].y - 0.05 * H))) * 180 / Math.PI };
}

const specchia = (pp) => pp.map((p) => ({ x: -p.x, y: p.y })).reverse();

/** Sezione pronta per il calcolo, in coordinate interne. Non modifica i dati dell'utente. */
export function preparaSezione(s) {
  const verso = s.verso ?? versoAutomatico(s.profilo);
  if (!verso) throw new Error("Estremi del profilo alla stessa quota: indicare il verso di scivolamento");
  const k = verso === "sinistra" ? -1 : 1;
  const L = (pp) => (pp ? (k < 0 ? specchia(pp) : pp.map((p) => ({ x: +p.x, y: +p.y }))) : null);
  const profilo = L(s.profilo);
  const strati = s.strati.map((t) => ({ ...t, base: L(t.base) }));
  const falda = s.falda?.tipo === "linea" ? L(s.falda.linea) : null;
  const usaRu = s.falda?.tipo === "ru";
  const carichi = (s.sovraccarichi ?? []).map((q) => {
    const a = k * q.x1, b = k * q.x2;
    return { ...q, x1: Math.min(a, b), x2: Math.max(a, b) };
  });
  const quotaAcqua = s.acquaLibera?.quota ?? null;
  // Ascisse in cui un limite di concio è obbligato, indipendenti dalla superficie (C1)
  const fissi = profilo.map((p) => p.x);
  strati.forEach((t, i) => {
    if (!t.base) return;
    fissi.push(...t.base.map((p) => p.x), ...incontri(t.base, profilo));
    for (let j = 0; j < i; j++) if (strati[j].base) fissi.push(...incontri(t.base, strati[j].base));
    if (falda) fissi.push(...incontri(t.base, falda));
  });
  if (falda) fissi.push(...falda.map((p) => p.x), ...incontri(falda, profilo));
  carichi.forEach((q) => fissi.push(q.x1, q.x2));
  if (quotaAcqua !== null) {
    const o = [{ x: profilo[0].x, y: quotaAcqua }, { x: profilo.at(-1).x, y: quotaAcqua }];
    fissi.push(...incontri(o, profilo));
  }
  fissi.sort((a, b) => a - b);
  // Ascissa curvilinea del profilo: individua i punti di ingresso e di uscita anche sui tratti verticali
  const sv = [0];
  for (let i = 1; i < profilo.length; i++)
    sv.push(sv[i - 1] + Math.hypot(profilo[i].x - profilo[i - 1].x, profilo[i].y - profilo[i - 1].y));
  return { profilo, strati, falda, usaRu, carichi, quotaAcqua, fissi, sv, k, verso,
    xmin: profilo[0].x, xmax: profilo.at(-1).x, fessura: s.fessura ?? null };
}

/** Punto del profilo all'ascissa curvilinea s. */
export function puntoProfilo(z, s) {
  const { profilo: p, sv } = z;
  if (s <= 0) return { ...p[0] };
  for (let i = 1; i < p.length; i++) if (s <= sv[i] + EPS) {
    const t = Math.min(1, (s - sv[i - 1]) / (sv[i] - sv[i - 1]));
    return { x: p[i - 1].x + t * (p[i].x - p[i - 1].x), y: p[i - 1].y + t * (p[i].y - p[i - 1].y) };
  }
  return { ...p.at(-1) };
}

/** Ordinata della superficie di scorrimento (cerchio: arco inferiore; poligonale: spezzata). */
export function ySup(sup, x) {
  if (sup.tipo === "cerchio") return sup.yc - Math.sqrt(Math.max(0, sup.R * sup.R - (x - sup.xc) ** 2));
  return yAt(sup.punti, x);
}

/** Taglia una superficie assegnata sul profilo: sceglie il tratto interrato di area maggiore e ne fissa gli estremi xe, xu.
 *  Restituisce { sup, tratti } oppure { motivo }. */
export function tagliaSuperficie(z, assegnata) {
  const p = z.profilo;
  let sup, xs = [];
  if (assegnata.tipo === "cerchio") {
    sup = { tipo: "cerchio", xc: z.k * assegnata.xc, yc: assegnata.yc, R: assegnata.R };
    if (!(sup.R > 0)) return { motivo: "raggio non positivo" };
    for (let i = 0; i < p.length - 1; i++) {
      const dx = p[i + 1].x - p[i].x, dy = p[i + 1].y - p[i].y, fx = p[i].x - sup.xc, fy = p[i].y - sup.yc;
      const A = dx * dx + dy * dy, B = 2 * (fx * dx + fy * dy), C = fx * fx + fy * fy - sup.R * sup.R, D = B * B - 4 * A * C;
      if (A === 0 || D < 0) continue;
      for (const seg of [-1, 1]) {
        const t = (-B + seg * Math.sqrt(D)) / (2 * A);
        if (t < -1e-9 || t > 1 + 1e-9) continue;
        if (p[i].y + t * dy > sup.yc + 1e-9) return { motivo: "il cerchio incontra il profilo sopra la quota del centro (superficie strapiombante)" };
        xs.push(p[i].x + t * dx);
      }
    }
  } else {
    let pp = assegnata.punti.map((q) => ({ x: z.k * q.x, y: q.y }));
    if (z.k < 0) pp.reverse();
    for (let i = 1; i < pp.length; i++) if (pp[i].x - pp[i - 1].x <= EPS) return { motivo: "i punti della poligonale devono avere ascisse distinte e ordinate" };
    sup = { tipo: "poligonale", punti: pp };
    xs = incontri(pp, p);
    // incontri esatti su un vertice della poligonale o del profilo
    for (const q of [...pp, ...p]) for (const lato of [-1, 1]) {
      const a = yAt(pp, q.x), b = yAt(p, q.x, lato);
      if (a !== null && b !== null && Math.abs(a - b) <= 1e-9) xs.push(q.x);
    }
    for (const e of [pp[0], pp.at(-1)]) {
      const y1 = yAt(p, e.x, -1), y2 = yAt(p, e.x, 1);
      if (y1 === null || y2 === null) return { motivo: "superficie fuori dalla sezione" };
      const [lo, hi] = [Math.min(y1, y2), Math.max(y1, y2)];
      if (e.y >= lo - 0.01 && e.y <= hi + 0.01) xs.push(e.x);
      else if (e.y < lo && !xs.length && e === pp.at(-1)) return { motivo: "la poligonale non raggiunge il piano campagna" };
    }
  }
  xs = [...new Set(xs.map((x) => +x.toFixed(9)))].sort((a, b) => a - b);
  // Più tratti interrati: si calcola quello di area maggiore e lo si segnala (tratti > 1), perché ognuno ha il suo FS
  let best = null, tratti = 0;
  const voluti = Number.isFinite(assegnata.xIngresso) && Number.isFinite(assegnata.xUscita) ? [z.k * assegnata.xIngresso, z.k * assegnata.xUscita] : null;
  for (let i = 0; i < xs.length - 1; i++) {
    // superficie elencata dalla ricerca: si ricalcola il volume con gli stessi estremi, non quello di area maggiore
    if (voluti && !(Math.abs(xs[i] - voluti[0]) < 1e-4 && Math.abs(xs[i + 1] - voluti[1]) < 1e-4)) continue;
    const L = xs[i + 1] - xs[i], h = (x) => yAt(p, x) - ySup(sup, x);
    if (!(L > 1e-6) || !(h(xs[i] + L / 2) > EPS)) continue;
    let area = 0;
    for (let k = 0; k < 40; k++) area += h(xs[i] + L * (k + 0.5) / 40) * L / 40;
    if (area > 1e-3) tratti++;
    if (!best || area > best.area) best = { a: xs[i], b: xs[i + 1], area };
  }
  if (!best) return { motivo: "la superficie non delimita un volume entro la sezione" };
  sup.xe = best.a; sup.xu = best.b;
  // un cerchio che a un bordo della sezione è ancora sotto il profilo delimita un volume non calcolato
  const oltre = !voluti && sup.tipo === "cerchio" && p.length > 1 && [p[0], p.at(-1)].some((q) => Math.abs(q.x - sup.xc) < sup.R && ySup(sup, q.x) < q.y - 1e-6);
  return { sup, tratti, oltre };
}
