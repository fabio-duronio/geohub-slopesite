# Novità

## Non rilasciato
- Stampa: la tabella dei metodi non si spezza più fra due pagine.
- Legenda: «retino non riconosciuto» non compare quando il campo «Natura» è vuoto.
- Stampa post-sisma: indicati solo i dati inseriti (Δu, riduzione di c_u).

## 1.2.0 – 25/12/2026
- Carichi G2: spunta «può mancare» per ogni carico, spenta se non la si attiva. Si calcola anche senza il carico (peso e inerzia) in tutte le condizioni e per k_c; vale il FS minore (NTC 2018, §2.5.3; Circolare 7/2019, C2.5). Indicata in stampa.
- Nota negli ingressi e in stampa: un carico a cavallo tra zona favorevole e sfavorevole va suddiviso.
- Avviso N′ < 0: dice che FS può risultare più alto. In `docs/LIMITI.md` l'effetto misurato, fino al 2,2 %.
- Ricerca con più carichi G2 o Q molto più rapida, con lo stesso minimo.
- Validazione: sovraccarichi, fessura piena d'acqua e k_c su tre pendii contro forme chiuse; casi 2, 4 e 6 di Fredlund e Krahn indicati come informativi.
- 40 file di input dei casi prova in `docs/casi-prova`, con valore atteso, valore dell'app ed esito.
- I file salvati con le versioni precedenti si aprono senza modifiche e danno lo stesso FS.

## 1.1.2 – 24/12/2026
- Validazione estesa su casi pubblicati: EM 1110-2-1902 (7 confronti), fessura di trazione, Wright e Roecker 1984 (5), k_c, Loukidis et al. 2003 (4).
- Casi ACADS (Giam e Donald 1989, valori riportati da manuali di verifica): esito per 1(c), 1(d), 2(a), 2(b); informativi 1(a), 1(b), 3(b).
- Sette file di progetto dei casi ACADS in `docs/casi-prova`.
- `METODI.md`: corretto il collegamento ai limiti residui.
- Motore di calcolo, formule, formato del file e struttura della stampa invariati.

## 1.1.1 – 23/12/2026
- Pulizia del codice: rimosse due costanti non usate ed esportazioni superflue.
- README con le sezioni «Cosa fa», «Come si usa», «Perimetro d’uso», «Documentazione».
- Limiti residui in `docs/LIMITI.md`.
- Motore di calcolo, formule, formato del file e contenuto della stampa invariati.

## 1.1.0 – 23/12/2026
- Disposizione: su schermo largo dati a sinistra e, a destra, sezione, FS, esito e stato del calcolo sempre in vista; sotto 1100 px una colonna.
- Dati in schede, con segno sulla scheda che contiene errori; il clic sull'errore apre il campo. Barra dei comandi fissa.
- Terreni in tabella, una riga ciascuno, con i dettagli apribili; tinta diversa per strato quando manca la natura.
- Punti di profilo, basi e linea piezometrica in tabella.
- «Modifica sulla sezione», con mouse o penna: trascinamento, doppio clic per aggiungere, clic destro per eliminare.
- Annulla e Ripeti (Ctrl+Z, Ctrl+Y).
- Nota a video quando la base di uno strato esce dal terreno.
- Sezione: zoom fino a ×20 (rotella, +, −, «Adatta») e spostamento della vista; scala verticale ×1, ×2, ×5; coordinate sotto il cursore.
- Modifica sulla sezione: aggancio a punti e linee, disegno di una linea nuova, spostamento verticale di un'intera linea.
- Motore di calcolo, formule, formato del file e contenuto della stampa invariati.

## 1.0.1 – 23/12/2026, pubblicata insieme alla 1.1.0
- Quadro delle condizioni, a video e in stampa: ogni avviso è scritto una sola volta sotto la tabella, numerato, con le condizioni a cui si riferisce. Gli errori restano nella colonna.
- Etichette di riga del quadro allineate in alto (su schermo stretto finivano a metà riga).
- Validazione: Fredlund e Krahn (1977) riscontrato sull'articolo originale (fig. 8, tab. 2). I casi 2, 4 e 6 restano non conclusivi.
- Formule invariate.

## 1.0.0 – 22/12/2026
- Motore di calcolo: pendio indefinito, Fellenius, Bishop semplificato, Spencer; ricerca del cerchio critico; azione sismica e regole NTC 2018; k_c e retroanalisi.
- Test: forme chiuse, casi pubblicati, norme, casi limite, ricalcolo indipendente in Python.
- Validazione dei calcoli in quattro livelli (soluzioni analitiche, identità, casi pubblicati, sensibilità) con tabella in `docs/VALIDAZIONE.md`.
- Superficie assegnata che delimita più volumi: calcolato quello di area maggiore, con avviso (prima il più lungo, senza avviso).
- Spencer con denominatore di N minore di 0,2: FS mostrato ma nessun esito.
- Interfaccia: inserimento dati con avvio rapido e importazione (testo, CSV, DXF), calcolo in Web Worker, quadro delle condizioni, sezione con retini CARG e superfici colorate per FS, conci e forze, retroanalisi, pendio indefinito, sensibilità, file `.slopesite.json`, CSV dei conci, stampa A4.
- Test dell'interfaccia in Node.js e nel browser.
- Identità comune alle app GeoHub: logo, icone, immagine di anteprima, licenza e citazione nel README, moduli per le segnalazioni.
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
  - Spencer con ψ₂, k_c e ricerca in SLD riscontrati con un ricalcolo separato (`test/validazione/psi2/`); limiti residui in `docs/LIMITI-1.0.0.md`;
  - avvisi specifici, a video e in stampa: strato debole sottile con la ricerca (verificare con una poligonale assegnata) e carico G2 a valle su terreno tenero (ripetere il calcolo senza);
  - stampa: ingressi come inseriti, data, fonte dei retini, coefficienti A2+M2.
