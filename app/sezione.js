// GeoHub-SlopeSite — disegno SVG della sezione in scala uguale sui due assi: strati con retini CARG, falda, acqua,
// sovraccarichi, fessura, superfici di scorrimento, conci e forze del concio scelto.
// Copyright (C) 2026 Fabio Duronio — AGPL-3.0 con i termini aggiuntivi del file NOTICE.
// Retini: Simbologia / Dati cartografici: ISPRA – Servizio Geologico d'Italia, Progetto CARG. Licenza CC BY 4.0.
import { svg, num } from "./dom.js";
import { RETINI, retinoStrato } from "../modello/retini.js";
import { coloreRetino } from "../modello/genesi.js";
import { SVG, VIEWBOX } from "./retini-svg.js";
import { yAt, incontri } from "../moduli/geometria.js";

export const CLASSI_FS = Object.freeze([
  { max: 1, colore: "#b2182b", nome: "FS < 1,0" }, { max: 1.1, colore: "#e6711c", nome: "1,0 – 1,1" },
  { max: 1.3, colore: "#c9a100", nome: "1,1 – 1,3" }, { max: 1.5, colore: "#6a9f2a", nome: "1,3 – 1,5" },
  { max: Infinity, colore: "#2166ac", nome: "≥ 1,5" }]);
export const coloreFs = (fs) => CLASSI_FS.find((c) => fs < c.max).colore;

const valida = (pp) => Array.isArray(pp) && pp.length >= 2 && pp.every((q, i) => Number.isFinite(q.x) && Number.isFinite(q.y) && (!i || q.x >= pp[i - 1].x));

/** Piastrella del retino CARG come <pattern>; u = unità del disegno per millimetro di retino. */
function motivo(id, retino, colore, u) {
  const r = RETINI[retino];
  if (r.svg) {
    const s = SVG[r.svg], sc = r.larghezza / VIEWBOX[0], w = r.larghezza, h = r.passo_y ?? VIEWBOX[1] * sc;
    const g = svg("g", { transform: `scale(${sc})`, fill: colore }, ...s.percorsi.map((d) => svg("path", { d })),
      ...s.rettangoli.map(([x, y, width, height]) => svg("rect", { x, y, width, height })));
    return svg("pattern", { id, patternUnits: "userSpaceOnUse", width: w, height: h, patternTransform: `scale(${u})` }, g);
  }
  const w = r.righe[0].i, h = r.d, segni = [];
  for (const riga of r.righe) for (const mk of riga.marcatori) {
    const x0 = riga.along + mk.x, y0 = riga.off + mk.y;
    for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) {
      const x = ((x0 % w) + w) % w + dx, y = ((y0 % h) + h) % h + dy;
      if (mk.f === "rett") segni.push(svg("rect", { x: x - mk.w / 2, y: y - mk.h / 2, width: mk.w, height: mk.h, fill: colore }));
      else segni.push(svg("circle", { cx: x, cy: y, r: mk.w / 2, ...(mk.f === "pieno" ? { fill: colore } : { fill: "none", stroke: colore, "stroke-width": 0.12 }) }));
    }
  }
  return svg("pattern", { id, patternUnits: "userSpaceOnUse", width: w, height: h, patternTransform: `scale(${u})` }, ...segni);
}

/** Legenda degli strati: campione del retino e nome. */
export function legendaStrati(p, prefisso) {
  return p.sezione.strati.map((t, i) => {
    const { retino, motivo: perche, origine } = retinoStrato(t), { colore, mancante } = coloreRetino(retino?.id, t.genesi), id = `${prefisso}-leg${i}`;
    const s = svg("svg", { width: 40, height: 20, viewBox: "0 0 40 20", class: "campione", "aria-hidden": "true" });
    if (retino) s.append(svg("defs", {}, motivo(id, retino.id, colore, 4)));
    s.append(svg("rect", { x: 0.5, y: 0.5, width: 39, height: 19, fill: "#fff" }),
      svg("rect", { x: 0.5, y: 0.5, width: 39, height: 19, fill: retino ? `url(#${id})` : "none", stroke: "#000" }));
    const testo = `${i + 1}. ${t.nome || t.natura || "terreno " + t.id}` + (retino ? ` – retino CARG: ${retino.nome}${origine === "scelto" ? " (scelto)" : ""}` : perche ? " – retino non riconosciuto" : "") +
      (mancante ? " (in nero: colore per la genesi non presente nella libreria)" : "");
    return { campione: s, testo };
  });
}

