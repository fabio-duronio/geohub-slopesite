// GeoHub-SlopeSite — vista della sezione: ingrandimento e spostamento del riquadro di disegno. Solo funzioni pure.
// Copyright (C) 2026 Fabio Duronio — AGPL-3.0 con i termini aggiuntivi del file NOTICE.
export const ZOOM_MAX = 20;
const dentro = (v, min, max) => Math.min(max, Math.max(min, v));
const limita = (v, p) => ({ ...v, x: dentro(v.x, p.x, p.x + p.w - v.w), y: dentro(v.y, p.y, p.y + p.h - v.h) });

/** vista e piena: { x, y, w, h }; vista null = tutta la sezione. Ingrandisce di «fattore» tenendo fermo il centro dato. */
export function zoom(vista, piena, fattore, [cx, cy]) {
  const v = vista ?? piena, w = dentro(v.w / fattore, piena.w / ZOOM_MAX, piena.w), r = w / v.w;
  if (w >= piena.w * (1 - 1e-9)) return null;
  return limita({ x: cx - (cx - v.x) * r, y: cy - (cy - v.y) * r, w, h: w * piena.h / piena.w }, piena);
}
export const sposta = (vista, piena, dx, dy) => (vista ? limita({ ...vista, x: vista.x + dx, y: vista.y + dy }, piena) : null);
