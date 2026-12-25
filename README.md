# GeoHub-SlopeSite

Stabilità dei pendii in terra secondo le NTC 2018 e la Circolare 7/2019: pendio indefinito ed equilibrio limite, in condizioni statiche, sismiche pseudostatiche e post-sisma.

**[Apri l'app](https://fabio-duronio.github.io/geohub-slopesite/)** · versione 1.2.0 · gratuita e open source

![SlopeSite](assets/og-image.png)

Applicazione nel browser senza server: i dati restano sul dispositivo dell'utente. È uno strumento di calcolo: ipotesi, dati e uso dei risultati restano responsabilità del professionista. 

**Da sapere prima dell'uso:**
- la superficie critica cercata è un minimo numerico, non garantito come minimo assoluto;
- il calcolo è verificato su forme chiuse e casi pubblicati, per le funzioni e nei limiti elencati in [METODI.md](METODI.md) §5; non è una certificazione e alcune funzioni non hanno un caso pubblicato;
- le soglie scelte dall'app, non dalle norme, sono dichiarate in [METODI.md](METODI.md) e [docs/CRITERIO-SPENCER.md](docs/CRITERIO-SPENCER.md).

## Cosa fa
- pendio naturale, fronte di scavo o rilevato: statica, sismica SLV e SLD, post-sisma;
- equilibrio limite con Bishop semplificato e Spencer (Fellenius solo per confronto), su superfici assegnate (circolari e poligonali) o con ricerca della superficie circolare critica; pendio indefinito;
- coefficiente sismico critico k_c, retroanalisi e sensibilità;
- verifiche e coefficienti delle NTC 2018, con paragrafo o tabella indicati in [METODI.md](METODI.md).

## Come si usa
Avviare un server locale nella cartella (`python3 -m http.server`) e aprire `http://localhost:8000`.

1. Scegliere il tipo di verifica: pendio naturale, oppure fronte di scavo o rilevato.
2. Inserire il profilo: a mano, con l'avvio rapido, incollando due colonne (distanza e quota) o da DXF testuale (linee e polilinee), con anteprima.
   La sezione si ingrandisce e si sposta (scala verticale ×1, ×2, ×5); con «Modifica sulla sezione» i punti di profilo, strati e linea piezometrica si trascinano, si aggiungono e si eliminano, con Annulla e Ripeti (mouse o penna).
3. Inserire terreni, falda, carichi, fessura, acqua libera, azione sismica e soglie. L'app non propone valori geotecnici.
4. «Calcola»: quadro delle condizioni, sezione con la superficie critica, le 10 successive e le superfici provate, conci, superfici scartate, k_c. A parte: retroanalisi, pendio indefinito, sensibilità.
5. Salvare il file `.slopesite.json` (solo ingressi: all'apertura si ricalcola), esportare il CSV dei conci, stampare in A4.

## Perimetro d'uso
È uno strumento di supporto per il professionista e **non** sostituisce la relazione geologica e geotecnica.

**Cosa non fa:**
- non propone valori geotecnici;
- non calcola muri, paratie e opere di stabilizzazione, né pendii in roccia;
- non analizza la filtrazione né calcola gli spostamenti;
- non cerca in automatico superfici non circolari;
- non considera l'acqua libera a valle in condizioni sismiche;
- non fa analisi probabilistiche e non stima da sé Δu.

## Documentazione
- [Metodi, convenzioni e limiti](METODI.md) e [criterio di Spencer](docs/CRITERIO-SPENCER.md)
- [Limiti residui](docs/LIMITI.md), con effetti misurati e rimedi
- [Validazione](docs/VALIDAZIONE.md) e [file di input dei casi prova](docs/casi-prova/LEGGIMI.md)
- [Novità delle versioni](CHANGELOG.md)

## Sviluppo
- `index.html`, `app/`: interfaccia; il calcolo gira in un Web Worker (`app/worker.js`).
- `modello/`: dati, file, importazioni, CSV.
- `moduli/`: calcolo puro, senza interfaccia. `verifica.js` è il punto d'ingresso: `calcolaCondizione`, `calcolaQuadro`, `coefficienteCritico`, `retroanalisi`, `calcolaIndefinito`.
- `modello/progetto.js`: dati di un progetto (`nuovoProgetto`) e controlli sugli ingressi (`validaProgetto`).
- `docs/VALIDAZIONE.md`: tabella di validazione dei calcoli, generata da `npm run validazione`.
- `test/`: forme chiuse, casi pubblicati, regole normative, casi limite, regressioni dell'audit, ricalcolo indipendente in Python, interfaccia nel browser. Tolleranze in `test/tolleranze.mjs`.

Verifiche: `npm test` (Node.js 22, Python 3, Chrome; `npm install` per il test nel browser). Senza browser: `npm run test:senza-browser`, senza dipendenze.

## Licenza e citazione

Copyright © 2026 Fabio Duronio, geologo. Licenza **GNU AGPL-3.0** con termini aggiuntivi ([LICENSE](LICENSE), [NOTICE](NOTICE)):

- **Uso libero**, anche professionale, per relazioni, progetti e studi.
- **Chi modifica o ridistribuisce** il codice, anche come servizio web, deve rilasciarlo con la stessa licenza e renderne disponibile il sorgente.
- **Attribuzione obbligatoria**: le versioni derivate riportano nell'interfaccia "Basato su SlopeSite di Fabio Duronio, geologo" con il link a questo repository.
- **Nomi**: "SlopeSite" e "GeoHub" non sono concessi in licenza; le versioni modificate usano un nome diverso.
- **Licenze commerciali** diverse dalla AGPL sono disponibili su richiesta.

Retini: Simbologia / Dati cartografici ISPRA – Servizio Geologico d'Italia, Progetto CARG (CC BY 4.0). Citazioni complete in [NOTICE](NOTICE).

Per citare lo strumento: *Duronio F., SlopeSite (GeoHub-SlopeSite), stabilità dei pendii secondo NTC 2018, versione X.Y.Z, https://github.com/fabio-duronio/geohub-slopesite*.

Per segnalare una discrepanza di calcolo o proporre una funzione: scheda [Issues](https://github.com/fabio-duronio/geohub-slopesite/issues/new/choose).
