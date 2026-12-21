// GeoHub-SlopeSite — esegue le verifiche di un progetto: una condizione, il quadro, k_c, retroanalisi, pendio indefinito.
// Copyright (C) 2026 Fabio Duronio — AGPL-3.0 con i termini aggiuntivi del file NOTICE.
import { preparaSezione, tagliaSuperficie } from "./geometria.js";
import { creaConci } from "./conci.js";
import { forze } from "./azioni.js";
import { fellenius, bishop, kCriticoBishop } from "./circolari.js";
import { spencer } from "./spencer.js";
import { pendioIndefinito, kCriticoIndefinito } from "./pendio-indefinito.js";
import { cercaCritica } from "./ricerca.js";
import { azioniCondizione, combinazioniCarichi, esito, CONDIZIONI } from "./norma.js";
import { validaProgetto } from "../modello/progetto.js";
import { CONCI, M_ALFA_MIN, numero } from "./costanti.js";

export const METODI = Object.freeze({ fellenius, bishop, spencer });

/** Minimo FS tra le azioni per un metodo. Se una sola azione non converge il minimo non è garantito: nessun FS. */
export function minimo(z, sup, g, azioni, metodo) {
  let m = null;
  for (let i = 0; i < azioni.length; i++) {
    const r = METODI[metodo](sup, g, forze(z, g, azioni[i]));
    if (r.fs === null) return { fs: null, motivo: r.motivo, azione: i };
    if (!m || r.fs < m.fs) m = { ...r, azione: i };
  }
  return m;
}

/** Avviso se la superficie assegnata delimita più volumi: ne viene calcolato uno solo. */
const avvisoTratti = (z, t) => (t.tratti > 1 ? ["La superficie assegnata delimita " + t.tratti + " volumi distinti: calcolato solo quello di area maggiore, tra x = " +
  [z.k * t.sup.xe, z.k * t.sup.xu].sort((a, b) => a - b).map((x) => x.toFixed(2).replace(".", ",")).join(" e x = ") + " m; gli altri possono avere FS minore"] : []);
const fuori = (z, s) => (s.tipo === "cerchio" // superficie nelle coordinate dell'utente
  ? { tipo: "cerchio", xc: z.k * s.xc, yc: s.yc, R: s.R, xIngresso: z.k * s.xe, xUscita: z.k * s.xu }
  : { tipo: "poligonale", punti: (z.k < 0 ? [...s.punti].reverse() : s.punti).map((p) => ({ x: z.k * p.x, y: p.y })), xIngresso: z.k * s.xe, xUscita: z.k * s.xu });

/** Tabella dei conci, da monte verso valle, nelle coordinate dell'utente. */
function tabellaConci(z, g, f, r) {
  return g.conci.map((c, i) => ({
    n: i + 1, x: z.k * c.xm, xMonte: z.k * c.xl, xValle: z.k * c.xr, b: c.b, h: c.h, yBase: c.yb,
    alfa: Math.atan2(c.sin, c.cos) * 180 / Math.PI, l: c.l, terreno: z.strati[c.strato].id, W: c.W, V: f.V[i], H: f.H[i],
    u: f.ul[i] / c.l, Nefficace: r.N[i], cl: f.cl[i], tanPhi: f.t[i],
    Tresistente: f.cl[i] + Math.max(0, r.N[i]) * f.t[i], Emonte: r.E ? r.E[i] : null, Evalle: r.E ? r.E[i + 1] : null,
  }));
}

