// GeoHub-SlopeSite — interfaccia: inserimento dei dati, importazioni, calcolo nel Web Worker, risultati.
// Copyright (C) 2026 Fabio Duronio — AGPL-3.0 con i termini aggiuntivi del file NOTICE.
import { avvisiG2, CATEGORIE_Q, senzaPsi2 } from "../moduli/carichi.js";
import { el, num, numFS, testo, tabella } from "./dom.js";
import { nuovoDocumento, nuovoStrato, normalizza, serializza, deserializza, nomeFile } from "../modello/file.js";
import { validaProgetto, PARAMETRI } from "../modello/progetto.js";
import { leggiPunti, scriviPunti, orienta, leggiDxf, avvioRapido } from "../modello/importa.js";
import { RETINI, RETINO_NESSUNO } from "../modello/retini.js";
import { GENESI, ETICHETTE_GENESI } from "../modello/genesi.js";
import { csvConci } from "../modello/csv.js";
import { CONDIZIONI } from "../moduli/norma.js";
import { CONCI, SPESSORE_MIN_M } from "../moduli/costanti.js";
import { disegnaSezione, legendaStrati, coloreFs, CLASSI_FS } from "./sezione.js";
import * as R from "./risultati.js";
import { costruisciStampa } from "./stampa.js";
import { ESEMPI } from "./esempi.js";
import { Cronologia, notaAffioramenti } from "./modifica.js";
import { creaEditor } from "./editor.js";
import { SCHEDE, DETTAGLI, NOMI_CAMPI, campoErrore, mancanti, tinta } from "./disposizione.js";

const $ = (id) => document.getElementById(id);
let p = nuovoDocumento();
let ris = null, indef = null, retro = null, sens = null, scelta = null; // risultati: mai salvati
const vista = { condizione: "statica", successive: true, prove: false, filtro: null, concio: null };

// ---------- calcolo nel Web Worker ----------
let worker = null, corrente = null, ident = 0;
function calcola(tipo, extra = {}) {
  interrompi();
  return new Promise((ok) => { // in caso di errore resta il messaggio: nessun risultato
    worker ??= new Worker("app/worker.js", { type: "module" });
    const id = ++ident;
    corrente = { id, ok };
    worker.onmessage = (e) => {
      if (e.data.id !== id) return;
      if (e.data.avanzamento !== undefined) { $("avanzamento").value = e.data.avanzamento; $("fase").textContent = "Calcolo: " + e.data.testo; return; }
      fineCalcolo();
      if (e.data.errore) { messaggio("Calcolo interrotto: " + e.data.errore); } else ok(e.data.risultato);
    };
    worker.onerror = (e) => { fineCalcolo(); worker = null; messaggio("Il calcolo non è partito: " + (e.message || "errore del Web Worker")); };
    $("avanzamento").hidden = false; $("avanzamento").value = 0; $("interrompi").hidden = false; $("fase").textContent = "Calcolo in corso"; $("calcola").textContent = "Calcolo…";
    worker.postMessage({ id, tipo, progetto: normalizza(p), ...extra });
  });
}
function fineCalcolo() { corrente = null; $("avanzamento").hidden = true; $("interrompi").hidden = true; $("fase").textContent = ""; $("calcola").textContent = "Calcola"; }
function interrompi() { if (corrente) { worker.terminate(); worker = null; fineCalcolo(); } }
function messaggio(t) { $("messaggio").textContent = t ?? ""; $("messaggio").hidden = !t; }

// ---------- controlli ----------
/** Errori dell'interfaccia: testi non numerici e coppie di vincoli incomplete, che il motore leggerebbe come vuote. */
function erroriInterfaccia() {
  const e = [];
  if (document.querySelector("main .errato:not(#imp-testo)")) e.push("Correggere i campi evidenziati in rosso");
  const o = p.superficie.opzioni;
  if (p.superficie.tipo === "ricerca") for (const [k, nome] of [["zonaIngresso", "Zona di ingresso"], ["zonaUscita", "Zona di uscita"], ["passaggio", "Punto di passaggio"]])
    if (o[k] && Object.values(o[k]).filter((v) => v !== null && v !== undefined).length === 1) e.push(nome + ": inserire entrambi i valori o nessuno");
  return e;
}
function controlli() {
  const v = validaProgetto(normalizza(p)), errori = [...erroriInterfaccia(), ...v.errori];
  $("errori").replaceChildren(...(errori.length ? errori.map(voceErrore) : [el("li", { class: "ok" }, "Nessun errore nei dati. Le singole condizioni possono richiedere altri dati: vedi il quadro.")]));
  $("avvisi").replaceChildren(...v.avvisi.concat(v.avvisiSisma, v.avvisiPsi2, senzaPsi2(p.sezione.sovraccarichi, p.opera), avvisiG2(p.sezione.sovraccarichi), notaAffioramenti(p)).map((t) => el("li", {}, t)));
  $("calcola").disabled = errori.length > 0;
  segnaSchede(errori); segnaTerreni(); disegnaStato(errori); statoStoria();
  return errori;
}
/** Ogni modifica agli ingressi cancella i risultati: non si mostrano numeri superati. */
function modificato() {
  interrompi(); if (!editor.trascinando()) messaggio(""); // durante il trascinamento nulla deve muovere il disegno
  ris = indef = retro = sens = scelta = null; vista.concio = null;
  controlli(); disegnaRisultati();
  if (p.opera && !$("punti").contains(document.activeElement)) editor.tabella();
}

// ---------- punti, modifica sulla sezione, Annulla e Ripeti ----------
let storia = new Cronologia(p);
const editor = creaEditor({
  doc: () => p, leggiNum: (s) => leggiNum(s), grezzo: (o, k) => grezzo(o, k), ricorda: (o, k, t) => ricorda(o, k, t),
  cambiato(linea) { this.allinea(linea); modifiche = true; modificato(); },
  // il testo della stessa linea si allinea (se non è quello in cui si sta scrivendo)
  allinea(linea) {
    const t = linea.id === "profilo" || linea.id === "falda" ? document.querySelector(`textarea[data-campo="${linea.id}"]`)
      : document.querySelector(`[data-terreno="${p.sezione.strati.indexOf(linea.obj)}"] textarea[data-campo="base"]`);
    if (t && t !== document.activeElement) { t.value = scriviPunti(linea.obj[linea.k]); t.classList.remove("errato"); t.parentElement.querySelector(".err").textContent = ""; }
  },
  concluso: () => registra(), ridisegnaSezione: () => disegnaSezioneVideo(), messaggio: (t) => messaggio(t),
});
/** Un testo non valido non entra nella cronologia: Annulla torna all'ultimo stato registrato. */
const sospeso = () => !!document.querySelector("main .errato:not(#imp-testo)");
function statoStoria() {
  $("annulla").disabled = !storia.puoAnnullare(p, sospeso()); $("ripeti").disabled = !storia.puoRipetere(p, sospeso());
}
function registra() { if (!sospeso() && !editor.trascinando()) storia.registra(p); statoStoria(); }
function ripristina(doc) {
  if (!doc) return;
  interrompi(); editor.lasciaBozza(); p = doc; grezzi = new WeakMap(); messaggio("");
  disegnaForm(); modificato(); modifiche = true;
}
const annulla = () => ripristina(storia.annulla(p, sospeso()));
const ripeti = () => ripristina(storia.ripeti(p, sospeso()));

