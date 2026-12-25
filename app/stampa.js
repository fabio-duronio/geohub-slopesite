// GeoHub-SlopeSite — rapporto A4: ingressi, ipotesi, motivazioni, risultati e limiti. Nulla si salva.
// Copyright (C) 2026 Fabio Duronio — AGPL-3.0 con i termini aggiuntivi del file NOTICE.
import { el, tabella, num, numFS, cifre, testo } from "./dom.js";
import { disegnaSezione, legendaStrati } from "./sezione.js";
import * as R from "./risultati.js";
import { CATEGORIE_Q } from "../moduli/carichi.js";
import { scarpata } from "../moduli/geometria.js";
import { GENESI, ETICHETTE_GENESI } from "../modello/genesi.js";
import { GAMMA_W, M_ALFA_MIN, SPESSORE_MIN_M } from "../moduli/costanti.js";

export const VERSIONE_APP = "1.2.0";
const URL_SORGENTE = "https://github.com/fabio-duronio/geohub-slopesite";
const AVVERTENZA = "L'app è uno strumento di calcolo: non sostituisce il modello geologico e geotecnico né il giudizio del professionista, che resta responsabile dei dati inseriti, delle ipotesi e dell'uso dei risultati.";
const IPOTESI = Object.freeze([
  "Sezione bidimensionale, forze per metro di larghezza; equilibrio limite su conci con base rettilinea.",
  "Bishop semplificato (1955) di riferimento per i cerchi, salvo scelta di Spencer; Fellenius (1936) solo per confronto; Spencer (1967) per le superfici poligonali e per confronto sui cerchi.",
  `Pressioni interstiziali da linea piezometrica (u = γw·h verticale, γw = ${testo(GAMMA_W)} kN/m³) o da r_u; nessuna suzione.`,
  `Tensione normale efficace negativa: attrito nullo, con avviso (FS può risultare più alto). Superfici con m_α < ${testo(M_ALFA_MIN)} scartate.`,
  "Sovraccarichi verticali: si provano le combinazioni di quote favorevoli e sfavorevoli e vale il FS minore.",
  "Sisma pseudostatico: k_h = β_s·a_max/g, k_v = ±0,5·k_h, inerzia sul peso totale e sui sovraccarichi; le pressioni interstiziali non cambiano.",
]);
const LIMITI = Object.freeze([
  "Terreni; esclusi muri, paratie, opere di stabilizzazione, pendii in roccia, filtrazione e metodo degli spostamenti.",
  "Carichi G2 senza la spunta «può mancare»: in sismica e post-sisma contati per intero (coefficiente 1) anche se favorevoli; in questo caso non è cautelativo. Con la spunta si calcola anche senza il carico (NTC 2018, §2.5.3; Circolare 7/2019, C2.5).",
  "Un carico a cavallo tra zona favorevole e sfavorevole ha un solo coefficiente: va suddiviso negli ingressi.",
  "Ricerca automatica solo su superfici circolari; le poligonali si assegnano. Il minimo trovato è numerico e non garantito: con strati deboli sottili o inclinati verificare anche con una poligonale assegnata nello strato.",
  "Acqua libera a valle: solo condizioni non sismiche.",
  "Nessuna stima automatica di Δu o della riduzione di resistenza ciclica.",
  "Scavi a fronte verticale oltre 2 m con permanenza di personale e scavi vicini a manufatti: serve una struttura di sostegno (NTC 2018, §6.8.6.2), non trattata.",
  "Fasi costruttive, spostamenti in esercizio, influenza dello scavo o del rilevato sul versante e stabilità alla liquefazione: verifiche a parte.",
  "Calcolo verificato su forme chiuse e casi pubblicati, per le funzioni e nei limiti indicati nella documentazione (METODI.md §5, docs/VALIDAZIONE.md, file dei casi prova). Senza verifica conclusiva su un caso pubblicato: poligonali a più lati.",
]);

const coppie = (righe) => el("table", { class: "kv" }, el("tbody", {}, ...righe.filter(Boolean).map(([k, v]) => el("tr", {}, el("th", {}, k), el("td", {}, v)))));
const sez = (titolo, ...f) => el("section", {}, el("h2", {}, titolo), ...f.flat(Infinity).filter(Boolean));
const punti = (pp) => (pp ?? []).map((q) => `(${cifre(q.x)}; ${cifre(q.y)})`).join("  ");
const v = (x, d = 0) => (x === null || x === undefined ? "non inserito" : cifre(x, d));
const OPERA = { naturale: "Pendio naturale", scavo_rilevato: "Fronte di scavo o rilevato" };
const STATO = { prima_rottura: "prima rottura", quiescente: "frana quiescente", attiva: "frana attiva" };

