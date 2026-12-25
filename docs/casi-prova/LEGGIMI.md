# Casi prova: file di input

Si aprono nell'app con «Apri» e si calcolano: il valore è quello della condizione statica, del metodo indicato; per k_c il coefficiente sismico critico; per il pendio indefinito il riquadro dedicato. L'app mostra FS troncato al terzo decimale: può risultare 0,001 sotto il valore arrotondato qui. Tolleranze e fonti: [VALIDAZIONE.md](../VALIDAZIONE.md).

<!-- tabella generata -->
| File | Fonte | Caso | Parametri chiave | Metodo | Atteso | SlopeSite | Scarto | Esito |
|---|---|---|---|---|---|---|---|---|
| [cu-omogeneo](cu-omogeneo.slopesite.json) | Forma chiusa | Cerchio con φ = 0, nessun carico | pendio da (18; 22) a (42; 10); cerchio centro (34; 30), R 23,0 m; c_u 42 kPa, γ 18,5 | Spencer | 1,3490 | 1,3490 | 0,00 % | superato (±0,1 %) |
| [cu-carico-monte](cu-carico-monte.slopesite.json) | Forma chiusa | Sovraccarico a monte (sfavorevole) | pendio da (18; 22) a (42; 10); cerchio centro (34; 30), R 23,0 m; c_u 42 kPa, γ 18,5; 40 kPa tra x = 13 e 17 m | Spencer | 1,2191 | 1,2191 | 0,00 % | superato (±0,1 %) |
| [cu-carico-valle](cu-carico-valle.slopesite.json) | Forma chiusa | Sovraccarico a valle (favorevole) | pendio da (18; 22) a (42; 10); cerchio centro (34; 30), R 23,0 m; c_u 42 kPa, γ 18,5; 60 kPa tra x = 42,5 e 45 m | Spencer | 1,4219 | 1,4219 | 0,00 % | superato (±0,1 %) |
| [cu-carichi-misti](cu-carichi-misti.slopesite.json) | Forma chiusa | Sovraccarichi a monte e a valle | pendio da (18; 22) a (42; 10); cerchio centro (34; 30), R 23,0 m; c_u 42 kPa, γ 18,5; 40 kPa tra 13 e 17 m, 60 kPa tra 42,5 e 45 m | Spencer | 1,2783 | 1,2783 | 0,00 % | superato (±0,1 %) |
| [cu-fessura-asciutta](cu-fessura-asciutta.slopesite.json) | Forma chiusa | Fessura asciutta | pendio da (18; 22) a (42; 10); cerchio centro (34; 30), R 23,0 m; c_u 42 kPa, γ 18,5; fessura 2,5 m, asciutta | Spencer | 1,2815 | 1,2816 | 0,00 % | superato (±0,1 %) |
| [cu-fessura-acqua](cu-fessura-acqua.slopesite.json) | Forma chiusa | Fessura piena d'acqua | pendio da (18; 22) a (42; 10); cerchio centro (34; 30), R 23,0 m; c_u 42 kPa, γ 18,5; fessura 2,5 m, piena d'acqua (γw 9,81) | Spencer | 1,2681 | 1,2681 | 0,00 % | superato (±0,1 %) |
| [cuneo-carico](cuneo-carico.slopesite.json) | Forma chiusa | Cuneo piano con sovraccarico | H 12 m, parete 65°, piano 32°, c′ 9 kPa, φ′ 27°, γ 19; 50 kPa tra x = 12 e 18 m | Spencer | 1,0231 | 1,0231 | 0,00 % | superato (±0,1 %) |
| [kc-medio](kc-medio.slopesite.json) | Forma chiusa | k_c, pendio 1:2 alto 12 m, con carico a monte | pendio da (18; 22) a (42; 10); cerchio centro (34; 30), R 23,0 m; c_u 42 kPa, γ 18,5; 40 kPa tra x = 13 e 17 m | Bishop, k_c | 0,1063 | 0,1063 | 0,02 % | superato (±0,1 %) |
| [kc-ripido](kc-ripido.slopesite.json) | Forma chiusa | k_c, pendio 1:1 alto 8 m | pendio da (20; 18) a (28; 10); cerchio centro (27; 21), R 12,5 m; c_u 45 kPa, γ 19,0 | Bishop, k_c | 0,6008 | 0,6008 | 0,01 % | superato (±0,1 %) |
| [kc-dolce](kc-dolce.slopesite.json) | Forma chiusa | k_c, pendio 1:3 alto 15 m | pendio da (20; 25) a (65; 10); cerchio centro (48; 50), R 45,0 m; c_u 70 kPa, γ 20,0 | Bishop, k_c | 0,2534 | 0,2534 | 0,01 % | superato (±0,1 %) |
| [indefinito-asciutto](indefinito-asciutto.slopesite.json) | Forma chiusa | Pendio indefinito asciutto, c′ = 0 | φ′ 32°, β 22°, z 3 m | Pendio indefinito | 1,5466 | 1,5466 | 0,00 % | superato (±0,0001 %) |
| [indefinito-falda](indefinito-falda.slopesite.json) | Forma chiusa | Pendio indefinito, falda al piano campagna | φ′ 32°, β 14°, γsat 20, z = h_w = 3 m | Pendio indefinito | 1,2769 | 1,2769 | 0,00 % | superato (±0,0001 %) |
| [indefinito-cu](indefinito-cu.slopesite.json) | Forma chiusa | Pendio indefinito, c_u | c_u 35 kPa, γ 19, β 20°, z 5 m | Pendio indefinito | 1,1463 | 1,1463 | 0,00 % | superato (±0,0001 %) |
| [em-fine-costruzione-f-20](em-fine-costruzione-f-20.slopesite.json) | EM 1110-2-1902 | Fine costruzione (F-20), Bishop | c′ 85,2, φ′ 5,0°, γ 21,2, γsat 21,2 / c′ 76,6, φ′ 2,0°, γ 20,0, γsat 20,0 | Bishop | 1,330 | 1,321 | −0,65 % | superato (±2 %) |
| [em-filtrazione-stazionaria-f-28](em-filtrazione-stazionaria-f-28.slopesite.json) | EM 1110-2-1902 | Filtrazione stazionaria (F-28), Bishop | c′ 0,0, φ′ 34,0°, γ 20,4, γsat 20,4 / c′ 0,0, φ′ 35,0°, γ 19,6, γsat 19,6; acqua libera a 6,9 m; linea piezometrica | Bishop | 2,010 | 2,012 | 0,11 % | superato (±2 %) |
| [em-invaso-pieno-g-10](em-invaso-pieno-g-10.slopesite.json) | EM 1110-2-1902 | Invaso pieno (G-10), Bishop | c′ 0,0, φ′ 30,0°, γ 21,2, γsat 21,2; acqua libera a 31,4 m; linea piezometrica | Bishop | 2,200 | 2,198 | −0,10 % | superato (±2 %) |
| [em-invaso-pieno-g-20](em-invaso-pieno-g-20.slopesite.json) | EM 1110-2-1902 | Invaso pieno (G-20), Spencer | c′ 0,0, φ′ 30,0°, γ 21,2, γsat 21,2; acqua libera a 31,4 m; linea piezometrica | Spencer | 2,230 | 2,203 | −1,23 % | superato (±2 %) |
| [em-monte-invaso-basso](em-monte-invaso-basso.slopesite.json) | EM 1110-2-1902 | Monte, invaso basso (4-4), Bishop | c′ 4,8, φ′ 25,0°, γ 18,1, γsat 18,9 / c′ 0,0, φ′ 35,0°, γ 19,6, γsat 20,4 / c′ 0,0, φ′ 28,0°, γ 17,3, γsat 18,1; acqua libera a 6,1 m; linea piezometrica | Bishop | 2,710 | 2,699 | −0,39 % | superato (±2 %) |
| [em-e-5-falda-parallela](em-e-5-falda-parallela.slopesite.json) | EM 1110-2-1902 | E-5, falda parallela (E-25) | c′ 14,4, φ′ 30,0°, γ 18,9, γsat 18,9; β 20,0°, z 3,66 m, h_w 2,59 m | Pendio indefinito | 1,630 | 1,650 | 1,23 % | superato (±2 %) |
| [em-tratto-alto-c-0](em-tratto-alto-c-0.slopesite.json) | EM 1110-2-1902 | Tratto alto, c′ = 0 (F-24) | c′ 0,0, φ′ 34,0°, γ 20,4, γsat 20,4; β 21,8°, z 3,00 m, h_w 0,00 m | Pendio indefinito | 1,680 | 1,686 | 0,37 % | superato (±2 %) |
| [wright-roecker-fessura-0-ft](wright-roecker-fessura-0-ft.slopesite.json) | Wright e Roecker (1984) | Esempio B, fessura 0 ft | H 25 ft, 3:1, c 1000 psf, φ 10°, γ 125 pcf | Spencer | 3,960 | 3,960 | 0,00 % | superato (±2 %) |
| [wright-roecker-fessura-3-ft](wright-roecker-fessura-3-ft.slopesite.json) | Wright e Roecker (1984) | Esempio B, fessura 3 ft | H 25 ft, 3:1, c 1000 psf, φ 10°, γ 125 pcf | Spencer | 3,870 | 3,863 | −0,19 % | superato (±2 %) |
| [wright-roecker-fessura-6-ft](wright-roecker-fessura-6-ft.slopesite.json) | Wright e Roecker (1984) | Esempio B, fessura 6 ft | H 25 ft, 3:1, c 1000 psf, φ 10°, γ 125 pcf | Spencer | 3,870 | 3,869 | −0,02 % | superato (±2 %) |
| [wright-roecker-fessura-9-ft](wright-roecker-fessura-9-ft.slopesite.json) | Wright e Roecker (1984) | Esempio B, fessura 9 ft | H 25 ft, 3:1, c 1000 psf, φ 10°, γ 125 pcf | Spencer | 4,010 | 4,006 | −0,09 % | superato (±2 %) |
| [wright-roecker-fessura-12-ft](wright-roecker-fessura-12-ft.slopesite.json) | Wright e Roecker (1984) | Esempio B, fessura 12 ft | H 25 ft, 3:1, c 1000 psf, φ 10°, γ 125 pcf | Spencer | 4,350 | 4,344 | −0,15 % | superato (±2 %) |
| [loukidis-kc-ru-0](loukidis-kc-ru-0.slopesite.json) | Loukidis et al. (2003) | Esempio 1, k_c, r_u 0 | H 25 m, 3:1, c′ 25 kPa, φ′ 30°, γ 20; critica cercata | Bishop, k_c | 0,426 | 0,427 | 0,17 % | superato (±2 %) |
| [loukidis-kc-ru-05](loukidis-kc-ru-05.slopesite.json) | Loukidis et al. (2003) | Esempio 1, k_c, r_u 0,5 | H 25 m, 3:1, c′ 25 kPa, φ′ 30°, γ 20; critica cercata | Bishop, k_c | 0,127 | 0,128 | 0,54 % | superato (±2 %) |
| [fredlund-krahn-1](fredlund-krahn-1.slopesite.json) | Fredlund e Krahn (1977) | Caso 1 | H 40 ft, 2:1, c′ 600 psf, φ′ 20°, γ 120 pcf | Spencer | 2,073 | 2,076 | 0,15 % | superato (±1 %) |
| [fredlund-krahn-2](fredlund-krahn-2.slopesite.json) | Fredlund e Krahn (1977) | Caso 2, strato debole (spessore 1 ft) | H 40 ft, 2:1, c′ 600 psf, φ′ 20°, γ 120 pcf; strato debole c′ 0, φ′ 10° | Spencer | 1,373 | 1,332 | −2,98 % | informativo: spessore dello strato debole non quotato nell'articolo |
| [fredlund-krahn-3](fredlund-krahn-3.slopesite.json) | Fredlund e Krahn (1977) | Caso 3 | H 40 ft, 2:1, c′ 600 psf, φ′ 20°, γ 120 pcf | Spencer | 1,761 | 1,764 | 0,18 % | superato (±1 %) |
| [fredlund-krahn-4](fredlund-krahn-4.slopesite.json) | Fredlund e Krahn (1977) | Caso 4, strato debole (spessore 1 ft) | H 40 ft, 2:1, c′ 600 psf, φ′ 20°, γ 120 pcf; strato debole c′ 0, φ′ 10° | Spencer | 1,118 | 1,087 | −2,73 % | informativo: spessore dello strato debole non quotato nell'articolo |
| [fredlund-krahn-5](fredlund-krahn-5.slopesite.json) | Fredlund e Krahn (1977) | Caso 5 | H 40 ft, 2:1, c′ 600 psf, φ′ 20°, γ 120 pcf | Spencer | 1,830 | 1,833 | 0,14 % | superato (±1 %) |
| [fredlund-krahn-6](fredlund-krahn-6.slopesite.json) | Fredlund e Krahn (1977) | Caso 6, strato debole (spessore 1 ft) | H 40 ft, 2:1, c′ 600 psf, φ′ 20°, γ 120 pcf; strato debole c′ 0, φ′ 10° | Spencer | 1,245 | 1,215 | −2,38 % | informativo: spessore dello strato debole non quotato nell'articolo |
| [acads-1a](acads-1a.slopesite.json) | ACADS | 1(a), omogeneo | c′ 3 kPa, φ′ 19,6°, γ 20 | Bishop | 0,963 / 0,987 | 0,985 | — | informativo: i due valori di Bishop differiscono di 0,024 (vedi incongruenze) |
| [acads-1b](acads-1b.slopesite.json) | ACADS | 1(b), fessura piena d'acqua | c′ 32 kPa, φ′ 10°, γ 20; fessura di 3,81 m = 2c/(γ·√k_a) | Bishop | 1,664 / 1,596 | 1,590 | — | informativo: i due valori di Bishop differiscono di 0,068; profondità della fessura diversa (circa 3,6 m in A, 3,87 m in B) |
| [acads-1c](acads-1c.slopesite.json) | ACADS | 1(c), tre strati | c′ 0 / 5,3 / 7,2 kPa, φ′ 38 / 23 / 20°, γ 19,5 | Bishop | 1,414 / 1,405 | 1,403 | — | superato |
| [acads-1d](acads-1d.slopesite.json) | ACADS | 1(d), tre strati, k_h 0,15 | come 1(c), k_h 0,15, k_v 0 | Bishop | 1,020 / 1,016 | 1,003 | — | superato con k_v = 0 (FS 1,013); all'apertura k_v = ±0,075 |
| [acads-2a](acads-2a.slopesite.json) | ACADS | 2(a), diga, critica cercata | nucleo c′ 85 kPa, φ′ 23°, γ 18,1; altri terreni c′ 0, φ′ 45°, γ 20,4; superficie corticale, spessore minimo 1 m | Bishop | 1,951 / 1,948 | 1,948 | — | superato |
| [acads-2b](acads-2b.slopesite.json) | ACADS | 2(b), diga, cerchio assegnato | come 2(a); centro (100,3; 291) m, R 278,8 m | Bishop | 2,207 / 2,208 | 2,207 | — | superato |
| [acads-3b](acads-3b.slopesite.json) | ACADS | 3(b), strato debole, poligonale | terreno 1: c′ 28,5 kPa, φ′ 20°; strato debole: c′ 0, φ′ 10°; γ 18,84; falda alla base dello strato debole | Spencer | 1,277 | 1,278 | — | informativo: Spencer è riportato solo da B; A riporta un altro metodo con forze d'interconcio |
<!-- fine tabella -->

