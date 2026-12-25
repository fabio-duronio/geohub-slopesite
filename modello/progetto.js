// GeoHub-SlopeSite — modello dei dati di un progetto e controlli sugli ingressi (nessun valore geotecnico proposto).
// Copyright (C) 2026 Fabio Duronio — AGPL-3.0 con i termini aggiuntivi del file NOTICE.
import { GAMMA_W, CONCI, EPS, MAX_CARICHI_COMBINATI, SPESSORE_MIN_AMMESSO, numero as num } from "../moduli/costanti.js";
import { avvisiPsi2 } from "../moduli/carichi.js";
import { controlliSisma } from "../moduli/sisma.js";
import { versoAutomatico, yAt } from "../moduli/geometria.js";

export const VERSIONE_FORMATO = 1;
export const PARAMETRI = Object.freeze(["picco", "post-picco", "residua"]);

/** Progetto vuoto: tutti i valori da inserire sono null. Unità: m, kN, kPa, gradi; accelerazioni in g. */
export function nuovoProgetto() {
  const sl = () => ({ ag: null, SS: null, amaxRSL: null, beta: null, motivazioneBeta: "" });
  const min = () => ({ valore: null, motivazione: "" });
  return {
    formato: "slopesite", versione: VERSIONE_FORMATO, nome: "", opera: null, statoPendio: null, // prima_rottura | quiescente | attiva
    sezione: { profilo: [], strati: [], verso: null, falda: { tipo: "assente", linea: [] }, acquaLibera: null, sovraccarichi: [], fessura: null },
    superficie: { tipo: "ricerca", opzioni: {}, punti: [] },
    sisma: { categoria: null, ST: null, motivazioneST: "", inclinazione: null, altezza: null, SLV: sl(), SLD: sl() },
    postSisma: { deltaU: null, riduzioneCu: null, motivazione: "" },
    fsMinimo: { statica: min(), SLV: min(), SLD: min(), postSisma: min() },
    pendioIndefinito: null, calcolo: { nConci: CONCI.predefinito },
  };
}

const spezzata = (p, nome, min, errori) => {
  if (!Array.isArray(p) || p.length < min) { errori.push(nome + ": servono almeno " + min + " punti"); return false; }
  if (p.some((q) => !num(q.x) || !num(q.y))) { errori.push(nome + ": coordinate mancanti o non numeriche"); return false; }
  for (let i = 1; i < p.length; i++) if (p[i].x < p[i - 1].x - EPS) { errori.push(nome + ": distanze da ordinare in senso crescente"); return false; }
  return true;
};

