// GeoHub-SlopeSite — CSV dei conci: separatore «;», virgola decimale, BOM per Excel.
// Copyright (C) 2026 Fabio Duronio — AGPL-3.0 con i termini aggiuntivi del file NOTICE.
export const COLONNE = Object.freeze([
  ["n", "concio", 0], ["x", "x (m)", 3], ["xMonte", "x monte (m)", 3], ["xValle", "x valle (m)", 3], ["b", "b (m)", 3], ["h", "h (m)", 3],
  ["yBase", "quota base (m)", 3], ["alfa", "α (°)", 2], ["l", "l (m)", 3], ["terreno", "terreno", null], ["W", "W (kN/m)", 2], ["V", "V (kN/m)", 2],
  ["H", "H (kN/m)", 2], ["u", "u (kPa)", 2], ["Nefficace", "N′ (kN/m)", 2], ["cl", "c·l (kN/m)", 2], ["tanPhi", "tan φ", 4],
  ["Tresistente", "T resistente (kN/m)", 2], ["Emonte", "E monte (kN/m)", 2], ["Evalle", "E valle (kN/m)", 2],
]);
const cella = (t) => { t = String(t); if (/^[=+\-@\t\r]/.test(t) && !/^-?\d/.test(t)) t = "'" + t; return /[;"\r\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t; };
export function csvConci(r, nomeTerreno = (id) => id) {
  const righe = [["condizione", r.nome, "metodo", r.metodo, "FS", r.fs.toFixed(4).replace(".", ",")], COLONNE.map((c) => c[1]),
    ...r.conci.map((q) => COLONNE.map(([k, , d]) => (k === "terreno" ? nomeTerreno(q[k]) : q[k] === null ? "" : q[k].toFixed(d).replace(".", ","))))];
  return "\uFEFF" + righe.map((x) => x.map(cella).join(";")).join("\r\n") + "\r\n";
}