function ingressi(p) {
  const s = p.sezione, sf = p.superficie, o = sf.opzioni ?? {};
  const strati = tabella("strati-st", ["n", "Terreno", "Resistenza", "Parametri", "γ", "γsat", "c′ o c_u (kPa)", "φ′ (°)", "r_u"], s.strati.map((t, i) =>
    [String(i + 1), [t.nome || t.natura || t.id, t.natura && t.nome ? t.natura : "", GENESI.includes(t.genesi) ? ETICHETTE_GENESI[t.genesi] : ""].filter(Boolean).join(" – "),
      t.resistenza === "totali" ? "totali (c_u)" : "efficaci (c′, φ′)", t.parametri ?? "—", cifre(t.gamma), cifre(t.gammaSat),
      cifre(t.resistenza === "totali" ? t.cu : t.c), t.resistenza === "totali" ? "—" : cifre(t.phi), s.falda.tipo === "ru" ? cifre(t.ru) : "—"]));
  const basi = s.strati.map((t, i) => (t.base ? [`Base del terreno ${i + 1}`, punti(t.base)] : null));
  return [
    coppie([["Tipo di verifica", OPERA[p.opera] ?? "non scelto"], p.opera === "naturale" ? ["Stato del pendio", STATO[p.statoPendio] ?? "non indicato"] : null,
      ["Profilo (distanza; quota), m", punti(s.profilo)], ...basi,
      ["Falda", s.falda.tipo === "linea" ? "linea piezometrica " + punti(s.falda.linea) : s.falda.tipo === "ru" ? "coefficiente r_u per terreno" : "assente"],
      s.acquaLibera ? ["Acqua libera a valle", "quota " + v(s.acquaLibera.quota) + " m"] : null,
      s.fessura ? ["Fessura di trazione", `profondità ${v(s.fessura.profondita)} m, ${s.fessura.acqua ? "piena d'acqua" : "asciutta"}`] : null,
      ["Conci", String(p.calcolo.nConci)],
      ["Superficie", sf.tipo === "ricerca" ? `ricerca del cerchio critico; spessore minimo ${testo(o.spessoreMin ?? SPESSORE_MIN_M)} m` +
        (o.zonaIngresso ? `; zona di ingresso ${testo(o.zonaIngresso.x1)}–${testo(o.zonaIngresso.x2)} m` : "") + (o.zonaUscita ? `; zona di uscita ${testo(o.zonaUscita.x1)}–${testo(o.zonaUscita.x2)} m` : "") +
        (o.quotaMinima != null ? `; quota minima ${testo(o.quotaMinima)} m` : "") + (o.passaggio ? `; passaggio per (${testo(o.passaggio.x)}; ${testo(o.passaggio.y)})` : "")
        : sf.tipo === "cerchio" ? `cerchio assegnato: centro (${v(sf.xc)}; ${v(sf.yc)}), R = ${v(sf.R)} m` : "poligonale assegnata " + punti(sf.punti)]]),
    el("h3", {}, "Terreni (pesi di volume in kN/m³)"), strati,
    s.sovraccarichi.length ? [el("h3", {}, "Sovraccarichi"), tabella("carichi-st", ["Nome", "da x (m)", "a x (m)", "q (kPa)", "Tipo", "Categoria", "ψ₂", "Può mancare"],
      s.sovraccarichi.map((q) => [q.nome || "—", cifre(q.x1), cifre(q.x2), cifre(q.q), q.tipo ?? "—", q.tipo !== "Q" ? "—" : CATEGORIE_Q[q.categoria] ? CATEGORIE_Q[q.categoria].nome + " (" + CATEGORIE_Q[q.categoria].fonte + ")" : "a mano", q.tipo === "Q" ? cifre(q.psi2) : "—", q.tipo === "G2" ? (q.omissibile ? "sì" : "no") : "—"]))] : null,
  ];
}

