// Funzioni dell'interfaccia senza browser: punti incollati, DXF, avvio rapido, file, CSV, richieste di calcolo.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { leggiPunti, orienta, scriviPunti, leggiDxf, avvioRapido } from "../modello/importa.js";
import { serializza, deserializza, normalizza, nuovoDocumento } from "../modello/file.js";
import { validaProgetto } from "../modello/progetto.js";
import { csvConci } from "../modello/csv.js";
import { esegui, faldaTraslata } from "../app/calcoli.js";
import { ESEMPI } from "../app/esempi.js";
import { raggruppaAvvisi } from "../app/avvisi.js";
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const eq = (a, b, m) => { assert.deepEqual(a, b, m); n++; };
const P = (a) => a.map(([x, y]) => ({ x, y }));

// Avvisi del quadro: ogni testo una volta sola, con le condizioni a cui si riferisce
{ const g = raggruppaAvvisi([{ condizione: "statica", nome: "Statica", avvisi: ["A", "B"] }, { condizione: "SLV", nome: "Sismica SLV", avvisi: ["B", "C", "B"] }, { condizione: "SLD", nome: "Sismica SLD" }]);
  eq(g.elenco, [{ n: 1, testo: "A", condizioni: ["Statica"] }, { n: 2, testo: "B", condizioni: ["Statica", "Sismica SLV"] }, { n: 3, testo: "C", condizioni: ["Sismica SLV"] }]);
  eq(g.rimandi, { statica: [1, 2], SLV: [2, 3], SLD: [] }); }

// Punti incollati
for (const t of ["0;10\n5,5;8", "0\t10\n5,5\t8", "0 10\n5.5 8", "0,10\n5.5,8", "\uFEFFx;y\r\n0; 10\r\n\r\n5,5; 8\r\n"]) eq(leggiPunti(t).punti, P([[0, 10], [5.5, 8]]), JSON.stringify(t));
ok(leggiPunti("x;y\n0;1").note.length === 1, "intestazione dichiarata");
for (const t of ["0;1\na;b", "0;1;2", "1,5,2", "0;1\n3;", "0;1.000,5", "0;1\nInfinity;2"]) ok(leggiPunti(t).errori.length === 1, "errore: " + t);
eq(leggiPunti(scriviPunti(P([[0, 1.25], [-2, 3]]))).punti, P([[0, 1.25], [-2, 3]]));
ok(orienta(P([[9, 0], [0, 1]])).punti[0].x === 0 && orienta(P([[9, 0], [0, 1]])).nota, "ordine invertito e dichiarato");
ok(orienta(P([[0, 0], [5, 1], [3, 1]])).errore, "spezzata che torna indietro");

// DXF
const dxf = (...e) => ["0", "SECTION", "2", "ENTITIES", ...e, "0", "ENDSEC", "0", "EOF"].join("\n");
const linea = (s, a, b, c, d) => ["0", "LINE", "8", s, "10", a, "20", b, "11", c, "21", d].map(String);
let r = leggiDxf(dxf(...linea("A", 10, 1, 20, 0), ...linea("A", 0, 2, 10, 1), ...linea("B", 0, 0, 1, 0)));
ok(r.spezzate.length === 2 && r.spezzate[0].punti.length === 3 && !r.spezzate[0].chiusa, "LINE concatenate per layer");
r = leggiDxf(dxf("0", "POLYLINE", "8", "P", "70", "0", "0", "VERTEX", "10", "0", "20", "5", "0", "VERTEX", "10", "4", "20", "3", "42", "0.5", "0", "SEQEND", "0", "TEXT", "8", "P"));
eq(r.spezzate[0].punti, P([[0, 5], [4, 3]])); ok(r.note.some((t) => t.includes("Archi")) && r.note.some((t) => t.includes("TEXT")), "archi ed entità non lette dichiarati");
eq(leggiDxf(dxf("0", "LWPOLYLINE", "8", "P", "70", "1", "10", "1", "20", "2", "10", "3", "20", "4", "210", "0", "220", "0", "230", "-1")).spezzate[0].punti, P([[-1, 2], [-3, 4]]), "normale verso −z");
assert.throws(() => leggiDxf("AutoCAD Binary DXF\r\n"), /binario/); n++;
assert.throws(() => leggiDxf("ciao\nmondo"), /non riconosciuto/); n++;
assert.throws(() => leggiDxf(dxf()), /Nessuna linea/); n++;
assert.throws(() => leggiDxf(dxf("0", "LINE", "8", "A", "10", "x", "20", "0", "11", "1", "21", "1")), /non numerica/); n++;