/** Esegue una condizione. opz: { avanzamento }. Coordinate dei risultati: quelle dell'utente. */
export function calcolaCondizione(p, cond, opz = {}) {
  const val = validaProgetto(p), n = azioniCondizione(p, cond), errori = [...val.errori, ...n.errori], avvisi = [...val.avvisi];
  const base = { condizione: cond, nome: CONDIZIONI[cond], fs: null, soglia: n.soglia, motivoSoglia: n.motivoSoglia, esito: null, errori, avvisi, note: n.note, sisma: n.sisma };
  if (errori.length) return base;
  const z = preparaSezione(p.sezione), nConci = p.calcolo?.nConci ?? CONCI.predefinito, sf = p.superficie;
  let sup, ricerca = null, principale;
  if (sf.tipo === "ricerca") {
    ricerca = cercaCritica(z, (s, g) => minimo(z, s, g, n.azioni, "bishop"), { ...sf.opzioni, nConci, avanzamento: opz.avanzamento });
    if (!ricerca.critica) { errori.push("Nessuna superficie valida nella zona di ricerca"); return { ...base, conteggi: ricerca.conteggi }; }
    sup = ricerca.critica.sup; principale = "bishop"; avvisi.push(...ricerca.avvisi);
  } else {
    const t = tagliaSuperficie(z, sf);
    if (t.motivo) { errori.push("Superficie assegnata: " + t.motivo); return base; }
    avvisi.push(...avvisoTratti(z, t));
    sup = t.sup; principale = sup.tipo === "poligonale" ? "spencer" : (sf.metodo ?? "bishop");
  }
  const g = creaConci(z, sup, nConci);
  if (g.motivo) { errori.push("Superficie: " + g.motivo); return base; }
  const metodi = {};
  for (const m of sup.tipo === "cerchio" ? ["fellenius", "bishop", "spencer"] : ["spencer"]) {
    const r = minimo(z, sup, g, n.azioni, m);
    metodi[m] = { fs: r.fs, motivo: r.motivo ?? null, lambda: r.lambda ?? null, denominatoreMin: r.denominatoreMin ?? null, azione: n.azioni[r.azione] };
    if (m === principale) metodi[m].risultato = r;
  }
  const r = metodi[principale].risultato;
  delete metodi[principale].risultato;
  // FS per segno di k_v sulla stessa superficie (con la ricerca, la critica della condizione)
  const perSegno = n.sisma ? [1, -1].map((s) => {
    const x = minimo(z, sup, g, n.azioni.filter((a) => Math.sign(a.kv) === s), principale);
    return { segno: s > 0 ? "+k_v" : "−k_v", kv: s * n.sisma.kv, fs: x.fs };
  }) : null;
  if (r.fs === null) { errori.push(principale === "spencer" ? "Spencer: " + r.motivo : "Bishop: " + r.motivo); return { ...base, metodi, superficie: fuori(z, sup) }; }
  const f = forze(z, g, n.azioni[r.azione]);
  if (r.trazione) avvisi.push("Tensione normale efficace negativa alla base di " + r.trazione + " conci: resistenza d'attrito nulla (C4)");
  if (r.interconcioTrazione) avvisi.push("Spencer: spinte d'interconcio di trazione in " + r.interconcioTrazione + " sezioni; valutare una fessura di trazione");
  const den = principale === "spencer" ? r.denominatoreMin : metodi.spencer.fs === null ? null : metodi.spencer.denominatoreMin;
  if (den != null && den < M_ALFA_MIN) avvisi.push("Spencer: soluzione numericamente instabile (denominatore di N minore di 0,2 in almeno un concio), FS non affidabile");
  if (r.lambda < 0) avvisi.push("Spencer: soluzione con λ negativo, controllare superficie e spinte d'interconcio");
  // Acqua e sisma: avviso per i terreni saturi (a_max > 0,15 g)
  const acqua = g.conci.some((c) => c.u > 0) || p.sezione.falda?.tipo === "linea" && g.conci.some((c) => c.yb < zFalda(z, c.xm));
  if (n.sisma?.amax > 0.15 && acqua) avvisi.push("Terreni saturi con a_max > 0,15 g: valutare l'incremento di pressione interstiziale o la riduzione di resistenza e la condizione post-sisma");
  // Pendii in frana: servono parametri a grandi deformazioni (§7.11.3.5.2)
  let motivoBlocco = null;
  if (p.opera === "naturale" && ["quiescente", "attiva"].includes(p.statoPendio)) {
    const picco = [...new Set(g.conci.map((c) => c.strato))].filter((i) => z.strati[i].parametri !== "residua").map((i) => z.strati[i].nome || z.strati[i].id);
    if (picco.length) { motivoBlocco = "Frana " + p.statoPendio + ": servono parametri a grandi deformazioni per " + picco.join(", ") + " (NTC 2018, §7.11.3.5.2)"; avvisi.push(motivoBlocco); }
  }
  return { ...base, fs: r.fs, metodo: principale, esito: motivoBlocco ? null : esito(r.fs, n.soglia), motivoBlocco, metodi, perSegno,
    superficie: fuori(z, sup), azione: n.azioni[r.azione], spessore: g.spessore, conci: tabellaConci(z, g, f, r),
    fessura: g.fessura ? { x: z.k * g.fessura.x, yBase: g.fessura.yb, spinta: g.fessura.P } : null,
    conteggi: ricerca?.conteggi ?? null,
    successive: ricerca ? ricerca.successive.map((e) => ({ fs: e.fs, superficie: fuori(z, e.sup) })) : [],
    prove: ricerca ? ricerca.prove.map((e) => ({ fs: e.fs, superficie: fuori(z, e.sup) })) : [] };
}
const zFalda = (z, x) => {
  const p = z.falda; for (let i = 0; i < p.length - 1; i++) if (x >= p[i].x && x <= p[i + 1].x && p[i + 1].x > p[i].x) return p[i].y + (p[i + 1].y - p[i].y) * (x - p[i].x) / (p[i + 1].x - p[i].x);
  return -Infinity;
};

