// GeoHub-SlopeSite — esegue le verifiche di un progetto: una condizione, il quadro, k_c, retroanalisi, pendio indefinito.
// Copyright (C) 2026 Fabio Duronio — AGPL-3.0 con i termini aggiuntivi del file NOTICE.
import { preparaSezione, tagliaSuperficie } from "./geometria.js";
import { creaConci } from "./conci.js";
import { forze } from "./azioni.js";
import { fellenius, bishop, kCriticoBishop } from "./circolari.js";
import { spencer } from "./spencer.js";
import { pendioIndefinito, kCriticoIndefinito } from "./pendio-indefinito.js";
import { cercaCritica } from "./ricerca.js";
import { minimoBishop, minimoKc } from "./combinazioni.js";
import { avvisiG2, senzaPsi2 } from "./carichi.js";
import { avvisiG2Tenero, avvisiStratoSottile } from "./terreni-critici.js";
import { azioniCondizione, combinazioniCarichi, esito, CONDIZIONI } from "./norma.js";
import { validaProgetto } from "../modello/progetto.js";
import { CONCI, M_ALFA_MIN, D_SPENCER_AVVISO, numero } from "./costanti.js";

export const METODI = Object.freeze({ fellenius, bishop, spencer });

/** Minimo FS tra le azioni per un metodo. Se una sola azione non converge il minimo non è garantito: nessun FS. */
export function minimo(z, sup, g, azioni, metodo) {
  // Un carico favorevole può stabilizzare la superficie (momento motore ≤ 0): quella combinazione non è la più
  // sfavorevole e si salta; se vale per tutte, la superficie non tende a scivolare.
  if (metodo === "bishop" && azioni.length > 2) {
    const v = minimoBishop(sup, g, azioni, (a) => { const f = forze(z, g, a); return { f, r: bishop(sup, g, f) }; });
    if (v !== undefined) return v;
  }
  let m = null, stabile = null, den = Infinity; // den: il minore tra tutte le azioni, non solo quella critica
  for (let i = 0; i < azioni.length; i++) {
    const r = METODI[metodo](sup, g, forze(z, g, azioni[i]));
    if (r.fs === null && r.motivo === "momento motore non positivo") { stabile = { fs: null, motivo: r.motivo, azione: i }; continue; }
    if (r.fs === null) return { fs: null, motivo: r.motivo, azione: i };
    den = Math.min(den, r.denominatoreMin ?? Infinity);
    if (!m || r.fs < m.fs) m = { ...r, azione: i };
  }
  if (m && Number.isFinite(den)) m.denominatoreMin = den;
  return m ?? stabile;
}

const nomeStrato = (z, i) => z.strati[i].nome || z.strati[i].natura || "terreno " + (i + 1);
const C4 = (n) => (n ? ["Tensione normale efficace negativa alla base di " + n + (n === 1 ? " concio" : " conci") + ": resistenza d'attrito nulla (C4); FS può risultare più alto (0,2–2,2 % nei casi misurati), valutare una fessura di trazione"] : []);
const avvisoContatto = (z, g) => (g.contatto ? ["La superficie corre sul contatto tra «" + nomeStrato(z, g.contatto[0]) + "» e «" + nomeStrato(z, g.contatto[1]) + "»: usata la resistenza del primo; per usare quella del secondo abbassare i punti di almeno 1 cm"] : []);
const avvisiSpencer = (r) => [
  ...(r.interconcioTrazione ? ["Spencer: spinte d'interconcio di trazione in " + r.interconcioTrazione + (r.interconcioTrazione === 1 ? " sezione" : " sezioni") + "; valutare una fessura di trazione"] : []),
  ...(r.lambda < 0 ? ["Spencer: soluzione con λ negativo, controllare superficie e spinte d'interconcio"] : [])];
/** Frane quiescenti o attive: terreni attraversati senza parametri a grandi deformazioni. */
function frana(p, terreni, cond) {
  if (p.opera !== "naturale" || !["quiescente", "attiva"].includes(p.statoPendio)) return null;
  const picco = terreni.filter((t) => t.parametri !== "residua").map((t, i) => t.nome || t.id || "terreno " + (i + 1));
  const fonte = ["SLV", "SLD"].includes(cond) ? "NTC 2018, §7.11.3.5.2; Circolare 7/2019, C7.11.3.5" : "NTC 2018, §6.3.4; Circolare 7/2019, C6.3.4";
  return picco.length ? "Frana " + p.statoPendio + ": servono parametri a grandi deformazioni per " + picco.join(", ") + " (" + fonte + ")" : null;
}

