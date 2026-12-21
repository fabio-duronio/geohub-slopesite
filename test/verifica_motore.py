"""Ricalcolo indipendente del motore in Python puro (nessuna dipendenza).

Differenze volute rispetto al codice JavaScript: 1500 strisce uniformi senza limiti obbligati; Bishop risolto per
bisezione sull'equazione dei momenti; Spencer nella forma con la risultante d'interconcio Q inclinata di teta, risolto
con due bisezioni annidate (somma di Q nulla, poi momenti nulli); k_c per bisezione.
"""
import json, math, os, subprocess, sys

QUI = os.path.dirname(os.path.abspath(__file__))
GW, TOL, N = 9.81, 0.005, 1500


def y(p, x):
    for a, b in zip(p, p[1:]):
        if a["x"] <= x <= b["x"] and b["x"] > a["x"]:
            return a["y"] + (b["y"] - a["y"]) * (x - a["x"]) / (b["x"] - a["x"])
    raise ValueError(x)


def strisce(sez, sup, az):
    pr = sez["profilo"]
    if sup["tipo"] == "cerchio":
        base = lambda x: sup["yc"] - math.sqrt(max(0.0, sup["R"] ** 2 - (x - sup["xc"]) ** 2))
        lo, hi = max(pr[0]["x"], sup["xc"] - sup["R"]), min(pr[-1]["x"], sup["xc"] + sup["R"])
    else:
        base = lambda x: y(sup["punti"], x)
        lo, hi = sup["punti"][0]["x"], sup["punti"][-1]["x"]
    lo, hi = lo + 1e-9, hi - 1e-9
    # estremi: il tratto interrato, cercato per campionamento e bisezione
    g = lambda x: y(pr, x) - base(x)
    m = [lo + (hi - lo) * i / 4000 for i in range(4001)]
    c = max(m, key=g)
    a, b = c, c
    while a > lo and g(a) > 0: a -= (hi - lo) / 4000
    while b < hi and g(b) > 0: b += (hi - lo) / 4000
    def zero(p, q):  # g(p) <= 0 < g(q)
        for _ in range(80):
            k = (p + q) / 2
            p, q = (p, k) if g(k) > 0 else (k, q)
        return q
    a = zero(a, a + (hi - lo) / 4000) if a > lo else lo
    b = zero(b, b - (hi - lo) / 4000) if b < hi else hi
    P = yP = 0.0
    fe = sez.get("fessura")
    if fe:
        zc = fe["profondita"]
        q = a
        while g(q) < zc: q += (b - a) / 200000
        a = q
        if fe["acqua"]: P, yP = GW * zc * zc / 2, base(a) + zc / 3
    kh, kv = az.get("kh", 0), az.get("kv", 0)
    fd, al = sez.get("falda") or {"tipo": "assente"}, sez.get("acquaLibera")
    car = sez.get("sovraccarichi") or []
    cq = az.get("carichi") or [1] * len(car)
    out, d = [], (b - a) / N
    for i in range(N):
        x = a + (i + 0.5) * d
        top, yb = y(pr, x), base(x)
        dy = base(x + d / 2) - base(x - d / 2)
        alfa = -math.atan2(dy, d)
        yw = y(fd["linea"], x) if fd["tipo"] == "linea" else -1e9
        som = al and top < al["quota"]
        if som: yw = al["quota"]
        W = S = 0.0
        t0, suolo = top, None
        for s in sez["strati"]:
            q = y(s["base"], x) if s["base"] else -1e9
            f = max(yb, min(t0, q))
            for ya, yz, gam in ((t0, max(f, min(t0, yw)), s["gamma"]), (max(f, min(t0, yw)), f, s["gammaSat"])):
                w = gam * (ya - yz)
                W += w; S += w * (ya + yz) / 2
            t0 = f
            if q <= yb: suolo = s; break
        Q = sum(k * c["q"] for k, c in zip(cq, car) if c["x1"] < x < c["x2"])
        L = d / math.cos(alfa)
        if suolo["resistenza"] == "efficaci":
            u = suolo["ru"] * W if fd["tipo"] == "ru" else GW * max(0, yw - yb)
            u += az.get("deltaU", 0)
            cl, tg = suolo["c"] / az.get("gC", 1) * L, math.tan(math.radians(suolo["phi"])) / az.get("gPhi", 1)
        else:
            u, tg = 0, 0
            cl = suolo["cu"] * (1 - az.get("riduzioneCu", 0)) / az.get("gCu", 1) * L
        pw = GW * (al["quota"] - top) if som else 0
        pend = (y(pr, x + d / 2) - y(pr, x - d / 2)) if som else 0
        Hs = kh * (S + Q * top) * d
        V = (W + Q) * (1 + kv) * d + pw * d
        H = kh * (W + Q) * d + pw * pend
        MH = Hs + pw * pend * top  # somma di H·y
        out.append((x, yb, alfa, V, H, MH, cl, tg, u * L))
    return out, P, yP


