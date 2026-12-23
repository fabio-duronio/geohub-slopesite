// Scrive docs/VALIDAZIONE.md dai risultati della suite. Uso: npm run validazione
import { TOL } from "./tolleranze.mjs";
const it = (x, d) => (Math.abs(x) < 0.5 * 10 ** -d ? 0 : x).toFixed(d).replace(".", ",").replace("-", "−");
const NOMI = { fellenius: "Fellenius", bishop: "Bishop", spencer: "Spencer", indefinito: "Pendio indefinito" };
const metodo = (m) => NOMI[m] ?? m, piccolo = (x) => (Math.abs(x) < 1e-12 ? "0" : x.toExponential(1).replace(".", ",").replace("-", "−"));
const LIV = { a: "a) Soluzioni analitiche", b: "b) Identità", c: "c) Casi pubblicati" };
const DESCR = { a: "Il valore atteso è calcolato nel test con la forma chiusa indicata.", b: "Il valore «atteso» è quello che l'identità impone, non un riferimento esterno.",
  c: "Fredlund e Krahn: dati e valori riscontrati sull'articolo originale. ACADS: noti da raccolte di verifica pubblicate da terzi, originale non consultato." };

export function rapporto({ righe, sens }) {
  const falliti = [...righe, ...sens].filter((r) => r.esito === "FALLITO"), incerti = righe.filter((r) => r.esito === "non concludente");
  const o = ["# GeoHub-SlopeSite – Validazione dei calcoli", "",
    "Documento generato da `npm run validazione`. I valori attesi vengono da forme chiuse o da pubblicazioni, mai da risultati dell'app. Le tolleranze sono fissate prima dell'esecuzione in `test/validazione/tolleranze.mjs`.", "",
    `**Esito: ${righe.length + sens.length} controlli, ${righe.length + sens.length - falliti.length - incerti.length} superati, ${falliti.length} falliti, ${incerti.length} non concludenti.**`, "",
    "**La validazione non è completa.** I casi 2, 4 e 6 di Fredlund e Krahn (1977) non sono conclusivi, i casi ACADS sono noti da fonte secondaria e non è incluso alcun esempio risolto di manuale. Questi controlli non dimostrano la correttezza in ogni condizione d'uso.", ""];
  for (const l of "abc") {
    o.push("## " + LIV[l], DESCR[l], "", "| Caso | Metodo | FS atteso | FS app | Scarto | Tolleranza | Esito | Fonte |", "|---|---|---|---|---|---|---|---|");
    for (const r of righe.filter((x) => x.livello === l)) {
      const zero = r.atteso === 0, app = Array.isArray(r.app) ? r.app.map((x) => it(x, 3)).join(" – ") : r.app === null ? "—" : zero ? piccolo(r.app) : it(r.app, 4);
      o.push(`| ${r.caso} | ${metodo(r.metodo)} | ${zero ? "0 (residuo)" : it(r.atteso, l === "c" ? 3 : 4)} | ${app} | ${r.scarto === null ? "—" : it(100 * r.scarto, 3) + " %"} | ${zero ? piccolo(r.tol.v) : "±" + String(+(100 * r.tol.v).toPrecision(3)).replace(".", ",") + " %"} | ${r.esito} | ${r.fonte} |`);
    }
    const dati = [...new Map(righe.filter((x) => x.livello === l && x.dati).map((x) => [x.caso, x.dati]))];
    if (dati.length) o.push("", "Dati di ingresso (m, kPa, kN/m³ se non indicato):", ...dati.map(([c, d]) => `- ${c}: ${d}`));
    o.push("");
  }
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
    "## Limiti della validazione", "- ACADS: citazione indiretta. Pagine e dati vanno riscontrati sull'originale.",
    "- Fredlund e Krahn, casi 2, 4 e 6: lo spessore dello strato debole non è quotato nell'articolo e cambia FS di circa il 5 %. Con lo spessore letto a occhio dalla figura 8 (circa 1 ft) FS risulta dal 2,4 al 3,0 % sotto i valori pubblicati, fuori tolleranza. I casi non validano il calcolo.",
    "- Convenzione C4: dove N′ < 0 l'attrito è nullo e non negativo, quindi FS può risultare leggermente più alto (0,18 % nel cuneo qui sopra). L'app lo segnala con un avviso.",
    "- Nessun esempio risolto di manuale è incluso: non ne è disponibile uno con dati, pagina e risultato verificati.",
    "- Senza un caso pubblicato: sovraccarichi, fessura di trazione, acqua libera, k_c. Sono coperti solo da forme chiuse e dal ricalcolo indipendente in Python (`test/verifica_motore.py`).", "");
  return { testo: o.join("\n"), falliti, incerti, n: righe.length + sens.length };
}
