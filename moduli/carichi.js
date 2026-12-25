// GeoHub-SlopeSite — carichi variabili: coefficienti ψ₂ e controlli.
// Copyright (C) 2026 Fabio Duronio — AGPL-3.0 con i termini aggiuntivi del file NOTICE.
//
// NTC 2018, Tab. 2.5.I (G.U. n. 42 del 20/02/2018, S.O. n. 8, pp. 38–39), valida per gli edifici civili e industriali.
// Vento e variazioni termiche della tabella non sono sovraccarichi sul terreno e non sono elencati.
// Transito dei mezzi: §5.1.3.12 (di regola 0; 0,2 «ove necessario») e Tab. 5.1.VI (0,0), scritti per i ponti: nessun
// valore predefinito, lo sceglie il progettista.
import { numero } from "./costanti.js";

const T = "Tab. 2.5.I", PONTI = "§5.1.3.12, ponti";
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
  strada: { nome: "Strada, transito dei mezzi", psi2: null, fonte: PONTI },
});

/** Condizioni in cui i carichi variabili entrano con ψ₂·Q: combinazione sismica [2.5.5]. */
export const conPsi2 = (opera, cond) => cond === "SLV" || cond === "SLD" || (cond === "postSisma" && ["scavo_rilevato", "naturale"].includes(opera));
const psi2Valido = (q) => numero(q.psi2) && q.psi2 >= 0 && q.psi2 <= 1;

const REGOLA_PONTI = "Traffico stradale: la Tab. 2.5.I non lo comprende; ψ₂ è dato dal §5.1.3.12 (0 di regola; 0,2 «ove necessario») e dalla Tab. 5.1.VI (0,0), scritti per i ponti (NTC 2018)";

/** Avvisi su ψ₂ inserito a mano, o preso dalla regola dei ponti. */
export function avvisiPsi2(carichi = []) {
  const it = (v) => String(v).replace(".", ","), out = [];
  carichi.forEach((q, i) => {
    if (q.tipo !== "Q" || !psi2Valido(q)) return;
    const n = "Sovraccarico " + (q.nome || i + 1), c = CATEGORIE_Q[q.categoria];
    if (!c) out.push(n + ": ψ₂ = " + it(q.psi2) + " inserito a mano, senza categoria di carico: motivarlo nella relazione");
    else if (c.fonte === PONTI) out.push(n + ": ψ₂ = " + it(q.psi2) + " scelto dal progettista: motivarlo nella relazione. " + REGOLA_PONTI + (q.psi2 === 0 ? ". Con ψ₂ = 0 il carico non è contato" : ""));
    else if (c.psi2 === null) out.push(n + ": ψ₂ = " + it(q.psi2) + " inserito a mano (" + c.nome + "): motivarlo nella relazione");
    else if (Math.abs(q.psi2 - c.psi2) > 1e-9) out.push(n + ": ψ₂ = " + it(q.psi2) + " inserito a mano, diverso da " + it(c.psi2) + " (" + c.nome + ", NTC 2018, " + c.fonte + ")");
  });
  return out;
}

/** Carichi variabili con ψ₂ mancante o fuori da 0–1: le verifiche che lo usano non si eseguono. */
export const senzaPsi2 = (carichi = [], opera = null) => carichi.flatMap((q, i) => (q.tipo === "Q" && !psi2Valido(q)
  ? ["Sovraccarico " + (q.nome || i + 1) + ": ψ₂ " + (numero(q.psi2) ? "= " + String(q.psi2).replace(".", ",") + ", deve essere tra 0 e 1" : "da scegliere, tra 0 e 1") + "; senza, SLV, SLD, " + (conPsi2(opera, "postSisma") ? "post-sisma " : "") + "e k_c non si calcolano" +
    (CATEGORIE_Q[q.categoria]?.fonte === PONTI ? ". " + REGOLA_PONTI : "")] : []));

const nomiG2 = (carichi, omissibile) => carichi.map((q, i) => (q.tipo === "G2" && (q.omissibile === true) === omissibile ? q.nome || String(i + 1) : null)).filter(Boolean);

/** G2 senza la spunta «può mancare», in sismica e post-sisma: coefficiente 1 anche se favorevoli. */
export const avvisiG2 = (carichi = []) => { const n = nomiG2(carichi, false);
  return n.length ? ["Carichi G2 (" + n.join(", ") + ") contati per intero anche se favorevoli: nella combinazione [2.5.5] G2 ha coefficiente 1. Se il carico è favorevole (per esempio al piede) alza FS e non è cautelativo: se può mancare, attivare «può mancare» (NTC 2018, §2.5.3, carichi omessi «se del caso»; Circolare 7/2019, C2.5)"] : []; };

/** G2 con la spunta: si calcola anche senza il carico. */
export const notaG2Omessi = (carichi = []) => { const n = nomiG2(carichi, true);
  return n.length ? ["Carichi G2 che possono mancare (" + n.join(", ") + "): calcolati anche senza, omettendo peso e inerzia; vale il FS minore (NTC 2018, §2.5.3; Circolare 7/2019, C2.5)"] : []; };