function sismaSt(p) {
  const s = p.sisma, mot = [];
  const righe = ["SLV", "SLD"].filter((k) => s[k].ag !== null).map((k) => [k, v(s[k].ag), s[k].SS === null && s[k].amaxRSL !== null ? "—" : v(s[k].SS), s[k].amaxRSL === null ? "—" : cifre(s[k].amaxRSL)]);
  if (s.motivazioneST) mot.push(["Motivazione di S_T", s.motivazioneST]);
  for (const k of ["SLV", "SLD"]) if (p.opera === "naturale" && (k === "SLD" || s.SLV.ag > 0.4) && s[k].motivazioneBeta && s[k].beta !== null) mot.push([`β_s ${k} = ${cifre(s[k].beta)}`, s[k].motivazioneBeta]);
  for (const [k, m] of Object.entries(p.fsMinimo)) if (m.valore !== null && p.opera === "naturale") mot.push([`FS minimo, ${k === "postSisma" ? "post-sisma" : k}: ${cifre(m.valore, 2)}`, m.motivazione || "non motivato"]);
  const ps = p.postSisma;
  if (ps.deltaU !== null || ps.riduzioneCu !== null) mot.push([`Post-sisma: ${[ps.deltaU !== null ? `Δu = ${v(ps.deltaU)} kPa` : null, ps.riduzioneCu !== null ? `riduzione di c_u = ${v(ps.riduzioneCu)}` : null].filter(Boolean).join(", ")}`, ps.motivazione || "non motivato"]);
  if (!righe.length && !mot.length) return null;
  return sez("Azione sismica, soglie e motivazioni",
    righe.length ? [coppie([["Categoria di sottosuolo", s.categoria ?? "non scelta"], ["S_T", v(s.ST)], ["Inclinazione / altezza dichiarate", `${v(s.inclinazione)}° / ${v(s.altezza)} m`], ...(() => { const g = scarpata(p.sezione.profilo, p.sezione.verso); return g ? [["Dal profilo", `${num(g.inclinazione, 1)}° / ${num(g.altezza, 1)} m`]] : []; })()]),
      tabella("sisma-st", ["Stato limite", "a_g (g)", "S_S", "a_max da RSL (g)"], righe)] : null,
    mot.length ? coppie(mot) : null);
}

