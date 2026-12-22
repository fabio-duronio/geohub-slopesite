// Ricerca del cerchio critico in SLD e k_c cercato, con un carico ψ₂·Q, contro la ricerca indipendente.
// Fuori da npm test. Uso: node ricerca-sld.mjs [numero] [seme]
// Soglie fissate prima dell'esecuzione: FS dell'app non oltre l'1 % sopra il riferimento; con k_h = k_c il FS minimo
// indipendente deve valere 1 ± 1 %.
import { nuovoProgetto } from "../../../modello/progetto.js";
import { calcolaCondizione, coefficienteCritico } from "../../../moduli/verifica.js";
import { cerca, fsCerchio, prepara } from "./ricerca-indipendente.mjs";
const N = +(process.argv[2] ?? 40); let seme = +(process.argv[3] ?? 5);
const R = () => (seme = seme * 48271 % 2147483647) / 2147483647, u = (a, b) => a + (b - a) * R(), P = (a) => a.map(([x, y]) => ({ x, y }));
const T = { SLD: [], kc: [] }, note = [];
for (let i = 0; i < N; i++) {
  const p = nuovoProgetto(), H = u(6, 16), m = u(1.3, 3), xt = 2 * H, xp = xt + H * m, L = xp + 2 * H, y0 = 20, yt = y0 + H, k = i % 4;
  p.opera = i % 2 ? "naturale" : "scavo_rilevato"; p.statoPendio = i % 2 ? "prima_rottura" : null;
  p.sezione.profilo = P([[0, yt], [xt, yt], [xp, y0], [L, y0]]);
  const l = (f, d) => P([[0, y0 + f * H + d], [L, y0 + f * H - d]]);
  const t = (id, c, phi, base = null, cu = null) => ({ id, nome: id, natura: "", base, gamma: 19, gammaSat: 20.5, resistenza: cu ? "totali" : "efficaci", parametri: "picco", c: cu ? null : c, phi: cu ? null : phi, cu, ru: null });
  const d = u(0, 0.15 * H), a = u(0.2, 0.5);
  p.sezione.strati = k === 0 ? [t("A", u(5, 20), u(20, 32))] : k === 1 ? [t("A", u(4, 15), u(22, 30), l(a, d)), t("B", u(15, 40), u(26, 34))]
    : k === 2 ? [t("A", u(8, 20), u(25, 32), l(a, d)), t("B", u(0, 3), u(11, 16), P([[0, y0 + a * H + d - 0.4], [L, y0 + a * H - d - 0.4]])), t("C", u(20, 40), u(28, 36))]
      : [t("A", u(8, 20), u(25, 32), l(u(0, 0.3), d)), t("B", 0, 0, l(-0.6, 0), u(40, 80)), t("C", 50, 36)];
  if (R() < 0.4) p.sezione.falda = { tipo: "linea", linea: P([[0, y0 + H * u(0.3, 0.6)], [xp, y0 - 0.2], [L, y0 - 0.2]]) };
  const psi2 = [0.3, 0.6, 0.8][i % 3], q = { nome: "Q", x1: xt - u(4, 8), x2: xt - u(0, 2), q: u(15, 60), tipo: "Q", categoria: { 0.3: "G", 0.6: "F", 0.8: "E" }[psi2], psi2 };
  p.sezione.sovraccarichi = [q];
  Object.assign(p.sisma, { categoria: "C", inclinazione: Math.atan(1 / m) * 180 / Math.PI, altezza: H });
  Object.assign(p.sisma.SLV, { ag: u(0.12, 0.3), SS: 1.4 }); Object.assign(p.sisma.SLD, { ag: p.sisma.SLV.ag * 0.45, SS: 1.5, beta: 0.5, motivazioneBeta: "simulata" });
  const S = { profilo: p.sezione.profilo, falda: p.sezione.falda?.tipo === "linea" ? p.sezione.falda.linea : undefined, carichi: [{ x1: q.x1, x2: q.x2, q: q.q * psi2 }],
    strati: p.sezione.strati.map((s) => (s.cu ? { gamma: s.gamma, gammaSat: s.gammaSat, cu: s.cu, base: s.base } : { gamma: s.gamma, gammaSat: s.gammaSat, c: s.c, phi: s.phi, base: s.base })) };
  const opz = { n: 50, N: 18, M: 9000, avvii: 14 }, fine = { n: 300 }, SS = prepara(S);
  const kh = (i % 2 ? 0.5 : 0.47) * 1.5 * p.sisma.SLD.ag, az = { kh, kv: [kh / 2, -kh / 2] };
  const app = calcolaCondizione(p, "SLD"), rif = cerca(S, { ...opz, ...az }).best;
  const f = fsCerchio(SS, rif.c, { ...az, ...fine })?.fs ?? rif.fs, s = app.fs / f - 1;
  T.SLD.push(s); if (Math.abs(s) > 0.01) note.push(["SLD", i, "tipo " + k, app.fs.toFixed(4), f.toFixed(4), (s * 100).toFixed(2) + " %", app.avvisi.filter((x) => /critica/.test(x)).join("; ")]);
  const kc = coefficienteCritico(p);
  if (kc.kc === null) { const st = cerca(S, { ...opz, kh: 0, kv: [0] }).best.fs; T.senza = (T.senza ?? 0) + 1; if (st >= 1.01) note.push(["k_c assente ma FS statico", i, st]); continue; }
  const b = cerca(S, { ...opz, kh: kc.kc, kv: [0] }).best, v = (fsCerchio(SS, b.c, { kh: kc.kc, kv: [0], ...fine })?.fs ?? b.fs) - 1;
  T.kc.push(-v); if (Math.abs(v) > 0.01) note.push(["k_c", i, "tipo " + k, kc.kc.toFixed(4), "FS indipendente " + (v + 1).toFixed(4)]);
}
for (const k of ["SLD", "kc"]) { const v = T[k]; console.log(k, "n", v.length, "| app sopra il riferimento, max", (Math.max(...v) * 100).toFixed(2) + " %", "| app sotto, max", (Math.min(...v) * 100).toFixed(2) + " %", "| oltre 1 %:", v.filter((x) => x > 0.01).length); }
console.log("k_c non definito (FS statico < 1):", T.senza ?? 0); note.forEach((x) => console.log("  ", ...x));
