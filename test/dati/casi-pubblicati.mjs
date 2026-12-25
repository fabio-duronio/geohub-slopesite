// Casi pubblicati usati per la validazione. Unità SI. I casi ACADS sono in casi-acads.mjs.
// Fredlund D.G., Krahn J. (1977), «Comparison of slope stability methods of analysis», Canadian Geotechnical Journal
//   14, 429–439. ORIGINALE CONSULTATO: figura 8 (p. 435) e tabella 2 (p. 436); FS, centro, raggio e parametri
//   coincidono, profilo e linea piezometrica corrispondono al disegno. Lo strato debole è disegnato ma non quotato
//   («thin»): qui è posto 3,5 ft sotto il piede; a lettura grafica è spesso circa 1 ft e il FS ne dipende per circa
//   il 5 %. I casi 2, 4 e 6 sono INFORMATIVI, senza esito: si controlla solo che il FS pubblicato cada tra i valori
//   calcolati con spessore 0,1 e 1 ft.
import { terreno } from "../supporto/aiuti.mjs";
const FT = 0.3048, KPA = 0.04788026, KN = 0.1570875; // ft → m; psf → kPa; pcf → kN/m³
const m = (a) => a.map(([x, y]) => ({ x: x * FT, y: y * FT }));
const forte = { c: 600 * KPA, phi: 20, gamma: 120 * KN, gammaSat: 120 * KN };
const profilo = m([[0, 60], [60, 60], [140, 20], [180, 20]]), yB = 16.5;
const falda = { tipo: "linea", linea: m([[0, 40], [140, 20], [180, 20]]) };
const omogeneo = (ru) => [terreno({ ...forte, ru })];
// Spessore dello strato debole non quotato nell'articolo: il confronto si fa ai due estremi 0,1 e 1 ft
const debole = (ru, sp = 0.1) => [
  terreno({ id: "1", ...forte, ru, base: m([[0, yB + sp], [180, yB + sp]]) }),
  terreno({ id: "2", ...forte, ru, c: 0, phi: 10, base: m([[0, yB], [180, yB]]) })];
const cerchio = { tipo: "cerchio", xc: 120 * FT, yc: 90 * FT, R: 80 * FT };
// Superficie composta: arco troncato alla base dello strato debole, resa con una spezzata fitta (120 lati per arco)
const xa = Math.sqrt(80 ** 2 - (90 - yB) ** 2), arco = (x) => 90 - Math.sqrt(80 ** 2 - (x - 120) ** 2);
const xi = 120 - Math.sqrt(80 ** 2 - 30 ** 2), xf = 120 + Math.sqrt(80 ** 2 - 70 ** 2);
const serie = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
const composta = { tipo: "poligonale", punti: m([
  ...serie(xi, 120 - xa, 120).map((x) => [x, arco(x)]), ...serie(120 + xa, xf, 60).map((x) => [x, arco(x)])]) };
export const FK = [
  { caso: 1, sezione: { profilo, strati: omogeneo(null) }, sup: cerchio, fellenius: 1.928, bishop: 2.080, spencer: 2.073 },
  { caso: 2, incerto: true, sezioni: [0.1, 1].map((sp) => ({ profilo, strati: debole(null, sp) })), sup: composta, spencer: 1.373 },
  { caso: 3, sezione: { profilo, strati: omogeneo(0.25), falda: { tipo: "ru" } }, sup: cerchio, fellenius: 1.607, bishop: 1.766, spencer: 1.761 },
  { caso: 4, incerto: true, sezioni: [0.1, 1].map((sp) => ({ profilo, strati: debole(0.25, sp), falda: { tipo: "ru" } })), sup: composta, spencer: 1.118 },
  { caso: 5, sezione: { profilo, strati: omogeneo(null), falda }, sup: cerchio, fellenius: 1.693, bishop: 1.834, spencer: 1.830 },
  { caso: 6, incerto: true, sezioni: [0.1, 1].map((sp) => ({ profilo, strati: debole(null, sp), falda })), sup: composta, spencer: 1.245 },
];
