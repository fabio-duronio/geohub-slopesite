# GeoHub-SlopeSite – Validazione dei calcoli

Documento generato da `npm run validazione`. I valori attesi vengono da forme chiuse o da pubblicazioni, mai da risultati dell'app. Le tolleranze sono fissate prima dell'esecuzione in `test/validazione/tolleranze.mjs`.

**Esito: 96 controlli, 96 superati, 0 falliti.** In più 6 confronti informativi, senza esito e fuori dal conto.

**La validazione non è completa.** I casi 2, 4 e 6 di Fredlund e Krahn (1977) sono informativi, i casi ACADS sono noti da fonte secondaria e alcune funzioni non hanno un caso pubblicato (vedi «Limiti della validazione»). Questi controlli non dimostrano la correttezza in ogni condizione d'uso.

## a) Soluzioni analitiche
Il valore atteso è calcolato nel test con la forma chiusa indicata.

| Caso | Metodo | Atteso (FS o k_c) | App | Scarto | Tolleranza | Esito | Fonte |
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
| Sovraccarico a monte (sfavorevole) | Fellenius | 1,2191 | 1,2191 | 0,003 % | ±0,1 % | superato | forma chiusa, derivazione in METODI.md §3 |
| Sovraccarico a monte (sfavorevole) | Bishop | 1,2191 | 1,2191 | 0,003 % | ±0,1 % | superato | forma chiusa, derivazione in METODI.md §3 |
| Sovraccarico a monte (sfavorevole) | Spencer | 1,2191 | 1,2191 | 0,003 % | ±0,1 % | superato | forma chiusa, derivazione in METODI.md §3 |
| Sovraccarico a valle (favorevole) | Fellenius | 1,4219 | 1,4219 | 0,004 % | ±0,1 % | superato | forma chiusa, derivazione in METODI.md §3 |
| Sovraccarico a valle (favorevole) | Bishop | 1,4219 | 1,4219 | 0,004 % | ±0,1 % | superato | forma chiusa, derivazione in METODI.md §3 |
| Sovraccarico a valle (favorevole) | Spencer | 1,4219 | 1,4219 | 0,004 % | ±0,1 % | superato | forma chiusa, derivazione in METODI.md §3 |
| Sovraccarichi a monte e a valle | Fellenius | 1,2783 | 1,2783 | 0,004 % | ±0,1 % | superato | forma chiusa, derivazione in METODI.md §3 |
| Sovraccarichi a monte e a valle | Bishop | 1,2783 | 1,2783 | 0,004 % | ±0,1 % | superato | forma chiusa, derivazione in METODI.md §3 |
| Sovraccarichi a monte e a valle | Spencer | 1,2783 | 1,2783 | 0,004 % | ±0,1 % | superato | forma chiusa, derivazione in METODI.md §3 |
| Fessura asciutta | Fellenius | 1,2815 | 1,2816 | 0,002 % | ±0,1 % | superato | forma chiusa, derivazione in METODI.md §3 |
| Fessura asciutta | Bishop | 1,2815 | 1,2816 | 0,002 % | ±0,1 % | superato | forma chiusa, derivazione in METODI.md §3 |
| Fessura asciutta | Spencer | 1,2815 | 1,2816 | 0,002 % | ±0,1 % | superato | forma chiusa, derivazione in METODI.md §3 |
| Fessura piena d'acqua | Fellenius | 1,2681 | 1,2681 | 0,002 % | ±0,1 % | superato | forma chiusa, derivazione in METODI.md §3 |
| Fessura piena d'acqua | Bishop | 1,2681 | 1,2681 | 0,002 % | ±0,1 % | superato | forma chiusa, derivazione in METODI.md §3 |
| Fessura piena d'acqua | Spencer | 1,2681 | 1,2681 | 0,002 % | ±0,1 % | superato | forma chiusa, derivazione in METODI.md §3 |
| Cuneo piano con sovraccarico | Spencer | 1,0231 | 1,0231 | 0,000 % | ±0,1 % | superato | forma chiusa, derivazione in METODI.md §3 |
| Cuneo piano con fessura piena d'acqua | equilibrio delle forze | 0,7348 | 0,7348 | 0,000 % | ±0,1 % | superato | forma chiusa, derivazione in METODI.md §3 |
| k_c, pendio 1:2 alto 12 m, con carico a monte | Bishop | 0,1063 | 0,1063 | 0,018 % | ±0,1 % | superato | forma chiusa, derivazione in METODI.md §3 |
| k_c, pendio 1:1 alto 8 m | Bishop | 0,6008 | 0,6008 | 0,008 % | ±0,1 % | superato | forma chiusa, derivazione in METODI.md §3 |
| k_c, pendio 1:3 alto 15 m | Bishop | 0,2534 | 0,2534 | 0,006 % | ±0,1 % | superato | forma chiusa, derivazione in METODI.md §3 |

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
- Sovraccarico a monte (sfavorevole): pendio da (18; 22) a (42; 10); cerchio centro (34; 30), R 23,0 m; c_u 42 kPa, γ 18,5; 40 kPa tra x = 13 e 17 m
- Sovraccarico a valle (favorevole): pendio da (18; 22) a (42; 10); cerchio centro (34; 30), R 23,0 m; c_u 42 kPa, γ 18,5; 60 kPa tra x = 42,5 e 45 m
- Sovraccarichi a monte e a valle: pendio da (18; 22) a (42; 10); cerchio centro (34; 30), R 23,0 m; c_u 42 kPa, γ 18,5; 40 kPa tra 13 e 17 m, 60 kPa tra 42,5 e 45 m
- Fessura asciutta: pendio da (18; 22) a (42; 10); cerchio centro (34; 30), R 23,0 m; c_u 42 kPa, γ 18,5; fessura 2,5 m, asciutta
- Fessura piena d'acqua: pendio da (18; 22) a (42; 10); cerchio centro (34; 30), R 23,0 m; c_u 42 kPa, γ 18,5; fessura 2,5 m, piena d'acqua (γw 9,81)
- Cuneo piano con sovraccarico: H 12 m, parete 65°, piano 32°, c′ 9 kPa, φ′ 27°, γ 19; 50 kPa tra x = 12 e 18 m
- Cuneo piano con fessura piena d'acqua: H 8 m, parete verticale, piano 50°, c′ 14 kPa, φ′ 30°, γ 19; fessura 2 m piena d'acqua, u = 0 sul piano
- k_c, pendio 1:2 alto 12 m, con carico a monte: pendio da (18; 22) a (42; 10); cerchio centro (34; 30), R 23,0 m; c_u 42 kPa, γ 18,5; 40 kPa tra x = 13 e 17 m
- k_c, pendio 1:1 alto 8 m: pendio da (20; 18) a (28; 10); cerchio centro (27; 21), R 12,5 m; c_u 45 kPa, γ 19,0
- k_c, pendio 1:3 alto 15 m: pendio da (20; 25) a (65; 10); cerchio centro (48; 50), R 45,0 m; c_u 70 kPa, γ 20,0

