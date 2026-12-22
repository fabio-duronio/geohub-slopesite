// GeoHub-SlopeSite — costanti e convenzioni di calcolo (scheda 1.0, §5).
// Copyright (C) 2026 Fabio Duronio — AGPL-3.0 con i termini aggiuntivi del file NOTICE.
export const GAMMA_W = 9.81;              // kN/m³ (C3)
export const CONCI = { predefinito: 50, min: 20, max: 200 }; // C1
export const M_ALFA_MIN = 0.2;            // C5
export const D_SPENCER_AVVISO = 0.4;      // Spencer: sotto M_ALFA_MIN nessun esito, tra i due valori avviso (docs/CRITERIO-SPENCER.md)
export const SPESSORE_MIN_M = 1;          // C2, valore predefinito
export const SPESSORE_MIN_AMMESSO = 0.1; // m: sotto, con c′ = 0, la ricerca dà il pendio indefinito (scelta dell'app)
export const N_SUCCESSIVE = 10;           // superfici elencate dopo la critica
export const MAX_CARICHI_COMBINATI = 6;   // sovraccarichi con quota favorevole/sfavorevole: 2^6 combinazioni per superficie
export const EPS = 1e-9;
/** Numero finito: un campo vuoto (null) non vale zero nei confronti. */
export const numero = (v) => typeof v === "number" && Number.isFinite(v);
