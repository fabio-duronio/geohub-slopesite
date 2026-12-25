// Scrive docs/VALIDAZIONE.md dai risultati della suite. Uso: npm run validazione
import { TOL } from "./tolleranze.mjs";
import { nomeCaso } from "../dati/casi-acads.mjs";
const it = (x, d) => (Math.abs(x) < 0.5 * 10 ** -d ? 0 : x).toFixed(d).replace(".", ",").replace("-", "−");
const NOMI = { fellenius: "Fellenius", bishop: "Bishop", spencer: "Spencer", indefinito: "Pendio indefinito" };
const metodo = (m) => NOMI[m] ?? m, piccolo = (x) => (Math.abs(x) < 1e-12 ? "0" : x.toExponential(1).replace(".", ",").replace("-", "−"));
const LIV = { a: "a) Soluzioni analitiche", b: "b) Identità", c: "c) Casi pubblicati" };
const DESCR = { a: "Il valore atteso è calcolato nel test con la forma chiusa indicata.", b: "Il valore «atteso» è quello che l'identità impone, non un riferimento esterno.",
  c: "Fredlund e Krahn: dati e valori riscontrati sull'articolo originale. ACADS: valori riportati da manuali di verifica, originale non consultato; l'atteso è il FS di Bishop dei due manuali (A / B) e lo scarto è il maggiore dei due. EM 1110-2-1902, Wright e Roecker, Loukidis et al.: documenti originali." };

/** Sezione ACADS: regola, tabella di tutti i casi, incongruenze delle fonti. */
const sezioneAcads = (casi) => ["## Casi ACADS: riferimento ed esito", "ACADS, Giam e Donald 1989, valori riportati da manuali di verifica. Originale non consultato.", "",
  "- **Il FS pubblicato da ACADS non è legato a un metodo di calcolo.** È riportato come dato e non decide l'esito. Per esempio in 2(b) Bishop, nei due manuali come nell'app, dista circa il 3,6 % dal valore ACADS.",
  "- **Il riferimento dell'esito è il FS di Bishop dei due manuali**, qui A e B: un caso ha un esito solo se i due valori concordano entro 0,01; l'app deve stare entro ±2 % da ciascuno.",
  "- Negli altri casi il confronto è informativo, senza esito, e non è contato tra i controlli.",
  "- Spencer è riportato solo da B, quindi non dà mai un esito; altri metodi con forze d'interconcio non contano come Spencer.",
  "- Un terzo manuale non vale come riscontro: per i metodi all'equilibrio limite riporta i risultati dello stesso programma di B.", "",
  "| Caso | Metodo | FS ACADS (nessun metodo) | Manuale A | Manuale B | App | Esito | File di progetto |", "|---|---|---|---|---|---|---|---|",
  ...casi.map((c) => `| ${c.sigla}, ${c.nome} | ${metodo(c.metodo ?? "bishop")} | ${c.acads} | ${c.A === null ? "—" : it(c.A, 3)} | ${it(c.B, 3)} | ${it(c.app, 3)} | ${c.esito} | [${nomeCaso(c)}](casi-prova/${nomeCaso(c)}) |`), "",
  "Motivo dei casi senza esito:", ...casi.filter((c) => c.motivo).map((c) => `- ${c.sigla}: ${c.motivo}.`),
  "- 5: assente in A; riportato da B e dal terzo manuale, con pressioni da una rete di flusso; le quote intermedie della falda non si leggono con certezza. Nessun calcolo e nessun file.",
  "- 3(a) e 4: esclusi.", "",
  "Incongruenze delle fonti, registrate e non corrette:",
  "- **1(a), manuale A:** la tabella dà Bishop 0,963 e Janbu 0,992; il grafico dello stesso caso, per forze d'interconcio orizzontali, dà circa 0,992 dall'equilibrio dei momenti (Bishop) e circa 0,963 da quello delle forze (Janbu). I due valori sono probabilmente scambiati. Con 0,992 il caso concorderebbe con B (0,987) e l'app sarebbe entro l'1 %; vale però la tabella come stampata, quindi nessun esito.",
  "- **1(c), manuale B:** indica come FS ACADS 1,65; il manuale A e il terzo manuale indicano 1,39, valore riportato in tabella. 1,65 è il valore del caso 1(b). L'esito non ne dipende, perché il riferimento è Bishop.", "",
  "Il file di 1(d) si calcola in condizione SLD. L'app aggiunge sempre k_v = ±0,5·k_h, assente nel caso pubblicato, quindi all'apertura FS è più basso di quello in tabella, calcolato con k_v = 0. Istruzioni e valori all'apertura: [casi-prova/LEGGIMI.md](casi-prova/LEGGIMI.md).", ""];