// ---------- schede ed errori ----------
let scheda = "verifica", ultimiErrori = [];
const aperti = new Set(); // terreni con i dettagli aperti
const PANNELLI = { verifica: "p-verifica", geometria: "s-geometria", terreni: "s-terreni", acqua: "s-acqua", sisma: "p-sisma", ricerca: "s-superficie" };
function mostraScheda(id) {
  scheda = p.opera ? id : "verifica";
  for (const [k] of SCHEDE) {
    const t = $("tab-" + k), si = k === scheda;
    t.setAttribute("aria-selected", String(si)); t.tabIndex = si ? 0 : -1; t.disabled = !p.opera && k !== "verifica";
    $(PANNELLI[k]).hidden = !si;
  }
}
function creaSchede() {
  $("schede").replaceChildren(...SCHEDE.map(([k, nome]) => {
    const b = el("button", { type: "button", role: "tab", id: "tab-" + k, "aria-controls": PANNELLI[k] }, nome);
    b.addEventListener("click", () => mostraScheda(k));
    return b;
  }));
  $("schede").addEventListener("keydown", (e) => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d || !p.opera) return;
    const k = SCHEDE[(SCHEDE.findIndex((s) => s[0] === scheda) + d + SCHEDE.length) % SCHEDE.length][0];
    mostraScheda(k); $("tab-" + k).focus(); e.preventDefault();
  });
}
const schedaDi = (nodo) => Object.entries(PANNELLI).find(([, id]) => $(id).contains(nodo))?.[0] ?? null;
const campiErrati = () => [...document.querySelectorAll("main .errato:not(#imp-testo)")];
/** Segno sulle schede con errori: quelli dei Controlli e i campi in rosso. */
function segnaSchede(errori) {
  const conteggi = {};
  for (const t of errori) { const d = campoErrore(t, p); if (d) conteggi[d.scheda] = (conteggi[d.scheda] ?? 0) + 1; }
  for (const c of campiErrati()) { const k = schedaDi(c); if (k) conteggi[k] = (conteggi[k] ?? 0) + 1; }
  for (const [k] of SCHEDE) {
    const t = $("tab-" + k); t.querySelector(".segno")?.remove();
    if (conteggi[k] && p.opera) t.append(el("span", { class: "segno", title: conteggi[k] === 1 ? "1 errore" : conteggi[k] + " errori" }, "!"));
  }
}
function voceErrore(t) {
  const b = el("button", { type: "button", title: "Apri il campo" }, t);
  b.addEventListener("click", () => vaiErrore(t));
  return el("li", {}, b);
}
/** Clic su un errore: scheda, eventuale riga del terreno, campo. */
function vaiErrore(t) {
  let nodo, k;
  if (t.startsWith("Correggere i campi")) { nodo = campiErrati()[0]; k = nodo && schedaDi(nodo); }
  else {
    const d = campoErrore(t, p); if (!d) return;
    k = d.scheda;
    const radice = d.terreno !== undefined ? `[data-terreno="${d.terreno}"] ` : d.carico !== undefined ? `.carichi tbody tr:nth-child(${d.carico + 1}) ` : `#${PANNELLI[k]} `;
    if (d.terreno !== undefined && DETTAGLI.includes(d.campo)) apriDettagli(d.terreno, true);
    nodo = d.campo === "agg-terreno" ? $("agg-terreno") : document.querySelector(radice + `[data-campo="${d.campo}"]`) ?? document.querySelector(radice + "input, " + radice + "select");
  }
  if (k) mostraScheda(k);
  // campo dei risultati (retroanalisi, sensibilità, pendio indefinito): non sta in una scheda
  if (!nodo) return;
  for (let x = nodo.closest("details"); x; x = x.parentElement.closest("details")) x.open = true;
  nodo.scrollIntoView({ block: "center" }); nodo.focus({ preventScroll: true });
}
function disegnaStato(errori = ultimiErrori) {
  ultimiErrori = errori;
  $("stato").textContent = errori.length ? `Calcolo bloccato: ${errori.length === 1 ? "1 errore" : errori.length + " errori"} nei Controlli.`
    : ris ? "Risultati calcolati con i dati inseriti." : "Dati completi: premere «Calcola».";
}
/** FS ed esito per condizione accanto alla sezione. */
function disegnaRiepilogo() {
  $("riepilogo").replaceChildren(el("tbody", {}, ...Object.entries(CONDIZIONI).map(([k, nome]) => {
    const r = ris?.quadro.find((x) => x.condizione === k);
    const b = el("button", { type: "button", disabled: !r, title: "Mostra in sezione" }, nome);
    b.addEventListener("click", () => { vista.condizione = k; vista.filtro = null; scelta = null; vista.concio = null; disegnaRisultati(); });
    const motivo = r ? R.motivoEsito(r) : "";
    return el("tr", { "data-cond": k, class: r && vista.condizione === k ? "scelta" : null }, el("th", {}, b), el("td", { class: "fs" }, r ? numFS(r.fs) : "—"),
      el("td", { title: motivo || null }, el("span", { class: "esito " + (r?.esito === "soddisfatta" ? "si" : r?.esito ? "no" : "nd") }, r ? R.esitoTesto(r) : "da calcolare")));
  })));
}

// ---------- campi ----------
const leggiNum = (s) => { const t = String(s).trim().replace(",", "."); if (t === "") return null; const v = Number(t); return Number.isFinite(v) ? v : NaN; };
const errato = (v) => typeof v === "number" && !Number.isFinite(v);
// Testi non validi, conservati quando il modulo si ridisegna: restano visibili, in rosso, e bloccano il calcolo
let grezzi = new WeakMap();
const grezzo = (obj, k) => grezzi.get(obj)?.[k];
const ricorda = (obj, k, t) => { const g = grezzi.get(obj) ?? {}; if (t === null) delete g[k]; else g[k] = t; grezzi.set(obj, g); };
function campo(etichetta, obj, k, opz = {}) {
  const i = el("input", { type: "text", inputmode: opz.testo ? "text" : "decimal", value: opz.testo ? obj[k] ?? "" : grezzo(obj, k) ?? testo(obj[k]), "data-campo": opz.id, placeholder: opz.vuoto });
  if (!opz.testo) i.classList.toggle("errato", errato(obj[k]));
  i.addEventListener("input", () => {
    if (opz.testo) obj[k] = i.value;
    else { const v = leggiNum(i.value); i.classList.toggle("errato", errato(v)); ricorda(obj, k, errato(v) ? i.value : null); obj[k] = v; }
    modificato();
  });
  return el("label", opz.cls ? { class: opz.cls } : {}, etichetta, i);
}
/** Accelerazione in g con l'equivalente in m/s² accanto al campo: rende visibile un errore di unità. */
function accelerazione(etichetta, obj, k, id) {
  const c = campo(etichetta, obj, k, { id }), e = el("span", { class: "guida equivalente", "data-equivale": id });
  const scrivi = () => (e.textContent = obj[k] > 0 && Number.isFinite(obj[k]) ? `${testo(obj[k])} g = ${num(obj[k] * 9.81, 3)} m/s²` : "");
  c.querySelector("input").addEventListener("input", scrivi); scrivi(); c.append(e);
  return c;
}
function menu(etichetta, valore, voci, suCambio, id) {
  const s = el("select", { "data-campo": id }, ...voci.map(([v, t]) => el("option", { value: v }, t)));
  s.value = valore ?? "";
  s.addEventListener("change", () => suCambio(s.value || null));
  return el("label", {}, etichetta, s);
}
function spunta(etichetta, valore, suCambio, id) {
  const c = el("input", { type: "checkbox", "data-campo": id }); c.checked = valore;
  c.addEventListener("change", () => suCambio(c.checked));
  return el("label", { class: "chk" }, c, etichetta);
}
/** Spezzata come testo «distanza; quota», una riga per punto. */
function campoPunti(etichetta, obj, k, id) {
  const t = el("textarea", { rows: 5, spellcheck: "false", "data-campo": id }), e = el("span", { class: "err" });
  t.value = grezzo(obj, k) ?? scriviPunti(obj[k]);
  const esamina = () => { const r = leggiPunti(t.value); t.classList.toggle("errato", r.errori.length > 0); e.textContent = r.errori.slice(0, 3).join(" · "); return r; };
  if (grezzo(obj, k) !== undefined) esamina();
  t.addEventListener("input", () => {
    const r = esamina();
    ricorda(obj, k, r.errori.length ? t.value : null);
    if (!r.errori.length) obj[k] = r.punti;
    modificato();
  });
  return el("label", { class: "ampio" }, etichetta, t, e);
}
const griglia = (...f) => el("div", { class: "griglia" }, ...f);
const ridisegna = (f) => (v) => {
  // il fuoco torna sul campo che ha provocato il ridisegno
  const a = document.activeElement, id = a?.dataset?.campo, terreno = a?.closest?.("[data-terreno]")?.dataset.terreno;
  f(v); disegnaForm(); modificato(); modifiche = true;
  if (id) document.querySelector((terreno !== undefined ? `[data-terreno="${terreno}"] ` : "") + `[data-campo="${id}"]`)?.focus();
};

