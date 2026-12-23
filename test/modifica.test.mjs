// Passo 2: funzioni pure della modifica per punti (aggiungi, sposta, elimina, vincoli, passo, affioramenti, cronologia).
import assert from "node:assert/strict";
import { linee, arrotonda, sposta, aggiungiSu, aggiungiMeta, elimina, vicino, affioramenti, notaAffioramenti, Cronologia } from "../app/modifica.js";
import { ESEMPI } from "../app/esempi.js";
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const eq = (a, b, m) => { assert.deepEqual(a, b, m); n++; };
const P = (a) => a.map(([x, y]) => ({ x, y }));

{ const p = ESEMPI.scavo.crea(), l = linee(p);
  eq(l.map((x) => x.id), ["profilo", "base:" + p.sezione.strati[0].id, "falda"], "linee: profilo, basi, falda");
  ok(l[0].profilo && !l[1].profilo && l[0].punti === p.sezione.profilo);
  p.sezione.falda.tipo = "assente"; eq(linee(p).length, 2); }

eq([arrotonda(1.2345, 0.1), arrotonda(1.26, 0.5), arrotonda(-0.24, 0.1), arrotonda(3.7, 1), arrotonda(1.23456, 0)], [1.2, 1.5, -0.2, 4, 1.235]);

const base = P([[0, 10], [10, 10], [20, 8], [30, 8]]), o = { profilo: false, passo: 0.1 };
eq(sposta(base, 1, 12.34, 11.26, o)[1], { x: 12.3, y: 11.3 }, "sposta con passo");
eq(sposta(base, 0, 5, 12, o)[0], { x: 0, y: 12 }, "estremo sinistro: solo quota");
eq(sposta(base, 3, 5, 7, o)[3], { x: 30, y: 7 }, "estremo destro: solo quota");
eq(sposta(base, 1, 25, 10, o)[1], { x: 19.9, y: 10 }, "non supera il vicino di destra");
eq(sposta(base, 2, -5, 8, o)[2], { x: 10.1, y: 8 }, "non supera il vicino di sinistra");
eq(sposta(base, 1, 25, 10, { profilo: true, passo: 0.1 })[1], { x: 20, y: 10 }, "profilo: tratto verticale ammesso");
ok(sposta(base, 1, 20, 8, { profilo: true, passo: 0.1 }) === base, "profilo: mai due punti coincidenti");
ok(sposta(base, 1, 10.02, 10.01, o) === base, "nessun cambiamento: stessa spezzata");
ok(sposta(base, 1, 12, 9, o)[2] === base[2] && base[1].x === 10, "gli altri punti e l'originale restano");
eq(sposta(P([[0, 1], [1, 1], [1.05, 1]]), 1, 9, 2, o)[1], { x: 1, y: 2 }, "vicini troppo stretti: si muove solo la quota");

eq(aggiungiSu(base, 1, 15.04, 3, o), { punti: P([[0, 10], [10, 10], [15, 9], [20, 8], [30, 8]]), i: 2 }, "doppio clic: punto sulla linea");
ok(aggiungiSu(base, 0, 0.01, 10, o) === null, "troppo vicino a un punto esistente");
eq(aggiungiSu(P([[0, 5], [0, 0], [9, 0]]), 0, 0.2, 2.04, { profilo: true, passo: 0.1 }).punti[1], { x: 0, y: 2 }, "tratto verticale del profilo");
eq(aggiungiMeta(base), { punti: P([[0, 10], [10, 10], [15, 9], [20, 8], [30, 8]]), i: 2 }, "+ punto: metà del segmento più lungo (quello inclinato)");
eq(aggiungiMeta(P([[0, 0], [2, 0], [20, 5]])).punti[2], { x: 11, y: 2.5 });
ok(aggiungiMeta(P([[0, 0]])) === null);
eq(elimina(base, 1), P([[0, 10], [20, 8], [30, 8]])); ok(elimina(P([[0, 0], [1, 0]]), 0) === null, "non si scende sotto 2 punti");

{ const s = ([x, y]) => [x * 10, -y * 10], pp = P([[0, 0], [10, 0]]);
  eq(vicino(pp, [3, 2], (q) => s([q.x, q.y]), 8, 6), { punto: 0 }); eq(vicino(pp, [50, 4], (q) => s([q.x, q.y]), 8, 6), { segmento: 0 });
  eq(vicino(pp, [50, 40], (q) => s([q.x, q.y]), 8, 6), null); }

{ const p = ESEMPI.scavo.crea(), strato = p.sezione.strati[0];
  p.sezione.profilo = P([[0, 20], [20, 20], [30, 10], [50, 10]]); strato.base = P([[0, 15], [50, 15]]);
  eq(affioramenti(p), [{ strato: 1, da: 25, a: 50 }]);
  eq(notaAffioramenti(p), ["La base dello strato 1 esce dal terreno da x = 25 a x = 50"]);
  strato.base = P([[0, 9], [50, 9]]); eq(affioramenti(p), []);
  strato.base = P([[0, 21], [10, 15], [40, 9], [50, 12]]); eq(affioramenti(p).length, 3, "tre tratti distinti");
  strato.base = P([[0, 20], [20, 20], [30, 10], [50, 10]]); eq(affioramenti(p), [], "base coincidente col terreno: nessuna nota");
  strato.base = null; eq(affioramenti(p), []); }

{ const d = { a: 1, l: [1] }, c = new Cronologia(d, 100);
  ok(!c.puoAnnullare(d) && !c.puoRipetere(d) && c.annulla(d) === null);
  d.a = 2; c.registra(d); c.registra(d); d.l.push(2); c.registra(d);
  let x = c.annulla(d); eq(x, { a: 2, l: [1] }); x.l.push(9); x = c.ripeti({ a: 2, l: [1] }); eq(x, { a: 2, l: [1, 2] }, "le copie non si toccano");
  x = c.annulla(c.annulla(x)); eq(x, { a: 1, l: [1] }); ok(!c.puoAnnullare(x) && c.puoRipetere(x));
  x.a = 7; c.registra(x); ok(!c.puoRipetere(x), "una modifica nuova toglie il Ripeti");
  // modifica non ancora registrata (campo non valido): Annulla torna all'ultimo stato registrato
  eq(c.annulla({ a: NaN, l: [1] }), { a: 7, l: [1] }); eq(c.annulla({ a: 7, l: [1] }, true), { a: 7, l: [1] });
  ok(c.puoAnnullare({ a: NaN, l: [1] }) && !c.puoRipetere({ a: NaN, l: [1] }));
  const e = { k: 0 }, lunga = new Cronologia(e, 100); for (let i = 1; i <= 130; i++) { e.k = i; lunga.registra(e); }
  let y = e, passi = 0; while (lunga.puoAnnullare(y)) { y = lunga.annulla(y); passi++; }
  eq([passi, y.k], [100, 30], "100 passi"); }
console.log("ok modifica:", n, "controlli");
