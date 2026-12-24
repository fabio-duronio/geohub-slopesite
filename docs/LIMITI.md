# SlopeSite – Limiti residui

Verifiche del 22/12/2026 su casi simulati; il §5 è aggiornato alla 1.1.2. «Alza FS» = effetto non cautelativo.

## 1. Da controllare a ogni uso
| Limite | Effetto misurato | Cosa fare |
|---|---|---|
| **Ricerca:** il minimo è numerico, non garantito | Alza FS. Oltre l'1 % in 1 sezione su 400 (audit; massimo 1,8 %) e in 3 su 60 in SLD (massimo 1,6 %). Le 3 in SLD sono tra le 15 con uno strato debole di 0,4 m | L'app avvisa a video e in stampa: poligonale assegnata nello strato, valore minore |
| **k_c cercato:** dipende dalla stessa ricerca | k_c più alto del 5–6 % in 3 sezioni su 59, tutte con lo strato debole sottile | Come sopra; k_c resta informativo |
| **G2 favorevoli** contati per intero in SLV, SLD, post-sisma e k_c | Alza FS fino al 27 % su superficie assegnata; può cambiare l'esito (§3) | Avviso generale con ogni G2 e avviso specifico su terreno tenero: se il carico può mancare, ripetere il calcolo senza |
| **Spencer, uscita ripida:** nessun esito sotto D = 0,2, solo avviso tra 0,2 e 0,4 | Alza FS. In un campione volutamente severo, 64 poligonali su 310 con esito avevano FS oltre il 25 % sopra il minimo ottenibile cambiando l'uscita | Provare uscite meno ripide, usare il FS minore |
| **N′ < 0:** attrito nullo, non negativo | Alza FS di poco (0,18–0,28 % nei due casi misurati), con avviso | Valutare una fessura di trazione |
| **Accelerazioni in m/s²** al posto di g | Se a_g vera è sotto circa 0,05 g nessun controllo scatta | Leggere l'equivalente accanto al campo |

## 2. Spencer con ψ₂ e k_c confermati; ricerca con 3 eccezioni
Ricalcolo con codice separato, tolleranza dell'1 % fissata prima. Carichi variabili con ψ₂ tra 0,3 e 0,8.

| Verifica | Confronti | Scarto massimo | Oltre 1 % |
|---|---|---|---|
| Spencer su cerchio (SLV, SLD, post-sisma) | 239 | 0,51 % | 0 |
| Spencer su poligonale (SLV, SLD, post-sisma) | 240 | 0,24 % | 0 |
| k_c su cerchio assegnato, Bishop | 78 | 0,64 % | 0 |
| k_c su poligonale, Spencer | 76 | 0,39 % | 0 |
| Ricerca in SLD, Bishop | 60 | 1,63 % | **3** |
| Ricerca di k_c (FS del riferimento con k_h = k_c; atteso 1) | 59 | 2,0 % | **3** |

Fuori dal conto:
- 3 casi che l'app dichiara «non affidabili» (D < 0,2);
- 2 cerchi in cui l'app non dà k_c perché m_α < 0,2 (scelta prudente);
- 2 poligonali con k_c vicino a 1, dove il risolutore di riferimento non trova soluzione per tutti i valori di k_h;
- 1 sezione con FS statico minore di 1, dove k_c non esiste.

## 3. G2 favorevole omesso: quali esiti cambiano
Cambia l'esito quando FS supera la soglia di meno dell'effetto del carico. In statica nulla cambia. Per i pendii naturali la soglia 1,2 è simulata. Negli ultimi due campioni la ricerca usa una griglia ridotta (24 × 24 × 12).

| Campione | Casi con G2 | Esiti cambiati |
|---|---|---|
| Esempi dell'app | 0 | 0 |
| Confronto a carichi casuali, più 4 casi con accumulo al piede | 86 | 0 (FS fino al 21,5 % più basso) |
| Accumulo al piede su terreno omogeneo in c′–φ′, con ricerca | 60 | 0 (effetto minore dello 0,1 %: la superficie critica non passa sotto il carico) |
| **Accumulo al piede su terreno tenero in c_u, con ricerca** | 60 | **5** (FS fino al 13 % più basso) |