// ---------- modulo ----------
function disegnaForm() {
  $("dati").hidden = $("colonna-vista").hidden = $("risultati").hidden = !p.opera;
  mostraScheda(scheda);
  $("tipo").replaceChildren(
    menu("Tipo di verifica", p.opera, [["", "— scegliere —"], ["naturale", "Pendio naturale"], ["scavo_rilevato", "Fronte di scavo o rilevato"]],
      ridisegna((v) => { p.opera = v; if (v !== "naturale") p.statoPendio = null; }), "opera"),
    ...(p.opera === "naturale" ? [menu("Stato del pendio", p.statoPendio, [["", "— scegliere —"], ["prima_rottura", "Prima rottura"], ["quiescente", "Frana quiescente"], ["attiva", "Frana attiva"]], ridisegna((v) => (p.statoPendio = v)), "stato")] : []),
    campo("Nome del lavoro", p, "nome", { testo: true, id: "nome" }));
  if (!p.opera) return;
  const s = p.sezione;
  $("profilo").replaceChildren(griglia(
    campoPunti("Profilo del terreno: distanza; quota (m)", s, "profilo", "profilo"),
    menu("Verso di scivolamento", s.verso, [["", "Automatico (dall'estremo alto al basso)"], ["destra", "Verso destra"], ["sinistra", "Verso sinistra"]], (v) => { s.verso = v; modificato(); }, "verso")));
  disegnaTerreni(); disegnaAcqua(); disegnaSisma(); disegnaMargini(); disegnaSuperficie(); disegnaDestinazioni(); disegnaAltro(); disegnaSensibilita();
  editor.tabella();
}

function disegnaTerreni() {
  const s = p.sezione;
  const corpi = s.strati.map((t, i) => {
    const pulsante = (testo, etichetta, f, off) => { const b = el("button", { type: "button", class: "x", "aria-label": etichetta, title: etichetta, disabled: off }, testo); b.addEventListener("click", ridisegna(f)); return b; };
    // le linee di base restano al loro posto quando i terreni si scambiano
    const scambia = (a, b) => () => { const basi = s.strati.map((x) => x.base); [s.strati[a], s.strati[b]] = [s.strati[b], s.strati[a]]; s.strati.forEach((x, k) => (x.base = basi[k])); };
    const tot = t.resistenza === "totali";
    // cella della riga: il nome del campo resta in data-et (telefono) e in aria-label
    const cella = (nome, contenuto, attr = {}) => { const c = contenuto.querySelector("input, select"); c.setAttribute("aria-label", `Terreno ${i + 1}, ${nome}`); return el("td", { "data-et": nome, ...attr }, c); };
    const apri = el("button", { type: "button", class: "x apri", title: "Altri dati del terreno", "aria-label": "Altri dati del terreno " + (i + 1), "aria-expanded": String(aperti.has(t.id)) }, aperti.has(t.id) ? "▾" : "▸");
    apri.addEventListener("click", () => apriDettagli(i, !aperti.has(t.id)));
    const nota = el("button", { type: "button", class: "manca-nota" });
    nota.addEventListener("click", () => {
      const m = mancanti(t, { ultimo: i === s.strati.length - 1, ru: s.falda.tipo === "ru" })[0];
      if (DETTAGLI.includes(m)) apriDettagli(i, true);
      document.querySelector(`[data-terreno="${i}"] [data-campo="${m}"]`)?.focus();
    });
    const c = tinta(t, i), quadretto = c ? el("span", { class: "quadretto" }) : null;
    if (quadretto) quadretto.style.background = c;
    return el("tbody", { class: "terreno", "data-terreno": i },
      el("tr", { class: "riga" },
        el("td", { class: "c-num" }, el("span", { class: "numero" }, String(i + 1), quadretto)),
        cella("Nome", campo("", t, "nome", { testo: true, id: "nome" }), { class: "c-nome" }),
        cella("Resistenza", menu("", t.resistenza, [["", "—"], ["efficaci", "c′, φ′"], ["totali", "c_u"]], ridisegna((v) => (t.resistenza = v)), "resistenza"), { class: "c-res" }),
        cella("γ (kN/m³)", campo("", t, "gamma", { id: "gamma" })), cella("γsat (kN/m³)", campo("", t, "gammaSat", { id: "gammaSat" })),
        ...(tot ? [cella("c_u (kPa)", campo("", t, "cu", { id: "cu" }), { colspan: 2, class: "due" })]
          : t.resistenza ? [cella("c′ (kPa)", campo("", t, "c", { id: "c" })), cella("φ′ (°)", campo("", t, "phi", { id: "phi" }))]
          : [el("td", { colspan: 2, class: "due senza-tipo" }, "scegliere la resistenza")]),
        el("td", { class: "c-apri" }, apri)),
      el("tr", { class: "nota" }, el("td", {}), el("td", { colspan: 7 }, nota)),
      el("tr", { class: "dettagli", hidden: !aperti.has(t.id) }, el("td", { colspan: 8 },
        griglia(
          campo("Natura (per il retino)", t, "natura", { testo: true, id: "natura", vuoto: "es. sabbia limosa" }),
          menu("Genesi (colore CARG)", t.genesi, [["", "non indicata"], ...GENESI.map((g) => [g, ETICHETTE_GENESI[g]])], (v) => { t.genesi = v; modificato(); }, "genesi"),
          menu("Retino CARG", t.retino_carg, [["", "Automatico dalla natura"], ...Object.entries(RETINI).map(([k, r]) => [k, `${k} – ${r.nome}`]), [RETINO_NESSUNO, "Nessun retino"]], (v) => { t.retino_carg = v; modificato(); }, "retino"),
          menu("Parametri di", t.parametri, [["", "— scegliere —"], ...PARAMETRI.map((x) => [x, x])], (v) => { t.parametri = v; modificato(); }, "parametri"),
          ...(s.falda.tipo === "ru" && !tot ? [campo("r_u (0–1)", t, "ru", { id: "ru" })] : []),
          ...(i < s.strati.length - 1 ? [campoPunti("Linea di base: distanza; quota (m), su tutta la larghezza", t, "base", "base")] : [])),
        el("div", { class: "azioni" }, pulsante("↑ Sposta in alto", "Sposta in alto", scambia(i - 1, i), i === 0), pulsante("↓ Sposta in basso", "Sposta in basso", scambia(i, i + 1), i === s.strati.length - 1),
          pulsante("× Elimina", "Elimina il terreno", () => { s.strati.splice(i, 1); if (s.strati.length) s.strati.at(-1).base = null; })))));
  });
  $("terreni").replaceChildren(...(corpi.length ? [el("table", { class: "terreni" },
    el("colgroup", {}, ...["c-n", "", "c-res", "c-v", "c-v", "c-v", "c-v", "c-apri"].map((c) => el("col", { class: c || null }))),
    el("thead", {}, el("tr", {}, ...["n", "Nome", "Resist.", "γ", "γsat", "c′ / c_u", "φ′", ""].map((h) => el("th", {}, h)))), ...corpi)] : []));
  segnaTerreni();
}
function apriDettagli(i, si) {
  const t = p.sezione.strati[i], corpo = document.querySelector(`#terreni tbody[data-terreno="${i}"]`);
  if (!t || !corpo) return;
  if (si) aperti.add(t.id); else aperti.delete(t.id);
  corpo.querySelector(".dettagli").hidden = !si;
  const b = corpo.querySelector("button.apri"); b.textContent = si ? "▾" : "▸"; b.setAttribute("aria-expanded", String(si));
}
/** Obbligatori mancanti: campo evidenziato e scritta sotto la riga (serve anche se il campo è nella parte chiusa). */
function segnaTerreni() {
  const s = p.sezione;
  document.querySelectorAll("#terreni tbody[data-terreno]").forEach((corpo, i) => {
    const t = s.strati[i]; if (!t) return;
    const m = mancanti(t, { ultimo: i === s.strati.length - 1, ru: s.falda.tipo === "ru" });
    corpo.querySelectorAll("[data-campo]").forEach((c) => c.classList.toggle("manca", m.includes(c.dataset.campo)));
    corpo.querySelector(".manca-nota").textContent = m.length ? "da inserire: " + m.map((k) => NOMI_CAMPI[k]).join(", ") : "";
    corpo.querySelector("tr.nota").classList.toggle("senza-nota", !m.length);
  });
}