## b) Identità
Il valore «atteso» è quello che l'identità impone, non un riferimento esterno.

| Caso | Metodo | Atteso (FS o k_c) | App | Scarto | Tolleranza | Esito | Fonte |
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
Fredlund e Krahn: dati e valori riscontrati sull'articolo originale. ACADS: valori riportati da manuali di verifica, originale non consultato; l'atteso è il FS di Bishop dei due manuali (A / B) e lo scarto è il maggiore dei due. EM 1110-2-1902, Wright e Roecker, Loukidis et al.: documenti originali.

| Caso | Metodo | Atteso (FS o k_c) | App | Scarto | Tolleranza | Esito | Fonte |
|---|---|---|---|---|---|---|---|
| ACADS 1(c), tre strati | Bishop, critica cercata | 1,414 / 1,405 | 1,4030 | −0,781 % | ±2 % | superato | ACADS, Giam e Donald 1989, valori riportati da manuali di verifica |
| ACADS 1(d), tre strati, k_h 0,15 | Bishop, critica cercata | 1,020 / 1,016 | 1,0130 | −0,688 % | ±2 % | superato | ACADS, Giam e Donald 1989, valori riportati da manuali di verifica |
| ACADS 2(a), diga, critica cercata | Bishop, critica cercata | 1,951 / 1,948 | 1,9476 | −0,173 % | ±2 % | superato | ACADS, Giam e Donald 1989, valori riportati da manuali di verifica |
| ACADS 2(b), diga, cerchio assegnato | Bishop | 2,207 / 2,208 | 2,2067 | −0,059 % | ±2 % | superato | ACADS, Giam e Donald 1989, valori riportati da manuali di verifica |
| EM 1110-2-1902, Fine costruzione (F-20) | Bishop | 1,330 | 1,3213 | −0,651 % | ±2 % | superato | USACE EM 1110-2-1902 (2003), pagina indicata nel caso |
| EM 1110-2-1902, Filtrazione stazionaria (F-28) | Bishop | 2,010 | 2,0123 | 0,112 % | ±2 % | superato | USACE EM 1110-2-1902 (2003), pagina indicata nel caso |
| EM 1110-2-1902, Invaso pieno (G-10) | Bishop | 2,200 | 2,1977 | −0,104 % | ±2 % | superato | USACE EM 1110-2-1902 (2003), pagina indicata nel caso |
| EM 1110-2-1902, Invaso pieno (G-20) | Spencer | 2,230 | 2,2025 | −1,231 % | ±2 % | superato | USACE EM 1110-2-1902 (2003), pagina indicata nel caso |
| EM 1110-2-1902, Monte | Bishop | 2,710 | 2,6993 | −0,395 % | ±2 % | superato | USACE EM 1110-2-1902 (2003), pagina indicata nel caso |
| EM 1110-2-1902, E-5, falda parallela (E-25) | Pendio indefinito | 1,630 | 1,6500 | 1,230 % | ±2 % | superato | USACE EM 1110-2-1902 (2003), pagina indicata nel caso |
| EM 1110-2-1902, Tratto alto, c′ = 0 (F-24) | Pendio indefinito | 1,680 | 1,6863 | 0,373 % | ±2 % | superato | USACE EM 1110-2-1902 (2003), pagina indicata nel caso |
| Wright e Roecker es. B, fessura 0 ft | Spencer | 3,960 | 3,9602 | 0,004 % | ±2 % | superato | Wright e Roecker (1984), FHWA/TX-85/52+353-2, fig. 3.1 e tab. 3.1; documento originale |
| Wright e Roecker es. B, fessura 3 ft | Spencer | 3,870 | 3,8626 | −0,190 % | ±2 % | superato | Wright e Roecker (1984), FHWA/TX-85/52+353-2, fig. 3.1 e tab. 3.1; documento originale |
| Wright e Roecker es. B, fessura 6 ft | Spencer | 3,870 | 3,8691 | −0,024 % | ±2 % | superato | Wright e Roecker (1984), FHWA/TX-85/52+353-2, fig. 3.1 e tab. 3.1; documento originale |
| Wright e Roecker es. B, fessura 9 ft | Spencer | 4,010 | 4,0063 | −0,091 % | ±2 % | superato | Wright e Roecker (1984), FHWA/TX-85/52+353-2, fig. 3.1 e tab. 3.1; documento originale |
| Wright e Roecker es. B, fessura 12 ft | Spencer | 4,350 | 4,3436 | −0,147 % | ±2 % | superato | Wright e Roecker (1984), FHWA/TX-85/52+353-2, fig. 3.1 e tab. 3.1; documento originale |
| Loukidis et al. es. 1, k_c, r_u 0 (Bishop) | Bishop | 0,426 | 0,4267 | 0,172 % | ±2 % | superato | Loukidis, Bandini e Salgado (2003), Géotechnique 53(5), tab. 2 p. 472; documento originale. La colonna riporta k_c, non FS |
| Loukidis et al. es. 1, k_c, r_u 0 (Spencer) | Spencer | 0,431 | 0,4330 | 0,460 % | ±2 % | superato | Loukidis, Bandini e Salgado (2003), Géotechnique 53(5), tab. 2 p. 472; documento originale. La colonna riporta k_c, non FS |
| Loukidis et al. es. 1, k_c, r_u 0,5 (Bishop) | Bishop | 0,127 | 0,1277 | 0,521 % | ±2 % | superato | Loukidis, Bandini e Salgado (2003), Géotechnique 53(5), tab. 2 p. 472; documento originale. La colonna riporta k_c, non FS |
| Loukidis et al. es. 1, k_c, r_u 0,5 (Spencer) | Spencer | 0,131 | 0,1332 | 1,700 % | ±2 % | superato | Loukidis, Bandini e Salgado (2003), Géotechnique 53(5), tab. 2 p. 472; documento originale. La colonna riporta k_c, non FS |
| Fredlund e Krahn, caso 1 (asciutto) | Fellenius | 1,928 | 1,9285 | 0,027 % | ±1 % | superato | Fredlund e Krahn (1977), Can. Geotech. J. 14, 429–439; originale consultato: fig. 8 p. 435, tab. 2 p. 436 |
| Fredlund e Krahn, caso 1 (asciutto) | Bishop | 2,080 | 2,0829 | 0,141 % | ±1 % | superato | Fredlund e Krahn (1977), Can. Geotech. J. 14, 429–439; originale consultato: fig. 8 p. 435, tab. 2 p. 436 |
| Fredlund e Krahn, caso 1 (asciutto) | Spencer | 2,073 | 2,0761 | 0,149 % | ±1 % | superato | Fredlund e Krahn (1977), Can. Geotech. J. 14, 429–439; originale consultato: fig. 8 p. 435, tab. 2 p. 436 |
| Fredlund e Krahn, caso 3 (r_u 0,25) | Fellenius | 1,607 | 1,6082 | 0,073 % | ±1 % | superato | Fredlund e Krahn (1977), Can. Geotech. J. 14, 429–439; originale consultato: fig. 8 p. 435, tab. 2 p. 436 |
| Fredlund e Krahn, caso 3 (r_u 0,25) | Bishop | 1,766 | 1,7697 | 0,209 % | ±1 % | superato | Fredlund e Krahn (1977), Can. Geotech. J. 14, 429–439; originale consultato: fig. 8 p. 435, tab. 2 p. 436 |
| Fredlund e Krahn, caso 3 (r_u 0,25) | Spencer | 1,761 | 1,7642 | 0,184 % | ±1 % | superato | Fredlund e Krahn (1977), Can. Geotech. J. 14, 429–439; originale consultato: fig. 8 p. 435, tab. 2 p. 436 |
| Fredlund e Krahn, caso 5 (linea piezometrica) | Fellenius | 1,693 | 1,6940 | 0,059 % | ±1 % | superato | Fredlund e Krahn (1977), Can. Geotech. J. 14, 429–439; originale consultato: fig. 8 p. 435, tab. 2 p. 436 |
| Fredlund e Krahn, caso 5 (linea piezometrica) | Bishop | 1,834 | 1,8375 | 0,192 % | ±1 % | superato | Fredlund e Krahn (1977), Can. Geotech. J. 14, 429–439; originale consultato: fig. 8 p. 435, tab. 2 p. 436 |
| Fredlund e Krahn, caso 5 (linea piezometrica) | Spencer | 1,830 | 1,8326 | 0,144 % | ±1 % | superato | Fredlund e Krahn (1977), Can. Geotech. J. 14, 429–439; originale consultato: fig. 8 p. 435, tab. 2 p. 436 |
| Fredlund e Krahn, caso 2 (strato debole) | Spencer | 1,373 | 1,332 – 1,398 | — | ±1 % | informativo | Fredlund e Krahn (1977), Can. Geotech. J. 14, 429–439; originale consultato: fig. 8 p. 435, tab. 2 p. 436 |
| Fredlund e Krahn, caso 4 (strato debole) | Spencer | 1,118 | 1,087 – 1,146 | — | ±1 % | informativo | Fredlund e Krahn (1977), Can. Geotech. J. 14, 429–439; originale consultato: fig. 8 p. 435, tab. 2 p. 436 |
| Fredlund e Krahn, caso 6 (strato debole) | Spencer | 1,245 | 1,215 – 1,275 | — | ±1 % | informativo | Fredlund e Krahn (1977), Can. Geotech. J. 14, 429–439; originale consultato: fig. 8 p. 435, tab. 2 p. 436 |

