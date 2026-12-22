// GeoHub-SlopeSite — suddivisione in conci: pesi, baricentri, pressioni interstiziali, carichi (scheda 1.0, §3 e §5).
// Copyright (C) 2026 Fabio Duronio — AGPL-3.0 con i termini aggiuntivi del file NOTICE.
//
// Limiti di concio obbligati ai cambi di pendenza e di strato, agli incontri con la falda e agli estremi dei
// sovraccarichi (C1). La base di ogni concio è la corda tra i due estremi: la normale nel punto medio passa per il
// centro del cerchio, quindi equilibrio e geometria sono coerenti anche con pochi conci.
import { yAt, ySup, incontri } from "./geometria.js";
import { GAMMA_W, EPS } from "./costanti.js";

/** Ripartisce circa n conci tra gli intervalli obbligati, in proporzione alla larghezza (almeno uno per intervallo). */
function limiti(xs, n) {
  const L = xs.at(-1) - xs[0], m = xs.length - 1, out = [xs[0]];
  const quote = [];
  for (let i = 0; i < m; i++) quote.push(Math.max(1, Math.floor(n * (xs[i + 1] - xs[i]) / L)));
  let resto = n - quote.reduce((a, b) => a + b, 0);
  const ordine = quote.map((q, i) => [n * (xs[i + 1] - xs[i]) / L - q, i]).sort((a, b) => b[0] - a[0]);
  for (let k = 0; resto > 0; k = (k + 1) % m, resto--) quote[ordine[k][1]]++;
  for (let i = 0; i < m; i++) for (let j = 1; j <= quote[i]; j++)
    out.push(j === quote[i] ? xs[i + 1] : xs[i] + (xs[i + 1] - xs[i]) * j / quote[i]);
  return out;
}

/** Ascissa in cui la superficie raggiunge la profondità zc della fessura (da monte), o null. */
function ascissaFessura(z, sup, zc) {
  const N = 200, f = (x, l) => yAt(z.profilo, x, l) - ySup(sup, x) - zc;
  let a = sup.xe;
  for (let i = 1; i <= N; i++) {
    const b = sup.xe + (sup.xu - sup.xe) * i / N;
    if (f(b, -1) >= 0) {
      let lo = a, hi = b;
      for (let k = 0; k < 60; k++) { const m = (lo + hi) / 2; if (f(m, 1) >= 0) hi = m; else lo = m; }
      return hi;
    }
    a = b;
  }
  return null;
}

