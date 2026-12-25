# GeoHub-SlopeSite – Metodi, convenzioni e limiti

Unità: m, kN, kPa, gradi; accelerazioni in g. Il calcolo è fatto con monte a sinistra; le sezioni che scendono verso sinistra sono specchiate e i risultati riportati nelle coordinate dell'utente.

## 1. Tipo di verifica
| Condizione | Pendio naturale | Fronte di scavo o rilevato |
|---|---|---|
| Statica | valori caratteristici, coefficienti unitari; FS minimo del progettista, motivato (NTC 2018, §6.3.4) | A2+M2+R2: tanφ′ e c′ /1,25; c_u /1,4; G1 1,0; G2 1,3 o 0,8 (oppure 0 se può mancare, §4); Q 1,3 o 0; γ_R = 1,1 (§6.8.2; Tab. 6.2.I, 6.2.II, 6.8.I) |
| Sismica SLV | β_s da Tab. 7.11.I; margine del progettista (§7.11.3.5.2) | coefficienti unitari; β_s = 0,38; γ_R = 1,2 (§7.11.4) |
| Sismica SLD | β_s dell'utente, tra il valore SLV e 1, motivato (C7.11.3.5) | β_s = 0,47; γ_R = 1,2 (§7.11.4) |
| Post-sisma | coefficienti unitari; soglia del progettista, motivata | coefficienti unitari; γ_R = 1,2 (§7.11.1 e §7.11.4) |

Il margine scelto e motivato dal progettista vale per i pendii naturali (§7.11.3.5.2; C6.3.4): senza soglia motivata si mostra FS ma nessun esito. Per fronti di scavo e rilevati la soglia è γ_R: poiché FS divide c′, tanφ′ e c_u per lo stesso fattore, con coefficienti unitari FS ≥ γ_R equivale a R_d/E_d ≥ 1 (condizione [6.2.1]).

**Post-sisma di fronti di scavo e rilevati.** È l'analisi statica successiva al sisma con resistenza ridotta (§7.11.2, §7.11.3.5.2), richiesta anche per queste opere (C7.11.4). Il §7.11.1 rinvia ai γ_R del Capitolo 7 e il solo γ_R che il capitolo dà per queste opere è 1,2 (§7.11.4, «nelle verifiche di sicurezza»). La Circolare, C7.11.4, riporta γ_R = 1,20 riferendolo alle verifiche pseudostatiche.

 Per frane quiescenti o attive l'esito richiede parametri residui in tutti i terreni attraversati (statica: §6.3.4 e C6.3.4; sismica: §7.11.3.5.2 e C7.11.3.5); con la ricerca automatica un avviso ricorda che la verifica va fatta sulle superfici riconosciute con le indagini. Nel post-sisma nessun esito se Δu (terreni efficaci) o la riduzione di c_u non agisce su alcun terreno attraversato.