/** Controlli bloccanti (errori) e non bloccanti (avvisi). */
export function validaProgetto(p) {
  const errori = [], avvisi = [], s = p.sezione ?? {};
  if (!["naturale", "scavo_rilevato"].includes(p.opera)) errori.push("Scegliere il tipo di verifica: pendio naturale, oppure fronte di scavo o rilevato");
  if (p.opera === "naturale" && !["prima_rottura", "quiescente", "attiva"].includes(p.statoPendio)) errori.push("Indicare lo stato del pendio: prima rottura, frana quiescente o frana attiva");
  const okP = spezzata(s.profilo, "Profilo", 2, errori);
  if (okP) {
    if (s.profilo.at(-1).x - s.profilo[0].x <= EPS) errori.push("Profilo: larghezza nulla");
    for (let i = 1; i < s.profilo.length; i++) if (Math.hypot(s.profilo[i].x - s.profilo[i - 1].x, s.profilo[i].y - s.profilo[i - 1].y) < 1e-6) { errori.push("Profilo: punti coincidenti"); break; }
    if (!["destra", "sinistra"].includes(s.verso) && versoAutomatico(s.profilo) === null) errori.push("Estremi del profilo alla stessa quota: indicare il verso di scivolamento");
  }
  if (!Array.isArray(s.strati) || !s.strati.length) errori.push("Inserire almeno un terreno");
  const ids = new Set();
  (s.strati ?? []).forEach((t, i) => {
    const n = "Terreno " + (t.nome || t.id || i + 1);
    if (!t.id || ids.has(t.id)) errori.push(n + ": identificativo mancante o ripetuto");
    ids.add(t.id);
    if (!(num(t.gamma) && t.gamma > 0) || !(num(t.gammaSat) && t.gammaSat > 0)) errori.push(n + ": γ e γsat da inserire");
    else {
      if (t.gammaSat <= GAMMA_W || t.gammaSat < t.gamma) errori.push(n + ": γsat deve essere maggiore di γw e non minore di γ");
      if (t.gamma < 11 || t.gamma > 27 || t.gammaSat > 27) avvisi.push(n + ": peso di volume fuori da 11–27 kN/m³, controllare le unità");
    }
    if (t.resistenza === "efficaci") {
      if (!(num(t.c) && t.c >= 0) || !(num(t.phi) && t.phi >= 0 && t.phi < 90)) errori.push(n + ": c′ e φ′ da inserire (φ′ in gradi, tra 0 e 90)");
      else if (t.c === 0 && t.phi === 0) errori.push(n + ": resistenza nulla");
      if (!PARAMETRI.includes(t.parametri)) errori.push(n + ": indicare se i parametri sono di picco, post-picco o residui");
      if (s.falda?.tipo === "ru" && !(num(t.ru) && t.ru >= 0 && t.ru < 1)) errori.push(n + ": r_u da inserire (0–1)");
    } else if (t.resistenza === "totali") {
      if (!(num(t.cu) && t.cu > 0)) errori.push(n + ": c_u da inserire");
      if (!PARAMETRI.includes(t.parametri)) errori.push(n + ": indicare se i parametri sono di picco, post-picco o residui");
    } else errori.push(n + ": scegliere resistenza efficace (c′, φ′) o totale (c_u)");
    const ultimo = i === s.strati.length - 1;
    if (t.base == null) { if (!ultimo) errori.push(n + ": manca la linea di base (solo l'ultimo terreno può non averla)"); }
    else if (spezzata(t.base, n + ", linea di base", 2, errori)) {
      if (okP && (t.base[0].x > s.profilo[0].x + EPS || t.base.at(-1).x < s.profilo.at(-1).x - EPS)) errori.push(n + ": la linea di base deve coprire tutta la larghezza della sezione");
      for (let k = 1; k < t.base.length; k++) if (t.base[k].x - t.base[k - 1].x <= EPS) { errori.push(n + ": la linea di base non ammette tratti verticali"); break; }
    }
  });
  const f = s.falda ?? { tipo: "assente" };
  if (!["assente", "linea", "ru"].includes(f.tipo)) errori.push("Falda: scegliere assente, linea piezometrica oppure r_u");
  if (f.tipo === "linea" && spezzata(f.linea, "Linea piezometrica", 2, errori)) {
    for (let k = 1; k < f.linea.length; k++) if (f.linea[k].x - f.linea[k - 1].x <= EPS) { errori.push("Linea piezometrica: tratti verticali non ammessi"); break; }
    if (okP && (f.linea[0].x > s.profilo[0].x + EPS || f.linea.at(-1).x < s.profilo.at(-1).x - EPS)) errori.push("La linea piezometrica deve coprire tutta la larghezza della sezione");
    else if (okP && !s.acquaLibera && f.linea.some((q) => { const y = yAt(s.profilo, q.x); return y !== null && q.y > y + 0.01; }))
      avvisi.push("Linea piezometrica sopra il piano campagna senza acqua libera: pressioni artesiane, nessun carico d'acqua sul profilo");
  }
  if (s.acquaLibera) {
    const q = s.acquaLibera.quota;
    if (!num(q)) errori.push("Acqua libera a valle: quota da inserire");
    else {
      if (f.tipo !== "linea") errori.push("Acqua libera a valle: serve la linea piezometrica");
      else if (okP && Array.isArray(f.linea) && [...f.linea, ...s.profilo].some((v) => { const y = yAt(s.profilo, v.x), w = f.linea.length > 1 ? yAt(f.linea, v.x) : null; return y !== null && w !== null && y < q - 1e-6 && w > q + 0.01; }))
        avvisi.push("Linea piezometrica più alta dell'acqua libera sul tratto sommerso: lì le pressioni si calcolano dalla quota dell'acqua libera e la parte in più non è considerata (FS può risultare più alto)");
      if (okP) for (let i = 1; i < s.profilo.length; i++) if (s.profilo[i].x - s.profilo[i - 1].x <= EPS && Math.min(s.profilo[i].y, s.profilo[i - 1].y) < q) { errori.push("Acqua libera a valle: i tratti sommersi del profilo non possono essere verticali"); break; }
    }
  }
  (s.sovraccarichi ?? []).forEach((q, i) => {
    const n = "Sovraccarico " + (q.nome || i + 1);
    if (!num(q.x1) || !num(q.x2) || q.x1 === q.x2) errori.push(n + ": estremi da inserire");
    if (!(num(q.q) && q.q >= 0)) errori.push(n + ": valore da inserire (kPa)");
    if (!["G1", "G2", "Q"].includes(q.tipo)) errori.push(n + ": scegliere G1, G2 o Q");
  });
  if (s.fessura && !(num(s.fessura.profondita) && s.fessura.profondita > 0)) errori.push("Fessura di trazione: profondità da inserire");
  const nc = p.calcolo?.nConci ?? CONCI.predefinito;
  if (!Number.isInteger(nc) || nc < CONCI.min || nc > CONCI.max) errori.push("Numero di conci: intero tra " + CONCI.min + " e " + CONCI.max);
  const u = p.superficie ?? {};
  if (u.tipo === "cerchio") { if (![u.xc, u.yc, u.R].every(num) || !(u.R > 0)) errori.push("Superficie assegnata: centro e raggio da inserire"); }
  else if (u.tipo === "poligonale") spezzata(u.punti, "Superficie poligonale", 2, errori);
  else if (u.tipo !== "ricerca") errori.push("Superficie: scegliere ricerca, cerchio assegnato o poligonale");
  if (u.tipo === "ricerca" && u.opzioni?.spessoreMin != null && !(num(u.opzioni.spessoreMin) && u.opzioni.spessoreMin >= SPESSORE_MIN_AMMESSO)) errori.push("Spessore minimo della superficie: almeno 0,10 m");
  if (u.tipo === "ricerca" && okP) for (const [nome, zona] of [["ingresso", u.opzioni?.zonaIngresso], ["uscita", u.opzioni?.zonaUscita]])
    if (zona && num(zona.x1) && num(zona.x2) && (Math.max(zona.x1, zona.x2) < s.profilo[0].x || Math.min(zona.x1, zona.x2) > s.profilo.at(-1).x)) errori.push("Zona di " + nome + " fuori dalla sezione");
  const combinati = (s.sovraccarichi ?? []).filter((q) => q.tipo === "Q" || (q.tipo === "G2" && (p.opera === "scavo_rilevato" || q.omissibile === true))).length;
  if (combinati > MAX_CARICHI_COMBINATI) errori.push("Troppi sovraccarichi G2 e Q da combinare (massimo " + MAX_CARICHI_COMBINATI + "): raggrupparli");
  const cs = okP ? controlliSisma(p.sisma, s) : { errori: [], avvisi: [] };
  errori.push(...cs.errori);
  return { errori, avvisi, avvisiSisma: cs.avvisi, avvisiPsi2: avvisiPsi2(s.sovraccarichi) };
}
