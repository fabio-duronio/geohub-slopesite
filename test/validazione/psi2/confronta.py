"""Ricalcolo indipendente dei casi di casi.mjs (richiede numpy). Uso: node casi.mjs | python3 confronta.py [--scrivi file]

Indipendente dal motore: strisce uniformi (geometria di test/verifica_motore.py), k_h, k_v, coefficienti dei carichi e
combinazioni ricavati qui dai dati del progetto; Spencer risolto a due incognite (lambda, F) con Newton da più avvii, sui
residui scritti attorno a un altro polo; k_c di Bishop per bisezione, k_c di Spencer per bisezione su FS = 1.
Tolleranze fissate prima dell'esecuzione: FS ±1 %; k_c ±1 % oppure ±0,002.
"""
import itertools, json, math, os, sys
import numpy as np

QUI = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(QUI, "..", "..", "verifica_motore.py"), encoding="utf-8").read().split("\njs = subprocess")[0]
M = {"__file__": os.path.join(QUI, "x.py")}
exec(compile(src, "verifica_motore", "exec"), M)
M["N"] = 500
strisce, circolari = M["strisce"], M["circolari"]
TOL_FS, TOL_KC, ABS_KC = 0.01, 0.01, 0.002


def azioni(p, cond, kh=None):
    """Combinazioni: G1 e G2 per intero; Q con ψ₂ oppure assente, uno per uno; due segni di k_v."""
    alt = [(0.0, q["psi2"]) if q["tipo"] == "Q" else (1.0,) for q in p["sezione"]["sovraccarichi"]]
    base, segni = {}, [0.0]
    if kh is not None: base = {"kh": kh}
    elif cond == "postSisma": base = {"deltaU": p["postSisma"]["deltaU"], "riduzioneCu": p["postSisma"]["riduzioneCu"] or 0}
    else:
        d, ag = p["sisma"][cond], p["sisma"]["SLV"]["ag"]
        if p["opera"] == "scavo_rilevato": b = {"SLV": 0.38, "SLD": 0.47}[cond]
        else: b = d["beta"] if cond == "SLD" else 0.20 if ag <= 0.1 else 0.24 if ag <= 0.2 else 0.28
        k = b * d["SS"] * d["ag"]
        base, segni = {"kh": k}, [k / 2, -k / 2]
    return [{**base, "kv": s, "carichi": list(c)} for c in itertools.product(*alt) for s in segni]


class Spencer:
    def __init__(s, st):
        a = np.array(st, float).T
        s.x, s.y, s.al, s.V, s.H, s.MH, s.cl, s.t, s.U = a
        s.S = np.abs(s.V).sum(); s.L = s.x[-1] - s.x[0]; s.x0, s.y0 = s.x.mean(), s.y.mean()
        s.ca, s.sa = np.cos(s.al), np.sin(s.al)

    def res(s, z):
        L, F = z
        rhs = s.V - L * s.H - s.U * (s.ca + L * s.sa) - s.cl / F * (s.sa - L * s.ca)
        d0 = s.ca + L * s.sa; d1 = d0 + s.t / F * (s.sa - L * s.ca)
        pos = rhs >= 0
        Np = np.where(pos, rhs / d1, rhs / d0); fr = np.where(pos, s.t, 0.0)
        den = np.where(pos | (s.t == 0), d1, d0).min()
        N, T = Np + s.U, (s.cl + Np * fr) / F
        fx = N * s.sa - T * s.ca; fy = N * s.ca + T * s.sa - s.V
        mo = ((s.x - s.x0) * fy - (s.y - s.y0) * fx - (s.MH - s.y0 * s.H)).sum()
        return np.array([(s.H + fx).sum() / s.S, mo / (s.S * s.L)]), den

    def soluzioni(s):
        out = []
        for L0 in (0.0, 0.2, 0.4, 0.7, 1.0):
            for F0 in (0.7, 1.0, 1.4, 2.0, 3.0, 5.0):
                z = np.array([L0, F0]); r, d = s.res(z)
                for _ in range(40):
                    J = np.column_stack([(s.res(z + e)[0] - s.res(z - e)[0]) / 2e-6 for e in (np.array([1e-6, 0]), np.array([0, 1e-6]))])
                    try: q = np.linalg.solve(J, -r)
                    except np.linalg.LinAlgError: break
                    a = 1.0
                    while a > 1e-4:
                        w = z + a * q
                        if w[1] > 0.05:
                            r2, d2 = s.res(w)
                            if np.abs(r2).sum() < np.abs(r).sum(): break
                        a /= 2
                    else: break
                    z, r, d = w, r2, d2
                    if np.abs(r).sum() < 1e-12: break
                if np.abs(r).sum() < 1e-9 and d > 1e-3 and -0.001 <= z[0] <= 1.5 and all(abs(z[1] - v[1]) > 1e-5 for v in out): out.append((z[0], z[1], d))
        return sorted(out)