function disegnaAcqua() {
  const s = p.sezione, f = s.falda;
  const carichi = el("table", { class: "carichi" }, el("thead", {}, el("tr", {}, ...["Nome", "da x (m)", "a x (m)", "q (kPa)", "Tipo", "Categoria (per ψ₂)", "ψ₂", ""].map((h) => el("th", {}, h)))),
    el("tbody", {}, ...s.sovraccarichi.map((q, i) => {
      const ETICHETTE = { nome: "Nome", x1: "da x (m)", x2: "a x (m)", q: "q (kPa)", psi2: "ψ₂" };
      const cella = (k, opz = {}) => { const l = campo("", q, k, { ...opz, id: k }); l.firstElementChild.setAttribute("aria-label", "Sovraccarico " + (i + 1) + ", " + k); return el("td", { "data-et": ETICHETTE[k] }, l); };
      const via = el("button", { type: "button", class: "x", "aria-label": "Elimina il sovraccarico" }, "×"); via.addEventListener("click", ridisegna(() => s.sovraccarichi.splice(i, 1)));
      return el("tr", {}, cella("nome", { testo: true }), cella("x1"), cella("x2"), cella("q"),
        el("td", { "data-et": "Tipo" }, menu("", q.tipo, [["", "—"], ["G1", "G1"], ["G2", "G2"], ["Q", "Q"]], ridisegna((v) => (q.tipo = v)), "tipo")),
        q.tipo === "Q" ? el("td", { "data-et": "Categoria (per ψ₂)", class: "c-cat" }, menu("", q.categoria, [["", "— a mano —"], ...Object.entries(CATEGORIE_Q).map(([k, c]) => [k, c.nome + (c.psi2 === null ? "" : `: ${testo(c.psi2)}`)])],
          ridisegna((v) => { q.categoria = v || null; if (v) { q.psi2 = CATEGORIE_Q[v].psi2; ricorda(q, "psi2", null); } }), "categoria-q")) : null,
        q.tipo === "Q" ? cella("psi2", { vuoto: "da scegliere" }) : null,
        q.tipo === "G2" ? el("td", { "data-et": "Omissione (§2.5.3)", class: "c-cat" }, spunta("può mancare: calcola anche senza", q.omissibile === true, (v) => { q.omissibile = v; modificato(); }, "g2-omissibile-" + i)) : null, el("td", {}, via));
    })));
  const agg = el("button", { type: "button", id: "agg-carico" }, "Aggiungi sovraccarico");
  agg.addEventListener("click", ridisegna(() => s.sovraccarichi.push({ nome: "", x1: null, x2: null, q: null, tipo: null, categoria: null, psi2: null, omissibile: false })));
  $("acqua").replaceChildren(
    griglia(
      menu("Pressioni interstiziali", f.tipo, [["assente", "Falda assente"], ["linea", "Linea piezometrica"], ["ru", "Coefficiente r_u per terreno"]], ridisegna((v) => (f.tipo = v)), "falda-tipo"),
      spunta("Acqua libera a valle (solo statica)", !!s.acquaLibera, ridisegna((v) => (s.acquaLibera = v ? { quota: null } : null)), "acqua"),
      ...(s.acquaLibera ? [campo("Quota dell'acqua libera (m)", s.acquaLibera, "quota", { id: "quota-acqua" })] : []),
      spunta("Fessura di trazione", !!s.fessura, ridisegna((v) => (s.fessura = v ? { profondita: null, acqua: false } : null)), "fessura"),
      ...(s.fessura ? [campo("Profondità della fessura (m)", s.fessura, "profondita", { id: "fessura-z" }),
        spunta("Fessura piena d'acqua", s.fessura.acqua, (v) => { s.fessura.acqua = v; modificato(); }, "fessura-acqua")] : []),
      ...(f.tipo === "linea" ? [campoPunti("Linea piezometrica: distanza; quota (m), su tutta la larghezza", f, "linea", "falda")] : [])),
    el("h3", {}, "Sovraccarichi"), ...(s.sovraccarichi.length ? [el("div", { class: "scorre" }, carichi), el("p", { class: "nota", id: "nota-carichi" }, "Ogni carico ha un solo coefficiente: se sta a cavallo tra la parte che spinge e quella che stabilizza, suddividerlo in due.")] : []), el("div", { class: "azioni" }, agg));
}

function disegnaSisma() {
  const s = p.sisma, nat = p.opera === "naturale";
  const stato = (k) => [el("h3", {}, "Stato limite " + k), griglia(
    accelerazione("a_g in g (non in m/s²)", s[k], "ag", k + "-ag"), campo("S_S", s[k], "SS", { id: k + "-SS" }),
    accelerazione("a_max in g, da risposta sismica locale (facoltativa)", s[k], "amaxRSL", k + "-amax"),
    ...(nat ? [campo(k === "SLV" ? "β_s (solo se a_g > 0,4 g)" : "β_s (tra il valore SLV e 1)", s[k], "beta", { id: k + "-beta" }),
      campo("Motivazione di β_s", s[k], "motivazioneBeta", { testo: true, id: k + "-mot" })] : []))];
  $("sisma").replaceChildren(
    el("p", { class: "guida" }, "a_g, S_S, S_T e categoria si copiano da SismaSite. Si calcolano i due segni di k_v e vale il FS minore. Senza questi dati le condizioni sismiche non si calcolano." +
      (nat ? "" : " Per scavi e rilevati β_s è fissato dal §7.11.4.")),
    griglia(menu("Categoria di sottosuolo", s.categoria, [["", "— scegliere —"], ...["A", "B", "C", "D", "E"].map((x) => [x, x])], (v) => { s.categoria = v; modificato(); }, "categoria"),
      campo("Inclinazione del pendio (°)", s, "inclinazione", { id: "inclinazione" }), campo("Altezza del pendio (m)", s, "altezza", { id: "altezza" }),
      campo("S_T (richiesto con > 15° e > 30 m)", s, "ST", { id: "ST" }), campo("Motivazione di S_T = 1", s, "motivazioneST", { testo: true, id: "ST-mot" })),
    ...stato("SLV"), ...stato("SLD"));
}