Dati di ingresso (m, kPa, kN/m³ se non indicato):
- ACADS 1(c), tre strati: c′ 0 / 5,3 / 7,2 kPa, φ′ 38 / 23 / 20°, γ 19,5
- ACADS 1(d), tre strati, k_h 0,15: come 1(c), k_h 0,15, k_v 0
- ACADS 2(a), diga, critica cercata: nucleo c′ 85 kPa, φ′ 23°, γ 18,1; altri terreni c′ 0, φ′ 45°, γ 20,4; superficie corticale, spessore minimo 1 m
- ACADS 2(b), diga, cerchio assegnato: come 2(a); centro (100,3; 291) m, R 278,8 m
- Wright e Roecker es. B, fessura 0 ft: H 25 ft, scarpata 3:1, c 1000 psf, φ 10°, γ 125 pcf (tensioni totali), fessura senza acqua
- Wright e Roecker es. B, fessura 3 ft: H 25 ft, scarpata 3:1, c 1000 psf, φ 10°, γ 125 pcf (tensioni totali), fessura senza acqua
- Wright e Roecker es. B, fessura 6 ft: H 25 ft, scarpata 3:1, c 1000 psf, φ 10°, γ 125 pcf (tensioni totali), fessura senza acqua
- Wright e Roecker es. B, fessura 9 ft: H 25 ft, scarpata 3:1, c 1000 psf, φ 10°, γ 125 pcf (tensioni totali), fessura senza acqua
- Wright e Roecker es. B, fessura 12 ft: H 25 ft, scarpata 3:1, c 1000 psf, φ 10°, γ 125 pcf (tensioni totali), fessura senza acqua
- Loukidis et al. es. 1, k_c, r_u 0 (Bishop): H 25 m, scarpata 3:1, c′ 25 kPa, φ′ 30°, γ 20; superficie cercata con Bishop, Spencer sullo stesso cerchio
- Loukidis et al. es. 1, k_c, r_u 0 (Spencer): H 25 m, scarpata 3:1, c′ 25 kPa, φ′ 30°, γ 20; superficie cercata con Bishop, Spencer sullo stesso cerchio
- Loukidis et al. es. 1, k_c, r_u 0,5 (Bishop): H 25 m, scarpata 3:1, c′ 25 kPa, φ′ 30°, γ 20; superficie cercata con Bishop, Spencer sullo stesso cerchio
- Loukidis et al. es. 1, k_c, r_u 0,5 (Spencer): H 25 m, scarpata 3:1, c′ 25 kPa, φ′ 30°, γ 20; superficie cercata con Bishop, Spencer sullo stesso cerchio
- Fredlund e Krahn, caso 1 (asciutto): H 40 ft, pendio 2:1, c′ 600 psf, φ′ 20°, γ 120 pcf; centro (120; 90) ft, R 80 ft
- Fredlund e Krahn, caso 3 (r_u 0,25): H 40 ft, pendio 2:1, c′ 600 psf, φ′ 20°, γ 120 pcf; centro (120; 90) ft, R 80 ft
- Fredlund e Krahn, caso 5 (linea piezometrica): H 40 ft, pendio 2:1, c′ 600 psf, φ′ 20°, γ 120 pcf; centro (120; 90) ft, R 80 ft
- Fredlund e Krahn, caso 2 (strato debole): spessore dello strato debole non quotato nell'articolo: calcolato con 1 e 0,1 ft
- Fredlund e Krahn, caso 4 (strato debole): spessore dello strato debole non quotato nell'articolo: calcolato con 1 e 0,1 ft
- Fredlund e Krahn, caso 6 (strato debole): spessore dello strato debole non quotato nell'articolo: calcolato con 1 e 0,1 ft

