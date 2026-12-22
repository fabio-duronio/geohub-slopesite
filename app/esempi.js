// GeoHub-SlopeSite — esempi pronti. Dati SIMULATI, solo per provare l'app: non sono valori di riferimento.
// Copyright (C) 2026 Fabio Duronio — AGPL-3.0 con i termini aggiuntivi del file NOTICE.
import { nuovoDocumento, nuovoStrato } from "../modello/file.js";

const P = (a) => a.map(([x, y]) => ({ x, y }));
const strato = (id, o) => ({ ...nuovoStrato(id), resistenza: "efficaci", parametri: "picco", ...o });
const sisma = (p) => { p.sisma.categoria = "C"; Object.assign(p.sisma.SLV, { ag: 0.18, SS: 1.45 }); Object.assign(p.sisma.SLD, { ag: 0.07, SS: 1.5 }); };

export const ESEMPI = {
  scavo: { nome: "Fronte di scavo (simulato)", crea() {
    const p = nuovoDocumento();
    p.nome = "Esempio simulato – fronte di scavo"; p.opera = "scavo_rilevato";
    p.sezione.profilo = P([[0, 20], [20, 20], [32, 12], [52, 12]]);
    p.sezione.strati = [strato(1, { nome: "Limo sabbioso", natura: "limo sabbioso", genesi: "fluviale", gamma: 18.5, gammaSat: 19.5, c: 8, phi: 27, base: P([[0, 15], [52, 14]]) }),
      strato(2, { nome: "Ghiaia sabbiosa", natura: "ghiaia sabbiosa", genesi: "fluviale", gamma: 19.5, gammaSat: 21, c: 2, phi: 36 })];
    p.sezione.falda = { tipo: "linea", linea: P([[0, 14], [20, 13], [32, 11.5], [52, 11]]) };
    p.sezione.sovraccarichi = [{ nome: "Piazzale", x1: 10, x2: 18, q: 20, tipo: "Q", categoria: "G", psi2: 0.3 }];
    sisma(p); p.sisma.inclinazione = 34; p.sisma.altezza = 8;
    return p;
  } },
  naturale: { nome: "Pendio naturale (simulato)", crea() {
    const p = nuovoDocumento();
    p.nome = "Esempio simulato – pendio naturale"; p.opera = "naturale"; p.statoPendio = "prima_rottura";
    p.sezione.profilo = P([[0, 62], [18, 60], [34, 53], [50, 48], [66, 41], [90, 39]]);
    p.sezione.strati = [strato(1, { nome: "Coltre limoso-argillosa", natura: "limo e argilla", gamma: 19, gammaSat: 20, c: 6, phi: 23, base: P([[0, 56], [34, 48], [66, 37], [90, 35]]) }),
      strato(2, { nome: "Substrato argilloso", natura: "argilla", genesi: "marino", gamma: 20, gammaSat: 21, c: 25, phi: 25 })];
    p.sezione.falda = { tipo: "linea", linea: P([[0, 58], [34, 50], [66, 39.5], [90, 38]]) };
    sisma(p); p.sisma.inclinazione = 18; p.sisma.altezza = 23;
    p.fsMinimo.statica = { valore: 1.3, motivazione: "Valore simulato per l'esempio" };
    p.fsMinimo.SLV = { valore: 1.1, motivazione: "Valore simulato per l'esempio" };
    return p;
  } },
  frana: { nome: "Frana con superficie riconosciuta (simulata)", crea() {
    const p = ESEMPI.naturale.crea();
    p.nome = "Esempio simulato – frana su superficie assegnata"; p.statoPendio = "quiescente";
    for (const t of p.sezione.strati) t.parametri = "residua";
    Object.assign(p.sezione.strati[0], { c: 4, phi: 22 });
    p.superficie = { ...p.superficie, tipo: "poligonale", punti: P([[12, 60.6667], [20, 53], [34, 48.2], [50, 42.8], [62, 39.5], [70, 40.8333]]) };
    return p;
  } },
};
