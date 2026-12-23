# GeoHub-SlopeSite – Validazione dei calcoli

Documento generato da `npm run validazione`. I valori attesi vengono da forme chiuse o da pubblicazioni, mai da risultati dell'app. Le tolleranze sono fissate prima dell'esecuzione in `test/validazione/tolleranze.mjs`.

**Esito: 62 controlli, 59 superati, 0 falliti, 3 non concludenti.**

**La validazione non è completa.** I casi 2, 4 e 6 di Fredlund e Krahn (1977) non sono conclusivi, i casi ACADS sono noti da fonte secondaria e non è incluso alcun esempio risolto di manuale. Questi controlli non dimostrano la correttezza in ogni condizione d'uso.

## a) Soluzioni analitiche
Il valore atteso è calcolato nel test con la forma chiusa indicata.

| Caso | Metodo | FS atteso | FS app | Scarto | Tolleranza | Esito | Fonte |
|---|---|---|---|---|---|---|---|
| Pendio indefinito asciutto, c′ = 0 | Pendio indefinito | 1,5466 | 1,5466 | 0,000 % | ±0,0001 % | superato | forma chiusa, derivazione in METODI.md §3: tanφ′/tanβ |
| Pendio indefinito, falda al piano campagna | Pendio indefinito | 1,2769 | 1,2769 | 0,000 % | ±0,0001 % | superato | forma chiusa, derivazione in METODI.md §3: (γsat − γw)/γsat·tanφ′/tanβ |
| Pendio indefinito, c′–φ′ e falda intermedia | Pendio indefinito | 1,4788 | 1,4788 | 0,000 % | ±0,0001 % | superato | forma chiusa, derivazione in METODI.md §3 |
| Pendio indefinito, sisma, c′ = 0 | Pendio indefinito | 1,1748 | 1,1748 | 0,000 % | ±0,0001 % | superato | forma chiusa, derivazione in METODI.md §3: tanφ′/tan(β + ψ) |
| Pendio indefinito, c_u | Pendio indefinito | 1,1463 | 1,1463 | 0,000 % | ±0,0001 % | superato | forma chiusa, derivazione in METODI.md §3: c_u/(γ·z·sinβ·cosβ) |
| Lastra lunga a conci, senza falda | Spencer | 1,9264 | 1,9265 | 0,002 % | ±0,1 % | superato | forma chiusa, derivazione in METODI.md §3 (pendio indefinito, u = γw·h_w) |
| Lastra lunga a conci, con falda | Spencer | 1,5194 | 1,5195 | 0,004 % | ±0,1 % | superato | forma chiusa, derivazione in METODI.md §3 (pendio indefinito, u = γw·h_w) |
| Cerchio con φ = 0 | Fellenius | 1,3490 | 1,3490 | 0,004 % | ±0,1 % | superato | forma chiusa, derivazione in METODI.md §3: c_u·R²·θ/(W·d) |
| Cerchio con φ = 0 | Bishop | 1,3490 | 1,3490 | 0,004 % | ±0,1 % | superato | forma chiusa, derivazione in METODI.md §3: c_u·R²·θ/(W·d) |
| Cerchio con φ = 0 | Spencer | 1,3490 | 1,3490 | 0,004 % | ±0,1 % | superato | forma chiusa, derivazione in METODI.md §3: c_u·R²·θ/(W·d) |
| Cerchio con φ = 0 e k_h | Fellenius | 1,0637 | 1,0637 | 0,004 % | ±0,1 % | superato | forma chiusa, derivazione in METODI.md §3: momento aggiunto k_h·W·(y_c − y_G) |
| Cerchio con φ = 0 e k_h | Bishop | 1,0637 | 1,0637 | 0,004 % | ±0,1 % | superato | forma chiusa, derivazione in METODI.md §3: momento aggiunto k_h·W·(y_c − y_G) |
| Cuneo su superficie piana | Spencer | 1,0633 | 1,0633 | 0,000 % | ±0,1 % | superato | forma chiusa, derivazione in METODI.md §3: (c′L + W·cosα·tanφ′)/(W·sinα) |
| Cuneo su superficie piana, k_h, c′ = 0 | equilibrio delle forze | 0,8724 | 0,8724 | 0,000 % | ±0,1 % | superato | forma chiusa, derivazione in METODI.md §3 |

