// Esegue la validazione. Con --scrivi aggiorna docs/VALIDAZIONE.md; senza, controlla che il documento sia aggiornato.
import { readFileSync, writeFileSync } from "node:fs";
import { esegui } from "./suite.mjs";
import { rapporto } from "./rapporto.mjs";
const doc = new URL("../../docs/VALIDAZIONE.md", import.meta.url), r = rapporto(esegui());
if (process.argv.includes("--scrivi")) writeFileSync(doc, r.testo);
// Gli esiti e gli scarti si confrontano senza i residui di arrotondamento, che possono cambiare tra macchine
const pulito = (t) => t.replace(/−?\d(,\d)?e−\d+/g, "ε").replace(/\| 0 \|/g, "| ε |").replace(/−0,000 %/g, "0,000 %");
const aggiornato = pulito(readFileSync(doc, "utf8")) === pulito(r.testo);
for (const f of r.falliti) console.error("  FALLITO " + (f.caso ?? f.parametro) + " — " + f.metodo, f.app ?? f.y, "atteso", f.atteso ?? f.verso);
if (!aggiornato) console.error("docs/VALIDAZIONE.md non aggiornato: npm run validazione");
console.log(`${r.falliti.length || !aggiornato ? "NO" : "ok"} validazione: ${r.n} controlli, ${r.falliti.length} falliti, ${r.incerti.length} non concludenti`);
if (r.falliti.length || !aggiornato) process.exit(1);