export function rapporto({ righe, sens, acads }) {
  const falliti = [...righe, ...sens].filter((r) => r.esito === "FALLITO"), incerti = righe.filter((r) => r.esito === "informativo"), n = righe.length + sens.length - incerti.length;
  const o = ["# GeoHub-SlopeSite – Validazione dei calcoli", "",
    "Documento generato da `npm run validazione`. I valori attesi vengono da forme chiuse o da pubblicazioni, mai da risultati dell'app. Le tolleranze sono fissate prima dell'esecuzione in `test/validazione/tolleranze.mjs`.", "",
    `**Esito: ${n} controlli, ${n - falliti.length} superati, ${falliti.length} falliti.** In più ${incerti.length + acads.filter((c) => c.motivo).length} confronti informativi, senza esito e fuori dal conto.`, "",
    "**La validazione non è completa.** I casi 2, 4 e 6 di Fredlund e Krahn (1977) sono informativi, i casi ACADS sono noti da fonte secondaria e alcune funzioni non hanno un caso pubblicato (vedi «Limiti della validazione»). Questi controlli non dimostrano la correttezza in ogni condizione d'uso.", ""];
  for (const l of "abc") {
    o.push("## " + LIV[l], DESCR[l], "", "| Caso | Metodo | Atteso (FS o k_c) | App | Scarto | Tolleranza | Esito | Fonte |", "|---|---|---|---|---|---|---|---|");
    for (const r of righe.filter((x) => x.livello === l)) {
      const zero = r.atteso === 0, app = Array.isArray(r.app) ? r.app.map((x) => it(x, 3)).join(" – ") : r.app === null ? "—" : zero ? piccolo(r.app) : it(r.app, 4);
      o.push(`| ${r.caso} | ${metodo(r.metodo)} | ${zero ? "0 (residuo)" : Array.isArray(r.atteso) ? r.atteso.map((x) => it(x, 3)).join(" / ") : it(r.atteso, l === "c" ? 3 : 4)} | ${app} | ${r.scarto === null ? "—" : it(100 * r.scarto, 3) + " %"} | ${zero ? piccolo(r.tol.v) : "±" + String(+(100 * r.tol.v).toPrecision(3)).replace(".", ",") + " %"} | ${r.esito} | ${r.fonte} |`);
    }
    const dati = [...new Map(righe.filter((x) => x.livello === l && x.dati).map((x) => [x.caso, x.dati]))];
    if (dati.length) o.push("", "Dati di ingresso (m, kPa, kN/m³ se non indicato):", ...dati.map(([c, d]) => `- ${c}: ${d}`));
    o.push("");
  }
  o.push(...sezioneAcads(acads));
  o.push("## d) Sensibilità", "Un solo parametro varia alla volta; FS deve crescere o calare sempre. Base: c′ 10 kPa, φ′ 24°, falda a quota 15 m, k_h 0,05.", "",
    "| Parametro | Valori | FS deve | Metodo | FS app | Esito |", "|---|---|---|---|---|---|",
    ...sens.map((s) => `| ${s.parametro} | ${s.x.map((x) => String(x).replace(".", ",")).join(" / ")} | ${s.verso === "cresce" ? "crescere" : "calare"} | ${metodo(s.metodo)} | ${s.y.map((y) => (y === null ? "—" : it(y, 3))).join(" / ")} | ${s.esito} |`), "",
    "## Tolleranze", "| Valore | Natura dello scarto ammesso | Motivo |", "|---|---|---|",
    ...Object.values(TOL).map((t) => `| ${t.v < 1e-4 ? piccolo(t.v) : String(+(100 * t.v).toPrecision(3)).replace(".", ",") + " %"} | ${t.natura} | ${t.perche} |`), "",
    "## Falliti", ...(falliti.length ? falliti.map((r) => `- ${r.caso ?? r.parametro}, ${metodo(r.metodo)}`) : ["Nessuno."]), "",
    "## Prima esecuzione: controlli falliti e cause", "Tre controlli della prima versione della suite sono falliti. Formule del motore non modificate; sono stati riprogettati i test.", "",
    "| Caso | Atteso | App | Scarto | Tolleranza | Causa accertata | Rimedio nel test |", "|---|---|---|---|---|---|---|",
    "| Lastra lunga 400 m, senza falda | 1,9264 | 1,9538 | 1,42 % | ±1 % | Effetto degli estremi, stimato troppo basso: lo scarto si dimezza a ogni raddoppio della lunghezza (2,82 – 1,42 – 0,72 – 0,36 – 0,18 % da 200 a 3200 m) | estrapolazione a lunghezza infinita, tolleranza ridotta a 0,1 % |",
    "| Lastra lunga 400 m, con falda | 1,5194 | 1,5472 | 1,83 % | ±1 % | come sopra (3,60 – 1,83 – 0,92 – 0,46 – 0,23 %) | come sopra |",
    "| Cuneo piano con k_h, c′ 9 kPa | 0,8727 | 0,8742 | 0,18 % | ±0,1 % | Convenzione C4: con λ = 0 otto conci sottili hanno N′ < 0 e attrito nullo, mentre la forma chiusa lo conta negativo; con c′ = 0 nessun concio ha N′ < 0 e lo scarto è nullo | c′ = 0 |", "",
    "## Ricerca della superficie critica: confronto indipendente (audit del 22/12/2026)", "Il FS critico è un **minimo numerico**, il più basso tra le superfici provate: non è garantito che sia il minimo assoluto. Confronto con una ricerca scritta a parte (altra parametrizzazione, altro codice), soglia 1 %, griglia 48 × 48 × 20. Questi confronti non fanno parte di `npm test`.", "",
    "| Campione simulato | Sezioni | FS dell'app più alto di oltre l'1 % | Scarto massimo |", "|---|---|---|---|", "| Primo, 8 tipi di sezione | 240 | 0 | 0,7 % |", "| Secondo, altro seme | 160 | 1 | **1,8 %** (strato debole sottile inclinato: 1,2429 contro 1,2208) |", "| SLD con ψ₂·Q, 4 tipi di sezione | 60 | 3 | 1,6 % (tutte tra le 15 con uno strato debole di 0,4 m) |", "",
    "L'app non riconosce questi casi e non li segnala uno per uno. Con strati deboli sottili o inclinati ripetere la ricerca con zone di ingresso e uscita o con il punto obbligato, oppure assegnare una poligonale nello strato.", "",
    "## Limiti della validazione", "- ACADS: citazione indiretta, originale non consultato. Hanno un esito 4 casi: 1(c), 1(d), 2(a) e 2(b), tutti con Bishop.",
    "- Fredlund e Krahn, casi 2, 4 e 6: lo spessore dello strato debole non è quotato nell'articolo e cambia FS di circa il 5 %. Con lo spessore letto a occhio dalla figura 8 (circa 1 ft) FS risulta dal 2,4 al 3,0 % sotto i valori pubblicati, fuori tolleranza. I tre valori si ritrovano con uno spessore di circa 0,4–0,55 ft (con 0,5 ft: 1,368, 1,119 e 1,248, scarti fino allo 0,4 %), ma è uno spessore ricavato a ritroso: indica coerenza, non è una prova. I casi restano informativi.",
    "- Convenzione C4: dove N′ < 0 l'attrito è nullo e non negativo, quindi FS può risultare più alto: 0,18 % nel cuneo qui sopra, 0,7–2,2 % nei casi 2, 4 e 6 di Fredlund e Krahn. L'app lo segnala con un avviso.",
    "- EM 1110-2-1902: la geometria di alcuni casi è in parte ricavata dalle figure (ciglio, linea piezometrica).",
    "- Verificati solo con forme chiuse, senza un caso pubblicato: sovraccarichi, G2 omessi, fessura piena d'acqua. k_c: forme chiuse con φ = 0 su tre pendii e un caso pubblicato omogeneo, solo superfici circolari.",
    "- Senza verifica conclusiva su un caso pubblicato: poligonali a più lati. Le coprono le identità, la lastra e il cuneo in forma chiusa e un ricalcolo con codice separato (docs/LIMITI.md, §2). Fessura con acqua su poligonale: verificato solo l'equilibrio delle forze; su un unico piano Spencer non trova soluzione e l'app non dà FS.", "",
    "## EM 1110-2-1902: esempi non usati come prova",
    "| Esempio (pagina) | FS della fonte | Motivo |", "|---|---|---|",
    "| Fessura di 7 ft (4-3), Spencer | 2,44 | con riserva: i pesi in tabella usano γ = 120 pcf, l'acqua nella fessura non è indicata (app: 2,40 con γ 120; 2,49 con γ 115) |",
    "| E-1, E-2, E-3 (E-17 – E-22), abachi | 1,14; 1,24; 1,0 | con riserva: valori medi letti da abaco (Bishop dell'app: 1,05; 1,24; 1,19; scarti non analizzati) |",
    "| E-4 (E-22 – E-24) | 1,13 | forma della falda non data |",
    "| E-5, filtrazione orizzontale (E-25) | 1,30 | il pendio indefinito dell'app prevede solo falda parallela |",
    "| E-6 (E-26) | 1,36 | c_u crescente con la profondità non prevista |",
    "| Svedese modificato (F-21 – F-32, 4-5) | 1,36; 2,07; 2,30 | metodo assente |",
    "| Svaso rapido (G-9 – G-23) | 3,49 → 1,35; 1,52 → 1,44 | procedure a più stadi assenti |",
    "| Diga a 7 materiali (4-16) | vari | geometria solo disegnata, metodo non indicato |", "");
  return { testo: o.join("\n"), falliti, incerti, n };
}