| Caso | Opera e condizione | Altezza | c_u | G2 | FS con G2 | FS senza |
|---|---|---|---|---|---|---|
| 1 | Pendio naturale, SLD | 8,0 m | 42 kPa | 29 kPa su 9,9 m | 1,219 | 1,165 |
| 6 | Scavo o rilevato, SLV | 7,2 m | 41 kPa | 21 kPa su 9,4 m | 1,219 | 1,175 |
| 26 | Scavo o rilevato, SLV | 4,1 m | 24 kPa | 26 kPa su 7,6 m | 1,347 | 1,171 |
| 27 | Pendio naturale, SLD | 6,6 m | 30 kPa | 10 kPa su 4,3 m | 1,211 | 1,195 |
| 30 | Scavo o rilevato, SLV | 7,6 m | 47 kPa | 12 kPa su 5,5 m | 1,207 | 1,198 |

Tutti passano da «soddisfatta» a «non soddisfatta». Il caso tipico è la banca al piede su argilla tenera.

### Quando compaiono i due avvisi specifici
Soglie scelte dall'app, non di norma. FS ed esiti non cambiano.
- **Strato debole sottile** (solo con la ricerca, in ogni condizione e per k_c): spessore fino a 1 m o a un decimo dell'altezza del pendio, resistenza non oltre l'80 % di quella dei terreni sopra e sotto, su almeno il 20 % della sezione, entro un'altezza del pendio sotto il piede.
- **G2 su terreno tenero** (SLV, SLD, post-sisma e k_c): carico a valle di metà scarpata con un terreno in c_u fino a 60 kPa entro un'altezza del pendio sotto il piede. In post-sisma conta c_u ridotta.

Un terreno tenero descritto in c′–φ′ non attiva il secondo avviso; resta quello generale sui G2.

## 4. Interpretazioni dell'app
- **Post-sisma con ψ₂·Q:** combinazione [2.5.5] con E = 0. Nessun passo delle NTC 2018 o della Circolare 7/2019 la indica per l'analisi statica successiva al sisma.
- **Post-sisma di scavi e rilevati, γ_R = 1,2:** dalla lettura congiunta di §7.11.1 e §7.11.4.
- **Traffico stradale:** ψ₂ scelto dal progettista; i valori delle NTC 2018 (§5.1.3.12 e Tab. 5.1.VI) sono scritti per i ponti.
- **Sovraccarichi Q:** ciascuno presente per intero o assente. Un carico in parte favorevole va suddiviso. Al massimo 6 carichi combinati.
- **k_c:** calcolato con k_v = 0.

## 5. Validazione incompleta
- Fredlund e Krahn (1977), casi 1, 3 e 5: riscontrati sull'articolo originale. ACADS: valori riportati da manuali di verifica, originale non consultato; esito solo per 1(c), 1(d), 2(a) e 2(b), con Bishop.
- Fredlund e Krahn, casi 2, 4 e 6: non concludenti. Lo strato debole non è quotato; con lo spessore letto a occhio dalla figura (circa 1 ft) FS è dal 2,4 al 3,0 % sotto i valori pubblicati.
- Senza un caso pubblicato con esito: sovraccarichi e superfici non circolari cercate. Fessura di trazione: con esito solo asciutta. k_c: un solo pendio omogeneo. Elenco in [VALIDAZIONE.md](VALIDAZIONE.md).
- Interfaccia della 1.1.0 provata con Chrome (anche a 390 px, simulato) e, per le funzioni principali, con il motore WebKit; non provati Firefox, Edge, telefono e tablet veri, penna, touchpad e stampa su carta. La modifica sulla sezione richiede mouse o penna.

## 6. Fuori dal perimetro attuale
Muri, paratie e opere di stabilizzazione; pendii in roccia; filtrazione; metodo degli spostamenti; ricerca automatica di superfici non circolari; acqua libera a valle in sismica; analisi probabilistica; stima automatica di Δu.

## 7. Uso
Una condizione con ricerca richiede pochi secondi, circa 2 minuti con 6 carichi variabili. Restano avvisi ripetuti con molti carichi ed etichette che possono sovrapporsi nel disegno.

---
Per ripetere le verifiche (fuori da `npm test`; il confronto in Python richiede numpy), in `test/validazione/psi2/`: `node casi.mjs 160 11 | python3 confronta.py`; `node ricerca-sld.mjs 60`; `node g2-omesso.mjs`. Dettagli in [METODI.md](../METODI.md) e [VALIDAZIONE.md](VALIDAZIONE.md).
