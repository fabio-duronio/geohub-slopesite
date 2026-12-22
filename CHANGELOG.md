# Novità

## 1.0.0 – in sviluppo
- Motore di calcolo: pendio indefinito, Fellenius, Bishop semplificato, Spencer; ricerca del cerchio critico; azione sismica e regole NTC 2018; k_c e retroanalisi.
- Test: forme chiuse, casi pubblicati, norme, casi limite, ricalcolo indipendente in Python.
- Validazione dei calcoli in quattro livelli (soluzioni analitiche, identità, casi pubblicati, sensibilità) con tabella in `docs/VALIDAZIONE.md`.
- Superficie assegnata che delimita più volumi: calcolato quello di area maggiore, con avviso (prima il più lungo, senza avviso).
- Avviso per le soluzioni di Spencer numericamente instabili.
- Interfaccia: inserimento dati con avvio rapido e importazione (testo, CSV, DXF), calcolo in Web Worker, quadro delle condizioni, sezione con retini CARG e superfici colorate per FS, conci e forze, retroanalisi, pendio indefinito, sensibilità, file `.slopesite.json`, CSV dei conci, stampa A4.
- Test dell'interfaccia in Node.js e nel browser.
