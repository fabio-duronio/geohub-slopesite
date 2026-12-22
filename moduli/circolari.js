// GeoHub-SlopeSite — metodi per superfici circolari: Fellenius e Bishop semplificato.
// Copyright (C) 2026 Fabio Duronio — AGPL-3.0 con i termini aggiuntivi del file NOTICE.
//
// Fellenius W. (1936): forze d'interconcio trascurate; N′ dall'equilibrio normale alla base. Solo confronto.
// Bishop A.W. (1955), Géotechnique 5(1), 7–17, forma semplificata: N′ dall'equilibrio verticale con forze di taglio
// d'interconcio nulle, FS dall'equilibrio dei momenti attorno al centro. Estensione a forze orizzontali (sisma, acqua):
// entrano nel solo momento. Equazioni ricavate dall'equilibrio del concio, riportate in METODI.md.
// C4: con N′ < 0 la resistenza d'attrito è nulla e il concio è contato.
import { M_ALFA_MIN } from "./costanti.js";

/** Momento motore attorno al centro (positivo se spinge verso valle). */
function momentoMotore(sup, g, f) {
  let M = f.P * (sup.yc - f.yP);
  g.conci.forEach((c, i) => { M += f.V[i] * (sup.xc - c.xm) + f.H[i] * sup.yc - f.Hy[i]; });
  return M;
}
/** Sotto questa soglia il momento motore è nullo a meno dell'arrotondamento (FS senza significato). */
const momentoMinimo = (sup, f) => 1e-9 * sup.R * f.V.reduce((a, v) => a + Math.abs(v), 0);
const braccio = (sup, c) => Math.hypot(sup.xc - c.xm, sup.yc - c.yb);

export function fellenius(sup, g, f) {
  const M = momentoMotore(sup, g, f);
  if (!(M > momentoMinimo(sup, f))) return { fs: null, motivo: "momento motore non positivo" };
  let R = 0, trazione = 0;
  const N = [];
  g.conci.forEach((c, i) => {
    const Np = f.V[i] * c.cos - f.H[i] * c.sin - f.ul[i];
    if (Np < 0 && f.t[i] > 0) trazione++;
    N.push(Np);
    R += (f.cl[i] + Math.max(0, Np) * f.t[i]) * braccio(sup, c);
  });
  return { fs: R / M, N, trazione };
}

export function bishop(sup, g, f, { tol = 1e-8, max = 200, mMin = M_ALFA_MIN } = {}) {
  const M = momentoMotore(sup, g, f), n = g.conci.length;
  if (!(M > momentoMinimo(sup, f))) return { fs: null, motivo: "momento motore non positivo" };
  const r = g.conci.map((c) => braccio(sup, c)), N = new Float64Array(n);
  let F = 1, ok = false, mm = 0, trazione = 0, k = 0;
  for (; k < max && !ok; k++) {
    let R = 0; mm = Infinity; trazione = 0;
    for (let i = 0; i < n; i++) {
      const c = g.conci[i], m = c.cos + c.sin * f.t[i] / F;
      if (f.t[i] > 0 && m < mm) mm = m; // con φ = 0 N′ non dà resistenza: m_α non conta
      N[i] = (f.V[i] - f.ul[i] * c.cos - f.cl[i] * c.sin / F) / m;
      const attrito = m > 0 && N[i] > 0 ? N[i] * f.t[i] : 0;
      if (N[i] < 0 && f.t[i] > 0) trazione++;
      R += (f.cl[i] + attrito) * r[i];
    }
    const F1 = R / M;
    if (!(F1 > 0) || !Number.isFinite(F1)) return { fs: null, motivo: "mancata convergenza" };
    ok = Math.abs(F1 - F) <= tol * F1;
    F = F1;
  }
  if (mm < mMin) return { fs: null, motivo: "m_alfa" };
  if (!ok) return { fs: null, motivo: "mancata convergenza" };
  return { fs: F, N: Array.from(N), trazione, mAlfaMin: mm, iterazioni: k };
}

/** Coefficiente sismico critico su un cerchio (Bishop, FS = 1, k_v = 0): con F = 1 l'equazione è esplicita in k_h.
 *  f va calcolato con kh = 0 e valori caratteristici. Negativo se FS statico < 1. */
export function kCriticoBishop(z, sup, g, f, coeff) {
  let R = 0, S = 0, mm = Infinity, trazione = 0;
  g.conci.forEach((c, i) => {
    const m = c.cos + c.sin * f.t[i];
    if (f.t[i] > 0) mm = Math.min(mm, m);
    const N = (f.V[i] - f.ul[i] * c.cos - f.cl[i] * c.sin) / m;
    if (N < 0 && f.t[i] > 0) trazione++;
    R += (f.cl[i] + (N > 0 ? N * f.t[i] : 0)) * braccio(sup, c);
    let q = 0; c.carico.forEach((v, j) => { q += v * (coeff ? coeff[j] : 1); });
    S += c.W * (sup.yc - c.yG) + q * (sup.yc - c.top);
  });
  if (mm < M_ALFA_MIN) return { kc: null, motivo: "m_alfa" };
  if (!(S > 0)) return { kc: null, motivo: "braccio d'inerzia non positivo" };
  return { kc: (R - momentoMotore(sup, g, f)) / S, trazione };
}