Dati di ingresso (m, kPa, kN/m³ se non indicato):
- Pendio indefinito asciutto, c′ = 0: φ′ 32°, β 22°, z 3 m
- Pendio indefinito, falda al piano campagna: φ′ 32°, β 14°, γsat 20, z = h_w = 3 m
- Pendio indefinito, c′–φ′ e falda intermedia: c′ 6 kPa, φ′ 26°, γ 18, γsat 20, β 18°, z 4 m, h_w 1,5 m
- Pendio indefinito, sisma, c′ = 0: k_h 0,10, k_v −0,05
- Pendio indefinito, c_u: c_u 35 kPa, γ 19, β 20°, z 5 m
- Lastra lunga a conci, senza falda: c′ 5 kPa, φ′ 26°, γ 20, β 18°, z 2 m, h_w 0 m; lunghezze 800 e 1600 m estrapolate
- Lastra lunga a conci, con falda: c′ 5 kPa, φ′ 26°, γ 20, β 18°, z 2 m, h_w 1 m; lunghezze 800 e 1600 m estrapolate
- Cerchio con φ = 0: c_u 42 kPa, γ 18,5; centro (34; 30), R 23 m; θ 1,7320 rad, area 210,29 m², momento 28527 kNm/m
- Cerchio con φ = 0 e k_h: come sopra, k_h 0,12
- Cuneo su superficie piana: H 12 m, parete 65°, piano 32°, c′ 9 kPa, φ′ 27°, γ 19
- Cuneo su superficie piana, k_h, c′ = 0: stessa geometria, c′ 0, φ′ 34°, k_h 0,10

## b) Identità
Il valore «atteso» è quello che l'identità impone, non un riferimento esterno.

| Caso | Metodo | FS atteso | FS app | Scarto | Tolleranza | Esito | Fonte |
|---|---|---|---|---|---|---|---|
| Fellenius = Bishop con φ = 0 | Fellenius/Bishop | 1,3499 | 1,3499 | 0,000 % | ±0,0001 % | superato | identità, nessun valore di riferimento |
| Traslazione di (1234; 567) m | Fellenius | 1,0980 | 1,0980 | 0,000 % | ±0,0001 % | superato | identità, nessun valore di riferimento |
| Specchiatura destra–sinistra | Fellenius | 1,0980 | 1,0980 | 0,000 % | ±0,0001 % | superato | identità, nessun valore di riferimento |
| Traslazione di (1234; 567) m | Bishop | 1,2234 | 1,2234 | 0,000 % | ±0,0001 % | superato | identità, nessun valore di riferimento |
| Specchiatura destra–sinistra | Bishop | 1,2234 | 1,2234 | 0,000 % | ±0,0001 % | superato | identità, nessun valore di riferimento |
| Traslazione di (1234; 567) m | Spencer | 1,2243 | 1,2243 | 0,000 % | ±0,0001 % | superato | identità, nessun valore di riferimento |
| Specchiatura destra–sinistra | Spencer | 1,2243 | 1,2243 | 0,000 % | ±0,0001 % | superato | identità, nessun valore di riferimento |
| Rotazione di −8° con la gravità, φ = 0 | Bishop | 1,3490 | 1,3491 | 0,007 % | ±0,1 % | superato | identità sul valore in forma chiusa |
| Rotazione di 8° con la gravità, φ = 0 | Bishop | 1,3490 | 1,3490 | 0,003 % | ±0,1 % | superato | identità sul valore in forma chiusa |
| Somma delle forze orizzontali, cerchio | Spencer | 0 (residuo) | 0 | — | 1,0e−6 | superato | identità, nessun valore di riferimento |
| Somma delle forze verticali, cerchio | Spencer | 0 (residuo) | 0 | — | 1,0e−6 | superato | identità, nessun valore di riferimento |
| Somma dei momenti, cerchio | Spencer | 0 (residuo) | 0 | — | 1,0e−6 | superato | identità, nessun valore di riferimento |
| Equilibrio del singolo concio (massimo residuo), cerchio | Spencer | 0 (residuo) | 0 | — | 1,0e−6 | superato | identità, nessun valore di riferimento |
| Somma delle forze orizzontali, poligonale | Spencer | 0 (residuo) | 0 | — | 1,0e−6 | superato | identità, nessun valore di riferimento |
| Somma delle forze verticali, poligonale | Spencer | 0 (residuo) | 0 | — | 1,0e−6 | superato | identità, nessun valore di riferimento |
| Somma dei momenti, poligonale | Spencer | 0 (residuo) | 0 | — | 1,0e−6 | superato | identità, nessun valore di riferimento |
| Equilibrio del singolo concio (massimo residuo), poligonale | Spencer | 0 (residuo) | 0 | — | 1,0e−6 | superato | identità, nessun valore di riferimento |

