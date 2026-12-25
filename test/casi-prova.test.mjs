// File di progetto della validazione: uguali ai dati dei test, riaperti e ricalcolati come fa l'app; tabella di LEGGIMI.md.
// Per riscriverli: node test/casi-prova.test.mjs --scrivi
import assert from "node:assert/strict";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { FILE_PROVA, valoreFile } from "./dati/file-prova.mjs";
import { deserializza } from "../modello/file.js";
import { calcolaCondizione } from "../moduli/verifica.js";
const cartella = new URL("../docs/casi-prova/", import.meta.url), scrivi = process.argv.includes("--scrivi"), it = (v, d = 3) => v.toFixed(d).replace(".", ",").replace("-", "−");
const NOMI = { bishop: "Bishop", spencer: "Spencer", indefinito: "Pendio indefinito" }, righe = [];
/** Parametri dei terreni letti dal progetto, dove il caso non ha una descrizione propria. */
const parametri = (p) => p.sezione.strati.map((t) => (t.resistenza === "totali" ? `c_u ${it(t.cu, 1)}` : `c′ ${it(t.c, 1)}, φ′ ${it(t.phi, 1)}°`) + `, γ ${it(t.gamma, 1)}, γsat ${it(t.gammaSat, 1)}`).join(" / ") +
  (p.pendioIndefinito ? `; β ${it(p.pendioIndefinito.beta, 1)}°, z ${it(p.pendioIndefinito.z, 2)} m, h_w ${it(p.pendioIndefinito.hw, 2)} m` : "") + (p.sezione.acquaLibera ? `; acqua libera a ${it(p.sezione.acquaLibera.quota, 1)} m` : "") + (p.sezione.falda.tipo === "linea" ? "; linea piezometrica" : "");
for (const c of FILE_PROVA) {
  const f = new URL(c.file, cartella);
  if (scrivi) writeFileSync(f, c.testo);
  assert.equal(readFileSync(f, "utf8"), c.testo, c.file + " diverso dai dati del test");
  const p = deserializza(readFileSync(f, "utf8"));
  let v, atteso, esito, metodo, dati, nome, scarto = "—";
  if (c.acads) {
    const a = c.acads, r = calcolaCondizione(p, a.kh ? "SLD" : "statica"); assert.deepEqual(r.errori, [], c.file);
    v = r.fs; metodo = NOMI[a.metodo ?? "bishop"]; dati = a.dati ?? ""; nome = a.sigla + ", " + a.nome;
    atteso = a.A === null ? it(a.B) : it(a.A) + " / " + it(a.B);
    esito = a.kh ? "superato con k_v = 0 (FS 1,013); all'apertura k_v = ±0,075" : c.conEsito ? "superato" : "informativo: " + a.motivo;
    if (c.conEsito && !a.kh) assert.ok([a.A, a.B].every((x) => Math.abs(v / x - 1) <= 0.02), c.file);
  } else {
    const r = valoreFile(c, p); assert.deepEqual(r.errori, [], c.file); v = r.v;
    const s = v / c.atteso - 1, bene = Math.abs(s) <= c.tol; if (!c.informativo) assert.ok(bene, `${c.file}: ${v} contro ${c.atteso}`);
    metodo = NOMI[c.metodo] + (c.kc ? ", k_c" : ""); atteso = it(c.atteso, c.gruppo === "Forma chiusa" ? 4 : 3); scarto = it(Math.abs(s) < 5e-5 ? 0 : 100 * s, 2) + " %"; nome = c.nome; dati = c.dati;
    esito = c.informativo ? "informativo: " + c.informativo : "superato (±" + String(+(100 * c.tol).toPrecision(2)).replace(".", ",") + " %)";
  }
  righe.push(`| [${c.file.replace(".slopesite.json", "")}](${c.file}) | ${c.gruppo} | ${nome} | ${dati || parametri(p)} | ${metodo} | ${atteso} | ${it(v, c.gruppo === "Forma chiusa" ? 4 : 3)} | ${scarto} | ${esito} |`);
}
assert.deepEqual(readdirSync(cartella).filter((f) => f.endsWith(".json")).sort(), FILE_PROVA.map((c) => c.file).sort(), "file in docs/casi-prova");
const doc = new URL("LEGGIMI.md", cartella), A = "<!-- tabella generata -->", Z = "<!-- fine tabella -->", t = readFileSync(doc, "utf8"), [prima, resto] = t.split(A), dopo = resto?.split(Z)[1];
assert.ok(dopo !== undefined, "LEGGIMI.md: segni della tabella");
const nuovo = prima + A + "\n| File | Fonte | Caso | Parametri chiave | Metodo | Atteso | SlopeSite | Scarto | Esito |\n|---|---|---|---|---|---|---|---|---|\n" + righe.join("\n") + "\n" + Z + dopo;
if (scrivi) writeFileSync(doc, nuovo); else assert.equal(t, nuovo, "LEGGIMI.md non aggiornato: node test/casi-prova.test.mjs --scrivi");
console.log("ok casi prova:", FILE_PROVA.length, "file riaperti e ricalcolati");
