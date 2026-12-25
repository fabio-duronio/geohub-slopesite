// GeoHub-SlopeSite — salva e apri .slopesite.json: solo gli ingressi; i risultati si ricalcolano all'apertura.
// Copyright (C) 2026 Fabio Duronio — AGPL-3.0 con i termini aggiuntivi del file NOTICE.
// All'apertura ogni campo è ricostruito secondo il suo tipo: testi come testi, numeri finiti o null.
import { CATEGORIE_Q } from "../moduli/carichi.js";
import { nuovoProgetto, VERSIONE_FORMATO } from "./progetto.js";
import { sceltaRetinoValida } from "./retini.js";
import { genesiValida } from "./genesi.js";

const n = (v) => (typeof v === "number" && Number.isFinite(v) ? v : null);
const s = (v) => (typeof v === "string" ? v : "");
const o = (v) => (v !== null && typeof v === "object" && !Array.isArray(v) ? v : {});
const a = (v) => (Array.isArray(v) ? v : []);
const scelta = (v, ammessi) => (ammessi.includes(v) ? v : null);
const punti = (v) => a(v).map((p) => ({ x: n(o(p).x), y: n(o(p).y) }));
const coppia = (v, k) => { const x = o(v), out = {}; for (const c of k) out[c] = n(x[c]); return k.every((c) => out[c] === null) ? undefined : out; };
const senzaVuoti = (x) => Object.fromEntries(Object.entries(x).filter(([, v]) => v !== undefined && v !== null));

export function nuovoStrato(id) {
  return { id: String(id), nome: "", natura: "", genesi: null, retino_carg: null, resistenza: null, parametri: null,
    gamma: null, gammaSat: null, c: null, phi: null, cu: null, ru: null, base: null };
}

export function nuovoDocumento() {
  return { ...nuovoProgetto(), retroanalisi: { terreno: null, c: null }, passi: { c: 25, phi: 2, falda: 1 } };
}

/** Ricostruisce un documento da un oggetto qualsiasi (file o bozza). */
export function normalizza(d) {
  const p = nuovoDocumento(), x = o(d), sez = o(x.sezione), sf = o(x.superficie), op = o(sf.opzioni);
  p.nome = s(x.nome);
  p.opera = scelta(x.opera, ["naturale", "scavo_rilevato"]);
  p.statoPendio = scelta(x.statoPendio, ["prima_rottura", "quiescente", "attiva"]);
  const f = o(sez.falda);
  p.sezione = {
    profilo: punti(sez.profilo), verso: scelta(sez.verso, ["destra", "sinistra"]),
    strati: a(sez.strati).map((t0, i) => {
      const t = o(t0), u = nuovoStrato(s(t.id) || i + 1);
      Object.assign(u, { nome: s(t.nome), natura: s(t.natura), genesi: genesiValida(t.genesi) ? t.genesi ?? null : null,
        retino_carg: sceltaRetinoValida(t.retino_carg) ? t.retino_carg ?? null : null,
        resistenza: scelta(t.resistenza, ["efficaci", "totali"]), parametri: scelta(t.parametri, ["picco", "post-picco", "residua"]),
        gamma: n(t.gamma), gammaSat: n(t.gammaSat), c: n(t.c), phi: n(t.phi), cu: n(t.cu), ru: n(t.ru), base: Array.isArray(t.base) ? punti(t.base) : null });
      return u;
    }),
    falda: { tipo: scelta(f.tipo, ["assente", "linea", "ru"]) ?? "assente", linea: punti(f.linea) },
    acquaLibera: sez.acquaLibera ? { quota: n(o(sez.acquaLibera).quota) } : null,
    sovraccarichi: a(sez.sovraccarichi).map((q0) => { const q = o(q0); return { nome: s(q.nome), x1: n(q.x1), x2: n(q.x2), q: n(q.q), tipo: scelta(q.tipo, ["G1", "G2", "Q"]), categoria: typeof q.categoria === "string" && Object.hasOwn(CATEGORIE_Q, q.categoria) ? q.categoria : null, psi2: n(q.psi2), omissibile: q.tipo === "G2" && q.omissibile === true }; }),
    fessura: sez.fessura ? { profondita: n(o(sez.fessura).profondita), acqua: o(sez.fessura).acqua === true } : null,
  };
  p.superficie = {
    tipo: scelta(sf.tipo, ["ricerca", "cerchio", "poligonale"]) ?? "ricerca",
    xc: n(sf.xc), yc: n(sf.yc), R: n(sf.R), metodo: scelta(sf.metodo, ["bishop", "spencer"]) ?? "bishop", punti: punti(sf.punti),
    opzioni: senzaVuoti({ spessoreMin: n(op.spessoreMin), quotaMinima: n(op.quotaMinima), zonaIngresso: coppia(op.zonaIngresso, ["x1", "x2"]),
      zonaUscita: coppia(op.zonaUscita, ["x1", "x2"]), passaggio: coppia(op.passaggio, ["x", "y"]) }),
  };
  const si = o(x.sisma), sl = (v) => { const y = o(v); return { ag: n(y.ag), SS: n(y.SS), amaxRSL: n(y.amaxRSL), beta: n(y.beta), motivazioneBeta: s(y.motivazioneBeta) }; };
  p.sisma = { categoria: scelta(si.categoria, ["A", "B", "C", "D", "E"]), ST: n(si.ST), motivazioneST: s(si.motivazioneST),
    inclinazione: n(si.inclinazione), altezza: n(si.altezza), SLV: sl(si.SLV), SLD: sl(si.SLD) };
  const ps = o(x.postSisma);
  p.postSisma = { deltaU: n(ps.deltaU), riduzioneCu: n(ps.riduzioneCu), motivazione: s(ps.motivazione) };
  for (const c of Object.keys(p.fsMinimo)) p.fsMinimo[c] = { valore: n(o(o(x.fsMinimo)[c]).valore), motivazione: s(o(o(x.fsMinimo)[c]).motivazione) };
  const pi = x.pendioIndefinito ? o(x.pendioIndefinito) : null;
  p.pendioIndefinito = pi ? { beta: n(pi.beta), z: n(pi.z), hw: n(pi.hw), terreno: s(pi.terreno) || null } : null;
  p.calcolo = { nConci: n(o(x.calcolo).nConci) ?? p.calcolo.nConci };
  p.retroanalisi = { terreno: s(o(x.retroanalisi).terreno) || null, c: n(o(x.retroanalisi).c) };
  const ss = o(x.passi);
  p.passi = { c: n(ss.c) ?? 25, phi: n(ss.phi) ?? 2, falda: n(ss.falda) ?? 1 };
  return p;
}

export const serializza = (p) => JSON.stringify(normalizza(p), null, 2);

export function deserializza(testo) {
  let d;
  try { d = JSON.parse(testo); } catch { throw new Error("Il file non è un JSON leggibile"); }
  if (d?.formato !== "slopesite") throw new Error("Non è un file di SlopeSite");
  if (d.versione !== VERSIONE_FORMATO) throw new Error("Versione del formato non riconosciuta: " + String(d.versione));
  return normalizza(d);
}

export const nomeFile = (p, coda) => (String(p.nome || "pendio").replace(/[^\p{L}\p{N} _.-]+/gu, "").trim().replace(/\s+/g, "-") || "pendio") + coda;