Dati di ingresso (m, kPa, kN/m³ se non indicato):
- Traslazione di (1234; 567) m: tre strati, falda, sovraccarico, k_h e k_v
- Specchiatura destra–sinistra: tre strati, falda, sovraccarico, k_h e k_v
- Rotazione di −8° con la gravità, φ = 0: gravità ruotata resa con k_h = sinψ e k_v = cosψ − 1
- Rotazione di 8° con la gravità, φ = 0: gravità ruotata resa con k_h = sinψ e k_v = cosψ − 1

## c) Casi pubblicati
Fredlund e Krahn: dati e valori riscontrati sull'articolo originale. ACADS: noti da raccolte di verifica pubblicate da terzi, originale non consultato.

| Caso | Metodo | FS atteso | FS app | Scarto | Tolleranza | Esito | Fonte |
|---|---|---|---|---|---|---|---|
| ACADS 1(a), omogeneo | Bishop, critica cercata | 1,000 | 0,9851 | −1,487 % | ±2 % | superato | Giam e Donald (1989), ACADS; citazione indiretta, pagina non verificata |
| ACADS 1(c), tre strati | Bishop, critica cercata | 1,390 | 1,4030 | 0,932 % | ±2 % | superato | Giam e Donald (1989), ACADS; citazione indiretta, pagina non verificata |
| ACADS 1(d), tre strati, k_h 0,15 | Bishop, critica cercata | 1,000 | 1,0130 | 1,298 % | ±2 % | superato | Giam e Donald (1989), ACADS; citazione indiretta, pagina non verificata |
| Fredlund e Krahn, caso 1 (asciutto) | Fellenius | 1,928 | 1,9285 | 0,027 % | ±1 % | superato | Fredlund e Krahn (1977), Can. Geotech. J. 14, 429–439; originale consultato: fig. 8 p. 435, tab. 2 p. 436 |
| Fredlund e Krahn, caso 1 (asciutto) | Bishop | 2,080 | 2,0829 | 0,141 % | ±1 % | superato | Fredlund e Krahn (1977), Can. Geotech. J. 14, 429–439; originale consultato: fig. 8 p. 435, tab. 2 p. 436 |
| Fredlund e Krahn, caso 1 (asciutto) | Spencer | 2,073 | 2,0761 | 0,149 % | ±1 % | superato | Fredlund e Krahn (1977), Can. Geotech. J. 14, 429–439; originale consultato: fig. 8 p. 435, tab. 2 p. 436 |
| Fredlund e Krahn, caso 3 (r_u 0,25) | Fellenius | 1,607 | 1,6082 | 0,073 % | ±1 % | superato | Fredlund e Krahn (1977), Can. Geotech. J. 14, 429–439; originale consultato: fig. 8 p. 435, tab. 2 p. 436 |
| Fredlund e Krahn, caso 3 (r_u 0,25) | Bishop | 1,766 | 1,7697 | 0,209 % | ±1 % | superato | Fredlund e Krahn (1977), Can. Geotech. J. 14, 429–439; originale consultato: fig. 8 p. 435, tab. 2 p. 436 |
| Fredlund e Krahn, caso 3 (r_u 0,25) | Spencer | 1,761 | 1,7642 | 0,184 % | ±1 % | superato | Fredlund e Krahn (1977), Can. Geotech. J. 14, 429–439; originale consultato: fig. 8 p. 435, tab. 2 p. 436 |
| Fredlund e Krahn, caso 5 (linea piezometrica) | Fellenius | 1,693 | 1,6940 | 0,059 % | ±1 % | superato | Fredlund e Krahn (1977), Can. Geotech. J. 14, 429–439; originale consultato: fig. 8 p. 435, tab. 2 p. 436 |
| Fredlund e Krahn, caso 5 (linea piezometrica) | Bishop | 1,834 | 1,8375 | 0,192 % | ±1 % | superato | Fredlund e Krahn (1977), Can. Geotech. J. 14, 429–439; originale consultato: fig. 8 p. 435, tab. 2 p. 436 |
| Fredlund e Krahn, caso 5 (linea piezometrica) | Spencer | 1,830 | 1,8326 | 0,144 % | ±1 % | superato | Fredlund e Krahn (1977), Can. Geotech. J. 14, 429–439; originale consultato: fig. 8 p. 435, tab. 2 p. 436 |
| Fredlund e Krahn, caso 2 (strato debole) | Spencer | 1,373 | 1,332 – 1,398 | — | ±1 % | non concludente | Fredlund e Krahn (1977), Can. Geotech. J. 14, 429–439; originale consultato: fig. 8 p. 435, tab. 2 p. 436 |
| Fredlund e Krahn, caso 4 (strato debole) | Spencer | 1,118 | 1,087 – 1,146 | — | ±1 % | non concludente | Fredlund e Krahn (1977), Can. Geotech. J. 14, 429–439; originale consultato: fig. 8 p. 435, tab. 2 p. 436 |
| Fredlund e Krahn, caso 6 (strato debole) | Spencer | 1,245 | 1,215 – 1,275 | — | ±1 % | non concludente | Fredlund e Krahn (1977), Can. Geotech. J. 14, 429–439; originale consultato: fig. 8 p. 435, tab. 2 p. 436 |

