// GeoHub-SlopeSite — avvisi del quadro raggruppati: ogni testo una volta, numerato, con le condizioni a cui si riferisce.
// Copyright (C) 2026 Fabio Duronio — AGPL-3.0 con i termini aggiuntivi del file NOTICE.

/** q = risultati per condizione. Restituisce { elenco: [{n, testo, condizioni}], rimandi: {condizione: [n]} }. */
export function raggruppaAvvisi(q) {
  const elenco = [], rimandi = {}, perTesto = new Map();
  for (const r of q) {
    rimandi[r.condizione] = [...new Set(r.avvisi ?? [])].map((testo) => {
      let v = perTesto.get(testo);
      if (!v) { v = { n: elenco.length + 1, testo, condizioni: [] }; perTesto.set(testo, v); elenco.push(v); }
      v.condizioni.push(r.nome);
      return v.n;
    });
  }
  return { elenco, rimandi };
}