## Casi ACADS: riferimento ed esito
ACADS, Giam e Donald 1989, valori riportati da manuali di verifica. Originale non consultato.

- **Il FS pubblicato da ACADS non è legato a un metodo di calcolo.** È riportato come dato e non decide l'esito. Per esempio in 2(b) Bishop, nei due manuali come nell'app, dista circa il 3,6 % dal valore ACADS.
- **Il riferimento dell'esito è il FS di Bishop dei due manuali**, qui A e B: un caso ha un esito solo se i due valori concordano entro 0,01; l'app deve stare entro ±2 % da ciascuno.
- Negli altri casi il confronto è informativo, senza esito, e non è contato tra i controlli.
- Spencer è riportato solo da B, quindi non dà mai un esito; altri metodi con forze d'interconcio non contano come Spencer.
- Un terzo manuale non vale come riscontro: per i metodi all'equilibrio limite riporta i risultati dello stesso programma di B.

| Caso | Metodo | FS ACADS (nessun metodo) | Manuale A | Manuale B | App | Esito | File di progetto |
|---|---|---|---|---|---|---|---|
| 1(a), omogeneo | Bishop | 1,00 | 0,963 | 0,987 | 0,985 | informativo, senza esito | [acads-1a.slopesite.json](casi-prova/acads-1a.slopesite.json) |
| 1(b), fessura piena d'acqua | Bishop | 1,65 (A: 1,65–1,70) | 1,664 | 1,596 | 1,590 | informativo, senza esito | [acads-1b.slopesite.json](casi-prova/acads-1b.slopesite.json) |
| 1(c), tre strati | Bishop | 1,39 | 1,414 | 1,405 | 1,403 | superato | [acads-1c.slopesite.json](casi-prova/acads-1c.slopesite.json) |
| 1(d), tre strati, k_h 0,15 | Bishop | 1,00 | 1,020 | 1,016 | 1,013 | superato | [acads-1d.slopesite.json](casi-prova/acads-1d.slopesite.json) |
| 2(a), diga, critica cercata | Bishop | 1,95 (A: 1,95/1,90) | 1,951 | 1,948 | 1,948 | superato | [acads-2a.slopesite.json](casi-prova/acads-2a.slopesite.json) |
| 2(b), diga, cerchio assegnato | Bishop | 2,29 | 2,207 | 2,208 | 2,207 | superato | [acads-2b.slopesite.json](casi-prova/acads-2b.slopesite.json) |
| 3(b), strato debole, poligonale | Spencer | 1,34 | — | 1,277 | 1,278 | informativo, senza esito | [acads-3b.slopesite.json](casi-prova/acads-3b.slopesite.json) |