function disegnaMargini() {
  const naturale = p.opera === "naturale", cc = naturale ? Object.keys(CONDIZIONI) : [];
  $("margini").replaceChildren(
    el("p", { class: "guida" }, "Condizione post-sisma (statica): Δu uniforme sulla superficie oppure riduzione di c_u, inseriti e motivati."),
    griglia(campo("Δu (kPa)", p.postSisma, "deltaU", { id: "deltaU" }), campo("Riduzione di c_u (0–1)", p.postSisma, "riduzioneCu", { id: "riduzioneCu" }),
      campo("Motivazione", p.postSisma, "motivazione", { testo: true, id: "ps-mot" })),
    el("h3", {}, naturale ? "FS minimo scelto dal progettista" : "FS richiesto dalla norma"),
    el("p", { class: "guida" }, naturale ? "Senza valore (almeno 1) e motivazione l'app mostra il FS ma nessun esito." : "Statica: A2+M2+R2, γ_R = 1,1 (NTC 2018, §6.8.2, Tab. 6.8.I). Sismica SLV e SLD e post-sisma: coefficienti unitari su azioni e parametri geotecnici, γ_R = 1,2 (§7.11.1 e §7.11.4)."),
    ...cc.map((c) => griglia(campo("FS minimo – " + CONDIZIONI[c], p.fsMinimo[c], "valore", { id: "fs-" + c }), campo("Motivazione – " + CONDIZIONI[c], p.fsMinimo[c], "motivazione", { testo: true, id: "fsm-" + c }))));
}

function disegnaSuperficie() {
  const s = p.superficie, o = s.opzioni, corpo = [menu("Superficie", s.tipo, [["ricerca", "Ricerca del cerchio critico"], ["cerchio", "Cerchio assegnato"], ["poligonale", "Poligonale assegnata"]], ridisegna((v) => (s.tipo = v)), "sup-tipo"),
    campo(`Numero di conci (${CONCI.min}–${CONCI.max})`, p.calcolo, "nConci", { id: "conci" })];
  if (s.tipo === "cerchio") corpo.push(campo("Centro x (m)", s, "xc", { id: "xc" }), campo("Centro quota (m)", s, "yc", { id: "yc" }), campo("Raggio (m)", s, "R", { id: "R" }),
    menu("Metodo di riferimento", s.metodo, [["bishop", "Bishop semplificato"], ["spencer", "Spencer"]], (v) => { s.metodo = v; modificato(); }, "metodo"));
  if (s.tipo === "poligonale") corpo.push(campoPunti("Punti della superficie: distanza; quota (m); gli estremi sul profilo o sopra", s, "punti", "poligonale"));
  if (s.tipo === "ricerca") {
    // un campo vuoto toglie il vincolo: il motore applica allora il valore dichiarato
    const vincolo = (etichetta, k, sub) => {
      const i = el("input", { type: "text", inputmode: "decimal", "data-campo": k + (sub ? "-" + sub : ""), value: grezzo(o, k + (sub ?? "")) ?? testo(sub ? o[k]?.[sub] : o[k]), placeholder: k === "spessoreMin" ? String(SPESSORE_MIN_M) : "facoltativo" });
      i.classList.toggle("errato", errato(sub ? o[k]?.[sub] : o[k]));
      i.addEventListener("input", () => {
        const v = leggiNum(i.value); i.classList.toggle("errato", errato(v)); ricorda(o, k + (sub ?? ""), errato(v) ? i.value : null);
        if (sub) { o[k] = { ...o[k], [sub]: v }; if (Object.values(o[k]).every((x) => x === null || x === undefined)) delete o[k]; }
        else if (v === null) delete o[k]; else o[k] = v;
        modificato();
      });
      return el("label", {}, etichetta, i);
    };
    corpo.push(vincolo("Spessore minimo della superficie (m)", "spessoreMin"), vincolo("Quota minima raggiungibile (m)", "quotaMinima"),
      vincolo("Zona di ingresso: da x (m)", "zonaIngresso", "x1"), vincolo("Zona di ingresso: a x (m)", "zonaIngresso", "x2"),
      vincolo("Zona di uscita: da x (m)", "zonaUscita", "x1"), vincolo("Zona di uscita: a x (m)", "zonaUscita", "x2"),
      vincolo("Passaggio obbligato: x (m)", "passaggio", "x"), vincolo("Passaggio obbligato: quota (m)", "passaggio", "y"));
  }
  $("superficie").replaceChildren(griglia(...corpo));
}

// ---------- importazione ----------
let dxf = null;
function destinazioni() {
  return [["profilo", "Profilo del terreno"], ["falda", "Linea piezometrica"], ...p.sezione.strati.slice(0, -1).map((t, i) => ["base:" + i, "Base del terreno " + (i + 1)]), ["poligonale", "Superficie poligonale"]];
}
function disegnaDestinazioni() {
  const s = $("imp-dest"), v = s.value;
  s.replaceChildren(...destinazioni().map(([k, t]) => el("option", { value: k }, t)));
  if (destinazioni().some(([k]) => k === v)) s.value = v;
}
function puntiImport() {
  if (dxf) { const i = Number(document.querySelector("#imp-dxf select")?.value ?? 0), sp = dxf.spezzate[i], k = leggiNum($("imp-scala")?.value ?? "1");
    if (!(k > 0)) return { punti: [], errori: ["Fattore di scala non valido"], note: [] };
    return { punti: sp.punti.map((q) => ({ x: q.x * k, y: q.y * k })), errori: sp.chiusa ? ["La polilinea è chiusa: serve una spezzata aperta"] : [], note: dxf.note }; }
  return leggiPunti($("imp-testo").value);
}
function anteprima() {
  const r = puntiImport(), o = orienta(r.punti), errori = [...r.errori], box = $("imp-anteprima");
  if (o.errore) errori.push(o.errore);
  if (r.punti.length === 1) errori.push("Servono almeno due punti");
  $("imp-conferma").disabled = errori.length > 0 || r.punti.length < 2;
  $("imp-conferma").dataset.punti = JSON.stringify(o.punti);
  if (!r.punti.length && !errori.length) return box.replaceChildren();
  const prova = { ...nuovoDocumento(), sezione: { ...nuovoDocumento().sezione, profilo: o.punti } };
  const d = !o.errore && o.punti.length > 1 ? disegnaSezione(prova, { prefisso: "imp", titolo: "Anteprima" }) : null;
  box.replaceChildren(
    ...(errori.length ? [el("ul", { class: "errori" }, ...errori.slice(0, 8).map((t) => el("li", {}, t)))] : []),
    el("ul", { class: "note" }, ...[...r.note, o.nota].filter(Boolean).map((t) => el("li", {}, t))),
    el("p", { class: "guida" }, `${o.punti.length} punti` + (o.punti.length ? `: x da ${num(Math.min(...o.punti.map((q) => q.x)))} a ${num(Math.max(...o.punti.map((q) => q.x)))} m, quota da ${num(Math.min(...o.punti.map((q) => q.y)))} a ${num(Math.max(...o.punti.map((q) => q.y)))} m` : "")),
    ...(d ? [d] : []),
    el("div", { class: "alto" }, tabella("anteprima", ["distanza (m)", "quota (m)"], o.punti.map((q) => [num(q.x, 3), num(q.y, 3)]))));
}
function mostraDxf() {
  if (!dxf) return $("imp-dxf").replaceChildren();
  const s = el("select", {}, ...dxf.spezzate.map((sp, i) => el("option", { value: i }, `layer «${sp.strato}» – ${sp.tipo}, ${sp.punti.length} punti, x ${num(Math.min(...sp.punti.map((q) => q.x)))}…${num(Math.max(...sp.punti.map((q) => q.x)))}${sp.chiusa ? " (chiusa)" : ""}`)));
  const k = el("input", { id: "imp-scala", type: "text", inputmode: "decimal", value: "1" });
  s.addEventListener("change", anteprima); k.addEventListener("input", anteprima);
  $("imp-dxf").replaceChildren(griglia(el("label", {}, "Linea del DXF", s), el("label", {}, "Metri per unità del disegno", k)));
}
function svuotaImport() { dxf = null; $("imp-testo").value = ""; $("imp-file").value = ""; mostraDxf(); $("imp-anteprima").replaceChildren(); $("imp-conferma").disabled = true; }
async function leggiFile(f) {
  if (f.size > 20e6) throw new Error("File troppo grande (massimo 20 MB)");
  const b = await f.arrayBuffer();
  try { return new TextDecoder("utf-8", { fatal: true }).decode(b); } catch { return new TextDecoder("windows-1252").decode(b); }
}

