// GeoHub-SlopeSite — riconosce dalla sezione due situazioni che chiedono un controllo in più: strato debole sottile con la
// ricerca del cerchio critico, e carico G2 a valle su terreno tenero. Solo avvisi: nessun FS e nessun esito cambia.
// Copyright (C) 2026 Fabio Duronio — AGPL-3.0 con i termini aggiuntivi del file NOTICE.
//
// Soglie scelte dall'app, non di norma; campioni in docs/LIMITI.md.
import { scarpata, yAt } from "./geometria.js";

const SOTTILE = Object.freeze({ spessore: 1, quotaAltezza: 0.1, resistenza: 0.8, larghezza: 0.2, ascisse: 100 });
const CU_TENERO = 60; // kPa: limite superiore del campione simulato con accumulo al piede

const RAD = Math.PI / 180, nome = (t, i) => "«" + (t.nome || t.natura || "terreno " + (i + 1)) + "»";
const tau = (t, s) => (t.resistenza === "totali" ? t.cu : t.c + s * Math.tan(t.phi * RAD));

/** Altezza, quota del piede e ascissa di metà scarpata, in coordinate interne (valle verso x crescente). */
function pendio(z) {
  const g = scarpata(z.profilo, "destra");
  if (!g) return null;
  const p = z.profilo, yc = Math.max(...p.map((q) => q.y)), c = p.findLastIndex((q) => q.y >= yc), piede = yc - g.altezza, m = yc - g.altezza / 2;
  let x = p.at(-1).x;
  for (let i = c + 1; i < p.length; i++) if (p[i].y <= m) { x = p[i - 1].x + (p[i].x - p[i - 1].x) * (p[i - 1].y - m) / (p[i - 1].y - p[i].y); break; }
  return { H: g.altezza, piede, xMeta: x };
}

/** Terreni presenti sotto il profilo all'ascissa x, dall'alto: [{ i, alto, basso }]. L'ultimo arriva a −∞. */
function colonna(z, x) {
  const out = []; let y = yAt(z.profilo, x);
  for (let i = 0; i < z.strati.length; i++) {
    const b = z.strati[i].base ? yAt(z.strati[i].base, x) : -Infinity;
    if (b === null) break;
    if (y - b > 0.01) { out.push({ i, alto: y, basso: b }); y = b; }
  }
  return out;
}

/** Strati deboli sottili: più deboli del terreno sopra e di quello sotto, entro un'altezza del pendio sotto il piede. */
function stratiDeboliSottili(z) {
  const g = pendio(z), S = SOTTILE, n = new Map();
  if (!g) return [];
  const limite = Math.max(S.spessore, S.quotaAltezza * g.H);
  for (let k = 0; k < S.ascisse; k++) {
    const col = colonna(z, z.xmin + (z.xmax - z.xmin) * (k + 0.5) / S.ascisse);
    let sigma = 0;
    col.forEach((c, j) => {
      const t = z.strati[c.i], h = c.alto - c.basso;
      if (j > 0 && j < col.length - 1 && h <= limite + 1e-9 && c.alto >= g.piede - g.H) {
        const s = sigma + t.gamma * h / 2;
        if (tau(t, s) <= S.resistenza * Math.min(tau(z.strati[col[j - 1].i], s), tau(z.strati[col[j + 1].i], s))) n.set(c.i, (n.get(c.i) ?? 0) + 1);
      }
      sigma += t.gamma * h;
    });
  }
  return [...n].filter(([, v]) => v >= S.larghezza * S.ascisse).map(([i]) => i);
}

export const avvisiStratoSottile = (z) => { const v = stratiDeboliSottili(z).map((i) => nome(z.strati[i], i));
  return v.length ? ["Strato debole sottile (" + v.join(", ") + "): la ricerca prova solo cerchi su una griglia e può dare FS e k_c più alti del vero; verificare anche con una poligonale assegnata dentro lo strato e usare il valore minore"] : []; };

/** Carichi G2 a valle di metà scarpata con un terreno in c_u ≤ CU_TENERO sotto, entro un'altezza del pendio. */
export function avvisiG2Tenero(z, riduzioneCu = 0) {
  const g = pendio(z), out = [];
  if (!g) return out;
  z.carichi.forEach((q, i) => {
    const x = (q.x1 + q.x2) / 2;
    if (q.tipo !== "G2" || q.omissibile === true || !(q.q > 0) || x <= g.xMeta || x > z.xmax) return;
    const c = colonna(z, x).find((k) => k.alto > g.piede - g.H && z.strati[k.i].resistenza === "totali" && z.strati[k.i].cu * (1 - riduzioneCu) <= CU_TENERO);
    if (c) out.push("Carico G2 " + (q.nome || i + 1) + " a valle su terreno tenero " + nome(z.strati[c.i], c.i) + ": può essere favorevole e cambiare l'esito; se può mancare, attivare «può mancare»: si calcola anche senza e vale il FS minore");
  });
  return out;
}
