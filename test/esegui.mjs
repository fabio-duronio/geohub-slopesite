// Esegue tutta la suite di SlopeSite in sequenza e si ferma al primo errore. Uso: node test/esegui.mjs [--senza-browser] [percorso di Chrome]
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
const radice = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2), senzaBrowser = args.includes("--senza-browser"), chrome = args.find((a) => !a.startsWith("--"));
const NODE = ["forme-chiuse", "pubblicati", "acads", "em1110", "sisma-fessura", "norme", "sovraccarichi", "combinazioni", "casi-prova", "verifica", "interfaccia", "disposizione", "modifica", "vista", "audit"], PYTHON = ["verifica_motore.py"];
const passi = [...NODE.map((t) => ["node", `test/${t}.test.mjs`]), ["node", "test/validazione/esegui.mjs"], ...PYTHON.map((t) => ["python3", `test/${t}`]),
  ...(senzaBrowser ? [] : ["interfaccia", "disposizione", "modifica", "vista"].map((t) => ["node", `test/browser/${t}.browser.mjs`, radice, ...(chrome ? [chrome] : [])]))];
for (const [cmd, f, ...altri] of passi) {
  const r = spawnSync(cmd, [f, ...altri], { cwd: radice, stdio: "inherit" });
  if (r.status !== 0) { console.error(`FALLITO: ${cmd} ${f}`); process.exit(1); }
}
console.log(`ok suite: ${NODE.length} gruppi di test in Node.js, validazione dei calcoli, ${PYTHON.length} ricalcolo in Python` + (senzaBrowser ? "" : ", interfaccia nel browser"));
