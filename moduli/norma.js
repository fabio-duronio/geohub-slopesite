// GeoHub-SlopeSite — tipo di verifica: coefficienti, soglie ed esito (scheda 1.0, §2).
// Copyright (C) 2026 Fabio Duronio — AGPL-3.0 con i termini aggiuntivi del file NOTICE.
//
// Pendii naturali: NTC 2018, §6.3.4 e §7.11.3.5.2: valori caratteristici, margine scelto e motivato dal progettista.
// Fronti di scavo e rilevati: §6.8.2, Combinazione 2 (A2+M2+R2), Tab. 6.2.I, 6.2.II e 6.8.I; in sismica §7.11.4:
// coefficienti A e M unitari, γ_R = 1,2. Post-sisma (analisi statica successiva al
// sisma, §7.11.3.5.2): coefficienti A e M unitari; pendii naturali: margine del progettista; fronti di scavo e rilevati:
// γ_R = 1,2 (§7.11.1 e §7.11.4). FS riduce c′, tanφ′ e c_u dello stesso fattore: FS ≥ γ_R equivale a R_d/E_d ≥ 1.
import { azioneSismica } from "./sisma.js";
import { scarpata } from "./geometria.js";
import { MAX_CARICHI_COMBINATI, numero } from "./costanti.js";
import { avvisiG2, conPsi2, notaG2Omessi, senzaPsi2 } from "./carichi.js";

export const CONDIZIONI = Object.freeze({ statica: "Statica", SLV: "Sismica SLV", SLD: "Sismica SLD", postSisma: "Post-sisma" });
export const A2M2 = Object.freeze({ gPhi: 1.25, gC: 1.25, gCu: 1.4, G1: 1, G2sfav: 1.3, G2fav: 0.8, Qsfav: 1.3, Qfav: 0 });
export const GAMMA_R = Object.freeze({ statica: 1.1, SLV: 1.2, SLD: 1.2, postSisma: 1.2 });
const motivato = (t) => typeof t === "string" && t.trim().length > 0;

/** Coefficienti di ogni sovraccarico nella condizione data, dallo sfavorevole al favorevole. G2 che può mancare: anche 0,
 *  cioè carico omesso per intero, peso e inerzia. L'omissione viene dal §2.5.3 (Circolare 7/2019, C2.5), non dalla Tab. 6.2.I. */
function alternative(q, opera, cond) {
  const sismica = conPsi2(opera, cond), a2 = opera === "scavo_rilevato" && cond === "statica";
  if (q.tipo === "Q") return sismica ? [q.psi2, 0] : a2 ? [A2M2.Qsfav, A2M2.Qfav] : [1, 0];
  const g2 = q.tipo === "G2" && a2 ? [A2M2.G2sfav, A2M2.G2fav] : [1];
  return q.tipo === "G2" && q.omissibile === true ? [...g2, 0] : g2;
}

/** Tutte le combinazioni dei coefficienti dei sovraccarichi (C7: con e senza le quote favorevoli, vale il minore FS). */
export function combinazioniCarichi(carichi, opera, cond) {
  let out = [[]], liberi = 0;
  for (const q of carichi) {
    const alt = [...new Set(alternative(q, opera, cond))];
    if (alt.length > 1) liberi++;
    out = out.flatMap((c) => alt.map((a) => [...c, a]));
  }
  if (liberi > MAX_CARICHI_COMBINATI) throw new Error("Troppi sovraccarichi G2 e Q da combinare (massimo " + MAX_CARICHI_COMBINATI + "): raggrupparli");
  return out;
}