Dati di ingresso (m, kPa, kN/m³ se non indicato):
- ACADS 1(a), omogeneo: c′ 3 kPa, φ′ 19,6°, γ 20
- ACADS 1(c), tre strati: c′ 0 / 5,3 / 7,2 kPa, φ′ 38 / 23 / 20°, γ 19,5
- ACADS 1(d), tre strati, k_h 0,15: come 1(c), k_h 0,15
- Fredlund e Krahn, caso 1 (asciutto): H 40 ft, pendio 2:1, c′ 600 psf, φ′ 20°, γ 120 pcf; centro (120; 90) ft, R 80 ft
- Fredlund e Krahn, caso 3 (r_u 0,25): H 40 ft, pendio 2:1, c′ 600 psf, φ′ 20°, γ 120 pcf; centro (120; 90) ft, R 80 ft
- Fredlund e Krahn, caso 5 (linea piezometrica): H 40 ft, pendio 2:1, c′ 600 psf, φ′ 20°, γ 120 pcf; centro (120; 90) ft, R 80 ft
- Fredlund e Krahn, caso 2 (strato debole): spessore dello strato debole non quotato nell'articolo: calcolato con 1 e 0,1 ft
- Fredlund e Krahn, caso 4 (strato debole): spessore dello strato debole non quotato nell'articolo: calcolato con 1 e 0,1 ft
- Fredlund e Krahn, caso 6 (strato debole): spessore dello strato debole non quotato nell'articolo: calcolato con 1 e 0,1 ft