// Avvio rapido
const g = avvioRapido({ H: 10, inclinazione: 45, profondita: [2, 5], faldaMonte: 4, faldaValle: 1 });
eq(g.profilo, P([[0, 10], [20, 10], [30, 0], [50, 0]])); eq(g.basi.map((b) => b[0].y), [8, 5]); eq(g.falda, P([[0, 6], [20, 6], [30, -1], [50, -1]]));
ok(avvioRapido({ H: 5, inclinazione: 90, faldaMonte: 1, faldaValle: 1 }).falda.every((q, i, a) => !i || q.x > a[i - 1].x), "parete verticale: falda senza tratti verticali");
for (const x of [{ H: 0, inclinazione: 30 }, { H: 5, inclinazione: null }, { H: 5, inclinazione: 30, profondita: [3, 2] }, { H: 5, inclinazione: 30, faldaMonte: 1 }]) { assert.throws(() => avvioRapido(x)); n++; }

// File: andata e ritorno, solo ingressi, dati estranei scartati
for (const [k, e] of Object.entries(ESEMPI)) {
  const p = e.crea(); eq(deserializza(serializza(p)), normalizza(p), k); ok(!validaProgetto(p).errori.length, k + ": " + validaProgetto(p).errori);
  ok(p.nome.startsWith("Esempio simulato"), "esempio dichiarato simulato");
}
const sporco = normalizza({ formato: "slopesite", opera: "x", sezione: { profilo: "no", strati: [{ gamma: "18", phi: NaN, retino_carg: "zzz" }] }, superficie: { opzioni: { spessoreMin: null, zonaIngresso: { x1: null, x2: null } } }, risultati: 1 });
ok(sporco.opera === null && sporco.sezione.profilo.length === 0 && sporco.sezione.strati[0].gamma === null && sporco.sezione.strati[0].retino_carg === null && !("risultati" in sporco), "campi estranei o di tipo errato scartati");
eq(sporco.superficie.opzioni, {}, "vincoli vuoti tolti: vale lo spessore minimo dichiarato");
assert.throws(() => deserializza("{"), /JSON/); n++;
assert.throws(() => deserializza('{"formato":"slopesite","versione":2}'), /Versione/); n++;
ok(Object.values(nuovoDocumento().sezione).every((v) => v === null || Array.isArray(v) || v.tipo === "assente"), "documento nuovo senza valori");

// Richieste di calcolo, falda traslata, CSV
const prof = P([[0, 20], [20, 20], [40, 10], [60, 10]]), f = faldaTraslata(prof, P([[0, 17], [60, 5]]), 5);
ok(f.every((q) => q.y <= (q.x <= 20 ? 20 : q.x <= 40 ? 30 - q.x / 2 : 10) + 1e-9) && f[0].y === 20, "falda traslata limitata al piano campagna");
const p = ESEMPI.scavo.crea(); let avanzamenti = 0;
const q = esegui({ tipo: "quadro", progetto: p }, () => avanzamenti++);
ok(q.quadro.length === 4 && q.quadro[0].fs > 0 && q.kc.kc > 0 && avanzamenti > 10, "quadro con avanzamento");
const csv = csvConci(q.quadro[0], () => "=cmd");
ok(csv.split("\r\n").length === 53 && csv.includes(";'=cmd;") && !/;\d+\.\d+;/.test(csv), "CSV: virgola decimale, formule neutralizzate");
const troppi = ESEMPI.scavo.crea(); troppi.sezione.sovraccarichi = Array.from({ length: 7 }, (_, i) => ({ x1: i, x2: i + 0.5, q: 5, tipo: "Q", psi2: 0.3 }));
ok(esegui({ tipo: "quadro", progetto: troppi }).quadro[0].errori[0].startsWith("Troppi sovraccarichi"), "eccezione del motore mostrata come errore");

// Pagina: politica dei contenuti, nessuna risorsa esterna, versione unica
const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
ok(html.includes("default-src 'none'") && html.includes("worker-src 'self'") && !/(src|href)="https?:(?!\/\/github\.com)/.test(html), "CSP e risorse locali");
const { VERSIONE_APP } = await import("../app/stampa.js");
ok(html.includes("versione " + VERSIONE_APP), "versione in pagina");
console.log("ok interfaccia:", n, "controlli");
