// Casi simulati con carichi variabili (ψ₂·Q) e risultati dell'app, in JSON: Spencer in SLV, SLD e post-sisma; k_c.
// Il ricalcolo indipendente è in confronta.py. Fuori da npm test. Uso: node casi.mjs [numero] [seme]
import { nuovoProgetto } from "../../../modello/progetto.js";
import { calcolaCondizione, coefficienteCritico } from "../../../moduli/verifica.js";
import { CATEGORIE_Q } from "../../../moduli/carichi.js";

const N = +(process.argv[2] ?? 120); let seme = +(process.argv[3] ?? 7);
const R = () => (seme = seme * 48271 % 2147483647) / 2147483647, u = (a, b) => a + (b - a) * R(), P = (a) => a.map(([x, y]) => ({ x, y }));
const out = [];
for (let i = 0; i < N; i++) {
  const p = nuovoProgetto(), H = u(6, 16), m = u(1.4, 3), xt = 30, xp = xt + H * m, fine = xp + 30, y0 = 10, yt = y0 + H;
  p.opera = i % 2 ? "naturale" : "scavo_rilevato"; p.statoPendio = i % 2 ? "prima_rottura" : null;
  p.sezione.profilo = P([[0, yt], [xt, yt], [xp, y0], [fine, y0]]);
  const t = (id, base) => ({ id, nome: id, natura: "", base, gamma: u(17, 20), gammaSat: u(20.1, 21.5), resistenza: "efficaci", parametri: "picco", c: u(4, 25), phi: u(18, 34), cu: null, ru: null });
  const tot = (q) => ({ ...q, resistenza: "totali", c: null, phi: null, cu: u(45, 110) });
  const k = i % 3, linea = (f, d) => P([[0, y0 + f * H + d], [fine, y0 + f * H - d]]);
  p.sezione.strati = k === 0 ? [t("A", null)] : k === 1 ? [t("A", linea(u(0.3, 0.7), u(0, 1))), t("B", null)] : [t("A", linea(0.6, u(0, 1))), tot(t("B", linea(0.15, u(0, 1)))), t("C", null)];
  if (R() < 0.5) p.sezione.falda = { tipo: "linea", linea: P([[0, y0 + H * u(0.3, 0.7)], [xp, y0 - 0.1], [fine, y0 - 0.1]]) };
  const cat = ["A", "C", "E", "F", "G"][Math.floor(R() * 5)], x1 = u(16, 25), q = { nome: "Q", x1, x2: x1 + u(3, 30 - x1 + 2), q: u(10, 60), tipo: "Q", categoria: cat, psi2: CATEGORIE_Q[cat].psi2 };
  p.sezione.sovraccarichi = [q];
  if (R() < 0.35) p.sezione.sovraccarichi.push({ nome: "Q piede", x1: xp + 1, x2: xp + u(4, 9), q: u(5, 40), tipo: "Q", categoria: "E", psi2: 0.8 });
  if (R() < 0.3) p.sezione.sovraccarichi.push({ nome: "G1", x1: u(5, 14), x2: 15.5, q: u(5, 30), tipo: "G1", categoria: null, psi2: null });
  const xi = xt - H * u(0.3, 0.9), xu = xp + u(-0.1, 0.25) * H, yp = (x) => (x <= xt ? yt : x >= xp ? y0 : yt - (x - xt) / m);
  if (i % 4 < 2) { // poligonale con uscita poco inclinata
    const xa = xi + (xu - xi) * u(0.18, 0.3), xb = xi + (xu - xi) * u(0.6, 0.75), ya = y0 + H * u(0.12, 0.3), yb = y0 - H * u(0.02, 0.12);
    p.superficie = { tipo: "poligonale", punti: P([[xi, yt], [xa, ya], [xb, yb], [xu, yp(xu)]]), metodo: "spencer" };
  } else { // cerchio per ingresso, uscita e freccia
    const dx = xu - xi, dy = yt - yp(xu), c = Math.hypot(dx, dy), dMin = dy / 2 * c / dx, f = u(0.4, 0.95) * (Math.hypot(dMin, c / 2) - dMin), d = (c * c / 4 - f * f) / (2 * f);
    p.superficie = { tipo: "cerchio", xc: (xi + xu) / 2 + d * dy / c, yc: (yt + yp(xu)) / 2 + d * dx / c, R: Math.hypot(d, c / 2), metodo: "spencer" };
  }
  Object.assign(p.sisma, { categoria: "C", inclinazione: Math.atan(1 / m) * 180 / Math.PI, altezza: H });
  Object.assign(p.sisma.SLV, { ag: u(0.06, 0.3), SS: 1.4 });
  Object.assign(p.sisma.SLD, { ag: p.sisma.SLV.ag * 0.4, SS: 1.5, beta: 0.5, motivazioneBeta: "simulata" });
  p.postSisma = { deltaU: u(2, 12), riduzioneCu: k === 2 ? 0.2 : null, motivazione: "simulata" };
  const r = {};
  for (const c of ["SLV", "SLD", "postSisma"]) { const x = calcolaCondizione(p, c); r[c] = { fs: x.fs, lambda: x.metodi?.spencer?.lambda ?? null, den: x.metodi?.spencer?.denominatoreMin ?? null, errori: x.errori }; }
  const kc = coefficienteCritico(p);
  out.push({ i, p, r, kc: { kc: kc.kc, errori: kc.errori, avvisi: kc.avvisi ?? [] } });
}
console.log(JSON.stringify(out));
