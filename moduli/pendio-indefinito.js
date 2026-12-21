// GeoHub-SlopeSite — pendio indefinito in forma chiusa (scheda 1.0, §4.1).
// Copyright (C) 2026 Fabio Duronio — AGPL-3.0 con i termini aggiuntivi del file NOTICE.
//
// Superficie piana parallela al pendio (inclinazione β) alla profondità verticale z, moto di filtrazione parallelo al
// pendio con falda all'altezza verticale h_w sopra la superficie: u = γw·h_w·cos²β. Ricavato dall'equilibrio di una
// colonna di larghezza orizzontale unitaria, peso W = γ·(z − h_w) + γsat·h_w:
//   σ = W·[(1 + kv)·cosβ − kh·sinβ]·cosβ     τ = W·[(1 + kv)·sinβ + kh·cosβ]·cosβ
//   FS = [c′ + (σ − u)·tanφ′]/τ   oppure   FS = c_u/τ
import { GAMMA_W } from "./costanti.js";
import { AZIONE_BASE } from "./azioni.js";
const RAD = Math.PI / 180;

export function pendioIndefinito({ beta, z, hw = 0, terreno: t }, azione) {
  const a = { ...AZIONE_BASE, ...azione }, b = beta * RAD, eff = t.resistenza === "efficaci";
  if (!(beta > 0 && beta < 90) || !(z > 0) || !(hw >= 0 && hw <= z)) throw new Error("Pendio indefinito: servono 0 < β < 90°, z > 0 e 0 ≤ h_w ≤ z");
  const W = t.gamma * (z - hw) + t.gammaSat * hw;
  const sigma = W * ((1 + a.kv) * Math.cos(b) - a.kh * Math.sin(b)) * Math.cos(b);
  const tau = W * ((1 + a.kv) * Math.sin(b) + a.kh * Math.cos(b)) * Math.cos(b);
  const u = eff ? GAMMA_W * hw * Math.cos(b) ** 2 + a.deltaU : 0;
  const sigmaEff = sigma - u;
  const R = eff ? t.c / a.gC + Math.max(0, sigmaEff) * Math.tan(t.phi * RAD) / a.gPhi : t.cu * (1 - a.riduzioneCu) / a.gCu;
  return { fs: R / tau, sigma, tau, u, sigmaEff: eff ? sigmaEff : null, trazione: eff && sigmaEff < 0 ? 1 : 0 };
}

/** Coefficiente sismico critico (FS = 1, k_v = 0, valori caratteristici); negativo se FS statico < 1. */
export function kCriticoIndefinito(d, azione) {
  const { terreno: t, beta } = d, b = beta * RAD, s = pendioIndefinito(d, { ...azione, kh: 0, kv: 0 });
  const W = s.sigma / Math.cos(b) ** 2, eff = t.resistenza === "efficaci", tg = eff ? Math.tan(t.phi * RAD) : 0;
  // R − k·W·sinβ·cosβ·tanφ = τ + k·W·cos²β
  const R = eff ? t.c + (s.sigma - s.u) * tg : t.cu * (1 - (azione?.riduzioneCu ?? 0));
  const k = (R - s.tau) / (W * (Math.cos(b) ** 2 + Math.sin(b) * Math.cos(b) * tg));
  if (eff && s.sigma - k * W * Math.sin(b) * Math.cos(b) - s.u < 0) return (t.c - s.tau) / (W * Math.cos(b) ** 2); // attrito nullo
  return k;
}