Motivo dei casi senza esito:
- 1(a): i due valori di Bishop differiscono di 0,024 (vedi incongruenze).
- 1(b): i due valori di Bishop differiscono di 0,068; profondità della fessura diversa (circa 3,6 m in A, 3,87 m in B).
- 3(b): Spencer è riportato solo da B; A riporta un altro metodo con forze d'interconcio.
- 5: assente in A; riportato da B e dal terzo manuale, con pressioni da una rete di flusso; le quote intermedie della falda non si leggono con certezza. Nessun calcolo e nessun file.
- 3(a) e 4: esclusi.

Incongruenze delle fonti, registrate e non corrette:
- **1(a), manuale A:** la tabella dà Bishop 0,963 e Janbu 0,992; il grafico dello stesso caso, per forze d'interconcio orizzontali, dà circa 0,992 dall'equilibrio dei momenti (Bishop) e circa 0,963 da quello delle forze (Janbu). I due valori sono probabilmente scambiati. Con 0,992 il caso concorderebbe con B (0,987) e l'app sarebbe entro l'1 %; vale però la tabella come stampata, quindi nessun esito.
- **1(c), manuale B:** indica come FS ACADS 1,65; il manuale A e il terzo manuale indicano 1,39, valore riportato in tabella. 1,65 è il valore del caso 1(b). L'esito non ne dipende, perché il riferimento è Bishop.

