// Criterio D < 0,2 di Spencer: campione simulato a seme fisso e tabella in docs/CRITERIO-SPENCER.md.
// Uso: npm run criterio-spencer (scrive); senza --scrivi controlla che il documento sia aggiornato.
import { readFileSync, writeFileSync } from "node:fs";
import { fs, terreno } from "../supporto/aiuti.mjs";
const N = 400, SEME = 20261222, ANGOLI = Array.from({ length: 28 }, (_, i) => 6 + 2 * i), RAD = Math.PI / 180;
let s = SEME; const R = () => (s = s * 48271 % 2147483647) / 2147483647, u = (a, b) => a + (b - a) * R();
// uscita sul piano a valle o, se la retta la incontra prima, sulla scarpata (pendenza 1:m, piede in xt)
const uscita = (K, w, xt, m) => { const g = Math.tan(w * RAD), x = K.x - K.y / g; if (x >= xt) return { x, y: 0 }; const xs = (xt / m - K.y + K.x * g) / (g + 1 / m); return { x: xs, y: (xt - xs) / m }; };
const calcola = (sez, az, K, A, w, xt, m) => { // poligonale: ingresso A, ginocchio K sotto il piede, uscita con inclinazione w
  try { const r = fs(sez, { tipo: "poligonale", punti: [A, { x: (A.x + K.x) / 2, y: A.y + 0.62 * (K.y - A.y) }, K, uscita(K, w, xt, m)] }, "spencer", az, 50); return r.fs === null ? null : { fs: r.fs, D: r.denominatoreMin }; } catch { return null; }
};
const casi = []; let nonConv = 0;
for (let i = 0; i < N; i++) {
  const H = u(8, 20), m = u(1.3, 3), c = R() < 0.25 ? 0 : u(1, 20), phi = u(16, 38), xt = 30 + m * H, prof = [{ x: 0, y: H }, { x: 30, y: H }, { x: xt, y: 0 }, { x: xt + 120, y: 0 }];
  const sez = { profilo: prof, strati: [terreno({ c, phi, gamma: 19, gammaSat: 20.5 })], falda: { tipo: "assente" }, sovraccarichi: [] };
  const az = R() < 0.3 ? { kh: u(0.03, 0.15) } : {}, d = u(0.08, 0.3) * H, K = { x: xt - u(0, 0.3) * m * H, y: -d }, A = { x: 30 - u(0.1, 0.8) * H, y: H }, w = u(8, 60);
  const q = calcola(sez, az, K, A, w, xt, m); if (!q) { nonConv++; continue; }
  const altri = ANGOLI.map((a) => calcola(sez, az, K, A, a, xt, m)).filter((r) => r && r.D >= 0.2).map((r) => r.fs);
  if (altri.length) casi.push({ ...q, w, rapporto: Math.max(1, q.fs / Math.min(...altri)) });
}
const it = (x, k = 2) => x.toFixed(k).replace(".", ","), quant = (v, p) => { const o = [...v].sort((a, b) => a - b); return o.length ? o[Math.min(o.length - 1, Math.floor(p * o.length))] : NaN; };
const righe = [[0, 0.05], [0.05, 0.1], [0.1, 0.2], [0.2, 0.3], [0.3, 0.4], [0.4, 0.6], [0.6, 9]].map(([a, b]) => { const v = casi.filter((q) => q.D >= a && q.D < b).map((q) => q.rapporto);
  return `| ${b > 5 ? "oltre " + it(a) : it(a) + "–" + it(b)} | ${v.length} | ${v.length ? it(quant(v, 0.5)) : "—"} | ${v.length ? it(quant(v, 0.9)) : "—"} | ${v.length ? it(Math.max(...v)) : "—"} |`; });