## d) Sensibilità
Un solo parametro varia alla volta; FS deve crescere o calare sempre. Base: c′ 10 kPa, φ′ 24°, falda a quota 15 m, k_h 0,05.

| Parametro | Valori | FS deve | Metodo | FS app | Esito |
|---|---|---|---|---|---|
| c′ (kPa) | 0 / 5 / 10 / 20 / 40 | crescere | Fellenius | 0,810 / 0,941 / 1,071 / 1,333 / 1,856 | superato |
| c′ (kPa) | 0 / 5 / 10 / 20 / 40 | crescere | Bishop | 0,972 / 1,105 / 1,237 / 1,503 / 2,031 | superato |
| c′ (kPa) | 0 / 5 / 10 / 20 / 40 | crescere | Spencer | 0,984 / 1,113 / 1,243 / 1,504 / 2,026 | superato |
| c′ (kPa) | 0 / 5 / 10 / 20 / 40 | crescere | Bishop, critica cercata | 0,799 / 1,052 / 1,211 / 1,497 / 2,013 | superato |
| φ′ (°) | 14 / 19 / 24 / 29 / 34 | crescere | Fellenius | 0,715 / 0,888 / 1,071 / 1,270 / 1,488 | superato |
| φ′ (°) | 14 / 19 / 24 / 29 / 34 | crescere | Bishop | 0,810 / 1,017 / 1,237 / 1,475 / 1,737 | superato |
| φ′ (°) | 14 / 19 / 24 / 29 / 34 | crescere | Spencer | 0,811 / 1,020 / 1,243 / 1,484 / 1,750 | superato |
| φ′ (°) | 14 / 19 / 24 / 29 / 34 | crescere | Bishop, critica cercata | 0,805 / 1,004 / 1,211 / 1,432 / 1,673 | superato |
| quota falda a monte (m) | 11 / 13 / 15 / 17 / 19 | calare | Fellenius | 1,216 / 1,153 / 1,071 / 0,974 / 0,862 | superato |
| quota falda a monte (m) | 11 / 13 / 15 / 17 / 19 | calare | Bishop | 1,381 / 1,317 / 1,237 / 1,146 / 1,045 | superato |
| quota falda a monte (m) | 11 / 13 / 15 / 17 / 19 | calare | Spencer | 1,383 / 1,321 / 1,243 / 1,154 / 1,056 | superato |
| quota falda a monte (m) | 11 / 13 / 15 / 17 / 19 | calare | Bishop, critica cercata | 1,323 / 1,280 / 1,211 / 1,119 / 1,007 | superato |
| k_h | 0 / 0,05 / 0,1 / 0,15 / 0,2 | calare | Fellenius | 1,209 / 1,071 / 0,963 / 0,876 / 0,804 | superato |
| k_h | 0 / 0,05 / 0,1 / 0,15 / 0,2 | calare | Bishop | 1,389 / 1,237 / 1,118 / 1,023 / 0,945 | superato |
| k_h | 0 / 0,05 / 0,1 / 0,15 / 0,2 | calare | Spencer | 1,391 / 1,243 / 1,128 / 1,038 / 0,964 | superato |
| k_h | 0 / 0,05 / 0,1 / 0,15 / 0,2 | calare | Bishop, critica cercata | 1,358 / 1,211 / 1,093 / 0,998 / 0,919 | superato |

## Tolleranze
| Valore | Natura dello scarto ammesso | Motivo |
|---|---|---|
| 1,0e−6 | aritmetica | stessa espressione in forma chiusa: resta solo l'arrotondamento |
| 1,0e−6 | aritmetica | stesso problema scritto in altre coordinate: resta la soglia di arresto delle iterazioni (1e-8) |
| 0,1 % | discretizzazione | 200 conci: l'errore della corda rispetto all'arco cala con il quadrato della larghezza |
| 0,1 % | discretizzazione | estrapolazione a lunghezza infinita da 800 e 1600 m: l'effetto degli estremi cala con 1/L e si elimina; resta il termine 1/L² |
| 1,0e−6 | aritmetica | residuo diviso per il peso totale (o peso × lunghezza) |
| 2 % | ricerca + dati | FS di riferimento arrotondato a 0,01 e superficie critica cercata, non assegnata (scheda 1.0, §7) |
| 1 % | discretizzazione + dati | superficie assegnata e FS pubblicato con tre decimali; unità anglosassoni convertite |