Senza file, perché l'app non può riprodurli: casi con k_h e k_v = 0 o diverso da ±0,5·k_h (l'app aggiunge sempre k_v = ±0,5·k_h), lastra lunga (estrapolazione da due calcoli), cuneo con fessura piena d'acqua (solo equilibrio delle forze). Si trovano, con identità e sensibilità, in VALIDAZIONE.md e si ripetono con `npm run validazione`.

ACADS, Giam e Donald 1989, valori riportati da manuali di verifica: atteso = Bishop dei due manuali; regola dell'esito e incongruenze delle fonti in VALIDAZIONE.md.

Scelte fatte solo per riprodurre i casi, non indicazioni per un progetto:
- «Pendio naturale, prima rottura»: con «fronte di scavo o rilevato» la condizione statica applica i coefficienti A2+M2 e FS cambia.
- Parametri indicati come «di picco»: la fonte non lo precisa, l'app lo richiede.
- γsat uguale a γ: la fonte dà un solo peso di volume.
- Forme chiuse: 200 conci; altri casi: 50.
- Pendio indefinito: la sezione del file serve solo a rendere valido il progetto.
- 1(b): fessura di 3,81 m, dalla formula 2c/(γ·√k_a), piena d'acqua.
- 1(d): a_g 0,15 g, S_S 1 e β_s = 1 allo SLD danno k_h = 0,15. L'app aggiunge sempre k_v = ±0,5·k_h, assente nel caso pubblicato: il file non riproduce il FS di confronto. Le altre condizioni di questo file non fanno parte del caso.
- 2(a) e 2(b): rinfianchi, transizioni e filtro hanno gli stessi parametri e formano un solo terreno; è distinto solo il nucleo. In 2(a) la superficie critica è corticale: gli avvisi dell'app sullo spessore minimo e sul bordo della ricerca sono attesi.

I file sono generati dai dati dei test (`node test/casi-prova.test.mjs --scrivi`) e controllati da `npm test`.