const soglie = [0.1, 0.2, 0.3].map((t) => { const dentro = casi.filter((q) => q.D >= t).map((q) => q.rapporto), fuori = casi.filter((q) => q.D < t);
  return `| ${it(t, 1)} | ${it(100 * fuori.length / casi.length, 1)} % | ${it(100 * fuori.filter((q) => q.rapporto < 1.1).length / casi.length, 1)} % | ${dentro.filter((x) => x > 1.25).length} su ${dentro.length} | ${it(Math.max(...dentro))} |`; });
const testo = `# GeoHub-SlopeSite – Criterio del denominatore nel metodo di Spencer

Documento generato da \`npm run criterio-spencer\` (campione simulato, seme ${SEME}). Regola: se in almeno un concio, per almeno una delle azioni calcolate, D < 0,2 e il metodo che decide è Spencer, l'app mostra FS ma nessun esito. Con D tra 0,2 e 0,4 l'esito c'è, con un avviso di possibile sovrastima.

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
\`test/audit.test.mjs\` verifica sia la forma chiusa sia il ricalcolo dalla tabella.

## Perché un D piccolo è un problema
1. **Amplificazione.** N è inversamente proporzionale a D: un errore sul numeratore si riporta su N moltiplicato per 1/D, cioè per 5 con D = 0,2 e per 20 con D = 0,05. Per D → 0 N tende all'infinito; per D < 0 cambia segno e la soluzione non è ammissibile.
2. **Significato fisico.** D si annulla quando α − φ_m − θ = −90°: la risultante alla base diventa parallela alle forze d'interconcio e il concio non può più equilibrare la spinta. Succede con uscite troppo ripide. Avvicinandosi, N e resistenza crescono senza limite e FS risulta sovrastimato.

## Perché 0,2
È una **scelta dell'app**, non un valore di norma né attribuito a Spencer (1967), il cui testo originale non è stato consultato. Motivi:
- è la stessa soglia adottata per m_α in Bishop (convenzione C5), di cui D è l'estensione a λ ≠ 0;
- separa i casi in cui il FS dipende soprattutto dalla pendenza scelta per l'uscita, come mostra il campione.

**Campione:** ${N} poligonali su pendii omogenei simulati (H 8–20 m, pendenza 1,3–3:1, c′ 0–20 kPa, φ′ 16–38°, uscita 8–60°, k_h fino a 0,15 nel 30 % dei casi); ${casi.length} con soluzione, ${N - casi.length} senza soluzione o senza termine di confronto. *Rapporto* = FS diviso il FS minimo ottenuto cambiando solo la pendenza dell'uscita (6–60°, D ≥ 0,2): 1 significa nessuna sovrastima. Il rapporto confronta superfici diverse: misura quanto il FS dipende dalla pendenza scelta per l'uscita, non un errore del calcolo sulla singola superficie.

| D minimo | Casi | Rapporto, mediana | Rapporto, 90° percentile | Rapporto massimo |
|---|---|---|---|---|
${righe.join("\n")}

Confronto tra soglie:

| Soglia | Casi senza esito | di cui con sovrastima < 10 % | Con esito e sovrastima > 25 % | Rapporto massimo con esito |
|---|---|---|---|---|
${soglie.join("\n")}

Il passaggio è graduale e nessuna soglia separa nettamente i casi: sopra 0,2 la sovrastima non è esclusa, da qui l'avviso fino a 0,4. Una soglia più alta sarebbe più prudente ma toglierebbe l'esito a molte più superfici. Con poligonali che escono ripide conviene provare più pendenze di uscita e usare il FS minore. Le frequenze valgono per questo campione, non per i casi reali.
`;
const doc = new URL("../../docs/CRITERIO-SPENCER.md", import.meta.url);
if (process.argv.includes("--scrivi")) writeFileSync(doc, testo);
const ok = readFileSync(doc, "utf8") === testo;
console.log(`${ok ? "ok" : "NO"} criterio di Spencer: ${casi.length} poligonali` + (ok ? "" : ", documento non aggiornato: npm run criterio-spencer")); if (!ok) process.exit(1);