// ---------- sezione e risultati ----------
const nomeTerreno = (id) => { const i = p.sezione.strati.findIndex((t) => t.id === id); return i < 0 ? String(id ?? "—") : `${i + 1}. ${p.sezione.strati[i].nome || p.sezione.strati[i].natura || "terreno"}`; };
const condizioneVista = () => ris?.quadro.find((r) => r.condizione === vista.condizione) ?? null;
const risultatoMostrato = () => scelta ?? condizioneVista();

function disegnaSezioneVideo() {
  const r = risultatoMostrato(), superfici = [];
  let superficie = null;
  if (r?.superficie) {
    superficie = r.superficie;
    superfici.push({ superficie, colore: "#b2182b", spessore: 2.8, classe: scelta ? "scelta" : "critica", taglio: r.fessura, centro: true });
    const base = condizioneVista();
    if (vista.successive) (base.successive ?? []).forEach((e, i) => superfici.push({ superficie: e.superficie, colore: "#333", spessore: 0.9, classe: "successiva", tratteggio: "4 3", dati: { successiva: i } }));
    if (vista.prove) {
      const soglia = vista.filtro ?? Infinity;
      (base.prove ?? []).forEach((e, i) => { if (e.fs <= soglia) superfici.push({ superficie: e.superficie, colore: coloreFs(e.fs), spessore: 0.8, classe: "prova", dati: { prova: i } }); });
    }
  } else if (p.superficie.tipo === "poligonale" && p.superficie.punti.length > 1 && p.superficie.punti.every((q, i, a) => !i || q.x > a[i - 1].x)) {
    const pp = p.superficie.punti;
    superfici.push({ superficie: { tipo: "poligonale", punti: pp, xIngresso: pp[0].x, xUscita: pp.at(-1).x }, colore: "#b2182b", spessore: 1.6, classe: "assegnata", tratteggio: "6 4" });
  }
  const d = disegnaSezione(p, { tinte: true, scalaY: editor.scala(), superfici, conci: r?.conci, concio: vista.concio, superficieConci: superficie });
  $("sezione").replaceChildren(d ?? el("p", { class: "guida" }, "La sezione compare quando il profilo ha almeno due punti con distanze crescenti."));
  editor.dopoDisegno();
  $("legenda").replaceChildren(...legendaStrati(p, "v", { tinte: true }).map((l) => el("li", {}, l.campione, l.testo)));
  $("legenda-fs").hidden = !(vista.prove && r);
  $("legenda-fs").replaceChildren(el("li", {}, "Superfici provate:"), ...CLASSI_FS.map((c) => {
    const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.setAttribute("width", 22); s.setAttribute("height", 8);
    const l = document.createElementNS("http://www.w3.org/2000/svg", "rect"); for (const [k, v] of Object.entries({ x: 0, y: 2, width: 22, height: 4, fill: c.colore })) l.setAttribute(k, v); s.append(l);
    return el("li", {}, s, c.nome);
  }));
}

function disegnaVista() {
  const v = $("vista"), r = condizioneVista();
  v.hidden = !ris; if (!ris) return v.replaceChildren();
  const ridis = () => { scelta = null; vista.concio = null; disegnaRisultati(); };
  const ultimo = menu("Condizione", vista.condizione, ris.quadro.map((x) => [x.condizione, `${x.nome} – FS ${x.fs === null ? "non calcolato" : numFS(x.fs)}`]), (x) => { vista.condizione = x; vista.filtro = null; ridis(); }, "vista-cond");
  v.replaceChildren(ultimo);
  if (r?.successive?.length) v.append(spunta("10 successive", vista.successive, (x) => { vista.successive = x; disegnaSezioneVideo(); }, "vista-successive"));
  if (r?.prove?.length) {
    v.append(spunta(`Superfici provate (${r.prove.length})`, vista.prove, (x) => { vista.prove = x; if (x && vista.filtro === null) vista.filtro = Math.ceil(r.fs * 12) / 10; disegnaRisultati(); }, "vista-prove"));
    if (vista.prove) {
      const i = el("input", { type: "text", inputmode: "decimal", value: testo(vista.filtro), "data-campo": "filtro" });
      i.addEventListener("change", () => { const x = leggiNum(i.value); vista.filtro = Number.isFinite(x) ? x : null; disegnaSezioneVideo(); });
      v.append(el("label", {}, "solo con FS ≤", i), el("span", { class: "guida" }, "Clic su una superficie per vederne conci e forze."));
    }
  }
}

function disegnaDettaglio() {
  const r = risultatoMostrato();
  $("s-dettaglio").hidden = !ris;
  if (!ris) return $("dettaglio").replaceChildren();
  const corpo = [el("h3", {}, (scelta ? "Superficie scelta – " : "Superficie di riferimento – ") + r.nome),
    el("p", {}, R.descriviSuperficie(r.superficie)), el("p", {}, el("strong", {}, `FS = ${numFS(r.fs)}`), ` · ${R.esitoTesto(r)}${R.motivoEsito(r) ? ": " + R.motivoEsito(r) : ""}`),
    ...(r.metodi ? [R.tabellaMetodi(r)] : []), ...R.messaggi(r)];
  const azioni = el("div", { class: "azioni" });
  const pulsante = (id, t, f) => { const b = el("button", { type: "button", id }, t); b.addEventListener("click", f); azioni.append(b); };
  if (scelta) pulsante("torna-critica", "Torna alla superficie di riferimento", () => { scelta = null; vista.concio = null; disegnaRisultati(); });
  if (r.superficie && p.superficie.tipo === "ricerca") pulsante("assegna", "Usa come superficie assegnata", () => {
    const s = r.superficie; Object.assign(p.superficie, { tipo: "cerchio", xc: s.xc, yc: s.yc, R: s.R }); disegnaForm(); modificato();
  });
  if (r.conci) pulsante("csv-conci", "CSV dei conci", () => scarica(csvConci(r, nomeTerreno), nomeFile(p, `-conci-${r.condizione}.csv`), "text/csv;charset=utf-8"));
  corpo.push(azioni);
  if (r.conci) {
    const c = vista.concio === null ? null : r.conci[vista.concio];
    if (c) corpo.push(el("p", { id: "forze" }, `Concio ${c.n} – forze per metro: peso e carichi V = ${num(c.V, 1)} kN; orizzontale H = ${num(c.H, 1)} kN; N′ = ${num(c.Nefficace, 1)} kN; pressione interstiziale u = ${num(c.u, 1)} kPa; resistenza disponibile T = c·l + N′·tan φ = ${num(c.Tresistente, 1)} kN (da dividere per FS).` +
      (c.Emonte === null ? "" : ` Spinte d'interconcio: E monte = ${num(c.Emonte, 1)} kN, E valle = ${num(c.Evalle, 1)} kN.`)));
    const t = R.tabellaConci(r.conci, nomeTerreno, vista.concio);
    t.addEventListener("click", (e) => { const tr = e.target.closest("tr[data-concio]"); if (tr) scegliConcio(Number(tr.dataset.concio)); });
    const d = el("details", { id: "conci" }, el("summary", {}, `Tabella dei ${r.conci.length} conci (da monte a valle)`), el("div", { class: "scorre alto" }, t));
    d.open = vista.tabella === true; d.addEventListener("toggle", () => (vista.tabella = d.open));
    corpo.push(d);
  }
  const base = condizioneVista();
  if (base.successive?.length) {
    const t = tabella("successive", ["n", "FS (Bishop)", "Superficie", ""], base.successive.map((e, i) =>
      [String(i + 1), numFS(e.fs), R.descriviSuperficie(e.superficie), el("button", { type: "button", "data-vedi": i }, "Vedi")]));
    t.addEventListener("click", (e) => { const b = e.target.closest("button[data-vedi]"); if (b) scegli(base.successive[Number(b.dataset.vedi)]); });
    corpo.push(el("h3", {}, "Le superfici successive"), el("div", { class: "scorre" }, t));
  }
  if (base.conteggi) corpo.push(el("h3", {}, "Superfici scartate"), R.tabellaScartate(base.conteggi));
  $("dettaglio").replaceChildren(...corpo);
}
function scegliConcio(i) { vista.concio = i; vista.tabella = true; disegnaSezioneVideo(); disegnaDettaglio(); }
async function scegli(e) {
  const s = e.superficie, cond = vista.condizione;
  const r = await calcola("superficie", { condizione: cond, superficie: { tipo: "cerchio", xc: s.xc, yc: s.yc, R: s.R, xIngresso: s.xIngresso, xUscita: s.xUscita, metodo: "bishop" } });
  scelta = r; vista.concio = null; disegnaSezioneVideo(); disegnaDettaglio();
}