const foglio = typeof CSSStyleSheet === "undefined" ? null : new CSSStyleSheet();
function margini(titolo) {
  if (!foglio) return;
  if (!document.adoptedStyleSheets.includes(foglio)) document.adoptedStyleSheets = [...document.adoptedStyleSheets, foglio];
  const str = (t) => '"' + String(t).replace(/[\u0000-\u001f\u007f]/g, " ").slice(0, 110).replace(/[\\"]/g, "\\$&") + '"';
  const f = "font-family:Arial, Helvetica, sans-serif; font-size:7pt; color:#444;";
  foglio.replaceSync(`@page{@top-left{content:"GeoHub-SlopeSite ${VERSIONE_APP}"; ${f}}@top-right{content:${str(titolo)}; ${f}}` +
    `@bottom-left{content:"Stabilità dei pendii – NTC 2018"; ${f}}@bottom-right{content:"pag. " counter(page) " di " counter(pages); ${f}}}`);
}

/** stato = { p, risultati: { quadro, kc }, indefinito, retro, sens, allegato, conConci, nomeTerreno } */
export function costruisciStampa(contenitore, stato) {
  const { p, risultati, indefinito, retro, sens, allegato, conConci, nomeTerreno } = stato;
  const titolo = p.nome || "Verifica di stabilità";
  margini(titolo);
  const parti = [el("div", { class: "st-testata" }, el("h1", {}, "Verifica di stabilità del pendio"), el("p", {}, titolo + (allegato ? ` · allegato n. ${allegato}` : "") + " · elaborazione del " + new Date().toLocaleDateString("it-IT"))),
    sez("Ingressi", ingressi(p)), sismaSt(p), sez("Ipotesi di calcolo", el("ul", {}, ...IPOTESI.map((t) => el("li", {}, t))))];
  const q = risultati.quadro;
  parti.push(sez("Quadro delle condizioni", R.quadro(q), el("p", { class: "nota" }, R.NOTA_SEGNI)));
  q.forEach((r, i) => {
    if (r.fs === null && !r.superficie) return; // errori già riportati nel quadro
    const superfici = r.superficie ? [{ superficie: r.superficie, colore: "#b2182b", spessore: 2.4, classe: "critica", taglio: r.fessura, centro: true },
      ...(r.successive ?? []).map((e) => ({ superficie: e.superficie, colore: "#777", spessore: 0.7, classe: "successiva" }))] : [];
    const disegno = disegnaSezione(p, { prefisso: "st" + i, superfici, conci: r.conci, superficieConci: r.superficie, titolo: "Sezione – " + r.nome });
    const legenda = legendaStrati(p, "st" + i);
    const sezione = sez(`Risultati – ${r.nome}`,
      el("p", { class: "risultato" }, `FS = ${numFS(r.fs)} · ${R.esitoTesto(r)}${R.motivoEsito(r) ? ": " + R.motivoEsito(r) : ""}`),
      el("p", {}, R.descriviSuperficie(r.superficie)), disegno ? el("figure", {}, disegno,
        el("figcaption", {}, "In rosso la superficie di riferimento, con i conci" + (r.successive?.length ? "; in grigio le " + r.successive.length + " successive." : "."))) : null,
      el("ul", { class: "legenda" }, ...legenda.map((l) => el("li", {}, l.campione, l.testo)), el("li", {}, "Retini: Simbologia / Dati cartografici ISPRA – Servizio Geologico d'Italia, Progetto CARG (CC BY 4.0)")),
      r.metodi ? R.tabellaMetodi(r) : null, ...R.messaggi(r),
      r.successive?.length ? [el("h3", {}, "Superfici successive"), tabella("succ-st", ["n", "FS (Bishop)", "Superficie"], r.successive.map((e, k) => [String(k + 1), numFS(e.fs), R.descriviSuperficie(e.superficie)]))] : null,
      R.tabellaScartate(r.conteggi),
      conConci && r.conci ? [el("h3", {}, "Conci della superficie di riferimento"), R.tabellaConci(r.conci, nomeTerreno)] : null);
    // titolo, FS, superficie e disegno restano nella stessa pagina
    const testa = el("div", { class: "insieme" });
    testa.append(...[...sezione.children].slice(0, disegno ? 4 : 3));
    sezione.prepend(testa); parti.push(sezione);
  });
  const kc = risultati.kc, altri = [];
  altri.push(el("h3", {}, "Coefficiente sismico critico (informativo)"), el("p", {}, kc.kc === null ? "Non determinato: " + (kc.errori ?? []).join(" · ")
    : R.testoKc(kc)), ...(kc.avvisi?.length ? [el("ul", {}, ...kc.avvisi.map((t) => el("li", {}, t)))] : []));
  if (retro) altri.push(el("h3", {}, "Retroanalisi"), el("p", {}, retro.phi === null ? "Nessun risultato: " + retro.errori.join(" · ")
    : `Terreno ${nomeTerreno(retro.terreno)}: φ′ = ${num(retro.phi, 2)}° per FS = 1 con c′ = ${cifre(retro.c)} kPa sulla superficie assegnata (statica, ${R.METODI_NOMI[retro.metodo]}).`),
    ...(retro.avvisi?.length ? [el("ul", {}, ...retro.avvisi.map((t) => el("li", {}, t)))] : []));
  if (indefinito) {
    const d = p.pendioIndefinito;
    altri.push(el("h3", {}, "Pendio indefinito"), el("p", {}, `Terreno ${nomeTerreno(d.terreno)}; β = ${v(d.beta)}°, profondità verticale z = ${v(d.z)} m, altezza verticale della falda sopra la superficie h_w = ${v(d.hw)} m.`),
      el("p", { class: "nota" }, "Superficie piana parallela al pendio, un solo terreno per tutta la colonna, filtrazione parallela al pendio: u = γw·h_w·cos²β. Sovraccarichi, r_u e linea piezometrica della sezione non sono considerati."),
      R.tabellaIndefinito(indefinito), el("p", {}, R.kcIndefinito(indefinito) ?? ""));
  }
  if (sens) altri.push(el("h3", {}, "Analisi di sensibilità – " + nomeCondizione(q, sens.condizione)), el("p", { class: "nota" }, sens.nota), R.tabellaSensibilita(sens));
  parti.push(sez("Altre elaborazioni", altri),
    sez("Limiti", el("ul", {}, ...LIMITI.map((t) => el("li", {}, t)))),
    el("p", { class: "dicitura" }, AVVERTENZA),
    el("p", { class: "piede" }, `SlopeSite ${VERSIONE_APP} di Fabio Duronio, geologo · AGPL-3.0 · ${URL_SORGENTE}`));
  contenitore.replaceChildren(...parti.filter(Boolean));
}
const nomeCondizione = (q, c) => q.find((r) => r.condizione === c)?.nome ?? c;