def circolari(s, P, yP, sup):
    xc, yc, R = sup["xc"], sup["yc"], sup["R"]
    M = P * (yc - yP) + sum(V * (xc - x) + H * yc - MH for x, _, _, V, H, MH, *_ in s)
    fel = sum((cl + max(0, V * math.cos(a) - H * math.sin(a) - ul) * t) * R for _, _, a, V, H, _, cl, t, ul in s) / M
    def g(F):
        r = 0
        for _, _, a, V, _, _, cl, t, ul in s:
            n = (V - ul * math.cos(a) - cl * math.sin(a) / F) / (math.cos(a) + math.sin(a) * t / F)
            r += (cl + max(0, n) * t) * R
        return r / F - M
    return fel, bis(g, 0.2, 20)


def bis(f, a, b, n=60):
    fa = f(a)
    if fa * f(b) > 0: return None
    for _ in range(n):
        m = (a + b) / 2
        fm = f(m)
        if fm * fa > 0: a, fa = m, fm
        else: b = m
    return (a + b) / 2


def spencer(s, P, yP, xo, yo):
    # la spinta orizzontale dell'acqua nella fessura agisce sul primo concio
    x, yb, a, V, H, MH, *r = s[0]
    s = [(x, yb, a, V, H + P, MH + P * yP, *r)] + s[1:]
    def Qi(F, th):
        q = []
        for _, _, a, V, H, _, cl, t, ul in s:
            ca, sa = math.cos(a), math.sin(a)
            def ris(t):
                w = ul if t else 0
                Q = (cl / F + t / F * (V * ca - H * sa - w) - V * sa - H * ca) / (math.cos(a - th) + t / F * math.sin(a - th))
                return Q, V * ca - H * sa - Q * math.sin(a - th)
            Q, Nt = ris(t)
            if t and Nt < ul: Q, Nt = ris(0)
            q.append(Q)
        return q
    def F_di(th): return bis(lambda F: sum(Qi(F, th)) * math.cos(th), 0.4, 12, 45)
    def mom(th):
        F = F_di(th)
        if F is None: return None
        q = Qi(F, th)
        # Le forze esterne del concio passano per il punto medio della base, tranne H: momento −H·(yH − yb) rispetto a
        # quel punto, che Q deve equilibrare con +H·(yH − yb). La somma dei momenti di tutte le Q è nulla.
        M = 0.0
        for (x, yb, a, V, H, MH, *_), Q in zip(s, q):
            M += (x - xo) * (-Q * math.sin(th)) - (yb - yo) * Q * math.cos(th) + (MH - H * yb)
        return M
    p = None
    for i in range(0, 25):
        th = math.atan(i * 0.06)
        v = mom(th)
        if v is None: p = None; continue
        if p and p[1] * v <= 0:
            t = bis(lambda z: mom(z), p[0], th, 30)
            return F_di(t), math.tan(t)
        p = (th, v)
    return None, None


js = subprocess.run(["node", os.path.join(QUI, "supporto", "calcola.mjs")], capture_output=True, text=True, check=True)
n, ko = 0, 0
for c in json.loads(js.stdout):
    sup = c["superficie"]
    s, P, yP = strisce(c["sezione"], sup, c["azione"])
    r = {}
    if sup["tipo"] == "cerchio":
        r["fellenius"], r["bishop"] = circolari(s, P, yP, sup)
        xo, yo = sup["xc"], sup["yc"]
    else: xo, yo = 20.0, 60.0
    r["spencer"], lam = spencer(s, P, yP, xo, yo)
    if c["kc"] is not None:
        def f(k):
            z = strisce(c["sezione"], sup, {"kh": k})
            return circolari(*z, sup)[1] - 1
        a, b = 0.0, 1.0
        for _ in range(14):
            m = (a + b) / 2
            a, b = (m, b) if f(m) > 0 else (a, m)
        r["kc"], c["fs"]["kc"] = (a + b) / 2, c["kc"]
    for k, v in r.items():
        w = c["fs"][k]
        n += 1
        bene = v is not None and w is not None and (abs(w - v) <= TOL * abs(v) or k == "kc" and abs(w - v) <= 1e-3)
        ko += not bene
        print(f"  {'ok' if bene else 'NO'} {c['nome']:34s} {k:10s} motore {w if w is None else round(w, 4)}  Python {v if v is None else round(v, 4)}" + (f"  λ {c['fs']['lambda']} / {lam}" if k == "spencer" else ""))
if ko:
    sys.exit(f"FALLITI {ko} confronti su {n}")
print(f"ok ricalcolo in Python: {n} confronti entro ±0,5 %")
