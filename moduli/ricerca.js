// GeoHub-SlopeSite — ricerca del cerchio critico: ingresso, uscita e raggio (scheda 1.0, §5: C2, C5, C9, C10).
// Copyright (C) 2026 Fabio Duronio — AGPL-3.0 con i termini aggiuntivi del file NOTICE.
//
// Ogni cerchio è definito dai punti di ingresso (monte) e di uscita (valle) sul profilo e dalla freccia relativa t:
// t → 0 superficie quasi piana, t = 1 tangente verticale all'ingresso (oltre sarebbe strapiombante). Griglia larga,
// poi affinamento per dimezzamento del passo attorno ai minimi migliori. Funzione pura: adatta a un Web Worker.
import { puntoProfilo, ySup, yAt } from "./geometria.js";
import { creaConci } from "./conci.js";
import { SPESSORE_MIN_M, N_SUCCESSIVE, CONCI } from "./costanti.js";

export const MOTIVI = Object.freeze(["spessore minimo", "m_alfa", "mancata convergenza", "momento motore non positivo", "fuori sezione", "vincoli", "fessura"]);
export const GRIGLIA = Object.freeze({ punti: 48, frecce: 20, avvii: 24 }); // audit 22/12/2026: scarto massimo dal riferimento 0,7 % su 240 sezioni;

/** Cerchio per ingresso, uscita e freccia relativa t (0–1], oppure per il punto di passaggio obbligato. */
export function cerchio(I, U, t, passaggio) {
  const dx = U.x - I.x, dy = I.y - U.y, c = Math.hypot(dx, dy);
  if (dx <= 1e-6 || dy < -1e-9) return null;
  const dMin = Math.max(0, dy / 2 * c / dx); // centro alla quota dell'ingresso
  let d;
  if (passaggio) {
    // centro = M + d·n equidistante da I e dal punto obbligato
    const mx = (I.x + U.x) / 2, my = (I.y + U.y) / 2, nx = dy / c, ny = dx / c;
    const px = passaggio.x - mx, py = passaggio.y - my, q = px * nx + py * ny;
    if (Math.abs(q) < 1e-9 || passaggio.x <= I.x || passaggio.x >= U.x) return null;
    d = (px * px + py * py - c * c / 4) / (2 * q);
    if (d < dMin - 1e-9 || q > 0) return null;
  } else {
    const fMax = Math.hypot(dMin, c / 2) - dMin, f = Math.max(1e-4, t) * fMax;
    d = (c * c / 4 - f * f) / (2 * f);
  }
  const R = Math.hypot(d, c / 2);
  return { tipo: "cerchio", xc: (I.x + U.x) / 2 + d * dy / c, yc: (I.y + U.y) / 2 + d * dx / c, R, xe: I.x, xu: U.x };
}

