// Fessura di trazione su superficie assegnata; k_c sulla superficie critica cercata con Bishop.
import assert from "node:assert/strict";
import { WR, KC, pendioLoukidis } from "./dati/casi-sisma-fessura.mjs";
import { fs, kCritico } from "./supporto/aiuti.mjs";
import { TOL, entro } from "./tolleranze.mjs";

const ko = [];
const giudica = (nome, v, rif, tol) => { const bene = v !== null && entro(v, rif, tol);
  console.log(`  ${bene ? "ok" : "NO"} ${nome.padEnd(40)} ${v?.toFixed(3) ?? "—"}  rif. ${rif}  ${((v / rif - 1) * 100).toFixed(2)} %`); if (!bene) ko.push(nome); };
for (const c of WR) giudica(c.nome, fs(c.sezione, c.sup, "spencer").fs, c.fs, TOL.wrightRoecker);
for (const c of KC) {
  const k = kCritico(pendioLoukidis(c.ru));
  giudica(`k_c, r_u ${c.ru}, Bishop (superficie cercata)`, k.bishop, c.bishop, TOL.loukidis);
  giudica(`k_c, r_u ${c.ru}, Spencer (stesso cerchio)`, k.spencer, c.spencer, TOL.loukidis);
}
assert.deepEqual(ko, [], "fuori tolleranza: " + ko.join("; "));
console.log("ok fessura e k_c");
