# GeoHub-SlopeSite

Stabilità dei pendii in terra secondo le NTC 2018 e la Circolare 7/2019: pendio indefinito ed equilibrio limite, in condizioni statiche, sismiche pseudostatiche e post-sisma.

**[Apri l'app](https://fabio-duronio.github.io/geohub-slopesite/)** · versione 1.0.0 (non ancora pubblicata) · gratuita e open source

Applicazione nel browser senza server: i dati restano sul dispositivo dell'utente. È uno strumento di calcolo: ipotesi, dati e uso dei risultati restano responsabilità del professionista. 

**Da sapere prima dell'uso:**
- la superficie critica cercata è un minimo numerico, non garantito come minimo assoluto;
- la validazione non è completa: tre casi pubblicati non conclusivi, fonti secondarie, nessun esempio risolto di manuale ([docs/VALIDAZIONE.md](docs/VALIDAZIONE.md));
- le soglie scelte dall'app, non dalle norme, sono dichiarate in [METODI.md](METODI.md) e [docs/CRITERIO-SPENCER.md](docs/CRITERIO-SPENCER.md).

## Uso
Avviare un server locale nella cartella (`python3 -m http.server`) e aprire `http://localhost:8000`.

1. Scegliere il tipo di verifica: pendio naturale, oppure fronte di scavo o rilevato.
2. Inserire il profilo: a mano, con l'avvio rapido, incollando due colonne (distanza e quota) o da DXF testuale (linee e polilinee), con anteprima.
3. Inserire terreni, falda, carichi, fessura, acqua libera, azione sismica e soglie. L'app non propone valori geotecnici.
4. «Calcola»: quadro delle condizioni, sezione con la superficie critica, le 10 successive e le superfici provate, conci, superfici scartate, k_c. A parte: retroanalisi, pendio indefinito, sensibilità.
5. Salvare il file `.slopesite.json` (solo ingressi: all'apertura si ricalcola), esportare il CSV dei conci, stampare in A4.

## Struttura
- `index.html`, `app/`: interfaccia; il calcolo gira in un Web Worker (`app/worker.js`).
- `modello/`: dati, file, importazioni, CSV.
- `moduli/`: calcolo puro, senza interfaccia. `verifica.js` è il punto d'ingresso: `calcolaCondizione`, `calcolaQuadro`, `coefficienteCritico`, `retroanalisi`, `calcolaIndefinito`.
- `modello/progetto.js`: dati di un progetto (`nuovoProgetto`) e controlli sugli ingressi (`validaProgetto`).
- `docs/VALIDAZIONE.md`: tabella di validazione dei calcoli, generata da `npm run validazione`.
- `test/`: forme chiuse, casi pubblicati, regole normative, casi limite, regressioni dell'audit, ricalcolo indipendente in Python, interfaccia nel browser. Tolleranze in `test/tolleranze.mjs`.

Metodi, convenzioni e validazione: [METODI.md](METODI.md). Limiti residui, in una pagina: [docs/LIMITI-1.0.0.md](docs/LIMITI-1.0.0.md). Verifiche: `npm test` (Node.js 22, Python 3, Chrome; `npm install` per il test nel browser). Senza browser: `npm run test:senza-browser`, senza dipendenze.

## Attribuzione
Basato su SlopeSite di Fabio Duronio, geologo: https://github.com/fabio-duronio/geohub-slopesite. Retini: Simbologia / Dati cartografici ISPRA – Servizio Geologico d'Italia, Progetto CARG (CC BY 4.0).

## Licenza
GNU AGPL v3 con termini aggiuntivi (attribuzione e nomi): vedi LICENSE e NOTICE.
