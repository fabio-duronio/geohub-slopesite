// GeoHub-SlopeSite — piccoli aiuti per costruire elementi (ogni testo entra come nodo di testo, mai come HTML).
// Copyright (C) 2026 Fabio Duronio — AGPL-3.0 con i termini aggiuntivi del file NOTICE.
export function el(t, a = {}, ...f) {
  const e = document.createElement(t);
  for (const [k, v] of Object.entries(a)) if (v !== undefined && v !== null && v !== false) e.setAttribute(k, v === true ? "" : v);
  e.append(...f.filter((x) => x !== null && x !== undefined && x !== false));
  return e;
}
export function svg(t, a = {}, ...f) {
  const e = document.createElementNS("http://www.w3.org/2000/svg", t);
  for (const [k, v] of Object.entries(a)) if (v !== undefined && v !== null) e.setAttribute(k, v);
  e.append(...f);
  return e;
}
export const tabella = (cls, intestazione, righe) => el("table", { class: cls },
  el("thead", {}, el("tr", {}, ...intestazione.map((h) => el("th", {}, h)))),
  el("tbody", {}, ...righe.map((r) => el("tr", {}, ...r.map((c) => (c instanceof HTMLTableCellElement ? c : el("td", {}, c ?? "—")))))));
export const num = (v, d = 2) => (typeof v === "number" && Number.isFinite(v) ? v.toFixed(d).replace(".", ",").replace(/^-(?=0(,0+)?$)/, "") : "—");
/** FS troncato (non arrotondato) alla terza cifra: 1,0997 non appare mai come 1,100. */
export const numFS = (v) => (typeof v === "number" && Number.isFinite(v) ? num(Math.floor(v * 1000 + 1e-7) / 1000, 3) : "—");
/** Valore inserito dall'utente con le sue cifre, almeno d decimali: gli ingressi non si arrotondano. */
export const cifre = (v, d = 0) => { if (typeof v !== "number" || !Number.isFinite(v)) return "—"; const x = Number(v.toPrecision(10)), t = String(x); return (t.split(".")[1]?.length ?? 0) >= d ? t.replace(".", ",") : num(x, d); };
export const testo = (v) => (v === null || v === undefined ? "" : String(v).replace(".", ","));
