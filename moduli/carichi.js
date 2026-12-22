// GeoHub-SlopeSite — carichi variabili: coefficienti ψ₂ e controlli.
// Copyright (C) 2026 Fabio Duronio — AGPL-3.0 con i termini aggiuntivi del file NOTICE.
//
// NTC 2018, Tab. 2.5.I (G.U. n. 42 del 20/02/2018, S.O. n. 8, pp. 38–39), valida per gli edifici civili e industriali.
// Vento e variazioni termiche della tabella non sono sovraccarichi sul terreno e non sono elencati.
// Transito dei mezzi: §5.1.3.12, scritto per i ponti stradali (di regola 0; 0,2 «ove necessario»).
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
  strada: { nome: "Strada, transito dei mezzi (regola dei ponti)", psi2: 0, fonte: PONTI },
  strada_urbana: { nome: "Strada urbana di intenso traffico (regola dei ponti)", psi2: 0.2, fonte: PONTI },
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
    else if (c.psi2 === null) out.push(n + ": ψ₂ = " + it(q.psi2) + " inserito a mano (" + c.nome + "): motivarlo nella relazione");
    else if (Math.abs(q.psi2 - c.psi2) > 1e-9) out.push(n + ": ψ₂ = " + it(q.psi2) + " inserito a mano, diverso da " + it(c.psi2) + " (" + c.nome + ", NTC 2018, " + c.fonte + ")");
    if (c?.fonte === PONTI) out.push(n + ": per il traffico stradale ψ₂ viene dal §5.1.3.12, scritto per i ponti; l'uso su scavi e rilevati è una scelta del progettista" + (q.psi2 === 0 ? ". Con ψ₂ = 0 il carico non è contato" : ""));
  });
  return out;
}