## 2. Azione sismica
k_h = β_s·a_max/g [7.11.3]; k_v = ±0,5·k_h [7.11.4]; a_max = S_S·S_T·a_g [7.11.5] oppure da risposta sismica locale. S_S almeno 1, in categoria D almeno 0,90 (Tab. 3.2.IV). Accelerazioni in g. Controlli (soglie scelte dall'app): errore con a_g > 1 g o a_max > 2 g (probabile m/s²) e con a_g SLD > a_g SLV (valori scambiati); avviso con a_g > 0,5 g, a_max > 3·a_g, S_S o S_T oltre i massimi delle Tab. 3.2.IV e 3.2.V. S_T è richiesto se inclinazione > 15° e altezza > 30 m, secondo i dati dichiarati **oppure** secondo il profilo (dislivello e inclinazione media tra il 5 % e il 95 % del dislivello); avviso se i dati dichiarati si scostano dal profilo di oltre 5° o del 20 %. **k_v > 0 è verso il basso.** Si calcolano entrambi i segni e vale il FS minore; con la ricerca, i due FS mostrati per segno si riferiscono alla stessa superficie critica della condizione. L'inerzia agisce sul peso totale, nel baricentro del concio, e sui sovraccarichi alla quota del piano campagna; non modifica le pressioni interstiziali.

## 3. Equazioni
Per ogni concio: base l inclinata di α (positiva se scende verso valle), V forze verticali, H forze orizzontali verso valle, u pressione interstiziale, T = [c′·l + (N − u·l)·tanφ′]/F. Con c_u: φ = 0 e u = 0.

- **Pendio indefinito.** W = γ·(z − h_w) + γsat·h_w; u = γw·h_w·cos²β; σ = W·[(1 + k_v)·cosβ − k_h·sinβ]·cosβ; τ = W·[(1 + k_v)·sinβ + k_h·cosβ]·cosβ; FS = [c′ + (σ − u)·tanφ′]/τ, oppure c_u/τ. z e h_w sono verticali; h_w va sempre inserito (0 se la falda è assente). Un solo terreno per tutta la colonna; linea piezometrica della sezione non usata (avviso); con sovraccarichi o r_u nella sezione nessun esito, perché la formula non li considera.
- **Fellenius (1936)**, solo confronto. N′ = V·cosα − H·sinα − u·l; FS = Σ(c′·l + N′·tanφ′)·r / M. La spinta dell'acqua in fessura entra solo nel momento.
- **Bishop semplificato (1955).** N′ = [V − u·l·cosα − c′·l·sinα/F]/m_α, m_α = cosα + sinα·tanφ′/F; FS = Σ(c′·l + N′·tanφ′)·r / M. M è il momento motore attorno al centro di V, H e dell'acqua nella fessura; r è la distanza tra centro e punto medio della base. Le forze orizzontali entrano solo nel momento.
- **Spencer (1967).** Forze d'interconcio X = λ·E. Con t = tanφ′/F e A = (c′ − u·tanφ′)·l/F:
  N = [V − A·sinα − λ·(H − A·cosα)] / [cosα + t·sinα + λ·(sinα − t·cosα)]; ΔE = H + N·sinα − T·cosα.
  Per ogni λ si trova F per cui ΣΔE = 0; la soluzione è il λ per cui anche la somma dei momenti è nulla, cioè per cui i due FS coincidono. λ si cerca tra 0 e 1,5, poi tra 0 e −1 (con avviso). Senza soluzione: «non convergente» con il motivo, nessun FS. Se il denominatore di N è minore di 0,2 in almeno un concio il FS è in genere sovrastimato (uscita troppo ripida): se decide Spencer il FS si mostra senza esito; se è solo confronto resta l'esito di Bishop, con avviso. Tra 0,2 e 0,4 avviso di possibile sovrastima. Definizione, forma chiusa D = cos(α − φ_m − θ)/(cosφ_m·cosθ), motivi della soglia e campione riproducibile: [docs/CRITERIO-SPENCER.md](docs/CRITERIO-SPENCER.md).
- **k_c.** FS = 1, k_v = 0, valori caratteristici. Su cerchio l'equazione di Bishop con F = 1 è esplicita in k_h; con la ricerca è il minimo tra i cerchi provati; su poligonale si risolve con Spencer.
- **Retroanalisi.** φ′ del terreno scelto per cui FS = 1 sulla superficie assegnata, con c′ fissato, in condizioni statiche.
- **Forme chiuse per i carichi, la fessura e k_c** (usate solo nei test, `test/dati/casi-analitici.mjs`). Cerchio con φ = 0: FS = c_u·R²·θ / [γ·I_M + ΣQ·(x_c − x_Q) + P·(y_c − y_P)], con I_M = ∫(x_c − x)dA, P = ½·γw·z_c² a z_c/3 dal fondo e θ misurato dal fondo della fessura; k_c = [c_u·R²·θ − γ·I_M − ΣQ·(x_c − x_Q)] / [γ·∫(y_c − y)dA + ΣQ·(y_c − y_Q)]. Cuneo su un piano inclinato di α: FS = {c′·L + [(W + Q)·cosα − P·sinα]·tanφ′} / [(W + Q)·sinα + P·cosα].

## 4. Convenzioni
- 50 conci (20–200), con limiti obbligati a cambi di pendenza e di strato, incontri con la falda ed estremi dei sovraccarichi. La base è la corda dell'arco.
- Falda: u = γw·h verticale sotto la linea piezometrica (γw = 9,81 kN/m³), oppure u = r_u × peso del terreno sovrastante per unità di area; nessuna suzione. Con r_u si usa γ, non γsat.
- Superficie assegnata che delimita più volumi: si calcola solo quello di area maggiore, con avviso e ascisse degli estremi. Avviso anche se il cerchio prosegue oltre la sezione.
- Poligonale esattamente sul contatto tra due terreni: vale la resistenza di quello superiore, con avviso. Su un cerchio il terreno alla base si legge sull'arco, nel punto medio del concio.
- N′ < 0: attrito nullo e avviso; FS può risultare più alto (misurati 0,2–2,2 %, docs/LIMITI.md §1). m_α < 0,2 in un concio con φ′ > 0: superficie scartata e contata (Bishop).
- Sovraccarichi verticali, ciascuno presente per intero o assente: si provano tutte le combinazioni di quote favorevoli e sfavorevoli (al massimo 6 carichi G2 o Q combinati). Una combinazione con momento motore ≤ 0 non tende a far scivolare la superficie e si salta. Ogni carico ha un solo coefficiente: se copre zone favorevoli e sfavorevoli va suddiviso (nota negli ingressi e in stampa). Sui cerchi il minimo si trova senza provare tutte le combinazioni: a parità di F l'equazione di Bishop è una somma di termini per concio e il coefficiente peggiore si sceglie carico per carico, finché F non cambia più (`moduli/combinazioni.js`; uguale alla prova completa su oltre 1500 confronti simulati, da 1 a 6 carichi, in statica, SLV, SLD e per k_c).
- **Carichi variabili e ψ₂.** SLV, SLD, k_c e post-sisma di fronti di scavo, rilevati e pendii naturali: ψ₂·Q, omesso se favorevole (NTC 2018, §2.5.3, combinazione sismica [2.5.5]); l'inerzia agisce sulla stessa quota ψ₂·Q ([2.5.7]). Nel §7.11.1, nel §7.11.3.5, nel §7.11.4 e nelle corrispondenti parti della Circolare non c'è una deroga al §2.5.3.
- **Post-sisma e combinazione: interpretazione dell'app.** Nessun passo delle NTC 2018 o della Circolare indica la combinazione per l'analisi statica successiva al sisma. L'app usa la [2.5.5] con E = 0, coerente con γ_R = 1,2, preso dalle stesse regole sismiche (§7.11.1 e §7.11.4).
- **Pendii naturali.** Stessa combinazione, sempre come interpretazione dell'app; qui il margine è del progettista e il richiamo a γ_R non vale. La Circolare, C6.3.4, chiede le verifiche anche per le combinazioni sismiche previste dalle NTC, secondo il §7.11. La Circolare, C7.11.3.5, chiede per i pendii naturali i «valori caratteristici» dei parametri di resistenza e delle azioni e lo spiega con i coefficienti parziali unitari: l'app legge il passo come riferito ai γ, non ai ψ.
- **Carichi G2 favorevoli e omissione.** In SLV, SLD, k_c e post-sisma G2 ha coefficiente 1, come nella [2.5.5], anche se favorevole: in questo caso, per esempio un accumulo al piede, FS risulta più alto e il calcolo **non è cautelativo** (avviso a video e in stampa). Con la spunta «può mancare», spenta per ogni carico finché l'utente non la attiva, si calcola anche senza il carico, in tutte le condizioni e per k_c, e vale il FS minore. Il carico si omette per intero: peso verticale e inerzia (k_h, k_v), coerente con le masse della [2.5.7]. Il fondamento è il §2.5.3, che fa omettere «se del caso» i carichi favorevoli (Circolare, C2.5: possibile assenza, per esempio in fasi transitorie), non la Tab. 6.2.I, che per la statica A2 dà 0,8. La retroanalisi considera i G2 sempre presenti.
- **Valori di ψ₂.** Dalla categoria scelta: Tab. 2.5.I (A e B 0,3; C e D 0,6; E 0,8; F 0,6; G 0,3; H 0; I e K caso per caso; neve 0 fino a 1000 m di quota, 0,2 oltre). La tabella è per gli edifici; il traffico su strada non vi compare: ψ₂ resta vuoto finché il progettista non lo sceglie. Le NTC 2018 lo danno nel §5.1.3.12 (0 di regola; 0,2 «ove necessario») e nella Tab. 5.1.VI (0,0), scritti per i ponti: l'avviso compare a video e in stampa. Avviso anche se ψ₂ è inserito a mano. Senza ψ₂, o con un valore fuori da 0–1, le verifiche che lo usano non si calcolano; la verifica statica prosegue.
- Fessura di trazione: la superficie si interrompe dove raggiunge la profondità assegnata; piena d'acqua dà la spinta ½·γw·z_c² a z_c/3 dal fondo.
- Acqua libera a valle: peso e spinta sul profilo sommerso; richiede la linea piezometrica; sotto l'acqua u si calcola dalla quota dell'acqua libera (avviso se la linea è più alta); in sismica la verifica è bloccata.
- Ricerca: punti di ingresso e di uscita sul profilo e freccia dell'arco; griglia di 48 × 48 × 20 più i vertici del profilo, poi affinamento attorno a 24 minimi distinti; accanto alle pareti verticali la griglia è più fitta; le superfici che entrano o escono su una parete sopra il suo piede si scartano; ogni superficie si conta una volta. **Il minimo è numerico, non un minimo matematico garantito**, e l'app lo dichiara accanto al risultato: nel confronto dell'audit con una ricerca indipendente FS è più alto al massimo dello 0,7 % su 240 sezioni casuali e, su altre 160, di oltre l'1 % in un caso (1,8 %, strato debole sottile inclinato), senza avviso; in SLD con ψ₂·Q, su 60 sezioni, di oltre l'1 % in tre (massimo 1,6 %), tutte con uno strato debole di 0,4 m, dove anche k_c risulta più alto del 5–6 %; con strati sottili controllare con zone o punto obbligato. Spessore minimo non inferiore a 0,10 m (scelta dell'app). Vincoli facoltativi: zone, quota minima, punto obbligato; una zona fuori dalla sezione è un errore. Scarti contati per motivo. Avviso se la critica è al bordo o allo spessore minimo.