/** Area dello strato j: tra il tetto (profilo e basi soprastanti) e la sua base. */
function areaStrato(p, j, xs, fondo) {
  const { profilo, strati } = p.sezione, sopra = [], sotto = [];
  for (const x of xs) for (const lato of [-1, 1]) {
    let tetto = yAt(profilo, x, lato);
    for (let k = 0; k < j; k++) if (valida(strati[k].base)) tetto = Math.min(tetto, yAt(strati[k].base, x) ?? tetto);
    tetto = Math.max(tetto, fondo);
    const base = valida(strati[j].base) ? yAt(strati[j].base, x) ?? fondo : fondo;
    sopra.push([x, tetto]); sotto.push([x, Math.min(tetto, Math.max(fondo, base))]);
  }
  return [...sopra, ...sotto.reverse()];
}

/** Punti della superficie tra ingresso (o fessura) e uscita, da sinistra a destra. */
function percorsoSuperficie(s, profilo, taglio) {
  const a = Math.min(s.xIngresso, s.xUscita), b = Math.max(s.xIngresso, s.xUscita);
  const monte = taglio ? taglio.x : null;
  const x1 = monte !== null && s.xIngresso < s.xUscita ? monte : a, x2 = monte !== null && s.xIngresso > s.xUscita ? monte : b;
  if (s.tipo === "cerchio") {
    const y = (x) => s.yc - Math.sqrt(Math.max(0, s.R * s.R - (x - s.xc) ** 2));
    return `M${x1} ${-y(x1)}A${s.R} ${s.R} 0 0 0 ${x2} ${-y(x2)}`;
  }
  const pp = [{ x: x1, y: yAt(s.punti, x1) }, ...s.punti.filter((q) => q.x > x1 && q.x < x2), { x: x2, y: yAt(s.punti, x2) }];
  return "M" + pp.map((q) => `${q.x} ${-(q.y ?? yAt(profilo, q.x))}`).join("L");
}

/**
 * opz: { prefisso, superfici: [{ superficie, classe, colore, dati, taglio }], conci, concio (indice), titolo }
 * Restituisce l'elemento <svg>, oppure null se il profilo non è disegnabile.
 */
