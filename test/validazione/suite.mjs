// Suite di validazione dei calcoli (scheda 1.0, §7). Ogni valore atteso viene da una forma chiusa o da una pubblicazione,
// mai da risultati precedenti dell'app. Restituisce le righe della tabella e i controlli di sensibilità.
import { pendioIndefinito } from "../../moduli/pendio-indefinito.js";
import { forze } from "../../moduli/azioni.js";
import { fsForze } from "../../moduli/spencer.js";
import { fs, critica, terreno, kCritico, fsCaso } from "../supporto/aiuti.mjs";
import { WR, KC, pendioLoukidis } from "../dati/casi-sisma-fessura.mjs";
import { ACADS, conEsito } from "../dati/casi-acads.mjs";
import { FK } from "../dati/casi-pubblicati.mjs";
import { ANALITICI } from "../dati/casi-analitici.mjs";
import { valoreAnalitico } from "../dati/file-prova.mjs";
import { TOL } from "./tolleranze.mjs";
import { EM, EM_INDEFINITO } from "../dati/casi-em1110.mjs";

const RAD = Math.PI / 180, tan = (g) => Math.tan(g * RAD), sin = (g) => Math.sin(g * RAD), cos = (g) => Math.cos(g * RAD);
const P = (a) => a.map(([x, y]) => ({ x, y })), GW = 9.81;
const FONTI = {
  chiusa: "forma chiusa, derivazione in METODI.md §3",
  acads: "ACADS, Giam e Donald 1989, valori riportati da manuali di verifica",
  fk: "Fredlund e Krahn (1977), Can. Geotech. J. 14, 429–439; originale consultato: fig. 8 p. 435, tab. 2 p. 436",
};

