// GeoHub-SlopeSite — tabella dei punti della linea attiva e modifica sulla sezione con mouse o penna.
// Copyright (C) 2026 Fabio Duronio — AGPL-3.0 con i termini aggiuntivi del file NOTICE.
import { el, testo } from "./dom.js";
import { linee, sposta, aggiungiSu, aggiungiMeta, elimina, vicino, aggancia, trasla, inCoda } from "./modifica.js";
import * as V from "./vista.js";

/**
 * ctx: { doc(), leggiNum(s), grezzo(obj, k), ricorda(obj, k, t), cambiato(linea) (dati modificati),
 *        allinea(linea) (testo della linea aggiornato),
 *        concluso() (azione finita: passo di Annulla), ridisegnaSezione(), messaggio(t) }
 */
export function creaEditor(ctx) {
  const $ = (id) => document.getElementById(id);
  // vista: ingrandimento scelto; ferma: scala bloccata durante il trascinamento; bozza: linea nuova non ancora nel documento
  const stato = { linea: "profilo", passo: 0.1, attiva: false, sopra: null, trascina: null, ferma: null, vista: null, piena: null, scala: 1, aggancio: true, tutta: false, bozza: null };
  const lineaAttiva = () => { const l = linee(ctx.doc()); return l.find((x) => x.id === stato.linea) ?? l[0]; };
  const scrivi = (l, punti) => { l.obj[l.k] = punti; ctx.ricorda(l.obj, l.k, null); };
  const applica = (l, punti) => { scrivi(l, punti); ctx.cambiato(l); ctx.concluso(); };

  // ---------- tabella ----------
  function cella(l, i, k) {
    const q = l.punti[i], c = el("input", { type: "text", inputmode: "decimal", "data-campo": `pt-${k}-${i}`, "aria-label": `Punto ${i + 1}, ${k === "x" ? "distanza" : "quota"}`,
      value: ctx.grezzo(q, k) ?? testo(q[k]) });
    c.classList.toggle("errato", ctx.grezzo(q, k) !== undefined);
    c.addEventListener("input", () => {
      const v = ctx.leggiNum(c.value), valido = typeof v === "number" && Number.isFinite(v);
      c.classList.toggle("errato", !valido); ctx.ricorda(q, k, valido ? null : c.value);
      if (valido) { q[k] = v; ctx.ricorda(l.obj, l.k, null); }
      ctx.cambiato(l);
    });
    return el("td", {}, c);
  }
  function tabella() {
    const tutte = linee(ctx.doc()), l = lineaAttiva();
    stato.linea = l.id;
    for (const s of [$("linea"), $("linea-tabella")]) { s.replaceChildren(...tutte.map((x) => el("option", { value: x.id }, x.nome))); s.value = l.id; }
    const righe = l.punti.map((_, i) => {
      const via = el("button", { type: "button", class: "x", "aria-label": `Elimina il punto ${i + 1}`, title: "Elimina il punto", disabled: l.punti.length <= 2 }, "×");
      via.addEventListener("click", () => { applica(l, elimina(l.obj[l.k], i)); tabella(); });
      return el("tr", {}, el("td", {}, String(i + 1)), cella(l, i, "x"), cella(l, i, "y"), el("td", {}, via));
    });
    const piu = el("button", { type: "button", id: "piu-punto", disabled: l.punti.length < 2 }, "+ punto");
    piu.addEventListener("click", () => { const r = aggiungiMeta(l.obj[l.k]); if (r) { applica(l, r.punti); tabella(); } });
    $("punti").replaceChildren(...(l.punti.length ? [el("table", { class: "punti" }, el("thead", {}, el("tr", {}, ...["n", "distanza x (m)", "quota (m)", ""].map((h) => el("th", {}, h)))), el("tbody", {}, ...righe))]
      : [el("p", { class: "guida" }, "Linea senza punti: disegnarla sulla sezione, inserirla come testo, incollarla o generarla con l'avvio rapido.")]), el("div", { class: "azioni" }, piu));
    comandi();
  }
  /** Stato dei comandi che dipendono dalla linea attiva. */
  function comandi() {
    const l = lineaAttiva();
    $("tutta").disabled = l.profilo || l.punti.length < 2; $("tutta").checked = stato.tutta && !$("tutta").disabled;
    $("disegna").hidden = l.profilo || l.punti.length >= 2 || !!stato.bozza; $("fine").hidden = !stato.bozza;
  }
  function scegli(id) { stato.linea = id; stato.sopra = null; stato.bozza = null; tabella(); ctx.ridisegnaSezione(); }

  // ---------- sezione ----------
  const riquadro = $("sezione");
  const disegno = () => riquadro.querySelector("svg.sezione");
  const ky = () => Number(disegno()?.dataset.scala || 1); // amplificazione verticale del disegno mostrato
  const aSchermo = (m, k = ky()) => (q) => { const p = new DOMPoint(q.x, -q.y * k).matrixTransform(m); return [p.x, p.y]; };
  const nelRiquadro = (e) => new DOMPoint(e.clientX, e.clientY).matrixTransform(disegno().getScreenCTM().inverse());
  const nelDisegno = (e) => { const p = nelRiquadro(e); return { x: p.x, y: -p.y / ky() }; };
  const pronto = () => !!disegno()?.getScreenCTM();
  const utile = (e) => stato.attiva && e.pointerType !== "touch" && pronto();
  const valida = (x) => x.punti.length > 1 && x.punti.every((q) => Number.isFinite(q.x) && Number.isFinite(q.y));
  const bersaglio = (e) => (stato.aggancio ? aggancia([e.clientX, e.clientY], linee(ctx.doc()), stato.linea, aSchermo(disegno().getScreenCTM()), 8) : null);
  /** Cosa c'è sotto il puntatore: prima la linea attiva, poi le altre. */
  function trova(e) {
    const s = aSchermo(disegno().getScreenCTM()), pos = [e.clientX, e.clientY], l = lineaAttiva();
    const suo = valida(l) ? vicino(l.punti, pos, s, 9, 7) : null;
    if (suo) return { l, ...suo };
    for (const altra of linee(ctx.doc())) { if (altra.id === l.id || !valida(altra)) continue; const t = vicino(altra.punti, pos, s, 9, 7); if (t) return { l: altra, ...t }; }
    return null;
  }

  // ---------- vista ----------
  function ingrandisci(fattore, centro) {
    if (!pronto()) return false;
    const v = stato.vista ?? stato.piena, nuova = V.zoom(stato.vista, stato.piena, fattore, centro ?? [v.x + v.w / 2, v.y + v.h / 2]);
    if (JSON.stringify(nuova) === JSON.stringify(stato.vista)) return false;
    stato.vista = nuova; ctx.ridisegnaSezione(); return true;
  }
  riquadro.addEventListener("wheel", (e) => {
    if (!pronto() || stato.trascina || !e.target.closest("svg.sezione")) return;
    const p = nelRiquadro(e), delta = e.deltaY * (e.deltaMode === 1 ? 33 : 1);
    if (ingrandisci(Math.exp(-delta * 0.0018), [p.x, p.y]) || stato.vista) e.preventDefault();
  }, { passive: false });
  $("zoom-piu").addEventListener("click", () => ingrandisci(1.5));
  $("zoom-meno").addEventListener("click", () => ingrandisci(1 / 1.5));
  $("adatta").addEventListener("click", () => { stato.vista = null; ctx.ridisegnaSezione(); });
  $("scala-v").addEventListener("change", () => { stato.scala = Number($("scala-v").value); stato.vista = null; ctx.ridisegnaSezione(); });
  riquadro.addEventListener("pointerleave", () => { $("coordinate").textContent = ""; });

  // ---------- puntatore ----------
  let trascinato = false; // dopo aver spostato la vista il clic non deve scegliere superfici o conci
  riquadro.addEventListener("click", (e) => { if (trascinato) { e.stopPropagation(); e.preventDefault(); trascinato = false; } }, true);
  riquadro.addEventListener("pointerdown", (e) => {
    trascinato = false;
    if (e.button !== 0 || !pronto()) return;
    const inizio = { x: e.clientX, y: e.clientY, mosso: false, id: e.pointerId };
    if (utile(e)) {
      if (stato.bozza) {
        e.preventDefault();
        const t = bersaglio(e), q = t ?? nelDisegno(e), punti = inCoda(stato.bozza, q.x, q.y, { passo: stato.passo, esatto: !!t });
        if (punti) { stato.bozza = punti; strati(); } else ctx.messaggio("Linea nuova: ogni punto deve stare a destra del precedente.");
        return;
      }
      const t = trova(e);
      if (t) {
        e.preventDefault();
        if (t.l.id !== stato.linea) scegli(t.l.id);
        const l = lineaAttiva();
        if (stato.tutta && !l.profilo) stato.trascina = { ...inizio, tipo: "linea", punti: l.punti, da: nelDisegno(e).y };
        else if (t.punto !== undefined) stato.trascina = { ...inizio, tipo: "punto", i: t.punto };
        else return;
        riquadro.setPointerCapture(e.pointerId);
        return;
      }
    }
    if (stato.vista) { e.preventDefault(); stato.trascina = { ...inizio, tipo: "vista", vista: stato.vista, inversa: disegno().getScreenCTM().inverse() }; }
  });
  riquadro.addEventListener("pointermove", (e) => {
    if (!pronto()) return;
    if (e.pointerType !== "touch") { const q = nelDisegno(e); $("coordinate").textContent = `x = ${testo(Math.round(q.x * 100) / 100)} m · quota ${testo(Math.round(q.y * 100) / 100)} m`; }
    const d = stato.trascina;
    if (!d) {
      if (!utile(e) || stato.bozza) return;
      const t = trova(e), sopra = t && t.l.id === stato.linea && t.punto !== undefined ? t.punto : null;
      disegno().classList.toggle("presa", !!t);
      if (sopra !== stato.sopra) { stato.sopra = sopra; strati(); }
      return;
    }
    if (!d.mosso && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 3) return;
    if (d.tipo === "vista") {
      if (!d.mosso) { d.mosso = trascinato = true; riquadro.setPointerCapture(d.id); }
      const a = new DOMPoint(d.x, d.y).matrixTransform(d.inversa), b = new DOMPoint(e.clientX, e.clientY).matrixTransform(d.inversa);
      stato.vista = V.sposta(d.vista, stato.piena, a.x - b.x, a.y - b.y); ctx.ridisegnaSezione();
      return;
    }
    const l = lineaAttiva();
    let punti;
    if (d.tipo === "linea") {
      punti = trasla(d.punti, nelDisegno(e).y - d.da, stato.passo);
      if (!d.mosso && punti === d.punti) return;
      if (punti === d.punti) punti = [...d.punti]; // ritorno al punto di partenza
    } else {
      const t = bersaglio(e), q = t ?? nelDisegno(e);
      punti = sposta(l.obj[l.k], d.i, q.x, q.y, { profilo: l.profilo, passo: t ? 0 : stato.passo });
      stato.sopra = d.i;
      if (punti === l.obj[l.k]) return strati();
    }
    if (!d.mosso) { d.mosso = true; blocca(true); stato.ferma = disegno().getAttribute("viewBox"); scrivi(l, punti); ctx.cambiato(l); tabella(); }
    else { scrivi(l, punti); ctx.allinea(l); tabella(); ctx.ridisegnaSezione(); }
  });
  /** Durante il trascinamento la pagina non si accorcia: il disegno resta dov'è anche quando i risultati spariscono. */
  const blocca = (si) => { for (const n of [document.body, riquadro.closest("section")]) n.style.minHeight = si ? n.offsetHeight + "px" : ""; };
  function rilascia() {
    const d = stato.trascina; if (!d) return;
    stato.trascina = null;
    if (d.tipo === "vista") return;
    stato.ferma = null; blocca(false);
    if (d.mosso) { ctx.cambiato(lineaAttiva()); ctx.concluso(); } else strati();
  }
  riquadro.addEventListener("pointerup", rilascia);
  riquadro.addEventListener("pointercancel", rilascia);
  riquadro.addEventListener("dblclick", (e) => {
    if (!stato.attiva || stato.bozza || !pronto()) return;
    const t = trova(e); if (!t || t.segmento === undefined) return;
    e.preventDefault();
    if (t.l.id !== stato.linea) scegli(t.l.id);
    const b = bersaglio(e), q = b ?? nelDisegno(e), r = aggiungiSu(t.l.obj[t.l.k], t.segmento, q.x, q.y, { passo: stato.passo, esatto: !!b });
    if (!r) return ctx.messaggio("Punto non aggiunto: troppo vicino a un punto esistente per il passo scelto.");
    stato.sopra = r.i; applica(t.l, r.punti); tabella();
  });
  riquadro.addEventListener("contextmenu", (e) => {
    if (!stato.attiva || stato.bozza || !pronto()) return;
    e.preventDefault();
    const t = trova(e); if (!t || t.punto === undefined) return;
    if (t.l.id !== stato.linea) scegli(t.l.id);
    if (t.punto === 0 || t.punto === t.l.punti.length - 1) return ctx.messaggio("Gli estremi si eliminano solo dalla tabella: cambiano la larghezza della linea.");
    stato.sopra = null; applica(t.l, elimina(t.l.obj[t.l.k], t.punto)); tabella();
  });

  // ---------- linea nuova ----------
  function fineBozza() {
    const punti = stato.bozza; if (!punti) return;
    stato.bozza = null;
    if (punti.length >= 2) applica(lineaAttiva(), punti); else ctx.messaggio("Linea non creata: servono almeno due punti.");
    tabella(); ctx.ridisegnaSezione();
  }
  $("disegna").addEventListener("click", () => { stato.bozza = []; comandi(); ctx.ridisegnaSezione(); ctx.messaggio("Linea nuova: un clic per punto, da sinistra a destra; poi «Fine» o Esc."); });
  $("fine").addEventListener("click", fineBozza);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") fineBozza(); });

  // ---------- sopra il disegno: scala, righelli, maniglie ----------
  const NS = "http://www.w3.org/2000/svg";
  const crea = (t, a, scritta) => { const e = document.createElementNS(NS, t); for (const [k, v] of Object.entries(a)) e.setAttribute(k, v); if (scritta !== undefined) e.textContent = scritta; return e; };
  const finito = (q) => Number.isFinite(q.x) && Number.isFinite(q.y);
  function strati() {
    const s = disegno(); if (!s) return;
    s.querySelector("g.modifica")?.remove(); s.querySelector("g.righello")?.remove();
    const m = s.getScreenCTM(), u = m && m.a > 0 ? 1 / m.a : 0.2, k = ky();
    const [vx, vy, vw, vh] = s.getAttribute("viewBox").split(" ").map(Number);
    if (stato.vista || k !== 1) {
      const r = crea("g", { class: "righello" }), corpo = 11.5 * u, et = (v) => testo(Math.round(v * 1000) / 1000);
      const passo = (ampiezza) => { const g = 10 ** Math.floor(Math.log10(ampiezza / 4)); return [1, 2, 5, 10].map((n) => n * g).find((v) => ampiezza / v <= 6); };
      const scritta = (x, y, t, a = {}) => r.append(crea("text", { x, y, "font-size": corpo, "stroke-width": 3 * u, ...a }, t));
      if (k !== 1) scritta(vx + vw - 4 * u, vy + corpo, `scala verticale ×${k}`, { "text-anchor": "end", "font-weight": 700 });
      if (stato.vista) { // ingrandita: gli assi possono essere fuori vista
        const px = passo(vw), py = passo(vh / k);
        for (let v = Math.ceil(vx / px) * px; v < vx + vw; v += px) if (v > vx + 0.08 * vw) scritta(v, vy + vh - 4 * u, `${et(v)} m`, { "text-anchor": "middle" });
        for (let v = Math.ceil(-(vy + vh) / k / py) * py; v < -vy / k; v += py) if (-v * k < vy + vh - 2 * corpo && -v * k > vy + corpo) scritta(vx + 4 * u, -v * k, `${et(v)} m`);
      }
      s.append(r);
    }
    if (!stato.attiva) return;
    const l = lineaAttiva(), g = crea("g", { class: "modifica" });
    const percorso = (punti, classe) => { if (punti.length > 1 && punti.every(finito)) g.append(crea("path", { class: classe, d: "M" + punti.map((q) => `${q.x} ${-q.y * k}`).join("L"), "vector-effect": "non-scaling-stroke" })); };
    const tondo = (q, i) => { if (finito(q)) g.append(crea("circle", { class: "punto" + (i === stato.sopra ? " sopra" : ""), "data-punto": i, cx: q.x, cy: -q.y * k, r: (i === stato.sopra ? 6.5 : 5) * u, "vector-effect": "non-scaling-stroke" })); };
    if (stato.bozza) { percorso(stato.bozza, "bozza"); stato.bozza.forEach(tondo); }
    else { percorso(l.punti, "linea-attiva"); l.punti.forEach(tondo); }
    const q = stato.sopra === null || stato.bozza ? null : l.punti[stato.sopra];
    if (q) {
      const destra = q.x > vx + vw / 2;
      g.append(crea("text", { class: "etichetta", x: q.x + (destra ? -9 : 9) * u, y: -q.y * k - 9 * u, "font-size": 13 * u, "stroke-width": 3 * u, "text-anchor": destra ? "end" : "start" }, `x = ${testo(q.x)} m · quota ${testo(q.y)} m`));
    }
    s.append(g);
  }

  $("modifica").addEventListener("change", () => { stato.attiva = $("modifica").checked; stato.sopra = null; stato.bozza = null; $("modifica-opzioni").hidden = !stato.attiva; comandi(); ctx.ridisegnaSezione(); });
  $("passo").addEventListener("change", () => { stato.passo = Number($("passo").value); });
  $("aggancio").addEventListener("change", () => { stato.aggancio = $("aggancio").checked; });
  $("tutta").addEventListener("change", () => { stato.tutta = $("tutta").checked; });
  for (const id of ["linea", "linea-tabella"]) $(id).addEventListener("change", () => scegli($(id).value));

  return {
    tabella,
    /** Da chiamare dopo ogni disegno della sezione: vista scelta, scritte e retini della stessa grandezza, maniglie. */
    dopoDisegno() {
      const s = disegno(); if (!s) return;
      const [x, y, w, h] = s.getAttribute("viewBox").split(" ").map(Number);
      if (!stato.ferma) stato.piena = { x, y, w, h };
      const v = stato.vista;
      $("nota-scala").textContent = stato.scala === 1 ? "Stessa scala sui due assi." : `Quote amplificate ×${stato.scala}: le pendenze apparenti sono maggiori di quelle reali.`;
      s.classList.toggle("in-modifica", stato.attiva); s.classList.toggle("ingrandita", !!v);
      if (stato.ferma) s.setAttribute("viewBox", stato.ferma);
      else if (v) s.setAttribute("viewBox", [v.x, v.y, v.w, v.h].join(" "));
      if (v) {
        const r = v.w / stato.piena.w;
        for (const t of s.querySelectorAll("text")) t.setAttribute("font-size", Number(t.getAttribute("font-size")) * r);
        for (const p of s.querySelectorAll("pattern")) p.setAttribute("patternTransform", p.getAttribute("patternTransform").replace(/\d+(\.\d+)?(e-?\d+)?/g, (n) => Number(n) * r));
      }
      strati();
    },
    scala: () => stato.scala,
    lasciaBozza() { stato.bozza = null; },
    azzera() {
      Object.assign(stato, { linea: "profilo", attiva: false, sopra: null, trascina: null, ferma: null, vista: null, scala: 1, aggancio: true, tutta: false, bozza: null });
      $("modifica").checked = $("tutta").checked = false; $("aggancio").checked = true; $("scala-v").value = "1"; $("modifica-opzioni").hidden = true; $("coordinate").textContent = "";
    },
    trascinando: () => !!stato.trascina && stato.trascina.tipo !== "vista",
  };
}