/** Quadro unico: più condizioni affiancate. */
export const calcolaQuadro = (p, condizioni = Object.keys(CONDIZIONI), opz) => condizioni.map((c) => calcolaCondizione(p, c, opz));

/** Coefficiente sismico critico k_c (FS = 1, k_v = 0, valori caratteristici): informativo.
 *  Ricerca: minimo k_c tra i cerchi (Bishop). Superficie assegnata: Bishop o, se poligonale, Spencer. */
export function coefficienteCritico(p, opz = {}) {
  const val = validaProgetto(p);
  const errori = [...val.errori];
  if (p.sezione?.acquaLibera) errori.push("Acqua libera a valle: verifica sismica non prevista nella versione 1.0");
  const carichi = p.sezione?.sovraccarichi ?? [];
  if (carichi.some((q) => q.tipo === "Q" && !(numero(q.psi2) && q.psi2 >= 0 && q.psi2 <= 1))) errori.push("ψ₂ non inserito per un sovraccarico variabile (0–1)");
  if (errori.length) return { kc: null, errori };
  const z = preparaSezione(p.sezione), nConci = p.calcolo?.nConci ?? CONCI.predefinito;
  const comb = combinazioniCarichi(carichi, p.opera, "SLV");
  const kc = (sup, g) => {
    let m = null;
    for (const c of comb) {
      const r = kCriticoBishop(z, sup, g, forze(z, g, { carichi: c }), c);
      if (r.kc === null) return { fs: null, motivo: "m_alfa" };
      if (m === null || r.kc < m) m = r.kc;
    }
    return { fs: m };
  };
  const avvisi = [];
  const chiudi = (k, sup, metodo) => (k < 0 ? { kc: null, errori: ["FS statico minore di 1 con valori caratteristici: k_c non definito"] } : { kc: k, errori: [], avvisi, metodo, superficie: fuori(z, sup) });
  if (p.superficie.tipo === "ricerca") {
    const r = cercaCritica(z, kc, { ...p.superficie.opzioni, nConci, avanzamento: opz.avanzamento });
    return r.critica ? chiudi(r.critica.fs, r.critica.sup, "bishop") : { kc: null, errori: ["Nessuna superficie valida nella zona di ricerca"] };
  }
  const t = tagliaSuperficie(z, p.superficie);
  if (t.motivo) return { kc: null, errori: ["Superficie assegnata: " + t.motivo] };
  avvisi.push(...avvisoTratti(z, t));
  const g = creaConci(z, t.sup, nConci);
  if (g.motivo) return { kc: null, errori: ["Superficie: " + g.motivo] };
  if (t.sup.tipo === "cerchio") { const r = kc(t.sup, g); return r.fs === null ? { kc: null, errori: ["k_c: " + r.motivo] } : chiudi(r.fs, t.sup, "bishop"); }
  const fs = (k) => minimo(z, t.sup, g, comb.map((c) => ({ kh: k, carichi: c })), "spencer").fs;
  const r = bisezione((k) => { const v = fs(k); return v === null ? null : v - 1; }, 0, 2);
  if (r.x === null) return { kc: null, errori: [r.segno < 0 ? "FS statico minore di 1 con valori caratteristici: k_c non definito" : "k_c non determinato: Spencer non convergente o k_c > 2"] };
  return chiudi(r.x, t.sup, "spencer");
}

/** Zero di una funzione decrescente o crescente in [a, b], con scansione preliminare; null se manca. */
function bisezione(f, a, b, n = 40) {
  let x0 = a, f0 = f(a); const primo = f0;
  for (let i = 1; i <= n; i++) {
    const x1 = a + (b - a) * i / n, f1 = f(x1);
    if (f0 !== null && f1 !== null && f0 * f1 <= 0) {
      let l = x0, h = x1, fl = f0;
      for (let k = 0; k < 60; k++) { const m = (l + h) / 2, fm = f(m); if (fm === null) return { x: null }; if (fm * fl > 0) { l = m; fl = fm; } else h = m; }
      return { x: (l + h) / 2 };
    }
    x0 = x1; f0 = f1;
  }
  return { x: null, segno: Math.sign(primo ?? 0) };
}

