# GeoHub-SlopeSite – Criterio del denominatore nel metodo di Spencer

Documento generato da `npm run criterio-spencer` (campione simulato, seme 20261222). Regola: se in almeno un concio, per almeno una delle azioni calcolate, D < 0,2 e il metodo che decide è Spencer, l'app mostra FS ma nessun esito. Con D tra 0,2 e 0,4 l'esito c'è, con un avviso di possibile sovrastima.

## Definizione
Per ogni concio l'equilibrio alle traslazioni con X = λ·E dà (METODI.md §3):

N = [V − A·sinα − λ·(H − A·cosα)] / D, con D = cosα + t·sinα + λ·(sinα − t·cosα)

- α: inclinazione della base, positiva se scende verso valle; all'uscita, dove la superficie risale, è negativa.
- t = tanφ′/F (φ già ridotto con M2, dove previsto) e A = (c′ − u·tanφ′)·l/F. Nei conci con N′ < 0 l'attrito è nullo: t = 0 e A = c′·l/F (convenzione C4).
- F e λ: valori della soluzione, cioè il FS stampato e il λ della tabella dei metodi.

Posti tanφ_m = tanφ′/F e tanθ = λ, D ha la forma chiusa:

**D = cos(α − φ_m − θ) / (cosφ_m · cosθ)**

Il denominatore considerato è il minimo tra i conci e tra le azioni (segni di k_v, combinazioni dei carichi). Con λ = 0 coincide con m_α di Bishop.

## Come ricontrollarlo
Dalla tabella dei conci (α, tan φ), dal FS e da λ si ricalcola D concio per concio. Esempio: φ_m = 25°, θ = 20°, α = −35° (uscita che risale di 35°): D = cos(−80°)/(cos 25°·cos 20°) = 0,17/(0,91·0,94) = 0,20.
`test/audit.test.mjs` verifica sia la forma chiusa sia il ricalcolo dalla tabella.

## Perché un D piccolo è un problema
1. **Amplificazione.** N è inversamente proporzionale a D: un errore sul numeratore si riporta su N moltiplicato per 1/D, cioè per 5 con D = 0,2 e per 20 con D = 0,05. Per D → 0 N tende all'infinito; per D < 0 cambia segno e la soluzione non è ammissibile.
2. **Significato fisico.** D si annulla quando α − φ_m − θ = −90°: la risultante alla base diventa parallela alle forze d'interconcio e il concio non può più equilibrare la spinta. Succede con uscite troppo ripide. Avvicinandosi, N e resistenza crescono senza limite e FS risulta sovrastimato.

## Perché 0,2
È una **scelta dell'app**, non un valore di norma né attribuito a Spencer (1967), il cui testo originale non è stato consultato. Motivi:
- è la stessa soglia adottata per m_α in Bishop (convenzione C5), di cui D è l'estensione a λ ≠ 0;
- separa i casi in cui il FS dipende soprattutto dalla pendenza scelta per l'uscita, come mostra il campione.

**Campione:** 400 poligonali su pendii omogenei simulati (H 8–20 m, pendenza 1,3–3:1, c′ 0–20 kPa, φ′ 16–38°, uscita 8–60°, k_h fino a 0,15 nel 30 % dei casi); 399 con soluzione, 1 senza soluzione o senza termine di confronto. *Rapporto* = FS diviso il FS minimo ottenuto cambiando solo la pendenza dell'uscita (6–60°, D ≥ 0,2): 1 significa nessuna sovrastima. Il rapporto confronta superfici diverse: misura quanto il FS dipende dalla pendenza scelta per l'uscita, non un errore del calcolo sulla singola superficie.

| D minimo | Casi | Rapporto, mediana | Rapporto, 90° percentile | Rapporto massimo |
|---|---|---|---|---|
| 0,00–0,05 | 2 | 2,45 | 2,45 | 2,45 |
| 0,05–0,10 | 13 | 2,29 | 4,00 | 5,80 |
| 0,10–0,20 | 74 | 1,89 | 5,35 | 13,44 |
| 0,20–0,30 | 71 | 1,40 | 2,09 | 6,06 |
| 0,30–0,40 | 44 | 1,15 | 1,55 | 2,34 |
| 0,40–0,60 | 88 | 1,05 | 1,18 | 1,42 |
| oltre 0,60 | 107 | 1,01 | 1,05 | 1,16 |

Confronto tra soglie:

| Soglia | Casi senza esito | di cui con sovrastima < 10 % | Con esito e sovrastima > 25 % | Rapporto massimo con esito |
|---|---|---|---|---|
| 0,1 | 3,8 % | 0,0 % | 135 su 384 | 13,44 |
| 0,2 | 22,3 % | 0,0 % | 64 su 310 | 6,06 |
| 0,3 | 40,1 % | 1,3 % | 14 su 239 | 2,34 |

Il passaggio è graduale e nessuna soglia separa nettamente i casi: sopra 0,2 la sovrastima non è esclusa, da qui l'avviso fino a 0,4. Una soglia più alta sarebbe più prudente ma toglierebbe l'esito a molte più superfici. Con poligonali che escono ripide conviene provare più pendenze di uscita e usare il FS minore. Le frequenze valgono per questo campione, non per i casi reali.