function disegnaAltro() {
  const k = ris?.kc;
  $("kc").replaceChildren(el("h3", {}, "Coefficiente sismico critico (informativo)"), el("p", {}, !k ? "Si calcola con il pulsante «Calcola»."
    : k.kc === null ? "Non determinato: " + (k.errori ?? []).join(" · ") : R.testoKc(k)),
    ...(k?.avvisi?.length ? [el("ul", { class: "avvisi" }, ...k.avvisi.map((t) => el("li", {}, t)))] : []));
  // retroanalisi
  const d = p.retroanalisi, va = el("button", { type: "button", id: "retro-calcola", disabled: p.superficie.tipo === "ricerca" }, "Calcola φ′");
  va.addEventListener("click", async () => {
    if (controlli().length) return messaggio("Correggere prima gli errori nei dati");
    const x = await calcola("retroanalisi", { dati: { ...d } }); retro = { ...x, terreno: d.terreno }; disegnaAltro();
  });
  const terreni = () => [["", "— scegliere —"], ...p.sezione.strati.map((t) => [t.id, nomeTerreno(t.id)])];
  $("retro").replaceChildren(el("h3", {}, "Retroanalisi: φ′ per FS = 1 sulla superficie assegnata"),
    ...(p.superficie.tipo === "ricerca" ? [el("p", { class: "guida" }, "Richiede una superficie assegnata (cerchio o poligonale), in condizioni statiche.")] : []),
    griglia(menu("Terreno", d.terreno, terreni(), (v) => { d.terreno = v; retro = null; disegnaAltro(); }, "retro-terreno"), campoLocale("c′ fissata (kPa)", d, "c", () => (retro = null), "retro-c")),
    el("div", { class: "azioni" }, va),
    ...(retro ? [el("p", { id: "retro-esito", class: "superato" }, retro.phi === null ? "Nessun risultato: " + retro.errori.join(" · ") : `φ′ = ${num(retro.phi, 2)}° (c′ = ${num(retro.c, 1)} kPa, ${R.METODI_NOMI[retro.metodo]}).`),
      ...(retro.avvisi?.length ? [el("ul", { class: "avvisi superato" }, ...retro.avvisi.map((t) => el("li", {}, t)))] : [])] : []));
  // pendio indefinito
  const pi = () => (p.pendioIndefinito ??= { beta: null, z: null, hw: null, terreno: null });
  const q = p.pendioIndefinito ?? {}, bi = el("button", { type: "button", id: "indef-calcola" }, "Calcola il pendio indefinito");
  bi.addEventListener("click", async () => {
    pi(); if (controlli().some((t) => !t.startsWith("Superficie"))) return messaggio("Correggere prima gli errori nei dati");
    indef = await calcola("indefinito"); disegnaAltro();
  });
  const locale = (et, k, id) => campoLocale(et, { [k]: q[k] }, k, (v) => { pi()[k] = v; indef = null; }, id);
  $("indefinito").replaceChildren(el("h3", {}, "Pendio indefinito (superficie piana parallela al pendio)"),
    griglia(menu("Terreno", q.terreno, terreni(), (v) => { pi().terreno = v; indef = null; disegnaAltro(); }, "pi-terreno"),
      locale("β (°)", "beta", "pi-beta"), locale("Profondità verticale z (m)", "z", "pi-z"), locale("Altezza verticale della falda sopra la superficie, h_w (m); 0 se assente", "hw", "pi-hw")),
    el("div", { class: "azioni" }, bi),
    ...(indef ? [el("div", { class: "scorre superato" }, R.tabellaIndefinito(indef)), el("p", { class: "superato" }, R.kcIndefinito(indef) ?? "")] : []));
}
/** Campo di un'elaborazione a parte: non cancella il quadro. */
function campoLocale(etichetta, obj, k, dopo, id) {
  const i = el("input", { type: "text", inputmode: "decimal", value: testo(obj[k]), "data-campo": id });
  i.classList.toggle("errato", errato(obj[k]));
  i.addEventListener("input", () => { const v = leggiNum(i.value); i.classList.toggle("errato", errato(v)); obj[k] = v; dopo(v); controlli();
    i.closest("#retro, #indefinito, #sensibilita")?.querySelectorAll(".superato").forEach((x) => x.remove()); // risultato non più coerente con il dato
  });
  return el("label", {}, etichetta, i);
}

function disegnaSensibilita() {
  const va = el("button", { type: "button", id: "sens-calcola" }, "Calcola la sensibilità");
  va.addEventListener("click", async () => {
    if (controlli().length) return messaggio("Correggere prima gli errori nei dati");
    const passi = p.passi;
    if (!(passi.c > 0 && passi.c <= 50 && passi.phi > 0 && passi.falda > 0)) return messaggio("Passi della sensibilità: positivi (c′ e c_u non oltre 50 %)");
    const cond = $("sens-cond").value;
    const punti = await calcola("sensibilita", { condizione: cond, passi: { ...passi } });
    sens = { condizione: cond, punti, nota: (p.superficie.tipo === "ricerca" ? "Per ogni variante la superficie critica è cercata di nuovo." : "Superficie assegnata fissa.") +
      " Un parametro alla volta, su tutti i terreni. La falda traslata è limitata al piano campagna." };
    disegnaSensibilita();
  });
  const s = el("select", { id: "sens-cond" }, ...Object.entries(CONDIZIONI).map(([k, t]) => el("option", { value: k }, t)));
  s.value = sens?.condizione ?? "statica";
  $("sensibilita").replaceChildren(
    griglia(el("label", {}, "Condizione", s), campoLocale("Passo di c′ e c_u (%)", p.passi, "c", () => (sens = null), "passo-c"),
      campoLocale("Passo di φ′ (°)", p.passi, "phi", () => (sens = null), "passo-phi"), campoLocale("Passo della falda (m); con r_u il passo è 0,05", p.passi, "falda", () => (sens = null), "passo-falda")),
    el("div", { class: "azioni" }, va),
    ...(sens ? [el("h3", { class: "superato" }, "Condizione: " + CONDIZIONI[sens.condizione]), el("p", { class: "guida superato" }, sens.nota), el("div", { class: "scorre superato" }, R.tabellaSensibilita(sens))] : []));
}

function disegnaRisultati() {
  $("s-quadro").hidden = !ris;
  $("quadro").replaceChildren(...(ris ? [R.quadro(ris.quadro)] : []));
  $("nota-segni").textContent = ris ? R.NOTA_SEGNI : "";
  $("stampa-avvia").disabled = !ris;
  disegnaRiepilogo(); disegnaStato();
  if (!p.opera) return;
  disegnaVista(); disegnaSezioneVideo(); disegnaDettaglio(); disegnaAltro(); disegnaSensibilita();
}

