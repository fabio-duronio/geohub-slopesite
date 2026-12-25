// ACADS, Giam e Donald 1989, valori riportati da manuali di verifica. Originale non consultato.
// Due manuali indipendenti, qui «A» e «B». Regola fissata prima dei confronti: un caso ha un esito solo se il FS di
// Bishop è riportato da entrambi e i due valori concordano entro 0,01; il riferimento è Bishop di A e di B, ±2 % da
// ciascuno. Il FS pubblicato da ACADS (`acads`) non è legato a un metodo: è un dato, non il riferimento dell'esito.
import { terreno } from "../supporto/aiuti.mjs";
import { nuovoDocumento, nuovoStrato, serializza } from "../../modello/file.js";

const P = (a) => a.map(([x, y]) => ({ x, y }));
export const CONCORDANZA = 0.01;

// Problemi 1(a)–1(d): stesso profilo, base del modello a quota 20 m.
const profilo1 = P([[20, 25], [30, 25], [50, 35], [70, 35]]), fondo1 = { tipo: "ricerca", opzioni: { quotaMinima: 20 } };
const treStrati = { profilo: profilo1, strati: [
  terreno({ id: "1", nome: "Terreno 1", c: 0, phi: 38, gamma: 19.5, gammaSat: 19.5, base: P([[20, 25], [30, 25], [50, 29], [54, 31], [70, 31]]) }),
  terreno({ id: "2", nome: "Terreno 2", c: 5.3, phi: 23, gamma: 19.5, gammaSat: 19.5, base: P([[20, 25], [30, 25], [40, 27], [52, 24], [70, 24]]) }),
  terreno({ id: "3", nome: "Terreno 3", c: 7.2, phi: 20, gamma: 19.5, gammaSat: 19.5 })] };
// Diga, problemi 2(a) e 2(b). Rinfianchi, transizioni e filtro hanno gli stessi parametri (c′ 0, φ′ 45°, γ 20,4): il
// modello distingue solo il nucleo. Le due basi coincidono fuori dal nucleo (spessore nullo).
const granulare = (o) => terreno({ nome: "Rinfianco, transizioni e filtro", c: 0, phi: 45, gamma: 20.4, gammaSat: 20.4, ...o });
const diga = { verso: "sinistra", profilo: P([[0, 0], [315.5, 162], [319.5, 162], [321.6, 162], [327.6, 162], [386.9, 130.6], [394.1, 130.6],
  [453.4, 97.9], [460.6, 97.9], [515, 65.3], [521.1, 65.3], [577.9, 31.4], [585.1, 31.4], [648, 0]]), strati: [
  granulare({ id: "1", base: P([[0, 0], [200.7, 0], [311.9, 130.6], [319.5, 162], [321.6, 162], [328.8, 146.1], [331.3, 130.6], [372.4, 0], [648, 0]]) }),
  terreno({ id: "2", nome: "Nucleo", c: 85, phi: 23, gamma: 18.1, gammaSat: 18.1, base: P([[0, 0], [307.1, 0], [331.3, 130.6], [372.4, 0], [648, 0]]) }),
  granulare({ id: "3" })] };
// Strato debole, problema 3(b): livello tra le quote 26,5 e 27 m, falda alla sua base.
const argilla = (o) => terreno({ nome: "Terreno 1", c: 28.5, phi: 20, gamma: 18.84, gammaSat: 18.84, ...o });
const debole = { verso: "sinistra", profilo: P([[20, 27.75], [43, 27.75], [67.5, 40], [84, 40]]), falda: { tipo: "linea", linea: P([[20, 26.5], [84, 26.5]]) }, strati: [
  argilla({ id: "1", base: P([[20, 27], [84, 27]]) }), argilla({ id: "2", nome: "Terreno 2 (strato debole)", c: 0, phi: 10, base: P([[20, 26.5], [84, 26.5]]) }), argilla({ id: "3" })] };

