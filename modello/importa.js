// GeoHub-SlopeSite — punti incollati da Excel o CSV, DXF testuale (LINE, LWPOLYLINE, POLYLINE) e avvio rapido.
// Copyright (C) 2026 Fabio Duronio — AGPL-3.0 con i termini aggiuntivi del file NOTICE.
// Nessun dato viene corretto in silenzio: le righe non leggibili sono errori, ogni adattamento è dichiarato.

const NUM = /^[+-]?(\d+([.,]\d*)?|[.,]\d+)([eE][+-]?\d+)?$/;
const numero = (t) => (NUM.test(t) ? Number(t.replace(",", ".")) : NaN);

/** Una riga → [distanza, quota] o null. Separatori: tabulazione o «;» (virgola decimale ammessa), spazi, oppure «,»
 *  con punto decimale («1.5,2.3»). Una riga come «1,5,2» è ambigua e non si interpreta. */
function campi(riga) {
  const t = riga.trim();
  if (/[\t;]/.test(t)) return t.split(/[\t;]/).map((c) => c.trim()).filter((c) => c !== "");
  if (/\s/.test(t)) return t.split(/\s+/).map((c) => c.replace(/,$/, ""));
  return t.split(",");
}

/** Testo → { punti, errori, note }. La prima riga non numerica è trattata come intestazione. */
export function leggiPunti(testo) {
  const punti = [], errori = [], note = [];
  let prima = true;
  String(testo ?? "").replace(/^\uFEFF/, "").split(/\r\n|\r|\n/).forEach((riga, i) => {
    if (!riga.trim()) return;
    const c = campi(riga), x = c.length === 2 ? numero(c[0]) : NaN, y = c.length === 2 ? numero(c[1]) : NaN;
    if (Number.isFinite(x) && Number.isFinite(y)) punti.push({ x, y });
    else if (prima && c.every((v) => !Number.isFinite(numero(v)))) note.push("Riga " + (i + 1) + " letta come intestazione: «" + riga.trim().slice(0, 60) + "»");
    else errori.push("Riga " + (i + 1) + ": servono due numeri (distanza e quota), letto «" + riga.trim().slice(0, 60) + "»");
    prima = false;
  });
  return { punti, errori, note };
}

export const scriviPunti = (pp) => (pp ?? []).map((p) => `${String(p.x).replace(".", ",")}; ${String(p.y).replace(".", ",")}`).join("\n");

/** Ordine delle distanze: se sono tutte decrescenti inverte la spezzata (e lo dichiara). */
export function orienta(punti) {
  const giu = punti.every((p, i) => !i || p.x <= punti[i - 1].x), su = punti.every((p, i) => !i || p.x >= punti[i - 1].x);
  if (su) return { punti, nota: null, errore: null };
  if (giu) return { punti: [...punti].reverse(), nota: "Distanze decrescenti: ordine dei punti invertito", errore: null };
  return { punti, nota: null, errore: "Le distanze non sono ordinate: la spezzata torna indietro" };
}

