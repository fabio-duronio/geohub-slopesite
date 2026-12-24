// Casi ACADS: esito solo dove due manuali di verifica concordano su Bishop; file di progetto uguali ai dati dei test e
// riaperti come fa l'app. Per riscrivere i file: node test/acads.test.mjs --scrivi
import assert from "node:assert/strict";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { ACADS, conEsito, fileCaso, nomeCaso } from "./dati/casi-acads.mjs";
import { deserializza } from "../modello/file.js";
import { calcolaCondizione } from "../moduli/verifica.js";
import { fsCaso } from "./supporto/aiuti.mjs";
import { TOL, entro } from "./tolleranze.mjs";

const cartella = new URL("../docs/casi-prova/", import.meta.url), ko = [], p = (v, r) => ((v / r - 1) * 100).toFixed(2) + " %";
assert.deepEqual(ACADS.filter(conEsito).map((c) => c.sigla), ["1(c)", "1(d)", "2(a)", "2(b)"], "casi con esito secondo la regola");
for (const c of ACADS) {
  const v = fsCaso(c), giudicato = conEsito(c), bene = !giudicato || (entro(v, c.A, TOL.acads) && entro(v, c.B, TOL.acads));
  console.log(`  ${giudicato ? (bene ? "ok" : "NO") : "··"} ACADS ${c.sigla} ${(c.metodo ?? "bishop").padEnd(8)} ${v.toFixed(4)}  A ${c.A === null ? "—" : c.A + " " + p(v, c.A)}  B ${c.B} ${p(v, c.B)}${giudicato ? "" : "  (informativo)"}`);
  if (!bene) ko.push("ACADS " + c.sigla);
  const f = new URL(nomeCaso(c), cartella);
  if (process.argv.includes("--scrivi")) writeFileSync(f, fileCaso(c));
  assert.equal(readFileSync(f, "utf8"), fileCaso(c), nomeCaso(c) + " diverso dai dati del test");
  const r = calcolaCondizione(deserializza(readFileSync(f, "utf8")), c.kh ? "SLD" : "statica");
  assert.deepEqual(r.errori, [], nomeCaso(c));
  if (!c.kh) assert.ok(entro(r.fs, v, 1e-9), `${nomeCaso(c)}: FS ${r.fs} all'apertura, ${v} nel test`);
  else { assert.ok(entro(r.sisma.kh, c.kh, 1e-9) && r.fs < v, "1(d): stesso k_h, FS più basso per k_v"); console.log(`     all'apertura in SLD: FS ${r.fs.toFixed(4)} con k_v ±${r.sisma.kv}`); }
}
assert.deepEqual(readdirSync(cartella).filter((f) => f.endsWith(".json")).sort(), ACADS.map(nomeCaso).sort(), "file in docs/casi-prova");
assert.deepEqual(ko, [], "fuori tolleranza: " + ko.join("; "));
console.log("ok casi ACADS:", ACADS.filter(conEsito).length, "con esito,", ACADS.filter((c) => !conEsito(c)).length, "informativi;", ACADS.length, "file di progetto");