/** valuta(sup, g) → { fs, ... } | { fs: null, motivo }. Coordinate interne (sezione preparata). */
export function cercaCritica(z, valuta, opz = {}) {
  const o = { nConci: CONCI.predefinito, spessoreMin: SPESSORE_MIN_M, ...GRIGLIA, ...opz };
  const conta = Object.fromEntries(MOTIVI.map((m) => [m, 0])), prove = [];
  const Z = z.k, lim = (zona) => {
    if (!zona) return [z.xmin, z.xmax];
    const a = Z * zona.x1, b = Z * zona.x2;
    return [Math.max(z.xmin, Math.min(a, b)), Math.min(z.xmax, Math.max(a, b))];
  };
  const zi = lim(o.zonaIngresso), zu = lim(o.zonaUscita);
  const pass = o.passaggio ? { x: Z * o.passaggio.x, y: o.passaggio.y } : null;
  // Estremi in ascissa curvilinea: dentro le zone, compresi i tratti verticali
  const { profilo: p, sv } = z;
  const sDi = (x, lato) => { // prima (−1) o ultima (+1) ascissa curvilinea con quella x
    if (lato < 0) { for (let i = 1; i < p.length; i++) if (p[i].x >= x - 1e-9) return sv[i - 1] + (p[i].x > p[i - 1].x ? (sv[i] - sv[i - 1]) * Math.max(0, x - p[i - 1].x) / (p[i].x - p[i - 1].x) : 0); }
    else for (let i = p.length - 1; i > 0; i--) if (p[i - 1].x <= x + 1e-9) return sv[i - 1] + (p[i].x > p[i - 1].x ? (sv[i] - sv[i - 1]) * Math.min(1, (x - p[i - 1].x) / (p[i].x - p[i - 1].x)) : sv[i] - sv[i - 1]);
    return lato < 0 ? sv.at(-1) : 0;
  };
  const si = [sDi(zi[0], -1), sDi(zi[1], 1)], su = [sDi(zu[0], -1), sDi(zu[1], 1)];
  if (zi[0] > zi[1] || zu[0] > zu[1] || !(si[1] >= si[0]) || !(su[1] >= su[0])) throw new Error("Zona di ingresso o di uscita fuori dalla sezione");

  if (!(o.spessoreMin > 0)) throw new Error("Spessore minimo della superficie: valore positivo");
  // L'affinamento ripassa sugli stessi punti: ogni terna (ingresso, uscita, freccia) si calcola e si conta una volta
  const viste = new Map();
  const prova = (a, b, t) => {
    const k = a.toFixed(7) + "|" + b.toFixed(7) + "|" + t.toFixed(7);
    if (!viste.has(k)) viste.set(k, calcolaProva(a, b, t));
    return viste.get(k);
  };
  const calcolaProva = (a, b, t) => {
    const I = puntoProfilo(z, a), U = puntoProfilo(z, b);
    if (U.x - I.x < 1e-3 || I.y < U.y - 1e-9) return null; // coppia geometricamente impossibile: non è una superficie
    const s = cerchio(I, U, t, pass);
    const no = (m) => { conta[m]++; return null; };
    if (!s) return pass ? no("vincoli") : null;
    const xb = Math.min(Math.max(s.xc, s.xe), s.xu), yMin = ySup(s, xb);
    if (o.quotaMinima != null && yMin < o.quotaMinima - 1e-9) return no("vincoli");
    // arco (convesso) sotto il profilo: basta il controllo ai vertici
    for (const v of p) if (v.x > s.xe + 1e-6 && v.x < s.xu - 1e-6 && v.y < ySup(s, v.x) - 1e-9) return no("fuori sezione");
    // ingresso o uscita su una parete verticale sopra il suo piede: l'arco passerebbe nell'aria
    if (yAt(p, s.xe, 1) < I.y - 1e-6 || yAt(p, s.xu, -1) < U.y - 1e-6) return no("fuori sezione");
    const m = (s.xe + s.xu) / 2;
    if (yAt(p, m) <= ySup(s, m)) return no("fuori sezione");
    const g = creaConci(z, s, o.nConci);
    if (g.motivo) return no(g.motivo);
    if (g.spessore < o.spessoreMin - 1e-9) return no("spessore minimo");
    const r = valuta(s, g);
    if (r.fs === null) return no(r.motivo);
    const e = { a, b, t, fs: r.fs, sup: s, yMin, spessore: g.spessore, azione: r.azione };
    prove.push(e);
    return e;
  };

  const n = o.punti, serie = ([a, b]) => {
    const v = Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
    for (const q of sv) if (q > a && q < b) v.push(q);
    // pareti verticali: punti fitti accanto al ciglio e al piede, dove il minimo può stare in pochi decimetri
    for (let i = 1; i < p.length; i++) if (p[i].x - p[i - 1].x <= 1e-6) {
      const h = sv[i] - sv[i - 1];
      for (const k of [0.1, 0.25, 0.5, 0.75, 1, 1.5, 2, 3]) for (const q of [sv[i - 1] - k * h, sv[i] + k * h]) if (q > a && q < b) v.push(q);
    }
    return [...new Set(v)].sort((x, y) => x - y);
  };
  const A = serie(si), B = serie(su), T = pass ? [1] : Array.from({ length: o.frecce }, (_, i) => (i + 1) / o.frecce);
  const passi = [(si[1] - si[0]) / n, (su[1] - su[0]) / n, 1 / o.frecce];
  A.forEach((a, i) => { for (const b of B) for (const t of T) prova(a, b, t); o.avanzamento?.(0.7 * (i + 1) / A.length); });
  const nGriglia = prove.length;
  // Avvii distinti: almeno un passo di griglia di distanza tra loro
  const distinti = (lista, quanti, f = 1) => {
    const out = [];
    for (const e of lista) {
      if (out.every((q) => Math.abs(q.a - e.a) > f * passi[0] * 0.999 || Math.abs(q.b - e.b) > f * passi[1] * 0.999 || Math.abs(q.t - e.t) > f * passi[2] * 1.5)) out.push(e);
      if (out.length === quanti) break;
    }
    return out;
  };
  const avvii = distinti([...prove].sort((x, y) => x.fs - y.fs), o.avvii);
  const fissa = (v, [a, b]) => Math.min(b, Math.max(a, v));
  avvii.forEach((avvio, k) => {
    let c = avvio, h = 0.5;
    while (h > 1e-3) {
      let m = c;
      for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) for (const q of pass ? [0] : [-1, 0, 1]) {
        if (!i && !j && !q) continue;
        const e = prova(fissa(c.a + i * h * passi[0], si), fissa(c.b + j * h * passi[1], su), fissa(c.t + q * h * passi[2], [0.002, 1]));
        if (e && e.fs < m.fs) m = e;
      }
      if (m === c || c.fs - m.fs < 1e-5 * Math.abs(c.fs)) h /= 2;
      c = m;
    }
    o.avanzamento?.(0.7 + 0.3 * (k + 1) / avvii.length);
  });
  prove.sort((x, y) => x.fs - y.fs);
  const critica = prove[0] ?? null, avvisi = [];
  if (critica) {
    const bordo = (v, [a, b], passo) => v - a <= 0.02 * passo || b - v <= 0.02 * passo;
    if (bordo(critica.a, si, passi[0])) avvisi.push("Superficie critica al bordo della zona di ingresso: ampliare la zona di ricerca o la sezione");
    if (bordo(critica.b, su, passi[1])) avvisi.push("Superficie critica al bordo della zona di uscita: ampliare la zona di ricerca o la sezione");
    if (o.quotaMinima != null && critica.yMin - o.quotaMinima < 0.05) avvisi.push("Superficie critica alla quota minima raggiungibile");
    if (critica.spessore < o.spessoreMin * 1.02 + 0.01) avvisi.push("Superficie critica allo spessore minimo: superficie corticale, il valore dipende dallo spessore minimo dichiarato");
  }
  for (const [nome, zona] of [["ingresso", o.zonaIngresso], ["uscita", o.zonaUscita]])
    if (zona && (Math.min(Z * zona.x1, Z * zona.x2) < z.xmin - 1e-6 || Math.max(Z * zona.x1, Z * zona.x2) > z.xmax + 1e-6)) avvisi.push("Zona di " + nome + " ristretta alla parte dentro la sezione");
  const scartate = Object.values(conta).reduce((x, y) => x + y, 0);
  return { critica, successive: distinti(prove, N_SUCCESSIVE + 1, 0.5).slice(1), prove, avvisi,
    conteggi: { provate: prove.length + scartate, valide: prove.length, griglia: nGriglia, scartate, perMotivo: conta } };
}
