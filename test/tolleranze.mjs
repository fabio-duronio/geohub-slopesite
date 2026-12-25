// Tolleranze dei test di SlopeSite, fissate il 22/12/2026 PRIMA di eseguire qualsiasi confronto (scheda 1.0, §7).
// Regola: se un confronto non rientra, si cerca l'errore; né le tolleranze né le formule si adattano al risultato.
export const TOL = Object.freeze({
  esatta: 1e-9,          // aritmetica in forma chiusa (relativa)
  formaChiusa: 0.001,    // motore a conci contro forma chiusa, 200 conci (0,1 %)
  acads: 0.02,           // casi ACADS (scheda, §7): ±2 % da Bishop di ciascuno dei due manuali
  fredlundKrahn: 0.02,   // Fredlund e Krahn (1977): ±2 % per ogni metodo e caso
  python: 0.005,         // ricalcolo indipendente in Python: ±0,5 %
  conci: 0.01,           // 50 conci contro 200: ±1 %
  griglia: 0.005,        // griglia standard contro griglia raddoppiata: ±0,5 %
  spencerBishop: 0.02,   // Spencer contro Bishop, cerchi in condizioni statiche: ±2 %
  em1110: 0.02,          // esempi EM 1110-2-1902: ±2 % (approvata il 23/12/2026, prima dei confronti)
  wrightRoecker: 0.02,   // fessura di trazione, FHWA/TX-85/52+353-2: ±2 % (fissata prima dei confronti)
  loukidis: 0.02,        // k_c, Loukidis et al. (2003): ±2 % (fissata prima dei confronti)
});
/** Vero se |a − b| ≤ tol·|b|. */
export const entro = (a, b, tol) => Math.abs(a - b) <= tol * Math.abs(b);
