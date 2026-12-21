// Casi pubblicati: ACADS 1(a), 1(c), 1(d) con ricerca della critica; Fredlund e Krahn (1977) sulla superficie assegnata.
import assert from "node:assert/strict";
import { ACADS_1A, ACADS_1C, ACADS_1D, FK } from "./dati/casi-pubblicati.mjs";
import { critica, fs } from "./supporto/aiuti.mjs";
import { TOL, entro } from "./tolleranze.mjs";
let n = 0, incerti = 0; const ko = [];
const riga = (nome, v, rif, tol) => {
  n++; const d = v === null ? null : (v / rif - 1) * 100, bene = v !== null && entro(v, rif, tol);
  console.log(`  ${bene ? "ok" : "NO"} ${nome.padEnd(34)} ${v?.toFixed(3)}  rif. ${rif.toFixed(3)}  ${d?.toFixed(2)} %`);
  if (!bene) ko.push(nome);
};
for (const [nome, c] of [["ACADS 1(a)", ACADS_1A], ["ACADS 1(c)", ACADS_1C], ["ACADS 1(d)", ACADS_1D]]) {
  const r = critica(c.sezione, { kh: c.kh ?? 0 });
  riga(nome + " Bishop, critica", r.critica.fs, c.fs, TOL.acads);
  if (c.fsBishopMedio) riga(nome + " Bishop, media Bishop", r.critica.fs, c.fsBishopMedio, TOL.acads);
  const s = r.critica.sup;
  riga(nome + " Spencer, stessa superf.", fs(c.sezione, { tipo: "cerchio", xc: r.z.k * s.xc, yc: s.yc, R: s.R }, "spencer", { kh: c.kh ?? 0 }).fs, c.fs, TOL.acads);
}
for (const c of FK.filter((x) => x.incerto)) {
  const [a, b] = c.sezioni.map((q) => fs(q, c.sup, "spencer").fs), bene = Math.min(a, b) <= c.spencer && c.spencer <= Math.max(a, b);
  console.log(`  ${bene ? "ok" : "NO"} Fredlund e Krahn, caso ${c.caso}, spencer: rif. ${c.spencer} tra ${b?.toFixed(3)} e ${a?.toFixed(3)} (spessore 1 e 0,1 ft) — non concludente`);
  if (!bene) ko.push("caso " + c.caso);
  incerti++;
}
for (const c of FK.filter((x) => !x.incerto)) for (const m of ["fellenius", "bishop", "spencer"]) if (c[m]) riga(`Fredlund e Krahn, caso ${c.caso}, ${m}`, fs(c.sezione, c.sup, m).fs, c[m], TOL.fredlundKrahn);
assert.deepEqual(ko, [], "fuori tolleranza: " + ko.join("; "));
console.log("ok casi pubblicati:", n, "confronti entro ±2 %;", incerti, "non concludenti (strato debole)");