/** Azioni da calcolare per una condizione: { azioni, soglia, errori, note, sisma }. */
export function azioniCondizione(p, cond) {
  const errori = [], note = [], naturale = p.opera === "naturale";
  if (!CONDIZIONI[cond]) throw new Error("Condizione sconosciuta: " + cond);
  if (!["naturale", "scavo_rilevato"].includes(p.opera)) errori.push("Tipo di opera non scelto");
  const carichi = p.sezione?.sovraccarichi ?? [];
  let base = {}, segni = [0], sisma = null;
  if (cond === "statica" && !naturale) {
    base = { gPhi: A2M2.gPhi, gC: A2M2.gC, gCu: A2M2.gCu };
    note.push("FS con i coefficienti A2+M2 (NTC 2018, §6.8.2): tanφ′ e c′ divisi per 1,25, c_u per 1,4; G2 × 1,3 o 0,8; Q × 1,3 o 0");
  } else note.push("FS con valori caratteristici: coefficienti A e M unitari");
  if (cond === "SLV" || cond === "SLD") {
    sisma = azioneSismica(p.sisma, p.opera, cond, p.sezione?.profilo?.length > 1 ? scarpata(p.sezione.profilo, p.sezione.verso) : null);
    errori.push(...sisma.errori); note.push(...sisma.note);
    if (p.sezione?.acquaLibera) errori.push("Acqua libera a valle: verifica sismica non prevista nella versione 1.0");
    base = { kh: sisma.kh }; segni = [sisma.kv, -sisma.kv];
  }
  note.push(...notaG2Omessi(carichi));
  const psi2 = conPsi2(p.opera, cond), variabili = carichi.filter((q) => q.tipo === "Q");
  if (psi2) errori.push(...senzaPsi2(carichi, p.opera));
  if (psi2 && variabili.length) note.push("Carichi variabili: ψ₂·Q, omessi se favorevoli (NTC 2018, §2.5.3, combinazione sismica [2.5.5]" + (cond === "postSisma" ? " con E = 0). È un'interpretazione dell'app: nessun passo delle norme indica la combinazione per l'analisi statica successiva al sisma" : "; masse [2.5.7])"));
  if (cond === "postSisma") {
    const d = p.postSisma ?? {};
    const du = d.deltaU ?? 0, r = d.riduzioneCu ?? 0;
    if (!numero(du) || !numero(r) || du < 0 || r < 0 || r >= 1) errori.push("Post-sisma: Δu ≥ 0 e riduzione di c_u tra 0 e 1");
    else if (du === 0 && r === 0) errori.push("Post-sisma: inserire Δu oppure la riduzione di c_u");
    if (!motivato(d.motivazione)) errori.push("Post-sisma: motivazione obbligatoria di Δu o della riduzione di c_u");
    // un dato che non agisce su alcun terreno lascerebbe FS uguale a quello statico
    const tipi = new Set((p.sezione?.strati ?? []).map((t) => t.resistenza));
    if (du > 0 && !tipi.has("efficaci")) errori.push("Post-sisma: Δu non ha effetto, nessun terreno in tensioni efficaci");
    if (r > 0 && !tipi.has("totali")) errori.push("Post-sisma: la riduzione di c_u non ha effetto, nessun terreno in tensioni totali");
    base = { deltaU: du, riduzioneCu: r };
  }
  let azioni = [];
  if (!errori.length) azioni = combinazioniCarichi(carichi, p.opera, cond).flatMap((c) => segni.map((kv) => ({ ...base, kv, carichi: c })));
  // Soglia: γ_R per scavi e rilevati; valore del progettista, motivato, negli altri casi
  let soglia = null, motivoSoglia = null;
  if (!naturale && GAMMA_R[cond]) { soglia = GAMMA_R[cond]; motivoSoglia = "γ_R (NTC 2018, " + ({ statica: "Tab. 6.8.I", postSisma: "§7.11.1 e §7.11.4" }[cond] ?? "§7.11.4") + ")"; }
  else {
    const m = p.fsMinimo?.[cond];
    if (m?.valore >= 1 && motivato(m.motivazione)) { soglia = m.valore; motivoSoglia = m.motivazione; }
    else motivoSoglia = "FS minimo non inserito (almeno 1) o non motivato: nessun esito";
  }
  return { azioni, soglia, motivoSoglia, errori, note, sisma, psi2, avvisiG2: cond === "statica" ? [] : avvisiG2(carichi) };
}

/** Esito: null se manca la soglia o il FS. */
export const esito = (fs, soglia) => (fs === null || soglia === null ? null : fs >= soglia ? "soddisfatta" : "non soddisfatta");
