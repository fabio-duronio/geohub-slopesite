// GeoHub-SlopeSite — richieste di calcolo al motore (senza interfaccia: eseguite nel Web Worker, provate in Node).
// Copyright (C) 2026 Fabio Duronio — AGPL-3.0 con i termini aggiuntivi del file NOTICE.
import { calcolaCondizione, coefficienteCritico, retroanalisi, calcolaIndefinito } from "../moduli/verifica.js";
import { CONDIZIONI } from "../moduli/norma.js";
import { yAt, incontri } from "../moduli/geometria.js";

/** Il motore segnala con un'eccezione alcuni ingressi non ammessi: diventano un errore visibile, senza FS. */
const protetto = (f, base) => { try { return f(); } catch (e) { return { ...base, errori: [e.message] }; } };

export const condizione = (p, c, opz) => protetto(() => calcolaCondizione(p, c, opz), { condizione: c, nome: CONDIZIONI[c], fs: null, esito: null, soglia: null, avvisi: [], note: [] });

/** Falda traslata di d metri, senza superare il piano campagna (salvo dove era già sopra). */
export function faldaTraslata(profilo, linea, d) {
  const xs = [...new Set([...linea.map((q) => q.x), ...profilo.map((q) => q.x),
    ...incontri(linea.map((q) => ({ x: q.x, y: q.y + d })), profilo)])]
    .filter((x) => x >= linea[0].x && x <= linea.at(-1).x).sort((a, b) => a - b);
  return xs.filter((x, i) => !i || x - xs[i - 1] > 1e-6).map((x) => {
    const y = yAt(linea, x), l = yAt(profilo, x, -1), r = yAt(profilo, x, 1);
    const tetto = l === null ? Infinity : Math.min(l, r);
    return { x, y: Math.min(y + d, Math.max(tetto, y)) };
  });
}

/** Varianti per la sensibilità: un parametro alla volta su tutti i terreni. */
export function varianti(p, passi) {
  const copia = () => JSON.parse(JSON.stringify(p)), out = [];
  const passo = [-2, -1, 0, 1, 2];
  for (const k of passo) {
    const f = 1 + k * passi.c / 100, q = copia();
    for (const t of q.sezione.strati) { if (t.resistenza === "efficaci") t.c = t.c * f; else t.cu = t.cu * f; }
    out.push({ parametro: "c", valore: k * passi.c, progetto: q });
  }
  for (const k of passo) {
    const d = k * passi.phi, q = copia();
    for (const t of q.sezione.strati) if (t.resistenza === "efficaci") t.phi = Math.min(89, Math.max(0, t.phi + d));
    out.push({ parametro: "phi", valore: d, progetto: q });
  }
  const tipo = p.sezione.falda?.tipo;
  if (tipo === "linea" || tipo === "ru") for (const k of passo) {
    const d = tipo === "linea" ? k * passi.falda : k * 0.05, q = copia();
    if (tipo === "linea") q.sezione.falda.linea = faldaTraslata(q.sezione.profilo, q.sezione.falda.linea, d);
    else for (const t of q.sezione.strati) if (t.resistenza === "efficaci") t.ru = Math.min(0.99, Math.max(0, Math.round((t.ru + d) * 1000) / 1000));
    out.push({ parametro: tipo === "linea" ? "falda" : "ru", valore: d, progetto: q });
  }
  return out;
}

/** richiesta = { tipo, progetto, ... }; invia(messaggio) riceve avanzamento e risultati parziali. */
export function esegui(richiesta, invia = () => {}) {
  const { tipo, progetto: p } = richiesta;
  const avanzamento = (v, testo) => invia({ avanzamento: v, testo });
  if (tipo === "quadro") {
    const cc = Object.keys(CONDIZIONI), passi = cc.length + 1;
    const quadro = cc.map((c, i) => condizione(p, c, { avanzamento: (v) => avanzamento((i + v) / passi, CONDIZIONI[c]) }));
    const kc = protetto(() => coefficienteCritico(p, { avanzamento: (v) => avanzamento((cc.length + v) / passi, "k_c") }), { kc: null });
    return { quadro, kc };
  }
  if (tipo === "superficie") return condizione({ ...p, superficie: richiesta.superficie }, richiesta.condizione);
  if (tipo === "retroanalisi") return protetto(() => retroanalisi(p, richiesta.dati), { phi: null });
  if (tipo === "indefinito") return Object.keys(CONDIZIONI).map((c) => protetto(() => calcolaIndefinito(p, c), { condizione: c, fs: null, esito: null, avvisi: [] }));
  if (tipo === "sensibilita") {
    const vv = varianti(p, richiesta.passi);
    return vv.map((v, i) => {
      avanzamento(i / vv.length, "Sensibilità");
      const r = condizione(v.progetto, richiesta.condizione);
      return { parametro: v.parametro, valore: v.valore, fs: r.fs, errori: r.errori, avvisi: r.avvisi };
    });
  }
  throw new Error("Richiesta sconosciuta: " + tipo);
}