/** DXF ASCII → { spezzate: [{ strato, tipo, punti, chiusa }], note }. Solo la sezione ENTITIES, spazio modello. */
export function leggiDxf(testo) {
  if (String(testo).startsWith("AutoCAD Binary DXF")) throw new Error("DXF binario: esportare come DXF testuale (ASCII)");
  const r = String(testo).replace(/^\uFEFF/, "").split(/\r\n|\r|\n/), coppie = [];
  for (let i = 0; i + 1 < r.length; i += 2) {
    const code = Number(r[i].trim());
    if (!Number.isInteger(code) || r[i].trim() === "") { if (!r.slice(i).join("").trim()) break; throw new Error("File non riconosciuto come DXF testuale (riga " + (i + 1) + ")"); }
    coppie.push([code, r[i + 1].trim()]);
  }
  const entita = [];
  let dentro = false, e = null;
  for (let i = 0; i < coppie.length; i++) {
    const [c, v] = coppie[i];
    if (c === 0) {
      if (e) { entita.push(e); e = null; }
      if (v === "SECTION") { dentro = coppie[i + 1]?.[0] === 2 && coppie[i + 1][1] === "ENTITIES"; continue; }
      if (v === "ENDSEC") { dentro = false; continue; }
      if (dentro) e = { tipo: v, dati: [] };
    } else if (e) e.dati.push([c, v]);
  }
  if (e) entita.push(e);
  const val = (e, c) => e.dati.find((d) => d[0] === c)?.[1];
  const num = (v) => { const n = Number(v); if (v === undefined || v === "" || !Number.isFinite(n)) throw new Error("DXF: coordinata mancante o non numerica"); return n; };
  const spezzate = [], linee = new Map(), note = new Set();
  let poli = null;
  for (const e of entita) {
    if (e.tipo === "SEQEND") { if (poli) spezzate.push(poli); poli = null; continue; }
    if (val(e, 67) === "1") continue; // spazio carta
    const strato = val(e, 8) ?? "0", specchio = Number(val(e, 230) ?? 1) < 0 ? -1 : 1; // normale verso −z: x specchiata (OCS)
    if (e.tipo === "LINE") {
      if (!linee.has(strato)) linee.set(strato, []);
      linee.get(strato).push([{ x: num(val(e, 10)), y: num(val(e, 20)) }, { x: num(val(e, 11)), y: num(val(e, 21)) }]);
    } else if (e.tipo === "LWPOLYLINE") {
      const punti = [];
      for (const [c, v] of e.dati) {
        if (c === 10) punti.push({ x: specchio * num(v), y: NaN });
        else if (c === 20 && punti.length) punti.at(-1).y = num(v);
        else if (c === 42 && Number(v) !== 0) note.add("Archi delle polilinee sostituiti dalle corde");
      }
      if (punti.some((p) => !Number.isFinite(p.y))) throw new Error("DXF: coordinata mancante in una polilinea");
      spezzate.push({ strato, tipo: "polilinea", punti, chiusa: (Number(val(e, 70) ?? 0) & 1) === 1 });
    } else if (e.tipo === "POLYLINE") {
      poli = { strato, tipo: "polilinea", punti: [], chiusa: (Number(val(e, 70) ?? 0) & 1) === 1, specchio };
    } else if (e.tipo === "VERTEX" && poli) {
      if (Number(val(e, 42) ?? 0) !== 0) note.add("Archi delle polilinee sostituiti dalle corde");
      poli.punti.push({ x: poli.specchio * num(val(e, 10)), y: num(val(e, 20)) });
    } else if (e.tipo !== "VERTEX") note.add("Entità non lette: " + e.tipo);
  }
  // Segmenti LINE dello stesso layer uniti in catene per estremi coincidenti (entro 1 mm)
  const uguali = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) <= 1e-3;
  for (const [strato, segmenti] of linee) {
    const resto = [...segmenti];
    while (resto.length) {
      const catena = [...resto.shift()];
      for (let trovato = true; trovato;) {
        trovato = false;
        for (let i = 0; i < resto.length && !trovato; i++) {
          const [a, b] = resto[i], capo = catena[0], coda = catena.at(-1);
          if (uguali(coda, a)) catena.push(b); else if (uguali(coda, b)) catena.push(a);
          else if (uguali(capo, b)) catena.unshift(a); else if (uguali(capo, a)) catena.unshift(b); else continue;
          resto.splice(i, 1); trovato = true;
        }
      }
      spezzate.push({ strato, tipo: "linee", punti: catena, chiusa: catena.length > 2 && uguali(catena[0], catena.at(-1)) });
    }
  }
  const valide = spezzate.filter((s) => s.punti.length >= 2);
  if (!valide.length) throw new Error("Nessuna linea o polilinea nella sezione ENTITIES del DXF");
  return { spezzate: valide, note: [...note] };
}

/** Avvio rapido: pendio che scende verso destra, piede a quota 0, strati orizzontali (profondità dalla cresta),
 *  falda come spezzata (profondità a monte dalla cresta, profondità a valle dal piede). Genera solo la geometria. */
export function avvioRapido({ H, inclinazione, profondita = [], faldaMonte = null, faldaValle = null }) {
  if (!(H > 0)) throw new Error("Altezza da inserire");
  if (!(inclinazione > 0 && inclinazione <= 90)) throw new Error("Inclinazione da inserire (0–90°)");
  if (profondita.some((d, i) => !(d > 0) || (i && d <= profondita[i - 1]))) throw new Error("Profondità degli strati: numeri positivi crescenti");
  const t = (v) => Math.round(v * 1000) / 1000, L = t(Math.max(2 * H, 10)), piede = t(L + (inclinazione === 90 ? 0 : H / Math.tan(inclinazione * Math.PI / 180))), fine = t(piede + L);
  const profilo = [{ x: 0, y: H }, { x: L, y: H }, { x: piede, y: 0 }, { x: fine, y: 0 }];
  const basi = profondita.map((d) => [{ x: 0, y: t(H - d) }, { x: fine, y: t(H - d) }]);
  let falda = null;
  if (faldaMonte !== null || faldaValle !== null) {
    if (faldaMonte === null || faldaValle === null || !(faldaMonte >= 0 && faldaValle >= 0)) throw new Error("Falda: inserire entrambe le profondità (a monte dalla cresta, a valle dal piede)");
    if (H - faldaMonte < -faldaValle) throw new Error("Falda: a valle risulta più alta che a monte");
    falda = [{ x: 0, y: t(H - faldaMonte) }, { x: L, y: t(H - faldaMonte) }, { x: piede, y: t(-faldaValle) }, { x: fine, y: t(-faldaValle) }];
    if (piede - L < 1e-6) falda.splice(2, 1, { x: t(piede + H), y: t(-faldaValle) });
  }
  return { profilo, basi, falda };
}
