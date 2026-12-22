# Novità

## 1.0.0 – in preparazione
- Motore di calcolo: pendio indefinito, Fellenius, Bishop semplificato, Spencer; ricerca del cerchio critico; azione sismica e regole NTC 2018; k_c e retroanalisi.
- Test: forme chiuse, casi pubblicati, norme, casi limite, ricalcolo indipendente in Python.
- Validazione dei calcoli in quattro livelli (soluzioni analitiche, identità, casi pubblicati, sensibilità) con tabella in `docs/VALIDAZIONE.md`.
- Superficie assegnata che delimita più volumi: calcolato quello di area maggiore, con avviso (prima il più lungo, senza avviso).
- Spencer con denominatore di N minore di 0,2: FS mostrato ma nessun esito.
- Interfaccia: inserimento dati con avvio rapido e importazione (testo, CSV, DXF), calcolo in Web Worker, quadro delle condizioni, sezione con retini CARG e superfici colorate per FS, conci e forze, retroanalisi, pendio indefinito, sensibilità, file `.slopesite.json`, CSV dei conci, stampa A4.
- Test dell'interfaccia in Node.js e nel browser.
- Audit indipendente per metodo, per norme e per interfaccia e stampa. Formule invariate. Corretti, con test di regressione (`test/audit.test.mjs`):
  - superfici scartate per un carico variabile favorevole, con FS critico troppo alto;
  - zone di ricerca fuori dalla sezione accettate senza avviso;
  - esito post-sisma con un dato che non agisce sui terreni attraversati;
  - numeri non validi ignorati al ridisegno del modulo;
  - h_w vuoto letto come zero; r_u e sovraccarichi ignorati nel pendio indefinito;
  - avvisi mancanti: k_c, contatto tra terreni, cerchio oltre la sezione, frane, risposta sismica locale;
  - strato debole attraversato da un solo concio; poligonale su un vertice del profilo;
  - ricerca più fitta (minimo mancato fino al 6,7 % con strati sottili); superfici elencate ricalcolate sullo stesso volume;
  - k_c e retroanalisi: un salto di FS non è più accettato come soluzione;
  - Spencer: attrito azzerato per errore in conci compressi (57 casi su 1644 nel campione simulato);
  - post-sisma di fronti di scavo e rilevati: coefficienti unitari e γ_R = 1,2 (NTC 2018, §7.11.1 e §7.11.4), non più soglia del progettista;
  - post-sisma di fronti di scavo e rilevati: carichi variabili con ψ₂·Q (NTC 2018, §2.5.3, [2.5.5]), prima per intero. È un'interpretazione, coerente con γ_R = 1,2: nessun passo delle norme indica la combinazione per l'analisi statica dopo il sisma;
  - post-sisma dei pendii naturali: ψ₂·Q con la stessa combinazione, sempre come interpretazione; C7.11.3.5 («valori caratteristici» delle azioni) è letta come riferita ai γ e non ai ψ;
  - ψ₂ dalla categoria di carico (Tab. 2.5.I), con avviso se inserito a mano; per il traffico stradale nessun valore predefinito e avviso sulla regola dei ponti (§5.1.3.12, Tab. 5.1.VI);
  - carichi G2 in sismica e post-sisma: calcolo invariato (per intero), dichiarato in METODI, negli avvisi e in stampa, con l'effetto non cautelativo se favorevoli;
  - controlli su unità delle accelerazioni, scambio SLV–SLD, massimi di S_S e S_T; S_T richiesto anche in base al profilo;
  - Spencer: criterio del denominatore documentato e riproducibile (`npm run criterio-spencer`), avviso tra 0,2 e 0,4;
  - dichiarati accanto al risultato il minimo numerico e, nella documentazione, i limiti della validazione;
  - stampa: ingressi come inseriti, data, fonte dei retini, coefficienti A2+M2.