Il file di 1(d) si calcola in condizione SLD. L'app aggiunge sempre k_v = ±0,5·k_h, assente nel caso pubblicato, quindi all'apertura FS è più basso di quello in tabella, calcolato con k_v = 0. Istruzioni e valori all'apertura: [casi-prova/LEGGIMI.md](casi-prova/LEGGIMI.md).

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
| 2 % | ricerca + dati | ACADS: ±2 % da Bishop di ciascuno dei due manuali; superficie critica cercata, tranne in 2(b) (scheda 1.0, §7) |
| 2 % | discretizzazione + dati | esempi EM 1110-2-1902: 9–12 conci nella fonte, FS a due decimali, coordinate in parte ricavate dalle figure |
| 2 % | discretizzazione + dati | fessura di trazione: cerchio assegnato, FS pubblicato con due decimali, unità anglosassoni convertite |
| 2 % | ricerca + dati | k_c per bisezione sulla superficie critica cercata, valori pubblicati con tre decimali |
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
- ACADS: citazione indiretta, originale non consultato. Hanno un esito 4 casi: 1(c), 1(d), 2(a) e 2(b), tutti con Bishop.
- Fredlund e Krahn, casi 2, 4 e 6: lo spessore dello strato debole non è quotato nell'articolo e cambia FS di circa il 5 %. Con lo spessore letto a occhio dalla figura 8 (circa 1 ft) FS risulta dal 2,4 al 3,0 % sotto i valori pubblicati, fuori tolleranza. I tre valori si ritrovano con uno spessore di circa 0,4–0,55 ft (con 0,5 ft: 1,368, 1,119 e 1,248, scarti fino allo 0,4 %), ma è uno spessore ricavato a ritroso: indica coerenza, non è una prova. I casi restano informativi.
- Convenzione C4: dove N′ < 0 l'attrito è nullo e non negativo, quindi FS può risultare più alto: 0,18 % nel cuneo qui sopra, 0,7–2,2 % nei casi 2, 4 e 6 di Fredlund e Krahn. L'app lo segnala con un avviso.
- EM 1110-2-1902: la geometria di alcuni casi è in parte ricavata dalle figure (ciglio, linea piezometrica).
- Verificati solo con forme chiuse, senza un caso pubblicato: sovraccarichi, G2 omessi, fessura piena d'acqua. k_c: forme chiuse con φ = 0 su tre pendii e un caso pubblicato omogeneo, solo superfici circolari.
- Senza verifica conclusiva su un caso pubblicato: poligonali a più lati. Le coprono le identità, la lastra e il cuneo in forma chiusa e un ricalcolo con codice separato (docs/LIMITI.md, §2). Fessura con acqua su poligonale: verificato solo l'equilibrio delle forze; su un unico piano Spencer non trova soluzione e l'app non dà FS.

## EM 1110-2-1902: esempi non usati come prova
| Esempio (pagina) | FS della fonte | Motivo |
|---|---|---|
| Fessura di 7 ft (4-3), Spencer | 2,44 | con riserva: i pesi in tabella usano γ = 120 pcf, l'acqua nella fessura non è indicata (app: 2,40 con γ 120; 2,49 con γ 115) |
| E-1, E-2, E-3 (E-17 – E-22), abachi | 1,14; 1,24; 1,0 | con riserva: valori medi letti da abaco (Bishop dell'app: 1,05; 1,24; 1,19; scarti non analizzati) |
| E-4 (E-22 – E-24) | 1,13 | forma della falda non data |
| E-5, filtrazione orizzontale (E-25) | 1,30 | il pendio indefinito dell'app prevede solo falda parallela |
| E-6 (E-26) | 1,36 | c_u crescente con la profondità non prevista |
| Svedese modificato (F-21 – F-32, 4-5) | 1,36; 2,07; 2,30 | metodo assente |
| Svaso rapido (G-9 – G-23) | 3,49 → 1,35; 1,52 → 1,44 | procedure a più stadi assenti |
| Diga a 7 materiali (4-16) | vari | geometria solo disegnata, metodo non indicato |