export function esegui() {
  const righe = [];
  /** Confronto relativo tra valore dell'app e valore atteso. */
  const conf = (livello, caso, metodo, atteso, app, tol, fonte, dati = "") => {
    const scarto = app == null ? null : app / atteso - 1;
    righe.push({ livello, caso, metodo, atteso, app, scarto, tol, fonte, dati, esito: scarto !== null && Math.abs(scarto) <= tol.v ? "superato" : "FALLITO" });
  };
  /** Residuo adimensionale che deve essere nullo. */
  const nullo = (livello, caso, metodo, residuo, tol, fonte, dati = "") =>
    righe.push({ livello, caso, metodo, atteso: 0, app: residuo, scarto: null, tol, fonte, dati, esito: Math.abs(residuo) <= tol.v ? "superato" : "FALLITO" });

  // ——— a) Soluzioni analitiche ———
  const inf = (d, az) => pendioIndefinito(d, az).fs;
  const attrito = terreno({ c: 0, phi: 32, gamma: 18, gammaSat: 20 }), cphi = terreno({ c: 6, phi: 26, gamma: 18, gammaSat: 20 });
  const cu = terreno({ resistenza: "totali", cu: 35, gamma: 19, gammaSat: 19 });
  conf("a", "Pendio indefinito asciutto, c′ = 0", "indefinito", tan(32) / tan(22), inf({ beta: 22, z: 3, terreno: attrito }), TOL.aritmetica, FONTI.chiusa + ": tanφ′/tanβ", "φ′ 32°, β 22°, z 3 m");
  conf("a", "Pendio indefinito, falda al piano campagna", "indefinito", (20 - GW) / 20 * tan(32) / tan(14), inf({ beta: 14, z: 3, hw: 3, terreno: attrito }), TOL.aritmetica, FONTI.chiusa + ": (γsat − γw)/γsat·tanφ′/tanβ", "φ′ 32°, β 14°, γsat 20, z = h_w = 3 m");
  { const z = 4, hw = 1.5, b = 18, p = 18 * (z - hw) + 20 * hw;
    conf("a", "Pendio indefinito, c′–φ′ e falda intermedia", "indefinito", 6 / (p * sin(b) * cos(b)) + (1 - GW * hw / p) * tan(26) / tan(b), inf({ beta: b, z, hw, terreno: cphi }), TOL.aritmetica, FONTI.chiusa, "c′ 6 kPa, φ′ 26°, γ 18, γsat 20, β 18°, z 4 m, h_w 1,5 m"); }
  conf("a", "Pendio indefinito, sisma, c′ = 0", "indefinito", tan(32) / Math.tan(22 * RAD + Math.atan(0.1 / 0.95)), inf({ beta: 22, z: 3, terreno: attrito }, { kh: 0.1, kv: -0.05 }), TOL.aritmetica, FONTI.chiusa + ": tanφ′/tan(β + ψ)", "k_h 0,10, k_v −0,05");
  conf("a", "Pendio indefinito, c_u", "indefinito", 35 / (19 * 5 * sin(20) * cos(20)), inf({ beta: 20, z: 5, terreno: cu }), TOL.aritmetica, FONTI.chiusa + ": c_u/(γ·z·sinβ·cosβ)", "c_u 35 kPa, γ 19, β 20°, z 5 m");

  // Lastra lunga parallela al pendio, calcolata a conci: tende al pendio indefinito. Con la linea piezometrica u = γw·h
  // verticale (convenzione C3), quindi il confronto usa u = γw·h_w e non γw·h_w·cos²β. Lo scarto dovuto agli estremi è
  // proporzionale a 1/L: FS∞ = 2·FS(2L) − FS(L).
  for (const hw of [0, 1]) {
    const b = 18, z = 2, q = (x) => 1000 - x * tan(b), W = 20 * z, t = terreno({ c: 5, phi: 26, gamma: 20, gammaSat: 20 });
    const lastra = (L) => {
      const x1 = 20, x2 = x1 + L, e = x2 + 40, sup = { tipo: "poligonale", punti: P([[x1 - 2, q(x1 - 2)], [x1, q(x1) - z], [x2, q(x2) - z], [x2 + 2, q(x2 + 2)]]) };
      return fs({ profilo: P([[0, q(0)], [e, q(e)]]), strati: [t], ...(hw ? { falda: { tipo: "linea", linea: P([[0, q(0) - z + hw], [e, q(e) - z + hw]]) } } : {}) }, sup, "spencer", {}, 200).fs;
    };
    conf("a", "Lastra lunga a conci, " + (hw ? "con falda" : "senza falda"), "Spencer", (5 + (W * cos(b) ** 2 - GW * hw) * tan(26)) / (W * sin(b) * cos(b)), 2 * lastra(1600) - lastra(800), TOL.lastra,
      FONTI.chiusa + " (pendio indefinito, u = γw·h_w)", `c′ 5 kPa, φ′ 26°, γ 20, β 18°, z 2 m, h_w ${hw} m; lunghezze 800 e 1600 m estrapolate`);
  }

  // Cerchio con φ = 0: FS = c_u·R²·θ/(W·d). W·d per differenza tra poligono del terreno sopra la corda e segmento circolare
  const prof = P([[0, 22], [18, 22], [42, 10], [70, 10]]), cer = { tipo: "cerchio", xc: 34, yc: 30, R: 23 };
  const phi0 = { profilo: prof, strati: [terreno({ resistenza: "totali", cu: 42, gamma: 18.5, gammaSat: 18.5 })] };
  const { xc, yc, R } = cer, xi = xc - Math.sqrt(R * R - 8 * 8), xf = xc + Math.sqrt(R * R - 20 * 20);
  let A = 0, S = 0; const v = [[xi, 22], [xf, 10], [42, 10], [18, 22]]; // antiorario
  v.forEach(([x0, y0], i) => { const [x1, y1] = v[(i + 1) % 4], k = x0 * y1 - x1 * y0; A += k / 2; S += (x0 + x1) * k / 6; });
  const C = Math.hypot(xf - xi, 12), th = 2 * Math.asin(C / 2 / R), As = R * R / 2 * (th - Math.sin(th));
  const g = C ** 3 / (12 * As), xs = xc - g * 12 / C; // baricentro del segmento sulla normale alla corda
  const Wd = 18.5 * (A * xc - S + As * (xc - xs)), manuale = 42 * R * R * th / Wd;
  const datiCerchio = `c_u 42 kPa, γ 18,5; centro (34; 30), R 23 m; θ ${th.toFixed(4).replace(".", ",")} rad, area ${(A + As).toFixed(2).replace(".", ",")} m², momento ${Wd.toFixed(0)} kNm/m`;
  for (const m of ["fellenius", "bishop", "spencer"]) conf("a", "Cerchio con φ = 0", m, manuale, fs(phi0, cer, m, {}, 200).fs, TOL.conci, FONTI.chiusa + ": c_u·R²·θ/(W·d)", datiCerchio);
  { const k = 0.12, yG = (() => { // baricentro in y: poligono + segmento
      let Sy = 0; v.forEach(([x0, y0], i) => { const [x1, y1] = v[(i + 1) % 4]; Sy += (y0 + y1) * (x0 * y1 - x1 * y0) / 6; });
      return (Sy + As * (yc - g * (xf - xi) / C)) / (A + As); })();
    const M = Wd + k * 18.5 * (A + As) * (yc - yG);
    for (const m of ["fellenius", "bishop"]) conf("a", "Cerchio con φ = 0 e k_h", m, 42 * R * R * th / M, fs(phi0, cer, m, { kh: k, kv: 0 }, 200).fs, TOL.conci, FONTI.chiusa + ": momento aggiunto k_h·W·(y_c − y_G)", "come sopra, k_h 0,12"); }
  // Cuneo su un piano
  { const H = 12, a = 32, xt = 20 + H / tan(65), xb = xt - H / tan(a), W = 19 * (20 - xb) * H / 2, L = H / sin(a);
    const sez = { profilo: P([[-20, H], [20, H], [xt, 0], [60, 0]]), strati: [terreno({ c: 9, phi: 27, gamma: 19, gammaSat: 19 })] };
    const piano = { tipo: "poligonale", punti: P([[xb, H], [xt, 0]]) };
    conf("a", "Cuneo su superficie piana", "Spencer", (9 * L + W * cos(a) * tan(27)) / (W * sin(a)), fs(sez, piano, "spencer", {}, 200).fs, TOL.conci, FONTI.chiusa + ": (c′L + W·cosα·tanφ′)/(W·sinα)", "H 12 m, parete 65°, piano 32°, c′ 9 kPa, φ′ 27°, γ 19");
    // Con c′ > 0 i conci sottili hanno N′ < 0 e la convenzione C4 toglie loro l'attrito: la forma chiusa vale con c′ = 0
    const sez0 = { ...sez, strati: [terreno({ c: 0, phi: 34, gamma: 19, gammaSat: 19 })] };
    const r = fs(sez0, piano, "spencer", { kh: 0.1, kv: 0 }, 200), N = W * (cos(a) - 0.1 * sin(a)), T = W * (sin(a) + 0.1 * cos(a));
    conf("a", "Cuneo su superficie piana, k_h, c′ = 0", "equilibrio delle forze", N * tan(34) / T, fsForze(r.g, forze(r.z, r.g, { kh: 0.1 }), 0, 1), TOL.conci, FONTI.chiusa, "stessa geometria, c′ 0, φ′ 34°, k_h 0,10"); }

  // Sovraccarichi, fessura con acqua, k_c: formule in test/dati/casi-analitici.mjs («cu-omogeneo» è già il cerchio qui sopra)
  for (const c of ANALITICI.filter((x) => x.id !== "cu-omogeneo")) for (const [m, v] of valoreAnalitico(c)) conf("a", c.nome, m, c.atteso, v, TOL.conci, FONTI.chiusa, c.dati);

  // ——— b) Identità ———
  const nota = "identità, nessun valore di riferimento";
  conf("b", "Fellenius = Bishop con φ = 0", "Fellenius/Bishop", fs(phi0, cer, "bishop").fs, fs(phi0, cer, "fellenius").fs, TOL.aritmetica, nota);
  const strati = (f) => [
    terreno({ id: "1", c: 4, phi: 30, gamma: 18, gammaSat: 19.5, base: f([[0, 17], [70, 9]]) }),
    terreno({ id: "2", resistenza: "totali", cu: 40, gamma: 18.5, gammaSat: 19, base: f([[0, 13], [70, 7.5]]) }),
    terreno({ id: "3", c: 12, phi: 25, gamma: 20, gammaSat: 21 })];
  const sez = (f) => ({ profilo: f([[0, 22], [18, 22], [42, 10], [70, 10]]), strati: strati(f), falda: { tipo: "linea", linea: f([[0, 18], [42, 9.5], [70, 9]]) },
    sovraccarichi: [{ tipo: "G1", q: 15, x1: f([[8, 0]])[0].x, x2: f([[16, 0]])[0].x }] });
  const az = { kh: 0.08, kv: 0.04 }, trasla = (a) => a.map(([x, y]) => ({ x: x + 1234, y: y + 567 }));
  const specchio = (a) => (a.length > 1 ? [...a].reverse() : a).map(([x, y]) => ({ x: -x, y }));
  const poli = [[10, 22], [16, 15], [28, 9], [40, 7], [47, 10]];
  for (const [m, s0, s1, s2] of [["fellenius", cer, { ...cer, xc: xc + 1234, yc: yc + 567 }, { ...cer, xc: -xc }], ["bishop", cer, { ...cer, xc: xc + 1234, yc: yc + 567 }, { ...cer, xc: -xc }],
    ["spencer", { tipo: "poligonale", punti: P(poli) }, { tipo: "poligonale", punti: trasla(poli) }, { tipo: "poligonale", punti: specchio(poli) }]]) {
    const base = fs(sez(P), s0, m, az).fs;
    conf("b", "Traslazione di (1234; 567) m", m, base, fs(sez(trasla), s1, m, az).fs, TOL.iterazione, nota, "tre strati, falda, sovraccarico, k_h e k_v");
    conf("b", "Specchiatura destra–sinistra", m, base, fs(sez(specchio), s2, m, az).fs, TOL.iterazione, nota, "tre strati, falda, sovraccarico, k_h e k_v");
  }
  // Rotazione rigida di sezione, superficie e gravità: con φ = 0 il FS dei momenti non cambia. Con attrito non vale per i
  // metodi a conci verticali (la direzione dei conci cambia rispetto al terreno), quindi non si prova.
  for (const psi of [-8, 8]) {
    const ruota = ([x, y]) => [x * cos(psi) - y * sin(psi), x * sin(psi) + y * cos(psi)], rP = (a) => P(a.map(ruota)), [cx, cy] = ruota([xc, yc]);
    const s = { profilo: rP([[0, 22], [18, 22], [42, 10], [70, 10]]), strati: phi0.strati, verso: "destra" };
    conf("b", `Rotazione di ${String(psi).replace("-", "−")}° con la gravità, φ = 0`, "Bishop", manuale, fs(s, { tipo: "cerchio", xc: cx, yc: cy, R }, "bishop", { kh: sin(psi), kv: cos(psi) - 1 }, 200).fs, TOL.conci, "identità sul valore in forma chiusa", "gravità ruotata resa con k_h = sinψ e k_v = cosψ − 1");
  }
  // Somma delle forze e dei momenti sui conci, ricalcolata dai risultati
  for (const [nome, sup] of [["cerchio", cer], ["poligonale", { tipo: "poligonale", punti: P(poli) }]]) {
    const r = fs(sez(P), sup, "spencer", az), f = forze(r.z, r.g, az), W = f.V.reduce((a, b) => a + b, 0), L = r.sup.xu - r.sup.xe;
    let H = 0, V = 0, M = 0, conc = 0;
    r.g.conci.forEach((c, i) => {
      const N = r.N[i] + f.ul[i], T = (f.cl[i] + Math.max(0, r.N[i]) * f.t[i]) / r.fs, Fx = f.H[i] + N * c.sin - T * c.cos, Fy = -f.V[i] + N * c.cos + T * c.sin;
      H += Fx; V += Fy;
      M += c.xm * Fy - (c.yb * (N * c.sin - T * c.cos) + f.Hy[i]);
      const dE = r.E[i + 1] - r.E[i];
      conc = Math.max(conc, Math.abs(Fx - dE) / W, Math.abs(Fy + r.lambda * dE) / W);
    });
    nullo("b", `Somma delle forze orizzontali, ${nome}`, "Spencer", H / W, TOL.equilibrio, nota);
    nullo("b", `Somma delle forze verticali, ${nome}`, "Spencer", V / W, TOL.equilibrio, nota);
    nullo("b", `Somma dei momenti, ${nome}`, "Spencer", M / W / L, TOL.equilibrio, nota);
    nullo("b", `Equilibrio del singolo concio (massimo residuo), ${nome}`, "Spencer", conc, TOL.equilibrio, nota);
  }

  // ——— c) Casi pubblicati ———
  // ACADS: esito solo dove Bishop dei due manuali concorda; atteso = [A, B], scarto = il maggiore dei due in valore assoluto
  const acads = ACADS.map((c) => ({ ...c, app: fsCaso(c), esito: "informativo, senza esito" }));
  for (const c of acads.filter(conEsito)) {
    const scarto = [c.A, c.B].map((r) => c.app / r - 1).reduce((a, b) => (Math.abs(b) > Math.abs(a) ? b : a));
    c.esito = Math.abs(scarto) <= TOL.acads.v ? "superato" : "FALLITO";
    righe.push({ livello: "c", caso: `ACADS ${c.sigla}, ${c.nome}`, metodo: c.superficie.tipo === "ricerca" ? "Bishop, critica cercata" : "bishop", atteso: [c.A, c.B], app: c.app, scarto, tol: TOL.acads, fonte: FONTI.acads, dati: c.dati, esito: c.esito });
  }
  const acqua = { 1: "asciutto", 3: "r_u 0,25", 5: "linea piezometrica" };
  const EMF = "USACE EM 1110-2-1902 (2003), pagina indicata nel caso";
  for (const c of EM) conf("c", "EM 1110-2-1902, " + c.nome.split(", ")[0], c.metodo, c.fs, fs(c.sezione, c.sup, c.metodo).fs, TOL.em, EMF);
  for (const c of EM_INDEFINITO) conf("c", "EM 1110-2-1902, " + c.nome, "indefinito", c.fs, pendioIndefinito(c, {}).fs, TOL.em, EMF);
  for (const c of WR) conf("c", "Wright e Roecker es. B, " + c.nome.split(", ")[0].toLowerCase(), "spencer", c.fs, fs(c.sezione, c.sup, "spencer").fs, TOL.wr,
    "Wright e Roecker (1984), FHWA/TX-85/52+353-2, fig. 3.1 e tab. 3.1; documento originale", "H 25 ft, scarpata 3:1, c 1000 psf, φ 10°, γ 125 pcf (tensioni totali), fessura senza acqua");
  for (const c of KC) { const k = kCritico(pendioLoukidis(c.ru));
    for (const [m, nome] of [["bishop", "Bishop"], ["spencer", "Spencer"]]) conf("c", `Loukidis et al. es. 1, k_c, r_u ${String(c.ru).replace(".", ",")} (${nome})`, m, c[m], k[m], TOL.kc,
      "Loukidis, Bandini e Salgado (2003), Géotechnique 53(5), tab. 2 p. 472; documento originale. La colonna riporta k_c, non FS", "H 25 m, scarpata 3:1, c′ 25 kPa, φ′ 30°, γ 20; superficie cercata con Bishop, Spencer sullo stesso cerchio"); }
  for (const c of FK.filter((x) => !x.incerto)) for (const m of ["fellenius", "bishop", "spencer"])
    conf("c", `Fredlund e Krahn, caso ${c.caso} (${acqua[c.caso]})`, m, c[m], fs(c.sezione, c.sup, m).fs, TOL.fk, FONTI.fk, "H 40 ft, pendio 2:1, c′ 600 psf, φ′ 20°, γ 120 pcf; centro (120; 90) ft, R 80 ft");
  for (const c of FK.filter((x) => x.incerto)) {
    const [a, b] = c.sezioni.map((q) => fs(q, c.sup, "spencer").fs);
    righe.push({ livello: "c", caso: `Fredlund e Krahn, caso ${c.caso} (strato debole)`, metodo: "spencer", atteso: c.spencer, app: [b, a], scarto: null, tol: TOL.fk, fonte: FONTI.fk,
      dati: "spessore dello strato debole non quotato nell'articolo: calcolato con 1 e 0,1 ft", esito: "informativo" });
  }

  // ——— d) Sensibilità: superficie assegnata e superficie critica cercata ———
  const sens = [], base = { c: 10, phi: 24, hw: 15, kh: 0.05 };
  const modello = (p) => ({ sezione: { profilo: prof, strati: [terreno({ c: p.c, phi: p.phi, gamma: 20, gammaSat: 20 })],
    falda: { tipo: "linea", linea: P([[0, p.hw + 1], [18, p.hw], [42, 9.5], [70, 9.5]]) } }, az: { kh: p.kh, kv: p.kh / 2 } });
  const serie = { c: [0, 5, 10, 20, 40], phi: [14, 19, 24, 29, 34], hw: [11, 13, 15, 17, 19], kh: [0, 0.05, 0.1, 0.15, 0.2] };
  const verso = { c: 1, phi: 1, hw: -1, kh: -1 }, nomi = { c: "c′ (kPa)", phi: "φ′ (°)", hw: "quota falda a monte (m)", kh: "k_h" };
  for (const k of Object.keys(serie)) {
    const metodi = { fellenius: (q) => fs(q.sezione, cer, "fellenius", q.az).fs, bishop: (q) => fs(q.sezione, cer, "bishop", q.az).fs, spencer: (q) => fs(q.sezione, cer, "spencer", q.az).fs,
      "Bishop, critica cercata": (q) => critica(q.sezione, q.az, { punti: 14, frecce: 8, avvii: 4 }).critica.fs };
    for (const [m, calc] of Object.entries(metodi)) {
      const y = serie[k].map((x) => calc(modello({ ...base, [k]: x })));
      const ok = y.every((a, i) => a !== null && (!i || (a - y[i - 1]) * verso[k] > 0));
      sens.push({ parametro: nomi[k], verso: verso[k] > 0 ? "cresce" : "cala", metodo: m, x: serie[k], y, esito: ok ? "superato" : "FALLITO" });
    }
  }
  return { righe, sens, acads };
}
