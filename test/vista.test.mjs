// Passo 3: funzioni pure di vista (zoom, spostamento), aggancio, traslazione della linea e linea nuova.
import assert from "node:assert/strict";
import { zoom, sposta, ZOOM_MAX } from "../app/vista.js";
import { aggancia, trasla, inCoda, aggiungiSu } from "../app/modifica.js";
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const eq = (a, b, m) => { assert.deepEqual(a, b, m); n++; };
const P = (a) => a.map(([x, y]) => ({ x, y }));

const piena = { x: 0, y: -100, w: 100, h: 50 };
const v = zoom(null, piena, 2, [50, -75]);
eq(v, { x: 25, y: -87.5, w: 50, h: 25 }, "ingrandisce attorno al punto");
eq(zoom(null, piena, 4, [0, -100]), { x: 0, y: -100, w: 25, h: 12.5 }, "il punto sotto il cursore resta fermo");
ok(zoom(v, piena, 0.5, [50, -75]) === null && zoom(null, piena, 0.5, [0, 0]) === null, "non si rimpicciolisce oltre tutta la sezione");
eq(piena.w / zoom(v, piena, 1000, [50, -75]).w, ZOOM_MAX); eq(ZOOM_MAX, 20);
eq(sposta(v, piena, 10, -5), { x: 35, y: -92.5, w: 50, h: 25 });
eq(sposta(v, piena, 1000, 1000), { x: 50, y: -75, w: 50, h: 25 }, "non esce dalla sezione");
ok(sposta(null, piena, 5, 5) === null);

const s = (q) => [q.x * 10, -q.y * 10]; // 10 px per metro
const linee = [{ id: "profilo", punti: P([[0, 10], [10, 10], [20, 0]]) }, { id: "falda", punti: P([[0, 5], [20, 5]]) }];
eq(aggancia([100.3, -95], linee, "base:1", s, 8), { x: 10, y: 10 }, "prima i punti");
eq(aggancia([40, -52], linee, "base:1", s, 8), { x: 4, y: 5 }, "poi le linee");
eq(aggancia([50, -53], linee, "base:1", s, 8), { x: 5, y: 5 });
ok(aggancia([50, -53], linee, "falda", s, 8) === null, "mai sulla linea che si sta modificando");
ok(aggancia([50, -70], linee, "base:1", s, 8) === null);

const l = P([[0, 5], [10, 6]]);
eq(trasla(l, 1.26, 0.5), P([[0, 6.5], [10, 7.5]]), "solo le quote, tutte uguali");
ok(trasla(l, 0.02, 0.1) === l && trasla(l, 0, 0) === l);
eq(inCoda([], 0.04, 3.06, { passo: 0.1 }), P([[0, 3.1]]));
eq(inCoda(P([[0, 3]]), 5, 2, { passo: 0.1 }), P([[0, 3], [5, 2]]));
ok(inCoda(P([[5, 3]]), 5, 2, { passo: 0.1 }) === null && inCoda(P([[5, 3]]), 4, 2, { passo: 0.1 }) === null, "x crescente");
eq(inCoda([], 1.2345, 2.3456, { esatto: true }), P([[1.235, 2.346]]));

eq(aggiungiSu(l, 0, 3.33, 9, { passo: 1, esatto: true }).punti[1], { x: 3.33, y: 9 }, "aggancio: il punto aggiunto va sul bersaglio");
ok(aggiungiSu(l, 0, 12, 9, { passo: 0.1, esatto: true }) === null);
console.log("ok vista:", n, "controlli");