## 5. Validazione e dichiarazione d'uso
**Calcolo verificato su forme chiuse e casi pubblicati (elenco, scarti e file di input in documentazione), per le funzioni e nei limiti indicati.** Non è una certificazione. Le informazioni sull'affidabilità del codice richieste dal §10.2 delle NTC 2018 si trovano qui, in [docs/VALIDAZIONE.md](docs/VALIDAZIONE.md) (`npm run validazione`) e nei [file dei casi prova](docs/casi-prova/LEGGIMI.md), che chiunque può riaprire e ricalcolare. Il giudizio motivato di accettabilità dei risultati resta al progettista.

| Funzione | Verifica | Tolleranza |
|---|---|---|
| Pendio indefinito | forme chiuse; EM 1110-2-1902 | aritmetica; 2 % |
| Bishop, Fellenius, Spencer su cerchio | forme chiuse con φ = 0; Fredlund e Krahn (1977) 1, 3, 5; EM 1110-2-1902; ACADS 1(c), 1(d), 2(a), 2(b) da due manuali di verifica | 0,1 %; 1 %; 2 %; 2 % |
| Spencer su poligonale | lastra e cuneo in forma chiusa, identità, ricalcolo separato | 0,1 %; 1 % per il ricalcolo |
| Sovraccarichi, G2 omessi | forme chiuse (a monte, a valle, insieme) | 0,1 % |
| Fessura di trazione | asciutta: Wright e Roecker (1984); piena d'acqua: forme chiuse | 2 %; 0,1 % |
| k_c su cerchio | tre pendii in forma chiusa con φ = 0; Loukidis et al. (2003) | 0,1 %; 2 % |

