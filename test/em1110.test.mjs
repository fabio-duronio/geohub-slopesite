// Esempi risolti della EM 1110-2-1902 sulla superficie assegnata, con 50 conci.
import assert from "node:assert/strict";
import { EM, EM_INDEFINITO, EM_RISERVA } from "./dati/casi-em1110.mjs";
import { pendioIndefinito } from "../moduli/pendio-indefinito.js";
import { fs } from "./supporto/aiuti.mjs";
import { TOL, entro } from "./tolleranze.mjs";

const ko = [];
const scarto = (v, rif) => (v === null ? "—" : ((v / rif - 1) * 100).toFixed(2) + " %");
const riga = (nome, v, rif, esito) => console.log(`  ${esito} ${nome.padEnd(42)} ${v?.toFixed(3) ?? "—"}  rif. ${rif.toFixed(2)}  ${scarto(v, rif)}`);
const giudica = (nome, v, rif) => { const bene = v !== null && entro(v, rif, TOL.em1110); riga(nome, v, rif, bene ? "ok" : "NO"); if (!bene) ko.push(nome); };
for (const c of EM) giudica(c.nome, fs(c.sezione, c.sup, c.metodo).fs, c.fs);
for (const c of EM_INDEFINITO) giudica(c.nome, pendioIndefinito(c, {}).fs, c.fs);
console.log("  con riserva (nessun esito):");
for (const c of EM_RISERVA) riga(c.nome, fs(c.sezione, c.sup, c.metodo).fs, c.fs, "··");
assert.deepEqual(ko, [], "fuori tolleranza: " + ko.join("; "));
console.log("ok EM 1110-2-1902:", EM.length + EM_INDEFINITO.length, "confronti entro ±2 %");
