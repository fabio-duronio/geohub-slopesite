# GeoHub-SlopeSite

Stabilità dei pendii in terra secondo le NTC 2018 e la Circolare 7/2019: pendio indefinito ed equilibrio limite, in condizioni statiche, sismiche pseudostatiche e post-sisma.

**Stato: in sviluppo.** Ci sono il motore di calcolo e i test; l'interfaccia non è ancora stata scritta. Non usare per verifiche professionali.

## Struttura
- `moduli/`: calcolo puro, senza interfaccia. `verifica.js` è il punto d'ingresso: `calcolaCondizione`, `calcolaQuadro`, `coefficienteCritico`, `retroanalisi`, `calcolaIndefinito`.
- `modello/progetto.js`: dati di un progetto (`nuovoProgetto`) e controlli sugli ingressi (`validaProgetto`).
- `docs/VALIDAZIONE.md`: tabella di validazione dei calcoli, generata da `npm run validazione`.
- `test/`: forme chiuse, casi pubblicati, regole normative, casi limite, ricalcolo indipendente in Python. Tolleranze in `test/tolleranze.mjs`.

Metodi, convenzioni, validazione e limiti: [METODI.md](METODI.md). Verifiche: `npm test` (Node.js 22 e Python 3, nessuna dipendenza).

## Licenza
GNU AGPL v3 con termini aggiuntivi (attribuzione e nomi): vedi LICENSE e NOTICE.