**Fuori dalla dichiarazione, senza verifica conclusiva:**
- poligonali a più lati su un caso pubblicato. I casi 2, 4 e 6 di Fredlund e Krahn sono informativi: l'articolo non quota lo strato debole e FS ne dipende per circa il 5 %; ACADS 3(b) ha Spencer in un solo manuale;
- poligonale con fessura piena d'acqua (verificato solo l'equilibrio delle forze) e k_c su poligonale (solo ricalcolo separato);
- post-sisma e acqua libera in combinazioni diverse da quelle dei casi prova;
- minimo assoluto della ricerca, che resta numerico.

Tolleranze fissate prima dei confronti (`test/tolleranze.mjs`, `test/validazione/tolleranze.mjs`). ACADS, Giam e Donald 1989: valori riportati da manuali di verifica, originale non consultato.

## 6. Limiti
Pagina unica con effetti misurati, rimedi e soglie degli avvisi specifici (strato debole sottile, G2 su terreno tenero; `moduli/terreni-critici.js`): [docs/LIMITI.md](docs/LIMITI.md).
- Sezione 2D, terreni; nessuna opera di sostegno, filtrazione, roccia o ricerca automatica di superfici non circolari.
- Superficie formata da un solo piano, con sisma e c′ = 0 oppure con fessura piena d'acqua: Spencer può non avere soluzione (la coppia delle forze orizzontali non è equilibrabile) e risulta «non convergente».
- FS vicini a N′ < 0 diffuso o a spinte d'interconcio di trazione: valutare una fessura di trazione.

## 7. Convenzioni dell'interfaccia
- **Nessun valore proposto** per i parametri geotecnici e sismici. Gli esempi usano dati simulati. Valori di lavoro predefiniti: 50 conci, spessore minimo 1 m, passi di sensibilità.
- **Calcolo bloccato** con dati errati, testi non numerici o vincoli di ricerca inseriti a metà. Ogni modifica agli ingressi cancella i risultati.
- **Superfici provate:** una per ogni tentativo valido della ricerca; scegliendone una si ricalcola come cerchio assegnato (Bishop di riferimento). Se il cerchio delimita più volumi vale il maggiore, con avviso.
- **Sensibilità:** un parametro alla volta, su tutti i terreni, a −2, −1, 0, +1, +2 passi: c′ e c_u in percentuale, φ′ in gradi, falda traslata in verticale (limitata al piano campagna) oppure r_u a passi di 0,05. Con la ricerca, la critica si cerca di nuovo per ogni variante.
- **Importazione:** separatore «;», tabulazione, spazio o virgola (con punto decimale). DXF solo testuale: LINE concatenate per layer, LWPOLYLINE, POLYLINE; gli archi diventano corde, con nota.
- **Cifre:** FS troncato, non arrotondato, alla terza cifra; gli ingressi sono stampati come inseriti.
- **File `.slopesite.json`:** soli ingressi.
