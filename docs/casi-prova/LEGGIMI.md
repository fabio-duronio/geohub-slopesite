# File di progetto dei casi ACADS

ACADS, Giam e Donald 1989, valori riportati da manuali di verifica. Regola dell'esito, riferimenti e incongruenze delle fonti: [VALIDAZIONE.md](../VALIDAZIONE.md).

Si aprono nell'app con «Apri». Valori con 50 conci, come li mostra l'app: troncati al terzo decimale, quindi fino a 0,001 sotto quelli arrotondati di VALIDAZIONE.md.

| File | Condizione | Metodo | FS all'apertura | Esito in VALIDAZIONE.md |
|---|---|---|---|---|
| `acads-1a.slopesite.json` | Statica | Bishop | 0,985 | informativo |
| `acads-1b.slopesite.json` | Statica | Bishop | 1,589 | informativo |
| `acads-1c.slopesite.json` | Statica | Bishop | 1,402 | superato |
| `acads-1d.slopesite.json` | Sismica SLD | Bishop | 1,003 con k_v = ±0,075 | superato con k_v = 0 (FS 1,013) |
| `acads-2a.slopesite.json` | Statica | Bishop | 1,947 | superato |
| `acads-2b.slopesite.json` | Statica | Bishop | 2,206 | superato |
| `acads-3b.slopesite.json` | Statica | Spencer | 1,278 | informativo |

Scelte fatte solo per riprodurre i casi, non indicazioni per un progetto:
- «Pendio naturale, prima rottura»: con «fronte di scavo o rilevato» la condizione statica applica i coefficienti A2+M2 e FS cambia.
- Parametri indicati come «di picco»: la fonte non lo precisa, l'app lo richiede.
- γsat uguale a γ: la fonte dà un solo peso di volume.
- 1(b): fessura di 3,81 m, dalla formula 2c/(γ·√k_a), piena d'acqua.
- 1(d): a_g 0,15 g, S_S 1 e β_s = 1 allo SLD danno k_h = 0,15. L'app aggiunge sempre k_v = ±0,5·k_h, assente nel caso pubblicato: il file non riproduce il FS di confronto. Le altre condizioni di questo file non fanno parte del caso.
- 2(a) e 2(b): rinfianchi, transizioni e filtro hanno gli stessi parametri e formano un solo terreno; è distinto solo il nucleo. In 2(a) la superficie critica è corticale: gli avvisi dell'app sullo spessore minimo e sul bordo della ricerca sono attesi.

I file sono generati dai dati dei test (`node test/acads.test.mjs --scrivi`) e controllati da `npm test`.