/** Conci di una superficie già tagliata (xe, xu). Restituisce { conci, spessore, fessura } oppure { motivo }. */
export function creaConci(z, sup, n) {
  let xe = sup.xe, fess = null;
  if (z.fessura?.profondita > 0) {
    const zc = z.fessura.profondita, x = ascissaFessura(z, sup, zc);
    if (x === null || sup.xu - x < 1e-6) return { motivo: "fessura" };
    xe = x;
    const yb = ySup(sup, x);
    // Acqua nella fessura: spinta triangolare ½·γw·zc², applicata a zc/3 dal fondo (C6)
    fess = { x, yb, zc, P: z.fessura.acqua ? 0.5 * GAMMA_W * zc * zc : 0, yP: yb + zc / 3 };
  }
  const xs = [xe, sup.xu];
  for (const x of z.fissi) if (x > xe + 1e-6 && x < sup.xu - 1e-6) xs.push(x);
  const linee = z.strati.filter((t) => t.base).map((t) => t.base);
  if (z.falda) linee.push(z.falda);
  const dentro = (x) => { if (x > xe + 1e-6 && x < sup.xu - 1e-6) xs.push(x); };
  if (sup.tipo === "cerchio") {
    for (const l of linee) for (let i = 0; i < l.length - 1; i++) {
      const dx = l[i + 1].x - l[i].x, dy = l[i + 1].y - l[i].y;
      if (dx <= EPS || l[i + 1].x < xe || l[i].x > sup.xu) continue;
      const fx = l[i].x - sup.xc, fy = l[i].y - sup.yc;
      const A = dx * dx + dy * dy, B = 2 * (fx * dx + fy * dy), C = fx * fx + fy * fy - sup.R * sup.R, D = B * B - 4 * A * C;
      if (D <= 0) continue;
      for (const s of [-1, 1]) { const t = (-B + s * Math.sqrt(D)) / (2 * A); if (t > 0 && t < 1 && l[i].y + t * dy < sup.yc) dentro(l[i].x + t * dx); }
    }
  } else {
    sup.punti.forEach((p) => dentro(p.x));
    for (const l of linee) incontri(sup.punti, l).forEach(dentro);
  }
  xs.sort((a, b) => a - b);
  const u1 = xs.filter((x, i) => i === 0 || x - xs[i - 1] > 1e-6);
  const xx = limiti(u1, n), conci = [];
  let spessore = 0, fuori = false, contatto = null;
  for (let i = 0; i < xx.length - 1; i++) {
    const xl = xx[i], xr = xx[i + 1], b = xr - xl, xm = (xl + xr) / 2;
    const tl = yAt(z.profilo, xl, 1), tr = yAt(z.profilo, xr, -1), bl = ySup(sup, xl), br = ySup(sup, xr);
    const top = (tl + tr) / 2, yb = (bl + br) / 2, l = Math.hypot(b, br - bl);
    spessore = Math.max(spessore, tl - bl, tr - br);
    // Terreno sommerso: quota della linea piezometrica; sotto l'acqua libera vale la quota dell'acqua (C3, C11)
    const sommerso = z.quotaAcqua !== null && top < z.quotaAcqua;
    let yw = z.falda ? yAt(z.falda, xm) : null;
    if (sommerso) yw = z.quotaAcqua;
    // terreno alla base: sul cerchio si legge sull'arco, non sulla corda (che può coincidere con il contatto)
    const yBase = sup.tipo === "cerchio" ? ySup(sup, xm) : yb;
    let W = 0, S = 0, tetto = top, base = -1;
    for (let j = 0; j < z.strati.length; j++) {
      const t = z.strati[j], q = t.base ? yAt(t.base, xm) : -Infinity;
      if (q === null) { fuori = true; break; }
      const fondo = Math.max(yb, Math.min(tetto, q));
      if (tetto > fondo) {
        const w = yw === null ? fondo : Math.min(tetto, Math.max(fondo, yw));
        const w1 = t.gamma * (tetto - w), w2 = t.gammaSat * (w - fondo);
        W += w1 + w2; S += w1 * (tetto + w) / 2 + w2 * (w + fondo) / 2;
        tetto = fondo;
      }
      if (base < 0 && q <= yBase + 1e-7) {
        base = j;
        if (sup.tipo !== "cerchio" && j < z.strati.length - 1 && Math.abs(q - yb) <= 1e-3) contatto ??= [j, j + 1];
        break;
      }
    }
    if (fuori || base < 0) return { motivo: "fuori sezione" };
    const t = z.strati[base], h = top - yb;
    const efficaci = t.resistenza === "efficaci";
    let u = 0;
    if (z.usaRu) u = efficaci ? (t.ru ?? 0) * W : 0;                         // r_u·(peso del terreno per unità di larghezza)
    else if (yw !== null) u = GAMMA_W * Math.max(0, yw - yb);                // u = γw·h verticale, nessuna suzione
    const p = sommerso ? GAMMA_W * (z.quotaAcqua - top) : 0;                 // acqua libera: pressione sul profilo sommerso
    conci.push({
      xl, xr, xm, b, l, tl, tr, bl, br, top, yb, h, sin: (bl - br) / l, cos: b / l,
      W: W * b, yG: W > 0 ? S / W : (top + yb) / 2, strato: base, efficaci, u: efficaci ? u : 0,
      Vw: p * b, Hw: p * (tr - tl),
      carico: z.carichi.map((q) => (xm > q.x1 && xm < q.x2 ? q.q * b : 0)),
    });
  }
  return { conci, spessore, fessura: fess, contatto };
}