export function disegnaSezione(p, opz = {}) {
  const sez = p.sezione, profilo = sez.profilo, prefisso = opz.prefisso ?? "v";
  if (!valida(profilo) || profilo.at(-1).x - profilo[0].x <= 0) return null;
  const xmin = profilo[0].x, xmax = profilo.at(-1).x, L = xmax - xmin;
  const basi = sez.strati.map((t) => t.base).filter(valida);
  const yy = [...profilo.map((q) => q.y), ...basi.flat().map((q) => q.y)];
  const superfici = opz.superfici ?? [];
  // fondo del disegno: sotto le basi e le superfici mostrate
  for (const { superficie: s } of superfici) {
    if (s.tipo === "cerchio") { const x = Math.min(Math.max(s.xc, Math.min(s.xIngresso, s.xUscita)), Math.max(s.xIngresso, s.xUscita)); yy.push(s.yc - Math.sqrt(Math.max(0, s.R * s.R - (x - s.xc) ** 2))); }
    else yy.push(...s.punti.map((q) => q.y));
  }
  const carichi = sez.sovraccarichi.filter((q) => Number.isFinite(q.x1) && Number.isFinite(q.x2));
  const quota = sez.acquaLibera?.quota;
  const ymax = Math.max(...profilo.map((q) => q.y), Number.isFinite(quota) ? quota : -Infinity);
  const ymin = Math.min(...yy);
  const fondo = ymin - Math.max(0.12 * (ymax - ymin), 0.04 * L), alto = ymax + 0.09 * L;
  const u = L / 260, corpo = L / 70;
  const x0 = xmin - 0.08 * L, larghezza = L * 1.1, altezza = alto - fondo + 2.5 * corpo;
  const radice = svg("svg", { viewBox: `${x0} ${-alto} ${larghezza} ${altezza}`, class: "sezione", role: "img", "aria-label": opz.titolo ?? "Sezione del pendio" });
  const defs = svg("defs"), linea = (d, a) => svg("path", { d, fill: "none", "vector-effect": "non-scaling-stroke", ...a });
  const poli = (pp) => "M" + pp.map(([x, y]) => `${x} ${-y}`).join("L");
  const scritta = (x, y, t, a = {}) => svg("text", { x, y: -y, "font-size": corpo, fill: "#1d2a24", ...a }, t);
  radice.append(defs);
  // strati
  const xs = [...new Set([...profilo.map((q) => q.x), ...basi.flat().map((q) => q.x), ...basi.flatMap((b) => incontri(b, profilo)),
    ...basi.flatMap((b, i) => basi.slice(0, i).flatMap((c) => incontri(b, c)))])].filter((x) => x >= xmin && x <= xmax).sort((a, b) => a - b);
  sez.strati.forEach((t, j) => {
    const pp = areaStrato(p, j, xs, fondo), { retino } = retinoStrato(t), id = `${prefisso}-s${j}`, d = poli(pp) + "Z";
    radice.append(svg("path", { d, fill: "#fff", class: "strato" }));
    if (retino) { defs.append(motivo(id, retino.id, coloreRetino(retino.id, t.genesi).colore, u)); radice.append(svg("path", { d, fill: `url(#${id})`, "fill-opacity": 0.75 })); }
    radice.append(linea(d, { stroke: "#444", "stroke-width": 0.8 }));
  });
  if (!sez.strati.length) radice.append(linea(poli(profilo.map((q) => [q.x, q.y])), { stroke: "#444" }));
  // acqua libera
  if (Number.isFinite(quota)) {
    const pelo = [{ x: xmin, y: quota }, { x: xmax, y: quota }];
    const xx = [...new Set([...profilo.map((q) => q.x), ...incontri(pelo, profilo)])].sort((a, b) => a - b);
    const sopra = [], sotto = [];
    for (const x of xx) for (const lato of [-1, 1]) { const y = yAt(profilo, x, lato); sopra.push([x, Math.max(y, quota)]); sotto.push([x, y]); }
    radice.append(svg("path", { d: poli([...sopra, ...sotto.reverse()]) + "Z", fill: "#6ab7e8", "fill-opacity": 0.35, class: "acqua" }));
  }
  radice.append(linea(poli(profilo.map((q) => [q.x, q.y])), { stroke: "#000", "stroke-width": 1.8 }));
  // falda
  if (sez.falda.tipo === "linea" && valida(sez.falda.linea)) {
    radice.append(linea(poli(sez.falda.linea.map((q) => [q.x, q.y])), { stroke: "#0b6fb8", "stroke-width": 1.8, "stroke-dasharray": "8 5", class: "falda" }));
    const q = sez.falda.linea[0]; radice.append(scritta(Math.max(xmin, q.x) + 0.01 * L, q.y + 0.4 * corpo, "▽ falda", { fill: "#0b6fb8" }));
  }
  // sovraccarichi
  for (const c of carichi) {
    const a = Math.max(xmin, Math.min(c.x1, c.x2)), b = Math.min(xmax, Math.max(c.x1, c.x2)), h = 0.045 * L;
    if (b <= a) continue;
    const n = Math.max(2, Math.round((b - a) / (0.03 * L)) + 1);
    for (let i = 0; i < n; i++) {
      const x = a + (b - a) * i / (n - 1), y = yAt(profilo, x), k = 0.008 * L;
      radice.append(linea(`M${x} ${-(y + h)}L${x} ${-y}M${x - k / 2} ${-(y + k)}L${x} ${-y}L${x + k / 2} ${-(y + k)}`, { stroke: "#6d2e8c", "stroke-width": 1.2 }));
    }
    radice.append(scritta((a + b) / 2, yAt(profilo, (a + b) / 2) + h + 0.4 * corpo, `${c.tipo ?? "?"} = ${num(c.q, 1)} kPa`, { "text-anchor": "middle", fill: "#6d2e8c" }));
  }
  // conci della superficie scelta
  const conci = opz.conci ?? [];
  conci.forEach((c, i) => {
    const sx = Math.min(c.xMonte, c.xValle), dx = Math.max(c.xMonte, c.xValle);
    const s = opz.superficieConci;
    const base = (x) => (s.tipo === "cerchio" ? s.yc - Math.sqrt(Math.max(0, s.R * s.R - (x - s.xc) ** 2)) : yAt(s.punti, x));
    const d = poli([[sx, base(sx)], [sx, yAt(profilo, sx, 1)], [dx, yAt(profilo, dx, -1)], [dx, base(dx)]]) + "Z";
    const e = linea(d, { stroke: "#555", "stroke-width": i === opz.concio ? 2.5 : 0.6, class: "concio", "data-concio": i });
    e.setAttribute("fill", i === opz.concio ? "#ffe08a" : "transparent"); e.setAttribute("fill-opacity", 0.55);
    radice.append(e);
  });
  // superfici: le prime nell'elenco restano sopra
  for (const v of [...superfici].reverse()) {
    const s = v.superficie, d = percorsoSuperficie(s, profilo, v.taglio);
    const attr = { stroke: v.colore, "stroke-width": v.spessore ?? 1.2, class: v.classe, "stroke-dasharray": v.tratteggio };
    for (const [k, x] of Object.entries(v.dati ?? {})) attr["data-" + k] = x;
    radice.append(linea(d, attr));
    if (v.taglio) radice.append(linea(`M${v.taglio.x} ${-v.taglio.yBase}L${v.taglio.x} ${-yAt(profilo, v.taglio.x)}`, { stroke: v.colore, "stroke-width": 1.8, class: "fessura" }));
    if (v.centro && s.tipo === "cerchio" && s.yc < alto && s.xc > x0 && s.xc < x0 + larghezza) {
      const k = 0.008 * L; radice.append(linea(`M${s.xc - k} ${-s.yc}h${2 * k}M${s.xc} ${-s.yc - k}v${2 * k}`, { stroke: v.colore, "stroke-width": 1.5 }));
    }
  }
  // forze sul concio scelto: frecce in scala con il peso
  const c = conci[opz.concio];
  if (c) {
    const xm = c.x, yb = c.yBase, yc = yb + c.h / 2, scala = 0.12 * L / Math.max(c.W, Math.abs(c.V), c.Tresistente, Math.abs(c.Nefficace), 1);
    const freccia = (x, y, fx, fy, colore, nome) => {
      const X = x + fx * scala, Y = y + fy * scala, m = Math.hypot(X - x, Y - y);
      if (m < 1e-6) return;
      const ux = (X - x) / m, uy = (Y - y) / m, k = 0.012 * L;
      radice.append(linea(`M${x} ${-y}L${X} ${-Y}M${X - k * ux - k * 0.5 * uy} ${-(Y - k * uy + k * 0.5 * ux)}L${X} ${-Y}L${X - k * ux + k * 0.5 * uy} ${-(Y - k * uy - k * 0.5 * ux)}`, { stroke: colore, "stroke-width": 2, class: "forza" }),
        scritta(X + 0.004 * L, Y, nome, { fill: colore, "font-weight": 700 }));
    };
    const s = opz.superficieConci, monteSinistra = s.xIngresso < s.xUscita;
    const sin = Math.sin(c.alfa * Math.PI / 180) * (monteSinistra ? 1 : -1), cos = Math.cos(c.alfa * Math.PI / 180);
    freccia(xm, yc, 0, -c.V, "#000", "V");
    if (Math.abs(c.H) > 1e-9) freccia(xm, yc, c.H * (monteSinistra ? 1 : -1), 0, "#6d2e8c", "H");
    freccia(xm, yb, sin * Math.max(0, c.Nefficace), cos * Math.max(0, c.Nefficace), "#0a7d55", "N′");
    freccia(xm, yb, -cos * c.Tresistente * (monteSinistra ? 1 : -1), sin * c.Tresistente * (monteSinistra ? 1 : -1), "#b2182b", "T res");
  }
  // assi: quote e distanze
  const passo = (r) => { const g = 10 ** Math.floor(Math.log10(r / 5)); return [1, 2, 5, 10].map((k) => k * g).find((v) => r / v <= 8); };
  const px = passo(L), py = passo(alto - fondo), et = (v) => String(Math.round(v * 1000) / 1000).replace(".", ",");
  for (let v = Math.ceil(xmin / px) * px; v <= xmax + 1e-9; v += px) radice.append(linea(`M${v} ${-fondo}v${corpo * 0.4}`, { stroke: "#5b6b63" }), scritta(v, fondo - 1.5 * corpo, et(v), { "text-anchor": "middle", fill: "#5b6b63" }));
  for (let v = Math.ceil(fondo / py) * py; v <= ymax + 1e-9; v += py) radice.append(linea(`M${xmin} ${-v}h${-corpo * 0.4}`, { stroke: "#5b6b63" }), scritta(xmin - corpo * 0.6, v - corpo * 0.35, et(v), { "text-anchor": "end", fill: "#5b6b63" }));
  radice.append(linea(`M${xmin} ${-fondo}H${xmax}M${xmin} ${-fondo}V${-ymax}`, { stroke: "#5b6b63" }),
    scritta(xmax, fondo - 2.4 * corpo, "distanza (m)", { "text-anchor": "end", fill: "#5b6b63" }),
    scritta(x0 + corpo * 0.3, ymax + corpo, "quota (m)", { fill: "#5b6b63" }));
  return radice;
}