export const ACADS = [
  { sigla: "1(a)", nome: "omogeneo", acads: "1,00", A: 0.963, B: 0.987, sezione: { profilo: profilo1, strati: [terreno({ nome: "Terreno 1", c: 3, phi: 19.6, gamma: 20, gammaSat: 20 })] },
    superficie: fondo1, dati: "c′ 3 kPa, φ′ 19,6°, γ 20", motivo: "i due valori di Bishop differiscono di 0,024 (vedi incongruenze)" },
  { sigla: "1(b)", nome: "fessura piena d'acqua", acads: "1,65 (A: 1,65–1,70)", A: 1.664, B: 1.596, sezione: { profilo: profilo1, strati: [terreno({ nome: "Terreno 1", c: 32, phi: 10, gamma: 20, gammaSat: 20 })], fessura: { profondita: 3.81, acqua: true } },
    superficie: fondo1, dati: "c′ 32 kPa, φ′ 10°, γ 20; fessura di 3,81 m = 2c/(γ·√k_a)", motivo: "i due valori di Bishop differiscono di 0,068; profondità della fessura diversa (circa 3,6 m in A, 3,87 m in B)" },
  { sigla: "1(c)", nome: "tre strati", acads: "1,39", A: 1.414, B: 1.405, sezione: treStrati, superficie: fondo1, dati: "c′ 0 / 5,3 / 7,2 kPa, φ′ 38 / 23 / 20°, γ 19,5" },
  { sigla: "1(d)", nome: "tre strati, k_h 0,15", acads: "1,00", A: 1.02, B: 1.016, kh: 0.15, sezione: treStrati, superficie: fondo1, dati: "come 1(c), k_h 0,15, k_v 0" },
  { sigla: "2(a)", nome: "diga, critica cercata", acads: "1,95 (A: 1,95/1,90)", A: 1.951, B: 1.948, sezione: diga, superficie: { tipo: "ricerca", opzioni: { quotaMinima: 0 } },
    dati: "nucleo c′ 85 kPa, φ′ 23°, γ 18,1; altri terreni c′ 0, φ′ 45°, γ 20,4; superficie corticale, spessore minimo 1 m" },
  { sigla: "2(b)", nome: "diga, cerchio assegnato", acads: "2,29", A: 2.207, B: 2.208, sezione: diga, superficie: { tipo: "cerchio", xc: 100.3, yc: 291, R: 278.8 }, dati: "come 2(a); centro (100,3; 291) m, R 278,8 m" },
  { sigla: "3(b)", nome: "strato debole, poligonale", metodo: "spencer", acads: "1,34", A: null, B: 1.277, sezione: debole,
    superficie: { tipo: "poligonale", punti: P([[41.85, 27.75], [44, 26.5], [63.5, 27], [73.31, 40]]) }, dati: "terreno 1: c′ 28,5 kPa, φ′ 20°; strato debole: c′ 0, φ′ 10°; γ 18,84; falda alla base dello strato debole",
    motivo: "Spencer è riportato solo da B; A riporta un altro metodo con forze d'interconcio" },
];
/** Vero se il caso ha un esito secondo la regola qui sopra. */
export const conEsito = (c) => !c.metodo && c.A !== null && c.B !== null && Math.abs(c.A - c.B) <= CONCORDANZA + 1e-9;
export const caso = (sigla) => ACADS.find((c) => c.sigla === sigla);
export const nomeCaso = (c) => "acads-" + c.sigla.replace(/[()]/g, "") + ".slopesite.json";
const NOTA_1D = "Caso di prova: β_s = 1 serve solo a ottenere k_h = 0,15. L'app aggiunge k_v = ±0,5·k_h, assente nel caso pubblicato: FS è più basso di quello con k_v = 0 riportato in docs/VALIDAZIONE.md";

/** File di progetto. «Pendio naturale» perché con scavi e rilevati la condizione statica applica i coefficienti A2+M2. */
export function fileCaso(c) {
  const p = nuovoDocumento();
  p.nome = "ACADS " + c.sigla + " – " + c.nome + (c.kh ? " (condizione SLD, con k_v ±0,075)" : ""); p.opera = "naturale"; p.statoPendio = "prima_rottura";
  p.sezione = { ...p.sezione, ...c.sezione, strati: c.sezione.strati.map((t) => ({ ...nuovoStrato(t.id), ...t })) };
  p.superficie = { ...p.superficie, ...c.superficie };
  if (c.kh) p.sisma = { ...p.sisma, categoria: "A", inclinazione: 26.6, altezza: 10, SLV: { ...p.sisma.SLV, ag: c.kh, SS: 1 }, SLD: { ...p.sisma.SLD, ag: c.kh, SS: 1, beta: 1, motivazioneBeta: NOTA_1D } };
  return serializza(p) + "\n";
}