/** Avviso se la superficie assegnata delimita più volumi: ne viene calcolato uno solo. */
const avvisoTratti = (z, t) => [...(t.oltre ? ["Il cerchio prosegue oltre la sezione: il volume tagliato dal bordo non è calcolato; ampliare la sezione"] : []), ...(t.tratti > 1 ? ["La superficie assegnata delimita " + t.tratti + " volumi distinti: calcolato solo quello di area maggiore, tra x = " +
  [z.k * t.sup.xe, z.k * t.sup.xu].sort((a, b) => a - b).map((x) => x.toFixed(2).replace(".", ",")).join(" e x = ") + " m; gli altri possono avere FS minore"] : [])];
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
  const val = validaProgetto(p), n = azioniCondizione(p, cond), errori = [...val.errori, ...n.errori], avvisi = [...val.avvisi, ...(n.sisma ? val.avvisiSisma : []), ...(n.psi2 ? val.avvisiPsi2 : []), ...n.avvisiG2];
  const base = { condizione: cond, nome: CONDIZIONI[cond], fs: null, soglia: n.soglia, motivoSoglia: n.motivoSoglia, esito: null, errori, avvisi, note: n.note, sisma: n.sisma };
  if (errori.length) return base;
  const z = preparaSezione(p.sezione), nConci = p.calcolo?.nConci ?? CONCI.predefinito, sf = p.superficie;
  if (cond !== "statica") avvisi.push(...avvisiG2Tenero(z, cond === "postSisma" ? p.postSisma?.riduzioneCu ?? 0 : 0));
  if (sf.tipo === "ricerca") avvisi.push(...avvisiStratoSottile(z));
  let sup, ricerca = null, principale;
  if (sf.tipo === "ricerca") {
    ricerca = cercaCritica(z, (s, g) => minimo(z, s, g, n.azioni, "bishop"), { ...sf.opzioni, nConci, avanzamento: opz.avanzamento });
    if (!ricerca.critica) { errori.push("Nessuna superficie valida nella zona di ricerca"); return { ...base, conteggi: ricerca.conteggi }; }
    base.note = [...n.note, "Minimo numerico: il più basso tra " + ricerca.conteggi.valide + " superfici circolari valide provate; non è garantito che sia il minimo assoluto"];
    sup = ricerca.critica.sup; principale = "bishop"; avvisi.push(...ricerca.avvisi);
  } else {
    const t = tagliaSuperficie(z, sf);
    if (t.motivo) { errori.push("Superficie assegnata: " + t.motivo); return base; }
    avvisi.push(...avvisoTratti(z, t));
    sup = t.sup; principale = sup.tipo === "poligonale" || sf.metodo === "spencer" ? "spencer" : "bishop";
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
  if (r.fs === null) { errori.push(principale === "spencer" ? "Spencer: " + r.motivo : "Bishop: " + (r.motivo === "m_alfa" ? "m_α < 0,2 in almeno un concio" : r.motivo)); return { ...base, metodi, superficie: fuori(z, sup) }; }
  const f = forze(z, g, n.azioni[r.azione]);
  if (ricerca && principale === "bishop" && r.mAlfaMin < M_ALFA_MIN * 1.1) avvisi.push("Superficie critica vicina al limite m_α = 0,2: superfici più ripide sono state scartate e potrebbero avere FS minore");
  avvisi.push(...avvisoContatto(z, g), ...C4(r.trazione), ...(principale === "spencer" ? avvisiSpencer(r) : []));
  const den = principale === "spencer" ? r.denominatoreMin : metodi.spencer.fs === null ? null : metodi.spencer.denominatoreMin;
  const instabile = den != null && den < M_ALFA_MIN;
  if (principale === "spencer" && !instabile && den < D_SPENCER_AVVISO) avvisi.push("Spencer: denominatore di N = " + den.toFixed(2).replace(".", ",") + " (tra 0,2 e 0,4), FS può essere sovrastimato: provare uscite meno ripide e usare il FS minore");
  if (instabile && principale !== "spencer") avvisi.push("Spencer (solo confronto): denominatore di N minore di 0,2 in almeno un concio, FS di Spencer non affidabile; l'esito si riferisce a Bishop");
  // Acqua e sisma: avviso per i terreni saturi (a_max > 0,15 g)
  const acqua = g.conci.some((c) => c.u > 0) || p.sezione.falda?.tipo === "linea" && g.conci.some((c) => c.yb < zFalda(z, c.xm));
  if (n.sisma?.amax > 0.15 && (acqua || g.conci.some((c) => !c.efficaci))) avvisi.push(SATURI);
  // Pendii in frana: servono parametri a grandi deformazioni (§7.11.3.5.2)
  const attraversati = [...new Set(g.conci.map((c) => c.strato))].map((i) => z.strati[i]);
  const motivoBlocco = frana(p, attraversati, cond) ?? (instabile && principale === "spencer" ? SPENCER_INSTABILE : null) ?? (cond === "postSisma" ? postSismaSenzaEffetto(p, attraversati) : null);
  if (motivoBlocco) avvisi.push(motivoBlocco);
  if (cond === "postSisma" && !motivoBlocco) avvisi.push(...postSismaParziale(p, attraversati));
  if (p.opera === "naturale" && ["quiescente", "attiva"].includes(p.statoPendio)) {
    if (sf.tipo === "ricerca") avvisi.push("Pendio in frana: la verifica va eseguita lungo le superfici riconosciute con le indagini (NTC 2018, §6.3.4); la ricerca automatica non le sostituisce");
    if (n.sisma && attraversati.some((t) => t.resistenza === "totali")) avvisi.push("Pendio in frana: le analisi in tensioni efficaci sono più appropriate di quelle in tensioni totali (Circolare 7/2019, C7.11.3.5)");
  }
  return { ...base, fs: r.fs, metodo: principale, esito: motivoBlocco ? null : esito(r.fs, n.soglia), motivoBlocco, metodi, perSegno,
    superficie: fuori(z, sup), azione: n.azioni[r.azione], spessore: g.spessore, conci: tabellaConci(z, g, f, r),
    fessura: g.fessura ? { x: z.k * g.fessura.x, yBase: g.fessura.yb, spinta: g.fessura.P } : null,
    conteggi: ricerca?.conteggi ?? null,
    successive: ricerca ? ricerca.successive.map((e) => ({ fs: e.fs, superficie: fuori(z, e.sup) })) : [],
    prove: ricerca ? ricerca.prove.map((e) => ({ fs: e.fs, superficie: fuori(z, e.sup) })) : [] };
}
const SPENCER_INSTABILE = "Spencer: denominatore di N minore di 0,2 in almeno un concio, FS non affidabile e in genere sovrastimato, nessun esito; rendere meno ripido il tratto di uscita";
const SATURI = "Terreni saturi con a_max > 0,15 g: la norma richiede di considerare, nell'analisi statica successiva al sisma, l'incremento di pressione interstiziale o la riduzione di resistenza (NTC 2018, §7.11.3.5.2): compilare la condizione post-sisma";
/** Post-sisma: il dato inserito (Δu sui terreni efficaci, riduzione sui terreni in c_u) deve agire sui terreni attraversati. */
const tocca = (p, t) => (t.resistenza === "efficaci" ? p.postSisma?.deltaU > 0 : p.postSisma?.riduzioneCu > 0);
const postSismaSenzaEffetto = (p, tt) => (tt.some((t) => tocca(p, t)) ? null : "Post-sisma: Δu o la riduzione di c_u non agisce su alcun terreno attraversato; FS uguale a quello statico, nessun esito");
const postSismaParziale = (p, tt) => { const no = tt.filter((t) => !tocca(p, t)).map((t) => t.nome || t.natura || t.id); return no.length ? ["Post-sisma: resistenza non ridotta in " + no.join(", ")] : []; };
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
  errori.push(...senzaPsi2(carichi, p.opera));
  if (errori.length) return { kc: null, errori };
  const z = preparaSezione(p.sezione), nConci = p.calcolo?.nConci ?? CONCI.predefinito;
  const comb = combinazioniCarichi(carichi, p.opera, "SLV");
  const combKc = { azioni: comb.map((c) => ({ kv: 0, carichi: c })) };
  const kc = (sup, g) => {
    if (comb.length > 2) {
      const v = minimoKc(sup, g, combKc, (c) => { const f = forze(z, g, { carichi: c }); return { ...kCriticoBishop(z, sup, g, f, c), f }; });
      if (v !== undefined) return v.kc === null ? { fs: null, motivo: v.motivo } : { fs: v.kc, trazione: v.trazione };
    }
    let m = null;
    for (const c of comb) {
      const r = kCriticoBishop(z, sup, g, forze(z, g, { carichi: c }), c);
      if (r.kc === null) return { fs: null, motivo: r.motivo };
      if (m === null || r.kc < m.kc) m = r;
    }
    return { fs: m.kc, trazione: m.trazione };
  };
  const avvisi = [...val.avvisi, ...val.avvisiPsi2, ...avvisiG2(carichi), ...avvisiG2Tenero(z), ...(p.superficie.tipo === "ricerca" ? avvisiStratoSottile(z) : [])];
  const completa = (sup, g, trazione) => { avvisi.push(...avvisoContatto(z, g), ...C4(trazione)); const f = frana(p, [...new Set(g.conci.map((c) => c.strato))].map((i) => z.strati[i]), "SLV"); if (f) avvisi.push(f); };
  const chiudi = (k, sup, metodo) => (k < 0 ? { kc: null, errori: ["FS statico minore di 1 con valori caratteristici: k_c non definito"] } : { kc: k, errori: [], avvisi, metodo, superficie: fuori(z, sup) });
  if (p.superficie.tipo === "ricerca") {
    const r = cercaCritica(z, kc, { ...p.superficie.opzioni, nConci, avanzamento: opz.avanzamento });
    if (r.critica) { const g = creaConci(z, r.critica.sup, nConci); avvisi.push(...r.avvisi); completa(r.critica.sup, g, kc(r.critica.sup, g).trazione); }
    return r.critica ? chiudi(r.critica.fs, r.critica.sup, "bishop") : { kc: null, errori: ["Nessuna superficie valida nella zona di ricerca"] };
  }
  const t = tagliaSuperficie(z, p.superficie);
  if (t.motivo) return { kc: null, errori: ["Superficie assegnata: " + t.motivo] };
  avvisi.push(...avvisoTratti(z, t));
  const g = creaConci(z, t.sup, nConci);
  if (g.motivo) return { kc: null, errori: ["Superficie: " + g.motivo] };
  if (t.sup.tipo === "cerchio") { const r = kc(t.sup, g); return r.fs === null ? { kc: null, errori: ["k_c: " + (r.motivo === "m_alfa" ? "m_α < 0,2 in almeno un concio" : r.motivo)] } : (completa(t.sup, g, r.trazione), chiudi(r.fs, t.sup, "bishop")); }
  const fs = (k) => minimo(z, t.sup, g, comb.map((c) => ({ kh: k, carichi: c })), "spencer").fs;
  const r = bisezione((k) => { const v = fs(k); return v === null ? null : v - 1; }, 0, 2);
  if (r.x === null) return { kc: null, errori: [r.segno < 0 ? "FS statico minore di 1 con valori caratteristici: k_c non definito" : "k_c non determinato: Spencer non convergente, FS discontinuo o k_c > 2"] };
  const s = minimo(z, t.sup, g, comb.map((c) => ({ kh: r.x, carichi: c })), "spencer");
  completa(t.sup, g, s.trazione); avvisi.push(...avvisiSpencer(s));
  if (s.denominatoreMin < M_ALFA_MIN) avvisi.push("Spencer: denominatore di N minore di 0,2 in almeno un concio, k_c non affidabile");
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
      // il segno può cambiare per un salto di FS: non è una soluzione
      const xm = (l + h) / 2, r = f(xm);
      return r !== null && Math.abs(r) < 1e-6 ? { x: xm } : { x: null };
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
  // Retroanalisi: i G2 si considerano presenti, la spunta «può mancare» vale solo per le verifiche
  const comb = combinazioniCarichi((p.sezione.sovraccarichi ?? []).map((q) => ({ ...q, omissibile: false })), "naturale", "statica").map((k) => ({ carichi: k }));
  const f = (phi) => {
    z.strati[i] = { ...z.strati[i], c, phi };
    const v = minimo(z, t.sup, g, comb, metodo).fs;
    return v === null ? null : v - 1;
  };
  const r = bisezione(f, 0.01, 60, 60);
  if (r.x === null) return { phi: null, metodo, errori: [r.segno > 0 ? "FS > 1 anche con φ′ quasi nullo: ridurre c′" : "Nessun φ′ tra 0 e 60° dà FS = 1 (oppure il FS non è calcolabile o è discontinuo)"] };
  const s = (f(r.x), minimo(z, t.sup, g, comb, metodo)), ins = metodo === "spencer" && s.denominatoreMin < M_ALFA_MIN ? ["Spencer: denominatore di N minore di 0,2 in almeno un concio, φ′ non affidabile"] : [];
  const conG2 = (p.sezione.sovraccarichi ?? []).some((q) => q.tipo === "G2") ? ["Retroanalisi: i carichi G2 sono considerati sempre presenti, anche con «può mancare» attivo"] : [];
  return { phi: r.x, c, metodo, errori: [], avvisi: [...conG2, ...val.avvisi, ...avvisoTratti(z, t), ...avvisoContatto(z, g), ...C4(s.trazione), ...ins] };
}