// ---------- file ----------
function scarica(contenuto, nome, tipo) {
  const u = URL.createObjectURL(new Blob([contenuto], { type: tipo })), a = el("a", { href: u, download: nome });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 1000);
}
let modifiche = false;
function carica(nuovo) {
  interrompi(); p = nuovo; ris = indef = retro = sens = scelta = null; vista.concio = null; vista.prove = false; vista.filtro = null;
  svuotaImport(); messaggio(""); aperti.clear(); if (!p.opera) scheda = "verifica"; editor.azzera(); storia = new Cronologia(p); disegnaForm(); controlli(); disegnaRisultati(); modifiche = false;
}
async function calcolaTutto() {
  if (controlli().length) return messaggio("Correggere prima gli errori nei dati");
  const x = await calcola("quadro");
  ris = x; scelta = null; vista.concio = null; vista.filtro = null; vista.prove = false;
  if (!ris.quadro.find((r) => r.condizione === vista.condizione)?.superficie) vista.condizione = ris.quadro.find((r) => r.superficie)?.condizione ?? "statica";
  disegnaRisultati();
}
function stampa() {
  if (!ris) return;
  costruisciStampa($("stampa"), { p: normalizza(p), risultati: ris, indefinito: indef, retro, sens, allegato: $("allegato").value.trim(), conConci: $("stampa-conci").checked, nomeTerreno });
}

// ---------- eventi ----------
$("nuovo").addEventListener("click", () => { if (!modifiche || confirm("I dati non salvati andranno persi. Continuare?")) carica(nuovoDocumento()); });
$("apri").addEventListener("click", () => $("file").click());
$("file").addEventListener("change", async () => {
  const f = $("file").files[0]; if (!f) return;
  try { const d = deserializza(await leggiFile(f)); carica(d); if (d.opera && !controlli().length) await calcolaTutto(); }
  catch (e) { messaggio("File non aperto: " + e.message); }
  $("file").value = "";
});
$("salva").addEventListener("click", () => {
  if (document.querySelector("main .errato:not(#imp-testo)")) return messaggio("Salvataggio non eseguito: correggere i campi evidenziati in rosso");
  scarica(serializza(p), nomeFile(p, ".slopesite.json"), "application/json"); modifiche = false;
});
$("esempi").append(...Object.entries(ESEMPI).map(([k, v]) => el("option", { value: k }, v.nome)));
$("esempi").addEventListener("change", () => {
  const k = $("esempi").value; $("esempi").value = "";
  if (k && (!modifiche || confirm("I dati non salvati andranno persi. Continuare?"))) { carica(ESEMPI[k].crea()); messaggio("Esempio con dati simulati: non sono valori di riferimento."); }
});
document.querySelector("main").addEventListener("input", () => (modifiche = true));
// Annulla e Ripeti: un passo per azione conclusa (uscita dal campo, scelta, pulsante)
for (const tipo of ["change", "click"]) document.querySelector("main").addEventListener(tipo, registra);
$("annulla").addEventListener("click", annulla);
$("ripeti").addEventListener("click", ripeti);
document.addEventListener("keydown", (e) => {
  const tasto = e.key.toLowerCase(), t = e.target;
  if (!(e.ctrlKey || e.metaKey) || (tasto !== "z" && tasto !== "y")) return;
  if (t.tagName === "TEXTAREA" || (t.tagName === "INPUT" && !["checkbox", "radio", "button"].includes(t.type))) return; // nei testi resta quello del browser
  e.preventDefault(); registra();
  if (tasto === "y" || e.shiftKey) ripeti(); else annulla();
});
// altezza della barra: la colonna fissa parte sotto
new ResizeObserver(() => document.documentElement.style.setProperty("--barra", $("barra").offsetHeight + "px")).observe($("barra"));
window.addEventListener("beforeunload", (e) => { if (modifiche) e.preventDefault(); });
$("calcola").addEventListener("click", calcolaTutto);
$("interrompi").addEventListener("click", () => { interrompi(); messaggio("Calcolo interrotto"); });
$("agg-terreno").addEventListener("click", () => {
  const usati = new Set(p.sezione.strati.map((t) => t.id)); let i = 1; while (usati.has(String(i))) i++;
  p.sezione.strati.push(nuovoStrato(i)); disegnaForm(); modificato(); modifiche = true;
});
$("r-genera").addEventListener("click", () => {
  const err = $("r-errore"); err.hidden = true;
  try {
    const n = (id) => { const v = leggiNum($(id).value); if (Number.isNaN(v)) throw new Error("Numeri non leggibili"); return v; };
    const basi = $("r-basi").value.split(";").map((t) => t.trim()).filter(Boolean).map((t) => leggiNum(t));
    const g = avvioRapido({ H: n("r-H"), inclinazione: n("r-incl"), profondita: basi, faldaMonte: n("r-fm"), faldaValle: n("r-fv") });
    const s = p.sezione;
    if (s.profilo.length && !confirm("La sezione generata sostituisce profilo, linee di base e falda. Continuare?")) return;
    grezzi = new WeakMap(); s.profilo = g.profilo; s.verso = null;
    // i terreni già inseriti si conservano; si aggiungono o si tolgono quelli che mancano o avanzano
    const tanti = g.basi.length + 1;
    if (s.strati.length > tanti && !confirm(`I terreni passano da ${s.strati.length} a ${tanti}: gli ultimi saranno eliminati. Continuare?`)) return;
    s.strati.length = Math.min(s.strati.length, tanti);
    for (let i = 1; s.strati.length < tanti; i++) if (!s.strati.some((t) => t.id === String(i))) s.strati.push(nuovoStrato(i));
    s.strati.forEach((t, i) => (t.base = g.basi[i] ?? null));
    if (g.falda) s.falda = { tipo: "linea", linea: g.falda }; else if (s.falda.tipo === "linea") s.falda = { tipo: "assente", linea: [] };
    disegnaForm(); modificato(); modifiche = true;
  } catch (e) { err.textContent = e.message; err.hidden = false; }
});
$("imp-testo").addEventListener("input", () => { dxf = null; mostraDxf(); anteprima(); });
$("imp-scegli").addEventListener("click", () => $("imp-file").click());
$("imp-file").addEventListener("change", async () => {
  const f = $("imp-file").files[0]; if (!f) return;
  try {
    const t = await leggiFile(f);
    if (/\.dxf$/i.test(f.name)) { dxf = leggiDxf(t); $("imp-testo").value = ""; mostraDxf(); } else { dxf = null; mostraDxf(); $("imp-testo").value = t; }
    anteprima();
  } catch (e) { svuotaImport(); $("imp-anteprima").replaceChildren(el("ul", { class: "errori" }, el("li", {}, e.message))); }
  $("imp-file").value = "";
});
$("imp-annulla").addEventListener("click", svuotaImport);
$("imp-conferma").addEventListener("click", () => {
  const punti = JSON.parse($("imp-conferma").dataset.punti), d = $("imp-dest").value, s = p.sezione;
  grezzi = new WeakMap();
  if (d === "profilo") s.profilo = punti;
  else if (d === "falda") s.falda = { tipo: "linea", linea: punti };
  else if (d === "poligonale") Object.assign(p.superficie, { tipo: "poligonale", punti });
  else s.strati[Number(d.split(":")[1])].base = punti;
  svuotaImport(); disegnaForm(); modificato(); modifiche = true; messaggio("Importati " + punti.length + " punti.");
});
$("sezione").addEventListener("click", (e) => {
  const c = e.target.closest("[data-concio]"); if (c) return scegliConcio(Number(c.dataset.concio));
  const base = condizioneVista();
  const pr = e.target.closest("[data-prova]"); if (pr) return scegli(base.prove[Number(pr.dataset.prova)]);
  const su = e.target.closest("[data-successiva]"); if (su) return scegli(base.successive[Number(su.dataset.successiva)]);
});
$("stampa-avvia").addEventListener("click", () => { stampa(); window.print(); });
window.addEventListener("beforeprint", stampa);
window.addEventListener("afterprint", () => $("stampa").replaceChildren());

creaSchede(); disegnaForm(); controlli(); disegnaRisultati();
