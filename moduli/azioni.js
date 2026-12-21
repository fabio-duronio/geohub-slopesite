// GeoHub-SlopeSite — forze e resistenze di calcolo sui conci per una combinazione di azioni.
// Copyright (C) 2026 Fabio Duronio — AGPL-3.0 con i termini aggiuntivi del file NOTICE.
//
// azione = { kh, kv, carichi: [coefficiente per sovraccarico], gPhi, gC, gCu, deltaU, riduzioneCu }
// k_v > 0 verso il basso (aumenta i pesi), k_v < 0 verso l'alto; si calcolano sempre entrambi i segni.
// Forze d'inerzia sul peso totale nel baricentro del concio (Circolare 7/2019, C7.11.3.5) e sui sovraccarichi alla
// quota del piano campagna (EN 1998-5, §4.1.3.3(4)). L'inerzia non modifica le pressioni interstiziali.
const RAD = Math.PI / 180;

export const AZIONE_BASE = Object.freeze({ kh: 0, kv: 0, carichi: null, gPhi: 1, gC: 1, gCu: 1, deltaU: 0, riduzioneCu: 0 });

/** Per ogni concio: V (verticale), H (orizzontale verso valle), Hy (momento di H rispetto a y = 0), c·l, tan φ, u·l. */
export function forze(z, g, azione) {
  const a = { ...AZIONE_BASE, ...azione }, n = g.conci.length;
  const f = { V: new Float64Array(n), H: new Float64Array(n), Hy: new Float64Array(n), cl: new Float64Array(n),
    t: new Float64Array(n), ul: new Float64Array(n), P: g.fessura?.P ?? 0, yP: g.fessura?.yP ?? 0 };
  const res = z.strati.map((s) => (s.resistenza === "efficaci"
    ? { c: s.c / a.gC, t: Math.tan(s.phi * RAD) / a.gPhi } : { c: s.cu * (1 - a.riduzioneCu) / a.gCu, t: 0 }));
  g.conci.forEach((c, i) => {
    let q = 0;
    for (let j = 0; j < c.carico.length; j++) q += c.carico[j] * (a.carichi ? a.carichi[j] : 1);
    f.V[i] = (c.W + q) * (1 + a.kv) + c.Vw;
    f.H[i] = a.kh * (c.W + q) + c.Hw;
    f.Hy[i] = a.kh * (c.W * c.yG + q * c.top) + c.Hw * c.top;
    f.cl[i] = res[c.strato].c * c.l; f.t[i] = res[c.strato].t;
    f.ul[i] = c.efficaci ? (c.u + a.deltaU) * c.l : 0;
  });
  return f;
}
