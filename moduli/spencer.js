// GeoHub-SlopeSite — metodo di Spencer (1967) per superfici circolari e poligonali.
// Copyright (C) 2026 Fabio Duronio — AGPL-3.0 con i termini aggiuntivi del file NOTICE.
//
// Forze d'interconcio con inclinazione costante: X = λ·E. Per ogni λ si trova FS_f dall'equilibrio delle forze; la
// soluzione è il λ per cui anche i momenti sono in equilibrio con lo stesso FS (FS_f = FS_m). Con le forze in
// equilibrio il momento residuo non dipende dal polo scelto. Se λ non si trova: «non convergente», nessun FS.
// C4: con N′ < 0 la resistenza d'attrito del concio è nulla e il concio è contato.

/** Forze normali e spinte per (F, λ). Convenzioni e passaggi in METODI.md. */
function stato(g, f, F, L) {
  const n = g.conci.length, N = new Float64Array(n), T = new Float64Array(n), E = new Float64Array(n + 1);
  let den = Infinity, trazione = 0, num = 0, dsum = 0;
  for (let i = 0; i < n; i++) {
    const c = g.conci[i], H = f.H[i] + (i === 0 ? f.P : 0); // acqua nella fessura: solo orizzontale, sul primo concio
    let t = f.t[i] / F, A = (f.cl[i] - f.ul[i] * f.t[i]) / F;
    let d = c.cos + t * c.sin + L * (c.sin - t * c.cos);
    N[i] = (f.V[i] - A * c.sin - L * (H - A * c.cos)) / d;
    if (f.t[i] > 0 && (N[i] - f.ul[i]) * d < 0) { // N′ < 0 davvero, non per il solo segno del denominatore
      trazione++; t = 0; A = f.cl[i] / F; d = c.cos + L * c.sin;
      N[i] = (f.V[i] - A * c.sin - L * (H - A * c.cos)) / d;
    }
    den = Math.min(den, d);
    T[i] = A + N[i] * t;
    E[i + 1] = E[i] + H + N[i] * c.sin - T[i] * c.cos;
    num += T[i] * F * c.cos; dsum += H + N[i] * c.sin;
  }
  return { N, T, E, den, trazione, F1: num / dsum, residuo: E[n] };
}

/** FS dall'equilibrio delle forze per un λ dato, o null. */
export function fsForze(g, f, L, F0) {
  let F = F0;
  for (let k = 0; k < 300; k++) {
    const s = stato(g, f, F, L);
    if (!(s.den > 1e-3) || !(s.F1 > 0) || !Number.isFinite(s.F1)) break;
    if (Math.abs(s.F1 - F) <= 1e-11 * F) return s.F1;
    F = s.F1;
  }
  // Riserva: ricerca del cambio di segno del residuo, dal FS più alto
  let hi = 50, sh = stato(g, f, hi, L);
  for (let F2 = hi / 1.1; F2 > 0.05; F2 /= 1.1) {
    const s = stato(g, f, F2, L);
    if (!(s.den > 1e-3)) return null;
    if (s.residuo * sh.residuo <= 0) {
      let a = F2, b = hi, ra = s.residuo;
      for (let k = 0; k < 100; k++) { const m = (a + b) / 2, r = stato(g, f, m, L).residuo; if (r * ra > 0) { a = m; ra = r; } else b = m; }
      return (a + b) / 2;
    }
    hi = F2; sh = s;
  }
  return null;
}

/** Momento residuo adimensionale (diviso per la somma dei pesi × lunghezza). */
function momento(g, f, s, xo, yo, scala) {
  let M = f.P * (yo - f.yP);
  g.conci.forEach((c, i) => {
    const dx = c.xm - xo, dy = c.yb - yo;
    M += -f.V[i] * dx + f.H[i] * yo - f.Hy[i] + s.N[i] * (dx * c.cos - dy * c.sin) + s.T[i] * (dx * c.sin + dy * c.cos);
  });
  return M / scala;
}

export function spencer(sup, g, f, { lambdaMin = -1, lambdaMax = 1.5, passo = 0.05 } = {}) {
  const cc = g.conci, xo = sup.tipo === "cerchio" ? sup.xc : (cc[0].xl + cc.at(-1).xr) / 2;
  const yo = sup.tipo === "cerchio" ? sup.yc : Math.max(cc[0].tl, cc.at(-1).tr) + (cc.at(-1).xr - cc[0].xl);
  const scala = f.V.reduce((a, v) => a + Math.abs(v), 0) * (cc.at(-1).xr - cc[0].xl);
  let F0 = 1.5;
  const val = (L) => {
    const F = fsForze(g, f, L, F0);
    if (F === null) return null;
    const s = stato(g, f, F, L);
    if (!(s.den > 1e-3)) return null;
    F0 = F;
    return { L, F, s, M: momento(g, f, s, xo, yo, scala) };
  };
  const fine = (v) => {
    const E = Array.from(v.s.E), Emax = Math.max(...E.map(Math.abs));
    return { fs: v.F, lambda: v.L, N: Array.from(v.s.N, (x, i) => x - f.ul[i]), T: Array.from(v.s.T), E,
      trazione: v.s.trazione, interconcioTrazione: E.slice(1, -1).filter((e) => e < -1e-6 * Emax).length, denominatoreMin: v.s.den };
  };
  // λ esplorato da 0 verso l'alto (caso fisico normale), poi verso il basso: una soluzione con λ < 0 è segnalata
  const TOL_M = 1e-10, z0 = val(0);
  if (z0 && Math.abs(z0.M) < TOL_M) return fine(z0);
  let validi = z0 ? 1 : 0, giu = z0, su = z0;
  for (const segno of [1, -1]) for (let k = 1; k * passo <= (segno > 0 ? lambdaMax : -lambdaMin) + 1e-9; k++) {
    if (k === 1 && z0) F0 = z0.F;
    const L = segno * k * passo;
    const v = val(L), prima = segno > 0 ? su : giu;
    if (v) validi++;
    if (v && prima && v.M * prima.M <= 0) {
      let a = prima, b = v;
      for (let i = 0; i < 80 && Math.abs(b.L - a.L) > 1e-12; i++) {
        const m = val((a.L + b.L) / 2);
        if (!m) break;
        if (m.M * a.M > 0) a = m; else b = m;
      }
      if (Math.abs(b.M) < 1e-7) return fine(b); // altrimenti il segno cambia per una discontinuità: non è una soluzione
    }
    if (segno > 0) su = v; else giu = v;
  }
  return { fs: null, motivo: validi
    ? "non convergente: nessun rapporto λ tra " + String(lambdaMin).replace(".", ",") + " e " + String(lambdaMax).replace(".", ",") + " soddisfa insieme forze e momenti"
    : "non convergente: l'equilibrio delle forze non ha soluzione per nessun λ" };
}