## Falliti
Nessuno.

## Prima esecuzione: controlli falliti e cause
Tre controlli della prima versione della suite sono falliti. Formule del motore non modificate; sono stati riprogettati i test.

| Caso | Atteso | App | Scarto | Tolleranza | Causa accertata | Rimedio nel test |
|---|---|---|---|---|---|---|
| Lastra lunga 400 m, senza falda | 1,9264 | 1,9538 | 1,42 % | ±1 % | Effetto degli estremi, stimato troppo basso: lo scarto si dimezza a ogni raddoppio della lunghezza (2,82 – 1,42 – 0,72 – 0,36 – 0,18 % da 200 a 3200 m) | estrapolazione a lunghezza infinita, tolleranza ridotta a 0,1 % |
| Lastra lunga 400 m, con falda | 1,5194 | 1,5472 | 1,83 % | ±1 % | come sopra (3,60 – 1,83 – 0,92 – 0,46 – 0,23 %) | come sopra |
| Cuneo piano con k_h, c′ 9 kPa | 0,8727 | 0,8742 | 0,18 % | ±0,1 % | Convenzione C4: con λ = 0 otto conci sottili hanno N′ < 0 e attrito nullo, mentre la forma chiusa lo conta negativo; con c′ = 0 nessun concio ha N′ < 0 e lo scarto è nullo | c′ = 0 |

## Ricerca della superficie critica: confronto indipendente (audit del 22/12/2026)
Il FS critico è un **minimo numerico**, il più basso tra le superfici provate: non è garantito che sia il minimo assoluto. Confronto con una ricerca scritta a parte (altra parametrizzazione, altro codice), soglia 1 %, griglia 48 × 48 × 20. Questi confronti non fanno parte di `npm test`.

| Campione simulato | Sezioni | FS dell'app più alto di oltre l'1 % | Scarto massimo |
|---|---|---|---|
| Primo, 8 tipi di sezione | 240 | 0 | 0,7 % |
| Secondo, altro seme | 160 | 1 | **1,8 %** (strato debole sottile inclinato: 1,2429 contro 1,2208) |
| SLD con ψ₂·Q, 4 tipi di sezione | 60 | 3 | 1,6 % (tutte tra le 15 con uno strato debole di 0,4 m) |

L'app non riconosce questi casi e non li segnala uno per uno. Con strati deboli sottili o inclinati ripetere la ricerca con zone di ingresso e uscita o con il punto obbligato, oppure assegnare una poligonale nello strato.

## Limiti della validazione
- ACADS: citazione indiretta. Pagine e dati vanno riscontrati sull'originale.
- Fredlund e Krahn, casi 2, 4 e 6: lo spessore dello strato debole non è quotato nell'articolo e cambia FS di circa il 5 %. Con lo spessore letto a occhio dalla figura 8 (circa 1 ft) FS risulta dal 2,4 al 3,0 % sotto i valori pubblicati, fuori tolleranza. I casi non validano il calcolo.
- Convenzione C4: dove N′ < 0 l'attrito è nullo e non negativo, quindi FS può risultare leggermente più alto (0,18 % nel cuneo qui sopra). L'app lo segnala con un avviso.
- Nessun esempio risolto di manuale è incluso: non ne è disponibile uno con dati, pagina e risultato verificati.
- Senza un caso pubblicato: sovraccarichi, fessura di trazione, acqua libera, k_c. Sono coperti solo da forme chiuse e dal ricalcolo indipendente in Python (`test/verifica_motore.py`).