/** Retroanalisi (C8): φ′ del terreno indicato per FS = 1 sulla superficie assegnata, con c′ fissato, in condizioni statiche. */
export function retroanalisi(p, { terreno, c }) {
  const val = validaProgetto(p), errori = [...val.errori];
  const s0 = p.sezione?.strati?.find((s) => s.id === terreno);
  if (p.superficie?.tipo === "ricerca") errori.push("La retroanalisi richiede una superficie assegnata");
  if (!s0 || s0.resistenza !== "efficaci") errori.push("Scegliere un terreno con resistenza in condizioni efficaci");
  if (!numero(c) || c < 0) errori.push("c′ non inserita");
  if (errori.length) return { phi: null, errori };
  const z = preparaSezione(p.sezione), t = tagliaSuperficie(z, p.superficie);
  if (t.motivo) return { phi: null, errori: ["Superficie assegnata: " + t.motivo] };
  const g = creaConci(z, t.sup, p.calcolo?.nConci ?? CONCI.predefinito);
  if (g.motivo) return { phi: null, errori: ["Superficie: " + g.motivo] };
  const i = z.strati.findIndex((s) => s.id === terreno), metodo = t.sup.tipo === "cerchio" ? "bishop" : "spencer";
  if (!g.conci.some((q) => q.strato === i)) return { phi: null, errori: ["La superficie non attraversa il terreno scelto"] };
  const comb = combinazioniCarichi(p.sezione.sovraccarichi ?? [], "naturale", "statica").map((k) => ({ carichi: k }));
  const f = (phi) => {
    z.strati[i] = { ...z.strati[i], c, phi };
    const v = minimo(z, t.sup, g, comb, metodo).fs;
    return v === null ? null : v - 1;
  };
  const r = bisezione(f, 0.01, 60, 60);
  if (r.x === null) return { phi: null, metodo, errori: [r.segno > 0 ? "FS > 1 anche con φ′ quasi nullo: ridurre c′" : "Nessun φ′ tra 0 e 60° dà FS = 1"] };
  return { phi: r.x, c, metodo, errori: [], avvisi: avvisoTratti(z, t) };
}

/** Pendio indefinito per una condizione del progetto: p.pendioIndefinito = { beta, z, hw, terreno: id }. */
export function calcolaIndefinito(p, cond) {
  const val = validaProgetto({ ...p, superficie: { tipo: "ricerca" } }), d = p.pendioIndefinito ?? {}, n = azioniCondizione({ ...p, sezione: { ...p.sezione, sovraccarichi: [], acquaLibera: null } }, cond);
  const t = p.sezione?.strati?.find((s) => s.id === d.terreno), errori = [...val.errori, ...n.errori];
  if (!t) errori.push("Pendio indefinito: scegliere il terreno");
  if (!(d.beta > 0 && d.beta < 90) || !(d.z > 0) || !((d.hw ?? 0) >= 0 && (d.hw ?? 0) <= d.z)) errori.push("Pendio indefinito: servono 0 < β < 90°, z > 0 e 0 ≤ h_w ≤ z");
  const base = { condizione: cond, metodo: "indefinito", fs: null, esito: null, soglia: n.soglia, motivoSoglia: n.motivoSoglia, errori, avvisi: [...val.avvisi], note: n.note, sisma: n.sisma };
  if (errori.length) return base;
  const dati = { beta: d.beta, z: d.z, hw: d.hw ?? 0, terreno: t };
  const rr = n.azioni.map((a) => ({ ...pendioIndefinito(dati, a), azione: a })), r = rr.reduce((a, b) => (b.fs < a.fs ? b : a));
  if (r.trazione) base.avvisi.push("Tensione normale efficace negativa: resistenza d'attrito nulla (C4)");
  let motivoBlocco = null;
  if (p.opera === "naturale" && ["quiescente", "attiva"].includes(p.statoPendio) && t.parametri !== "residua") { motivoBlocco = "Frana " + p.statoPendio + ": servono parametri a grandi deformazioni (NTC 2018, §7.11.3.5.2)"; base.avvisi.push(motivoBlocco); }
  if (n.sisma?.amax > 0.15 && dati.hw > 0) base.avvisi.push("Terreni saturi con a_max > 0,15 g: valutare la condizione post-sisma");
  const kc = kCriticoIndefinito(dati);
  return { ...base, ...r, esito: motivoBlocco ? null : esito(r.fs, n.soglia), motivoBlocco, kc: kc >= 0 ? kc : null };
}
