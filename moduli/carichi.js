// GeoHub-SlopeSite — carichi variabili: coefficienti ψ₂ e controlli.
// Copyright (C) 2026 Fabio Duronio — AGPL-3.0 con i termini aggiuntivi del file NOTICE.
//
// NTC 2018, Tab. 2.5.I (G.U. n. 42 del 20/02/2018, S.O. n. 8, pp. 38–39), valida per gli edifici civili e industriali.
// Vento e variazioni termiche della tabella non sono sovraccarichi sul terreno e non sono elencati.
// Transito dei mezzi: §5.1.3.12, scritto per i ponti stradali (di regola 0; 0,2 «ove necessario»): nessun
// valore predefinito, lo sceglie il progettista.
import { numero } from "./costanti.js";

const T = "Tab. 2.5.I", PONTI = "§5.1.3.12";
export const CATEGORIE_Q = Object.freeze({
  A: { nome: "Cat. A – residenziale", psi2: 0.3, fonte: T },
  B: { nome: "Cat. B – uffici", psi2: 0.3, fonte: T },
  C: { nome: "Cat. C – affollamento", psi2: 0.6, fonte: T },
  D: { nome: "Cat. D – commerciale", psi2: 0.6, fonte: T },
  E: { nome: "Cat. E – magazzini, depositi, uso industriale", psi2: 0.8, fonte: T },
  F: { nome: "Cat. F – parcheggi e aree di traffico, veicoli ≤ 30 kN", psi2: 0.6, fonte: T },
  G: { nome: "Cat. G – parcheggi e aree di traffico, veicoli > 30 kN", psi2: 0.3, fonte: T },
  H: { nome: "Cat. H – coperture, sola manutenzione", psi2: 0, fonte: T },
  I: { nome: "Cat. I – coperture praticabili (caso per caso)", psi2: null, fonte: T },
  K: { nome: "Cat. K – coperture per usi speciali (caso per caso)", psi2: null, fonte: T },
  neve_fino_1000: { nome: "Neve, quota ≤ 1000 m", psi2: 0, fonte: T },
  neve_oltre_1000: { nome: "Neve, quota > 1000 m", psi2: 0.2, fonte: T },
  strada: { nome: "Strada, transito dei mezzi (ψ₂ da scegliere)", psi2: null, fonte: PONTI },
});

/** Condizioni in cui i carichi variabili entrano con ψ₂·Q: combinazione sismica [2.5.5]. */
export const conPsi2 = (opera, cond) => cond === "SLV" || cond === "SLD" || (cond === "postSisma" && opera === "scavo_rilevato");
export const psi2Valido = (q) => numero(q.psi2) && q.psi2 >= 0 && q.psi2 <= 1;

/** Avvisi su ψ₂ inserito a mano, o preso dalla regola dei ponti. */
export function avvisiPsi2(carichi = []) {
  const it = (v) => String(v).replace(".", ","), out = [];
  carichi.forEach((q, i) => {
    if (q.tipo !== "Q" || !psi2Valido(q)) return;
    const n = "Sovraccarico " + (q.nome || i + 1), c = CATEGORIE_Q[q.categoria];
    if (!c) out.push(n + ": ψ₂ = " + it(q.psi2) + " inserito a mano, senza categoria di carico: motivarlo nella relazione");
    else if (c.psi2 === null && c.fonte !== PONTI) out.push(n + ": ψ₂ = " + it(q.psi2) + " inserito a mano (" + c.nome + "): motivarlo nella relazione");
    else if (Math.abs(q.psi2 - c.psi2) > 1e-9) out.push(n + ": ψ₂ = " + it(q.psi2) + " inserito a mano, diverso da " + it(c.psi2) + " (" + c.nome + ", NTC 2018, " + c.fonte + ")");
    if (c?.fonte === PONTI) out.push(n + ": ψ₂ = " + it(q.psi2) + " scelto dal progettista. Le NTC 2018 danno ψ₂ per il traffico stradale solo nel §5.1.3.12 (0 di regola; 0,2 «ove necessario»), scritto per i ponti: motivarne l'uso fuori dai ponti" + (q.psi2 === 0 ? ". Con ψ₂ = 0 il carico non è contato" : ""));
  });
  return out;
}

/** Carichi variabili senza ψ₂, da segnalare prima del calcolo: le verifiche che lo usano non si eseguono. */
export const senzaPsi2 = (carichi = []) => carichi.flatMap((q, i) => (q.tipo === "Q" && !psi2Valido(q)
  ? ["Sovraccarico " + (q.nome || i + 1) + ": ψ₂ da scegliere; senza, SLV, SLD, post-sisma e k_c non si calcolano" + (CATEGORIE_Q[q.categoria]?.fonte === PONTI ? " (traffico stradale: nessun valore di tabella; il §5.1.3.12, scritto per i ponti, dà 0 di regola e 0,2 «ove necessario»)" : "")] : []));

/** G2 in sismica e post-sisma: sempre per intero. Dichiarazione dell'effetto quando è favorevole. */
export const avvisiG2 = (carichi = []) => { const n = carichi.map((q, i) => (q.tipo === "G2" ? q.nome || String(i + 1) : null)).filter(Boolean);
  return n.length ? ["Carichi G2 (" + n.join(", ") + ") contati per intero anche se favorevoli: è una scelta dell'app. Il §2.5.3 delle NTC 2018 li fa omettere «se del caso»: se il carico è favorevole (per esempio al piede) contarlo alza FS e non è cautelativo; se può mancare, ripetere il calcolo senza"] : []; };