/** Pendio indefinito per una condizione del progetto: p.pendioIndefinito = { beta, z, hw, terreno: id }. */
export function calcolaIndefinito(p, cond) {
  const val = validaProgetto({ ...p, superficie: { tipo: "ricerca" } }), d = p.pendioIndefinito ?? {}, n = azioniCondizione({ ...p, sezione: { ...p.sezione, sovraccarichi: [], acquaLibera: null } }, cond);
  const t = p.sezione?.strati?.find((s) => s.id === d.terreno), errori = [...val.errori, ...n.errori];
  if (!t) errori.push("Pendio indefinito: scegliere il terreno");
  if (!(d.beta > 0 && d.beta < 90) || !(d.z > 0) || !(numero(d.hw) && d.hw >= 0 && d.hw <= d.z)) errori.push("Pendio indefinito: servono 0 < β < 90°, z > 0 e 0 ≤ h_w ≤ z (h_w = 0 se la falda è assente)");
  const base = { condizione: cond, metodo: "indefinito", fs: null, esito: null, soglia: n.soglia, motivoSoglia: n.motivoSoglia, errori, avvisi: [...val.avvisi, ...(n.sisma ? val.avvisiSisma : [])], note: n.note, sisma: n.sisma };
  if (errori.length) return base;
  const dati = { beta: d.beta, z: d.z, hw: d.hw, terreno: t };
  const rr = n.azioni.map((a) => ({ ...pendioIndefinito(dati, a), azione: a })), r = rr.reduce((a, b) => (b.fs < a.fs ? b : a));
  if (r.trazione) base.avvisi.push("Tensione normale efficace negativa: resistenza d'attrito nulla (C4)");
  // dati della sezione che la forma chiusa non considera
  const sz = p.sezione, ignorati = [];
  if (sz.sovraccarichi?.length) ignorati.push("sovraccarichi");
  if (sz.falda?.tipo === "ru" && t.ru > 0) ignorati.push("r_u");
  let motivoBlocco = frana(p, [t], cond) ?? (cond === "postSisma" ? postSismaSenzaEffetto(p, [t]) : null);
  if (ignorati.length) motivoBlocco ??= "Pendio indefinito: " + ignorati.join(" e ") + " non considerati (l'acqua viene solo da h_w), nessun esito";
  if (motivoBlocco) base.avvisi.push(motivoBlocco);
  if (sz.falda?.tipo === "linea") base.avvisi.push("Pendio indefinito: linea piezometrica della sezione non usata, conta solo h_w");
  if (n.sisma?.amax > 0.15 && (dati.hw > 0 || t.resistenza === "totali")) base.avvisi.push(SATURI);
  const kc = kCriticoIndefinito(dati);
  return { ...base, ...r, esito: motivoBlocco ? null : esito(r.fs, n.soglia), motivoBlocco, kc: kc >= 0 ? kc : null };
}