def fs_spencer(p, az):
    """Minimo tra le azioni della soluzione con lambda minore; None se un'azione non ha soluzione."""
    m = None
    for a in az:
        v = Spencer(strisce(p["sezione"], p["superficie"], a)[0]).soluzioni()
        if not v: return None
        m = v[0] if m is None or v[0][1] < m[1] else m
    return m


def zero(f, a, b, n):
    if f(a) < 0: return -1.0
    for _ in range(n):
        c = (a + b) / 2
        v = f(c)
        if v is None: return None
        a, b = (c, b) if v > 0 else (a, c)
    return (a + b) / 2


def main():
    casi = json.load(sys.stdin); tab = {}
    def voce(nome, scarto, ok, chi):
        t = tab.setdefault(nome, {"n": 0, "ko": [], "s": []}); t["n"] += 1; t["s"].append(abs(scarto))
        if not ok: t["ko"].append(chi)
    senza, instabili = [], 0
    for c in casi:
        p = c["p"]; tipo = p["superficie"]["tipo"]
        for q in p["sezione"]["strati"]: q["ru"] = q["ru"] or 0
        for cond, r in c["r"].items():
            w = fs_spencer(p, azioni(p, cond))
            if r["fs"] is None or w is None: senza.append((c["i"], tipo, cond, r["fs"], w and round(w[1], 4), r["errori"])); continue
            if r["den"] < 0.2: instabili += 1; continue
            d = r["fs"] / w[1] - 1
            voce(f"Spencer, {tipo}, {cond}", d, abs(d) <= TOL_FS, (c["i"], round(r["fs"], 4), round(w[1], 4), round(r["lambda"], 3), round(w[0], 3), round(r["den"], 2)))
        k = c["kc"]["kc"]
        if tipo == "cerchio":
            f = lambda x: min(circolari(*strisce(p["sezione"], p["superficie"], a), p["superficie"])[1] for a in azioni(p, None, x)) - 1
            v = zero(f, 0.0, 2.0, 15)
        else:
            def f(x):
                w = fs_spencer(p, azioni(p, None, x)); return None if w is None else w[1] - 1
            v = None if f(0.0) is None else zero(f, 0.0, 1.0, 12)
        if k is None or v is None or v < 0:
            if not (k is None and v is not None and v < 0): senza.append((c["i"], tipo, "k_c", k, v and round(v, 4), c["kc"]["errori"]))
            else: tab.setdefault(f"k_c non definito (FS statico < 1), {tipo}", {"n": 0, "ko": [], "s": [0]})["n"] += 1
            continue
        if any("non affidabile" in a for a in c["kc"]["avvisi"]): instabili += 1; continue
        voce(f"k_c, {tipo}", k / v - 1, abs(k - v) <= max(TOL_KC * v, ABS_KC), (c["i"], round(k, 4), round(v, 4)))
    for n, t in sorted(tab.items()): print(f"{n:48s} n {t['n']:3d}  scarto max {max(t['s']) * 100:.2f} %  mediana {np.median(t['s']) * 100:.3f} %  fuori tolleranza {len(t['ko'])} {t['ko'][:6]}")
    print("app «non affidabile» (D < 0,2), esclusi:", instabili); print("senza confronto:", len(senza)); [print("  ", s) for s in senza]


main()
