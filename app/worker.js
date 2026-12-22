// GeoHub-SlopeSite — Web Worker: esegue la ricerca e i calcoli fuori dal filo dell'interfaccia.
// Copyright (C) 2026 Fabio Duronio — AGPL-3.0 con i termini aggiuntivi del file NOTICE.
import { esegui } from "./calcoli.js";
let ultimo = 0;
self.onmessage = (e) => {
  try {
    const risultato = esegui(e.data, (m) => {
      const ora = Date.now();
      if (ora - ultimo > 60) { ultimo = ora; self.postMessage({ id: e.data.id, ...m }); }
    });
    self.postMessage({ id: e.data.id, risultato });
  } catch (x) { self.postMessage({ id: e.data.id, errore: x.message }); }
};
